const { importerFichiers } = require('../../services/importerService');
const { afficherAideCommande } = require('../aide');

const importer = {
  nom: 'importer',
  resume: 'Importer des contacts (.vcf) ou un export BaseProspect (.bp)',
  usage: 'registre importer <fichier...> [--commercial <nom>]',
  description: 'Importer des contacts (.vcf) ou un export BaseProspect (.bp).',
  options: [
    {
      nom: '--commercial',
      valeur: '<nom>',
      description: 'Nom du commercial ayant déposé son smartphone',
    },
  ],
  exemple: 'registre importer contacts_dupont.vcf --commercial Dupont',

  async executer({ db, journal, options, positionals }) {
    if (positionals.length === 0) {
      console.error('Erreur : veuillez spécifier au moins un fichier .vcf ou .bp à importer.');
      afficherAideCommande(importer);
      process.exit(1);
    }
    const res = await importerFichiers(db, journal, positionals, options);
    if (!res.success) {
      process.exit(1);
    }
  },
};

module.exports = importer;
