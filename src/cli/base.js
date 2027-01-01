const { parseBp } = require('../core/bpParser');
const { verifierFichier } = require('../core/validator');

/**
 * Vérifie un fichier .bp ou .vcf. S'il est invalide, affiche les erreurs et arrête le programme.
 */
function exigerFichierValide(chemin) {
  const res = verifierFichier(chemin);
  if (!res.valid) {
    res.errors.forEach((e) => console.error(`Ligne ${e.line} : ${e.reason}`));
    console.error(`${res.errors.length} erreur(s), fichier non valide.`);
    process.exit(1);
  }
  return res;
}

/**
 * Charge toutes les fiches de la base de travail sous forme de liste plate.
 */
function chargerFichesPlates(db) {
  const res = parseBp(db.readRaw());
  if (!res.valid) {
    throw new Error('La base de travail data/base.bp est corrompue.');
  }
  return Object.values(res.data).flat();
}

module.exports = { exigerFichierValide, chargerFichesPlates };
