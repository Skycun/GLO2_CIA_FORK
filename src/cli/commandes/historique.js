module.exports = {
  nom: 'historique',
  resume: 'Consulter le journal des opérations',
  usage: 'registre historique',
  description: 'Consulter le journal des opérations.',
  options: [],
  exemple: 'registre historique',

  executer({ journal }) {
    console.log(journal.formatTable());
  },
};
