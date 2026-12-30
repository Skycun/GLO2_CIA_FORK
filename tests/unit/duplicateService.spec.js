'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { lancerDoublons } = require('../../src/services/duplicateService');

const REGISTRE = path.join(__dirname, '../../bin/registre.js');

function ficheSmith(telephone1, remarque) {
  return {
    domaine: 'Transport',
    nom: 'Smith',
    prenom: 'Dan',
    entreprise: 'Sodexim',
    fonction: '',
    email: 'smithd@centre.fr',
    telephone1,
    telephone2: '',
    remarque,
  };
}

describe('duplicateService (SPEC_5)', () => {
  let affichage;
  let baseEnregistree;

  // Lance la résolution avec des réponses déjà prêtes à la place du clavier
  function lancer(reponses, verifier = () => []) {
    affichage = [];
    baseEnregistree = null;
    return lancerDoublons({
      charger: () => [
        ficheSmith('0612001133', '12/04/23 - OK'),
        ficheSmith('0612001144', '12/04/24 - Contrat'),
      ],
      enregistrer: (fiches) => {
        baseEnregistree = fiches;
      },
      journaliser: () => {},
      verifier,
      io: {
        ecrire: (ligne) => affichage.push(ligne),
        demander: async () => reponses.shift(),
      },
    });
  }

  it('fusionne deux fiches avec la valeur la plus récente', async () => {
    await lancer(['V', 'o']);

    expect(baseEnregistree.length).toBe(1);
    expect(baseEnregistree[0].telephone1).toBe('0612001144');
  });

  it('repose la question si un email saisi est invalide', async () => {
    await lancer(['M', 'Email', 'pas-un-email', 'dan@sodexim.fr', 'V', 'o']);

    expect(affichage).toContain('Email "pas-un-email" invalide (adresse email attendue).');
    expect(baseEnregistree[0].email).toBe('dan@sodexim.fr');
  });

  it('repose la question si un téléphone est invalide ou vide', async () => {
    await lancer(['M', 'Téléphone1', '0612', '', '0699887766', 'V', 'o']);

    expect(affichage).toContain('Téléphone1 obligatoire.');
    expect(baseEnregistree[0].telephone1).toBe('0699887766');
  });

  it("n'enregistre pas une base invalide", async () => {
    const res = await lancer(['V', 'o'], () => ['Ligne 3 : erreur']);

    expect(res.etat).toBe('abandon');
    expect(baseEnregistree).toBeNull();
  });

  it('ne casse pas la base avec la commande registre doublons', () => {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'registre-doublons-'));
    const registre = (args, input) =>
      spawnSync('node', [REGISTRE, ...args], { cwd: dossier, input, encoding: 'utf8' });

    try {
      const fiche = (tel) =>
        `Nom : Smith\nPrénom : Dan\nEntreprise : Sodexim\nFonction :\nEmail : smithd@centre.fr\nTéléphone1 : ${tel}\nRemarque :\n`;
      fs.mkdirSync(path.join(dossier, 'data'));
      fs.writeFileSync(
        path.join(dossier, 'data', 'base.bp'),
        `### Domaine : Transport\n${fiche('0612001133')}${fiche('0612001144')}END\n`
      );

      registre(['doublons'], 'M\nEmail\npas-un-email\ndan@sodexim.fr\nV\no\n');

      const verification = registre(['verifier']);
      expect(verification.status).toBe(0);
      expect(verification.stdout).toContain('1 fiche(s)');
    } finally {
      fs.rmSync(dossier, { recursive: true, force: true });
    }
  });
});
