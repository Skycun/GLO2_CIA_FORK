function afficherAideGenerale(commandes) {
  console.log('Usage : registre <commande> [options]');
  console.log('Commandes :');
  commandes.forEach((c) => console.log(`  ${c.nom.padEnd(11)} ${c.resume}`));
  console.log("Aide d'une commande : registre aide <commande>");
}

function afficherAideCommande(commande) {
  console.log(`Usage : ${commande.usage}`);
  console.log(commande.description);
  if (commande.options.length > 0) {
    console.log('Options :');
    commande.options.forEach(({ nom, valeur, description }) => {
      const syntaxe = valeur ? `${nom} ${valeur}` : nom;
      console.log(`  ${syntaxe.padEnd(20)} ${description}`);
    });
  }
  console.log(`Exemple : ${commande.exemple}`);
}

module.exports = { afficherAideGenerale, afficherAideCommande };
