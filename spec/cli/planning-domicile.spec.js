import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const REFERENCE = fileURLToPath(new URL('../../data/reference', import.meta.url));
const adom = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

describe('commande planning-domicile', () => {
  it('affiche le planning du domicile demandé', () => {
    const { status, stdout } = adom('planning-domicile', REFERENCE, 'jack', '--semaine', '22');
    expect(status).toBe(0);
    expect(stdout).toContain('Planning semaine 22 — M. Jack');
    expect(stdout).toMatch(/07h00 \| · +\| C\. Smith/);
  });

  it('transmet --intervenant et --complet', () => {
    const { stdout } = adom('planning-domicile', REFERENCE, 'Jack', '--semaine', '22', '--complet', '--intervenant', 'M. Picard');
    expect(stdout.trim().split('\n').length).toBe(50);
    expect(stdout).toMatch(/20h00 \| .* \| M\. Picard /); // ses créneaux en clair (la profession peut être coupée)
    expect(stdout).toContain('occupé (In'); // les autres : seulement la profession
  });

  it('signale un bénéficiaire inconnu (code 1)', () => {
    const { status, stderr } = adom('planning-domicile', REFERENCE, 'Durand', '--semaine', '22');
    expect(status).toBe(1);
    expect(stderr).toContain('Bénéficiaire « Durand » introuvable. Bénéficiaires disponibles : M. Jack.');
  });
});
