import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creerDossierTemporaire, fabriquerPla } from '../outils/fabrique.js';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const REFERENCE = readFileSync(fileURLToPath(new URL('../../data/reference/22_Dom_Jack.pla', import.meta.url)), 'utf8');
const adom = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

describe('commande conflits', () => {
  let dossier;
  beforeAll(() => {
    dossier = creerDossierTemporaire({
      '22_Dom_Jack.pla': REFERENCE,
      '22_Dom_Dupont.pla': fabriquerPla({
        beneficiaire: 'Mme Dupont',
        cellules: { 'mardi 07h30-09h00': 'Infirmière (C. Smith)', 'lundi 08h00': 'Aide ménagère' },
      }),
      '23_Dom_Jack.pla': REFERENCE,
    });
  });

  it('affiche le rapport et sort avec le code 2 s’il y a des conflits', () => {
    const { status, stdout } = adom('conflits', dossier, '--semaine', '22');
    expect(status).toBe(2);
    expect(stdout).toContain('1 conflit détecté pour la semaine 22 :');
    expect(stdout).toContain(
      'Conflit détecté : Jour : mardi / Horaire : 07h30-08h30 / Intervenant : C. Smith / Bénéficiaires : Mme Dupont et M. Jack',
    );
  });

  it('signale les cellules incomplètes sur la sortie d’erreur', () => {
    const { stderr } = adom('conflits', dossier, '--semaine', '22');
    expect(stderr).toContain('Attention : 22_Dom_Dupont.pla, ligne 19 (lundi 08h00) : intervenant manquant, cellule ignorée.');
  });

  it('produit un JSON valide sur la sortie standard avec --json', () => {
    const { status, stdout } = adom('conflits', dossier, '--semaine', '22', '--json');
    expect(status).toBe(2);
    expect(JSON.parse(stdout)).toEqual(jasmine.objectContaining({ semaine: 22, nombre: 1 }));
  });

  it('sort avec le code 0 sans conflit', () => {
    const { status, stdout } = adom('conflits', dossier, '--semaine', '23');
    expect(status).toBe(0);
    expect(stdout.trim()).toBe('Aucun conflit détecté pour la semaine 23.');
  });

  it('signale une semaine absente (semaines incompatibles, CDC SPF01)', () => {
    const { status, stderr } = adom('conflits', dossier, '--semaine', '30');
    expect(status).toBe(1);
    expect(stderr).toContain('Aucun planning pour la semaine 30');
    expect(stderr).toContain('Semaines disponibles : 22, 23.');
  });

  it('signale un fichier au format invalide (CDC SPF01)', () => {
    const invalide = creerDossierTemporaire({ '22_Dom_Faux.pla': 'M. Faux\r\nlundi' });
    const { status, stderr } = adom('conflits', invalide, '--semaine', '22');
    expect(status).toBe(1);
    expect(stderr).toContain('Format invalide (22_Dom_Faux.pla)');
  });
});
