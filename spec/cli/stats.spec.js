import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));
const adom = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

describe('commandes stats-jour et stats-semaine', () => {
  let avecAnomalie;
  beforeAll(() => {
    // Mme Martin (complet) et le fichier incomplet de M. Dupont dans la même semaine
    avecAnomalie = mkdtempSync(join(tmpdir(), 'adom-stats-'));
    copyFileSync(join(DONNEES, '22_Dom_Martin.pla'), join(avecAnomalie, '22_Dom_Martin.pla'));
    copyFileSync(join(DONNEES, 'invalides', '22_Dom_Incomplet.pla'), join(avecAnomalie, '22_Dom_Incomplet.pla'));
  });

  it('stats-jour affiche les 7 jours du bénéficiaire', () => {
    const { status, stdout } = adom('stats-jour', DONNEES, 'dupont', '--semaine', '22');
    expect(status).toBe(0);
    const lignes = stdout.trim().split('\n');
    expect(lignes[0]).toBe('Intervenants par jour — M. Dupont — semaine 22');
    expect(lignes[1]).toBe('lundi      2  C. Smith, M. Leroy');
    expect(lignes.length).toBe(8);
  });

  it('stats-jour ne tient pas compte des anomalies des autres domiciles', () => {
    const { status, stdout } = adom('stats-jour', avecAnomalie, 'Martin', '--semaine', '22');
    expect(status).toBe(0);
    expect(stdout).toContain('Mme Martin');
  });

  it('stats-jour signale les données manquantes du domicile demandé (code 1)', () => {
    const { status, stderr } = adom('stats-jour', avecAnomalie, 'Dupont', '--semaine', '22');
    expect(status).toBe(1);
    expect(stderr).toContain('Données manquantes dans le fichier, veuillez le vérifier et le compléter. (22_Dom_Incomplet.pla, ligne 21)');
  });

  it('stats-semaine compte au total par défaut, ou par intervenant', () => {
    expect(adom('stats-semaine', DONNEES, '--semaine', '22').stdout).toContain('Total                  35');
    const { status, stdout } = adom('stats-semaine', DONNEES, '--semaine', '22', '--par', 'intervenant');
    expect(status).toBe(0);
    expect(stdout.trim().split('\n')[1]).toBe('L. Petit               6');
  });

  it('stats-semaine vérifie tous les domiciles de la semaine', () => {
    const { status, stderr } = adom('stats-semaine', avecAnomalie, '--semaine', '22');
    expect(status).toBe(1);
    expect(stderr).toContain('Données manquantes dans le fichier');
  });

  it('stats-jour --graphique enregistre un SVG (E04)', () => {
    const chemin = join(avecAnomalie, 'graphiques', 'martin.svg');
    const { status, stdout } = adom('stats-jour', avecAnomalie, 'Martin', '--semaine', '22', '--graphique', chemin);
    expect(status).toBe(0);
    expect(stdout).toContain(`Graphique enregistré dans ${chemin}`);
    expect(readFileSync(chemin, 'utf8')).toContain('Intervenants par jour — Mme Martin — semaine 22');
  });

  it('stats-semaine --graphique enregistre un SVG (E04)', () => {
    const chemin = join(avecAnomalie, 'semaine.svg');
    const { status, stderr } = adom('stats-semaine', DONNEES, '--semaine', '22', '--par', 'domicile', '--graphique', chemin);
    expect(status).toBe(0);
    expect(stderr).toBe('');
    expect(readFileSync(chemin, 'utf8')).toContain('Interventions par domicile — semaine 22');
  });

  it('refuse un graphique qui n’est pas un .svg, avant tout calcul', () => {
    const { status, stdout, stderr } = adom('stats-semaine', DONNEES, '--semaine', '22', '--graphique', join(avecAnomalie, 'g.png'));
    expect(status).toBe(1);
    expect(stdout).toBe('');
    expect(stderr).toContain('Le graphique doit être un fichier .svg');
  });
});
