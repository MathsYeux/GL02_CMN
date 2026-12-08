import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nomFichierParDefaut } from '../../src/cli/commandes/exporter.js';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));
const adom = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

describe('commande exporter', () => {
  let sortie;
  beforeEach(() => {
    sortie = join(mkdtempSync(join(tmpdir(), 'adom-export-')), 'smith.ics');
  });

  it('exporte toutes les interventions de l’intervenant, tous domiciles confondus, dans l’ordre', () => {
    const { status, stdout } = adom('exporter', DONNEES, 'C. Smith', '--semaine', '22', '--annee', '2026', '-o', sortie);
    expect(status).toBe(0);
    expect(stdout).toContain(`4 interventions exportées dans ${sortie} (semaine 22 de 2026)`);
    const debuts = readFileSync(sortie, 'utf8').match(/^DTSTART:(\d+T\d+)/gm);
    expect(debuts).toEqual(['DTSTART:20260525T090000', 'DTSTART:20260525T090000', 'DTSTART:20260527T080000', 'DTSTART:20260530T083000']);
  });

  it('accepte le nom sans tenir compte de la casse', () => {
    const { status } = adom('exporter', DONNEES, 'c. smith', '--semaine', '22', '--annee', '2026', '-o', sortie);
    expect(status).toBe(0);
    expect(readFileSync(sortie, 'utf8')).toContain('X-WR-CALNAME:Planning de C. Smith - semaine 22');
  });

  it('exporte quand même en iCalendar pour une plateforme inconnue, avec un message', () => {
    const { status, stdout } = adom('exporter', DONNEES, 'L. Petit', '--semaine', '22', '--annee', '2026', '--plateforme', 'outlook', '-o', sortie);
    expect(status).toBe(0);
    expect(stdout).toContain('La plateforme "outlook" n\'est pas prise en charge spécifiquement : export au format iCalendar générique');
    expect(readFileSync(sortie, 'utf8').match(/^BEGIN:VEVENT$/gm).length).toBe(6);
  });

  it('n’affiche pas de message pour une plateforme connue', () => {
    const { stdout } = adom('exporter', DONNEES, 'L. Petit', '--semaine', '22', '--annee', '2026', '--plateforme', 'Google', '-o', sortie);
    expect(stdout).not.toContain('plateforme');
  });

  it('produit le même fichier pour google, thunderbird, zimbra et une plateforme inconnue (hors date de génération)', () => {
    const contenu = (plateforme) => {
      const fichier = `${sortie}.${plateforme}.ics`;
      adom('exporter', DONNEES, 'L. Petit', '--semaine', '22', '--annee', '2026', '--plateforme', plateforme, '-o', fichier);
      return readFileSync(fichier, 'utf8').replace(/^DTSTAMP:.*$/gm, '');
    };
    const reference = contenu('google');
    for (const plateforme of ['thunderbird', 'zimbra', 'outlook']) expect(contenu(plateforme)).withContext(plateforme).toBe(reference);
  });

  it('signale un intervenant inconnu avec la liste des intervenants (code 1)', () => {
    const { status, stderr } = adom('exporter', DONNEES, 'X. Inconnu', '--semaine', '22', '--annee', '2026', '-o', sortie);
    expect(status).toBe(1);
    expect(stderr).toContain('Intervenant « X. Inconnu » introuvable. Intervenants disponibles : C. Smith,');
  });

  it('refuse une semaine qui n’existe pas cette année-là', () => {
    const { status, stderr } = adom('exporter', DONNEES, 'C. Smith', '--semaine', '53', '--annee', '2025', '-o', sortie);
    expect(status).toBe(1);
    expect(stderr).toContain("La semaine 53 n'existe pas en 2025");
  });

  it('nomFichierParDefaut construit sorties/S<semaine>_<nom>.ics sans accents', () => {
    expect(nomFichierParDefaut(22, 'C. Smith')).toBe(join('sorties', 'S22_C_Smith.ics'));
    expect(nomFichierParDefaut(5, 'É. Lefèvre')).toBe(join('sorties', 'S05_E_Lefevre.ics'));
  });
});
