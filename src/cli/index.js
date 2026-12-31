const { Database } = require('../models/Database');
const { Journal } = require('../models/Journal');
const { afficherAideGenerale, afficherAideCommande } = require('./aide');
const { exigerFichierValide } = require('./base');
const commandes = require('./commandes');
const { parseArgs } = require('./parseArgs');

function trouverCommande(nom) {
  const commande = commandes.find((c) => c.nom === nom);
  if (!commande) {
    console.error(`Erreur : commande inconnue "${nom}".`);
    afficherAideGenerale(commandes);
    process.exit(1);
  }
  return commande;
}

async function lancer(argv) {
  try {
    const { command, target, options, positionals } = parseArgs(argv);

    if (command === 'aide') {
      if (target) {
        afficherAideCommande(trouverCommande(target));
      } else {
        afficherAideGenerale(commandes);
      }
      return;
    }

    const commande = trouverCommande(command);
    const db = new Database();
    const journal = new Journal();
    db.initIfNotExists();

    if (!commande.accepteBaseInvalide) {
      exigerFichierValide(db.filePath);
    }

    await commande.executer({ db, journal, options, positionals });
  } catch (err) {
    console.error(`Erreur : ${err.message}`);
    process.exit(1);
  }
}

module.exports = { lancer };
