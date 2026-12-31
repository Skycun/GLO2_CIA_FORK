const { genererStats } = require('../../services/statisticService');
const { chargerFichesPlates } = require('../base');

module.exports = {
  nom: 'stats',
  resume: 'Générer les indicateurs et les graphiques',
  usage: 'registre stats [--domaine "<nom>"] [--sortie <dossier>]',
  description: 'Générer les indicateurs et les graphiques SVG.',
  options: [
    { nom: '--domaine', valeur: '"<nom>"', description: 'Vue détaillée sur un seul domaine' },
    {
      nom: '--sortie',
      valeur: '<dossier>',
      description: 'Dossier de sortie des fichiers SVG (courant par défaut)',
    },
  ],
  exemple: 'registre stats --domaine "Portiques de sécurité"',

  async executer({ db, options }) {
    const resultat = await genererStats(chargerFichesPlates(db), {
      domaine: options.domaine,
      sortie: options.sortie,
    });
    resultat.lignes.forEach((ligne) => console.log(ligne));
  },
};
