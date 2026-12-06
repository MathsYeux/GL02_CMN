import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const adom = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

const COMMANDES = [
  'conflits',
  'planning-domicile',
  'planning-intervenant',
  'modifier',
  'importer',
  'exporter',
  'stats-jour',
  'stats-semaine',
];

describe('CLI adom (squelette)', () => {
  it('liste les 8 commandes dans l’aide', () => {
    const { status, stdout } = adom('--help');
    expect(status).toBe(0);
    for (const commande of COMMANDES) expect(stdout).toContain(commande);
  });

  it('affiche l’aide de chaque commande sans erreur', () => {
    for (const commande of COMMANDES) {
      const { status, stdout } = adom(commande, '--help');
      expect(status).withContext(commande).toBe(0);
      expect(stdout).withContext(commande).toContain('Exemples');
    }
  });

  it('valide --semaine proprement (code 1, message en français, pas de pile)', () => {
    const { status, stderr } = adom('conflits', 'data', '--semaine', '99');
    expect(status).toBe(1);
    expect(stderr).toContain('Erreur : --semaine doit être un entier de 1 à 53');
    expect(stderr).not.toContain('    at ');
  });

  it('signale une option obligatoire manquante', () => {
    const { status, stderr } = adom('conflits', 'data');
    expect(status).toBe(1);
    expect(stderr).toContain('Option obligatoire manquante : --semaine');
  });

  it('propose la commande la plus proche', () => {
    const { status, stderr } = adom('conflit', 'data');
    expect(status).toBe(1);
    expect(stderr).toContain('Vouliez-vous dire « conflits » ?');
  });
});
