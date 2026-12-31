'use strict';

const fs = require('fs');
const path = require('path');
const { parseBp } = require('../../src/core/bpParser');

const FIXTURES = path.join(__dirname, '../fixtures');

function analyser(fichier) {
  return parseBp(fs.readFileSync(path.join(FIXTURES, fichier), 'utf8'));
}

describe('bpParser', () => {
  it('lit toutes les fiches d\'un fichier valide', () => {
    const res = analyser('prosp_1.bp');

    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.domainCount).toBe(1);
    expect(res.ficheCount).toBe(4);
    expect(res.data['Portiques de sécurité'].map((f) => f.nom)).toEqual([
      'Parc',
      'Duchemin',
      'Parc',
      'Parc',
    ]);
  });

  it('range chaque champ au bon endroit', () => {
    const fiche = analyser('prosp_1.bp').data['Portiques de sécurité'][1];

    expect(fiche).toEqual({
      domaine: 'Portiques de sécurité',
      nom: 'Duchemin',
      prenom: 'Frederic',
      entreprise: 'Staps',
      fonction: 'Responsable',
      email: 'fduchemin@staps.eu',
      telephone1: '0977551712',
      telephone2: '0648751326',
      remarque: '12/09/24 - Prise de contact septembre 2024, non intéressé.',
    });
  });

  it('signale un END manquant à la dernière ligne', () => {
    const res = analyser('invalide_end_manquant.bp');

    expect(res.valid).toBe(false);
    expect(res.errors).toEqual([{ line: 9, reason: 'END manquant' }]);
    expect(res.structureErrors).toEqual(res.errors);
  });

  it('signale un domaine inconnu', () => {
    const res = analyser('invalide_domaine_inconnu.bp');

    expect(res.errors).toEqual([{ line: 1, reason: 'domaine "Jardinage" inconnu' }]);
  });

  it('signale un champ manquant à la ligne du champ suivant', () => {
    const res = analyser('invalide_champ_manquant.bp');

    expect(res.errors).toEqual([{ line: 4, reason: 'champ Entreprise manquant' }]);
    expect(res.structureErrors).toEqual(res.errors);
  });

  it('donne le numéro de ligne de chaque valeur invalide, sans erreur de structure', () => {
    const res = analyser('invalide_valeurs.bp');

    expect(res.errors).toEqual([
      { line: 6, reason: 'Email "pas-un-email" invalide (adresse email attendue)' },
      {
        line: 7,
        reason: 'Téléphone1 "12345" invalide (10 chiffres ou format international attendu)',
      },
      { line: 9, reason: 'date "31/02/25" inexistante' },
    ]);
    expect(res.structureErrors).toEqual([]);
    expect(res.fiches[0].errors).toEqual(res.errors);
  });

  it('refuse un contenu vide', () => {
    expect(parseBp('').valid).toBe(false);
    expect(parseBp(null).errors).toEqual([{ line: 1, reason: 'contenu vide' }]);
  });
});
