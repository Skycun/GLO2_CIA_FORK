'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REGISTRE = path.join(__dirname, '../../bin/registre.js');

describe('commande verifier (SPEC_3)', () => {
  let dossier;

  beforeEach(() => {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'registre-verif-'));
  });

  afterEach(() => {
    fs.rmSync(dossier, { recursive: true, force: true });
  });

  function verifier(fichier) {
    return spawnSync(process.execPath, [REGISTRE, 'verifier', fichier], {
      cwd: dossier,
      encoding: 'utf8',
    });
  }

  it('affiche une erreur simple si le fichier est introuvable', () => {
    const res = verifier('inexistant.bp');

    expect(res.status).toBe(1);
    expect(res.stderr.trim()).toBe('Erreur : fichier introuvable "inexistant.bp".');
  });

  it("affiche une erreur simple si l'extension n'est pas supportée", () => {
    fs.writeFileSync(path.join(dossier, 'notes.txt'), 'bonjour');
    const res = verifier('notes.txt');

    expect(res.status).toBe(1);
    expect(res.stderr.trim()).toBe(
      'Erreur : extension non supportée ".txt" (attendu .bp ou .vcf).'
    );
  });

  it('garde le numéro de ligne et le bilan pour une erreur de contenu', () => {
    fs.writeFileSync(path.join(dossier, 'faux.bp'), '### Domaine : Inconnu\nEND\n');
    const res = verifier('faux.bp');

    expect(res.status).toBe(1);
    expect(res.stderr.trim().split(/\r?\n/)).toEqual([
      'Ligne 1 : domaine "Inconnu" inconnu',
      '1 erreur(s), fichier non valide.',
    ]);
  });
});
