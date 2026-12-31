'use strict';

const path = require('path');
const {
  isValidDomain,
  isValidEmail,
  isValidPhone,
  validateDate,
  validateRemarques,
  verifierFichier,
} = require('../../src/core/validator');

const FIXTURES = path.join(__dirname, '../fixtures');

describe('validator', () => {
  it('reconnaît les domaines officiels uniquement', () => {
    expect(isValidDomain('Transport')).toBe(true);
    expect(isValidDomain('Jardinage')).toBe(false);
  });

  it('accepte les emails corrects', () => {
    for (const email of ['smithd@centre.fr', 'marie.parc@direct.com.uk', 'a+b@c-d.eu']) {
      expect(isValidEmail(email)).withContext(email).toBe(true);
    }
  });

  it('refuse les emails incorrects', () => {
    for (const email of ['', 'pas-un-email', 'dan@centre', '@centre.fr', 'dan smith@centre.fr']) {
      expect(isValidEmail(email)).withContext(email).toBe(false);
    }
  });

  it('accepte les téléphones français et internationaux', () => {
    for (const tel of ['0612345678', '06 12 34 56 78', '+33612345678', '+32 2 555 12 12']) {
      expect(isValidPhone(tel)).withContext(tel).toBe(true);
    }
  });

  it('refuse les téléphones incorrects', () => {
    for (const tel of ['', '12345', '06123456789', '1612345678', '+123', 'abc']) {
      expect(isValidPhone(tel)).withContext(tel).toBe(false);
    }
  });

  it('refuse les dates inexistantes', () => {
    expect(validateDate('28/02/25').valid).toBe(true);
    expect(validateDate('29/02/24').valid).toBe(true);
    for (const date of ['31/02/25', '29/02/25', '31/04/25', '01/13/25', '00/01/25']) {
      expect(validateDate(date))
        .withContext(date)
        .toEqual({ valid: false, reason: `date "${date}" inexistante` });
    }
  });

  it('refuse une date mal écrite', () => {
    expect(validateDate('1/2/2025').reason).toBe('date "1/2/2025" invalide (JJ/MM/AA attendu)');
  });

  it('contrôle chaque remarque de la liste', () => {
    expect(validateRemarques('')).toEqual([]);
    expect(validateRemarques('12/04/23 - OK; 13/04/23 : Contrat')).toEqual([]);
    expect(validateRemarques('12/04/23 - OK; 31/02/25 - Non')).toEqual([
      'date "31/02/25" inexistante',
    ]);
    expect(validateRemarques('12/04/23 - OK;')).toEqual(['remarque vide après point-virgule']);
  });

  it('compte les domaines et les fiches d\'un fichier', () => {
    const bp = verifierFichier(path.join(FIXTURES, 'prosp_1.bp'));
    const vcf = verifierFichier(path.join(FIXTURES, 'contact_v30.vcf'));

    expect([bp.valid, bp.domainCount, bp.ficheCount]).toEqual([true, 1, 4]);
    expect([vcf.valid, vcf.domainCount, vcf.ficheCount]).toEqual([true, 1, 1]);
  });
});
