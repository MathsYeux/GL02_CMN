import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));
const adom = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

describe('commande planning-intervenant', () => {
  it('affiche la grille de l’intervenant (nom sans majuscule accepté)', () => {
    const { status, stdout } = adom('planning-intervenant', DONNEES, 'l. petit', '--semaine', '22');
    expect(status).toBe(0);
    expect(stdout).toContain('Planning semaine 22 — L. Petit');
    expect(stdout).toContain('Total : 6 interventions (4 h) chez 5 domiciles, dont 1 conflit');
  });

  it('affiche la liste chronologique avec --liste', () => {
    const { stdout } = adom('planning-intervenant', DONNEES, 'L. Petit', '--semaine', '22', '--liste');
    expect(stdout).toContain('Vendredi\n  14h00-14h30  CONFLIT : M. Bernard / M. Moreau\n  16h00-16h30  Accompagnateur chez M. Dupont');
  });

  it('signale un intervenant inconnu avec la liste (code 1)', () => {
    const { status, stderr } = adom('planning-intervenant', DONNEES, 'X. Inconnu', '--semaine', '22');
    expect(status).toBe(1);
    expect(stderr).toContain('Intervenant « X. Inconnu » introuvable. Intervenants disponibles :');
  });
});
