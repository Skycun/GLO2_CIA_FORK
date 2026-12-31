const { rechercherProspects } = require('../../services/searchService');
const { afficherAideCommande } = require('../aide');

const rechercher = {
  nom: 'rechercher',
  resume: 'Rechercher et consulter des prospects',
  usage: 'registre rechercher [--nom <n>] [--entreprise <e>] [--domaine "<d>"] [--detail]',
  description: 'Rechercher et consulter des prospects.',
  options: [
    { nom: '--nom', valeur: '<nom>', description: 'Recherche partielle sur le nom' },
    { nom: '--entreprise', valeur: '<ent>', description: "Recherche partielle sur l'entreprise" },
    { nom: '--domaine', valeur: '"<dom>"', description: 'Filtrage exact par domaine' },
    {
      nom: '--detail',
      description: 'Afficher la fiche complète et la chronologie des contacts',
    },
  ],
  exemple: 'registre rechercher --entreprise Staps --detail',

  executer({ db, options }) {
    if (!options.nom && !options.entreprise && !options.domaine) {
      afficherAideCommande(rechercher);
      process.exit(1);
    }
    rechercherProspects(db, options);
  },
};

module.exports = rechercher;
