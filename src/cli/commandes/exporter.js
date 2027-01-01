const { exporterProspects } = require('../../services/exporterService');

module.exports = {
  nom: 'exporter',
  resume: 'Exporter des prospects en .vcf ou .bp',
  usage: 'registre exporter [--domaine "<d1,d2>"] [--format vcf|bp] [--sortie <chemin>]',
  description: 'Exporter des prospects en .vcf ou .bp.',
  options: [
    {
      nom: '--domaine',
      valeur: '"<liste>"',
      description: 'Domaine(s) séparés par une virgule (tous par défaut)',
    },
    { nom: '--format', valeur: 'vcf|bp', description: 'Format de sortie (vcf par défaut)' },
    { nom: '--sortie', valeur: '<chemin>', description: 'Fichier de destination' },
  ],
  exemple: 'registre exporter --domaine "Permanence Téléphonique" --sortie permanence.vcf',

  async executer({ db, journal, options }) {
    await exporterProspects(db, journal, options);
  },
};
