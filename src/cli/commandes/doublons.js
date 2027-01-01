const { parseBp } = require('../../core/bpParser');
const { lancerDoublons } = require('../../services/duplicateService');
const { chargerFichesPlates } = require('../base');
const { creerIoConsole } = require('../console');

module.exports = {
  nom: 'doublons',
  resume: 'Détecter et résoudre les doublons',
  usage: 'registre doublons [--lister]',
  description: 'Détecter et résoudre les doublons de prospects.',
  options: [{ nom: '--lister', description: 'Afficher les groupes sans modifier la base' }],
  exemple: 'registre doublons --lister',

  async executer({ db, journal, options }) {
    const io = creerIoConsole();
    try {
      await lancerDoublons(
        {
          charger: () => chargerFichesPlates(db),
          enregistrer: (fiches) => db.save(db.groupByDomaine(fiches)),
          journaliser: (entree) => journal.append(entree),
          // lancerDoublons attend une liste de messages, vide si la base est valide
          verifier: (fiches) =>
            parseBp(db.serialize(db.groupByDomaine(fiches))).errors.map(
              (e) => `Ligne ${e.line} : ${e.reason}`
            ),
          io,
        },
        { lister: Boolean(options.lister) }
      );
    } finally {
      io.fermer();
    }
  },
};
