const { exigerFichierValide } = require('../base');

module.exports = {
  nom: 'verifier',
  resume: 'Vérifier un fichier .bp ou .vcf',
  usage: 'registre verifier [chemin]',
  description: "Vérifier la conformité ABNF d'un fichier .bp ou .vcf (base.bp par défaut).",
  options: [],
  exemple: 'registre verifier BoissonsEtFontaineAEau/prosp_1.bp',

  // Les autres commandes refusent de démarrer si la base est invalide
  accepteBaseInvalide: true,

  executer({ db, positionals }) {
    const res = exigerFichierValide(positionals[0] || db.filePath);
    console.log(`Fichier valide : ${res.domainCount} domaine(s), ${res.ficheCount} fiche(s)`);
  },
};
