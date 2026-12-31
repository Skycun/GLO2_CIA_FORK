const commandes = require('./commandes');

// "registre help" est un alias de "registre aide" (ANO_5)
const MOTS_AIDE = ['aide', 'help', '--help'];

const OPTIONS = commandes.flatMap((commande) => commande.options);

/**
 * Analyse la ligne de commande. Les options de toutes les commandes sont acceptées partout :
 * une option qui ne sert pas à la commande demandée est simplement ignorée.
 *
 * @param {string[]} argv - process.argv (les deux premiers éléments sont ignorés)
 * @returns {{ command: string, target?: string|null, options?: Object, positionals?: string[] }}
 * @throws {Error} Si une option est inconnue ou s'il manque sa valeur
 */
function parseArgs(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || MOTS_AIDE.includes(args[0])) {
    return { command: 'aide', target: args[1] || null };
  }

  const command = args[0];
  const rest = args.slice(1);

  if (rest.includes('--help')) {
    return { command: 'aide', target: command };
  }

  const options = {};
  const positionals = [];

  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    if (!token.startsWith('--')) {
      positionals.push(token);
      continue;
    }

    const option = OPTIONS.find((o) => o.nom === token);
    if (!option) {
      throw new Error(`Option inconnue "${token}".`);
    }

    const cle = token.slice(2);
    if (!option.valeur) {
      options[cle] = true;
    } else if (i + 1 >= rest.length || rest[i + 1].startsWith('--')) {
      throw new Error(`Argument manquant pour l'option ${token}.`);
    } else {
      options[cle] = rest[++i];
    }
  }

  return { command, options, positionals };
}

module.exports = { parseArgs };
