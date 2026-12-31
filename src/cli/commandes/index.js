// Pour ajouter une commande : créer son fichier dans ce dossier, puis l'ajouter à cette liste.
// L'ordre est celui de l'aide générale.
module.exports = [
  require('./importer'),
  require('./exporter'),
  require('./verifier'),
  require('./rechercher'),
  require('./doublons'),
  require('./stats'),
  require('./historique'),
];
