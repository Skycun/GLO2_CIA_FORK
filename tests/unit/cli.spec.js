'use strict';

const { spawnSync } = require('child_process');
const path = require('path');
const { parseArgs } = require('../../src/cli/parseArgs');

const REGISTRE = path.join(__dirname, '../../bin/registre.js');

// Ajoute les deux premiers éléments de process.argv, que parseArgs ignore
function analyser(...args) {
  return parseArgs(['node', 'registre', ...args]);
}

describe('parseArgs', () => {
  it("renvoie l'aide générale sans argument", () => {
    expect(analyser()).toEqual({ command: 'aide', target: null });
  });

  it('accepte aide, help et --help', () => {
    ['aide', 'help', '--help'].forEach((mot) => {
      expect(analyser(mot)).toEqual({ command: 'aide', target: null });
      expect(analyser(mot, 'stats')).toEqual({ command: 'aide', target: 'stats' });
    });
  });

  it("renvoie l'aide d'une commande suivie de --help", () => {
    expect(analyser('exporter', '--format', 'bp', '--help')).toEqual({
      command: 'aide',
      target: 'exporter',
    });
  });

  it('sépare les fichiers et les options', () => {
    expect(analyser('importer', 'a.vcf', '--commercial', 'Dupont', 'b.bp')).toEqual({
      command: 'importer',
      options: { commercial: 'Dupont' },
      positionals: ['a.vcf', 'b.bp'],
    });
  });

  it('met à true les options sans valeur', () => {
    expect(analyser('rechercher', '--detail', '--nom', 'parc').options).toEqual({
      detail: true,
      nom: 'parc',
    });
    expect(analyser('doublons', '--lister').options).toEqual({ lister: true });
  });

  it('refuse une option sans sa valeur', () => {
    const message = "Argument manquant pour l'option --nom.";

    expect(() => analyser('rechercher', '--nom')).toThrowError(message);
    expect(() => analyser('rechercher', '--nom', '--detail')).toThrowError(message);
  });

  it('refuse une option inconnue', () => {
    expect(() => analyser('stats', '--couleur')).toThrowError('Option inconnue "--couleur".');
  });
});

describe('registre help (ANO_5)', () => {
  function registre(...args) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [REGISTRE, ...args], {
      encoding: 'utf8',
    });
    return { status, stdout, stderr };
  }

  it('donne le même résultat que registre aide', () => {
    const aide = registre('aide');

    expect(aide.status).toBe(0);
    expect(aide.stdout).toContain('Usage : registre <commande> [options]');
    expect(registre('help')).toEqual(aide);
    expect(registre('help', 'exporter')).toEqual(registre('aide', 'exporter'));
  });
});
