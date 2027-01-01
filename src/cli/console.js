const readline = require('readline');

/**
 * Helper d'entrée/sortie console pour la résolution interactive des doublons (SPEC_5).
 */
function creerIoConsole() {
  let rl = null;
  const queue = [];
  const waiters = [];
  let closed = false;

  const ensure = () => {
    if (rl) return;
    rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: Boolean(process.stdin.isTTY),
    });
    rl.on('line', (line) => {
      if (waiters.length > 0) waiters.shift().resolve(line);
      else queue.push(line);
    });
    rl.on('close', () => {
      closed = true;
      while (waiters.length > 0) waiters.shift().reject(new Error('Entrée interrompue.'));
    });
  };

  return {
    ecrire: (msg) => console.log(msg),
    demander: (question) => {
      ensure();
      process.stdout.write(question);
      if (queue.length > 0) return Promise.resolve(queue.shift());
      if (closed) return Promise.reject(new Error('Entrée interrompue.'));
      return new Promise((resolve, reject) => waiters.push({ resolve, reject }));
    },
    fermer: () => {
      if (rl) {
        rl.close();
        rl = null;
      }
    },
  };
}

module.exports = { creerIoConsole };
