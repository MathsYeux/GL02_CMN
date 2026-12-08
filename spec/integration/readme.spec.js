/**
 * Les exemples du README sont exacts (ticket L10) : chaque commande « $ adom … » des
 * blocs ```console est rejouée dans l'ordre, sur une copie neuve de data/test nommée
 * « essai », et chaque ligne de sortie affichée doit apparaître dans la sortie réelle
 * (« … » indique des lignes omises). Si ce test échoue, mettre à jour le README.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('../..', import.meta.url));
const CLI = join(RACINE, 'bin', 'cli.js');

/** Découpe une ligne de commande en arguments, en respectant les guillemets. */
const decouper = (ligne) => [...ligne.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]);

/** Exemples du README : [{ args, attendues }] dans l'ordre du document. */
function exemplesDuReadme() {
  const readme = readFileSync(join(RACINE, 'README.md'), 'utf8');
  const exemples = [];
  for (const [, bloc] of readme.matchAll(/```console\n([\s\S]*?)```/g)) {
    for (const ligne of bloc.split('\n').map((l) => l.trim())) {
      if (ligne.startsWith('$ adom ')) exemples.push({ args: decouper(ligne.slice('$ adom '.length)), attendues: [] });
      else if (ligne && ligne !== '…' && exemples.length > 0) exemples.at(-1).attendues.push(ligne);
    }
  }
  return exemples;
}

describe('README : les exemples donnent les sorties affichées', () => {
  const exemples = exemplesDuReadme();
  const resultats = [];
  let travail;

  beforeAll(() => {
    travail = mkdtempSync(join(tmpdir(), 'adom-readme-'));
    cpSync(join(RACINE, 'data'), join(travail, 'data'), { recursive: true });
    cpSync(join(RACINE, 'data', 'test'), join(travail, 'essai'), { recursive: true });
    for (const { args } of exemples) {
      const r = spawnSync(process.execPath, [CLI, ...args], { cwd: travail, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
      resultats.push((r.stdout + r.stderr).split('\n').map((l) => l.trim()));
    }
  });

  afterAll(() => rmSync(travail, { recursive: true, force: true }));

  it('contient des exemples pour chacune des 8 commandes', () => {
    const commandes = new Set(exemples.map((e) => e.args[0]));
    for (const c of ['conflits', 'planning-domicile', 'planning-intervenant', 'importer', 'modifier', 'exporter', 'stats-jour', 'stats-semaine']) {
      expect(commandes.has(c)).withContext(c).toBeTrue();
    }
  });

  it('affiche exactement les lignes montrées dans le README', () => {
    exemples.forEach(({ args, attendues }, i) => {
      for (const ligne of attendues) expect(resultats[i]).withContext(`adom ${args.join(' ')}`).toContain(ligne);
    });
  });
});
