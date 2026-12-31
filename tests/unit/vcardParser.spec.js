'use strict';

const fs = require('fs');
const path = require('path');
const { parseVcard } = require('../../src/core/vcardParser');

const FIXTURES = path.join(__dirname, '../fixtures');

function analyser(fichier) {
  return parseVcard(fs.readFileSync(path.join(FIXTURES, fichier), 'utf8'));
}

describe('vcardParser', () => {
  it('lit une vCard 2.1 avec des accents en QUOTED-PRINTABLE', () => {
    const res = analyser('contact_v21.vcf');

    expect(res.errors).toEqual([]);
    expect(res.cards.length).toBe(1);
    expect(res.cards[0].fn).toBe('Zoé Lefèvre');
    expect(res.cards[0].fiche.nom).toBe('Lefèvre');
    expect(res.cards[0].fiche.prenom).toBe('Zoé');
    expect(res.cards[0].fiche.telephone1).toBe('0325718500');
    expect(res.cards[0].fiche.telephone2).toBe('0612345678');
  });

  it('recolle une ligne QUOTED-PRINTABLE coupée par un "="', () => {
    const { fiche } = analyser('contact_v21.vcf').cards[0];

    expect(fiche.fonction).toBe('Responsable de la sécurité du site');
  });

  it('lit une vCard 3.0 et garde les coordonnées WORK en premier', () => {
    const res = analyser('contact_v30.vcf');

    expect(res.errors).toEqual([]);
    expect(res.cards[0].categories).toEqual(['Client', 'Transport']);
    expect(res.cards[0].fiche).toEqual({
      domaine: 'Transport',
      nom: 'Smith',
      prenom: 'Dan',
      entreprise: 'Sodexim',
      fonction: 'Responsable des achats et de la logistique',
      email: 'smithd@centre.fr',
      telephone1: '0325718501',
      telephone2: '0612001133',
      remarque: '12/04/23 - Premier contact, OK',
    });
  });

  it('lit une vCard 4.0 avec un téléphone au format tel:', () => {
    const res = analyser('contact_v40.vcf');

    expect(res.errors).toEqual([]);
    expect(res.cards[0].fiche.prenom).toBe('Élodie');
    expect(res.cards[0].fiche.telephone1).toBe('+3225551212');
    expect(res.cards[0].fiche.email).toBe('elodie.durand@openclose.be');
  });

  it('signale un END:VCARD manquant', () => {
    const res = analyser('invalide_end_manquant.vcf');

    expect(res.valid).toBe(false);
    expect(res.structureErrors.map((e) => e.reason)).toEqual(['END:VCARD manquant']);
  });

  it('signale une version non supportée', () => {
    const res = parseVcard('BEGIN:VCARD\nVERSION:5.0\nN:Smith;Dan\nFN:Dan Smith\nEND:VCARD\n');

    expect(res.errors).toEqual([{ line: 2, reason: 'version vCard "5.0" non supportée' }]);
  });

  it('garde le numéro de ligne d\'origine après une ligne repliée', () => {
    const res = parseVcard(
      'BEGIN:VCARD\nVERSION:3.0\nN:Smith;Dan\nFN:Dan\n  Smith\nEMAIL:pas-un-email\nEND:VCARD\n'
    );

    expect(res.cards[0].fn).toBe('Dan Smith');
    expect(res.errors).toEqual([
      { line: 6, reason: 'EMAIL "pas-un-email" invalide (adresse email attendue)' },
    ]);
    expect(res.structureErrors).toEqual([]);
  });

  it('ajoute la date du jour à une note sans date', () => {
    const res = parseVcard(
      'BEGIN:VCARD\nVERSION:3.0\nN:Smith;Dan\nFN:Dan Smith\nNOTE:À rappeler\nEND:VCARD\n',
      new Date(2025, 8, 5)
    );

    expect(res.cards[0].fiche.remarque).toBe('05/09/25 - À rappeler');
  });
});
