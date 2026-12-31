'use strict';

const {
  normalizeText,
  normalizePhone,
  normalizeFiche,
} = require('../../src/core/normalizer');

describe('normalizer', () => {
  it('retire les accents, les majuscules et les espaces en trop', () => {
    expect(normalizeText('  Élodie   LEFÈVRE ')).toBe('elodie lefevre');
    expect(normalizeText('François')).toBe('francois');
    expect(normalizeText(null)).toBe('');
  });

  it('convertit les numéros en +33', () => {
    expect(normalizePhone('+33 6 12 34 56 78')).toBe('0612345678');
    expect(normalizePhone('tel:+33-6-12-34-56-78')).toBe('0612345678');
  });

  it('retire les séparateurs des numéros français', () => {
    expect(normalizePhone('06.12.34.56.78')).toBe('0612345678');
    expect(normalizePhone('')).toBe('');
  });

  it("garde l'indicatif des numéros étrangers", () => {
    expect(normalizePhone('+32 2 555 12 12')).toBe('+3225551212');
    expect(normalizePhone('+44 20 7946 0958')).toBe('+442079460958');
  });

  it('nettoie une fiche et remplace les champs absents par une chaîne vide', () => {
    expect(
      normalizeFiche({ nom: ' Smith ', entreprise: 'Sodexim', telephone1: '+33612001133' })
    ).toEqual({
      domaine: '',
      nom: 'Smith',
      prenom: '',
      entreprise: 'Sodexim',
      fonction: '',
      email: '',
      telephone1: '0612001133',
      telephone2: '',
      remarque: '',
    });
  });
});
