import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lirePla } from '../../src/pla/index.js';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));
const adom = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

describe('commande modifier (sur une copie de data/test)', () => {
  let dossier;
  beforeEach(() => {
    dossier = mkdtempSync(join(tmpdir(), 'adom-modifier-'));
    for (const f of readdirSync(DONNEES).filter((n) => n.startsWith('22_'))) cpSync(join(DONNEES, f), join(dossier, f));
  });
  const modifier = (...args) => adom('modifier', dossier, ...args);

  it('écrit la modification et garde une sauvegarde .bak de l’original', () => {
    const avant = readFileSync(join(dossier, '22_Dom_Laurent.pla'), 'utf8');
    const { status, stdout } = modifier('Laurent', '--semaine', '22', '--jour', 'mardi', '--debut', '09:00', '--fin', '10:00', '--intervention', 'Technicien de surface (K. Robert)');
    expect(status).toBe(0);
    expect(stdout).toContain('Modifié : mardi 09h00-10h00 chez Mme Laurent → Technicien de surface (K. Robert)');
    expect(lirePla(join(dossier, '22_Dom_Laurent.pla')).grille[1][18]).toEqual({ profession: 'Technicien de surface', intervenant: 'K. Robert' });
    expect(readFileSync(join(dossier, '22_Dom_Laurent.pla.bak'), 'utf8')).toBe(avant);
  });

  it('refuse un conflit sans toucher aux fichiers (code 1)', () => {
    const avant = readFileSync(join(dossier, '22_Dom_Moreau.pla'), 'utf8');
    const { status, stderr } = modifier('Moreau', '--semaine', '22', '--jour', 'lundi', '--debut', '09:00', '--fin', '10:00', '--intervention', 'Infirmière (C. Smith)');
    expect(status).toBe(1);
    expect(stderr).toContain('Modification refusée : elle créerait un conflit.');
    expect(stderr).toContain('Bénéficiaires : M. Moreau, M. Dupont et Mme Martin');
    expect(readFileSync(join(dossier, '22_Dom_Moreau.pla'), 'utf8')).toBe(avant);
    expect(existsSync(join(dossier, '22_Dom_Moreau.pla.bak'))).toBeFalse();
  });

  it('applique avec --forcer, en avertissant, et la commande conflits le voit', () => {
    const { status, stderr } = modifier('Moreau', '--semaine', '22', '--jour', 'lundi', '--debut', '09:00', '--fin', '10:00', '--intervention', 'Infirmière (C. Smith)', '--forcer');
    expect(status).toBe(0);
    expect(stderr).toContain('Attention (appliqué avec --forcer)');
    expect(adom('conflits', dossier, '--semaine', '22').stdout).toContain('Bénéficiaires : M. Dupont, Mme Martin et M. Moreau');
  });

  it('libère des créneaux en tant qu’intervenant, seulement les siens', () => {
    expect(modifier('Dupont', '--semaine', '22', '--jour', 'mercredi', '--debut', '08:00', '--fin', '09:00', '--vider', '--en-tant-que', 'c. smith').status).toBe(0);
    expect(lirePla(join(dossier, '22_Dom_Dupont.pla')).grille[2][16]).toBeNull();
    const refus = modifier('Dupont', '--semaine', '22', '--jour', 'lundi', '--debut', '10:00', '--fin', '10:30', '--vider', '--en-tant-que', 'C. Smith');
    expect(refus.status).toBe(1);
    expect(refus.stderr).toContain('occupé par une autre intervention (Aide ménagère)');
  });

  it('ne réécrit pas le fichier s’il n’y a rien à changer', () => {
    const { status, stdout } = modifier('Moreau', '--semaine', '22', '--jour', 'dimanche', '--debut', '09:00', '--fin', '10:00', '--vider');
    expect(status).toBe(0);
    expect(stdout).toContain('Aucun changement');
    expect(existsSync(join(dossier, '22_Dom_Moreau.pla.bak'))).toBeFalse();
  });

  it('valide la saisie avant de lire les fichiers', () => {
    expect(modifier('Dupont', '--semaine', '22', '--jour', 'lun', '--debut', '09:00', '--fin', '10:00', '--vider').stderr).toContain('Jour inconnu');
    expect(modifier('Dupont', '--semaine', '22', '--jour', 'lundi', '--debut', '09:00', '--fin', '10:00').stderr).toContain('soit --intervention');
  });
});
