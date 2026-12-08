import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));
const adom = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });

// Agenda Google de C. Smith : mercredi 27/05/2026 08h30-09h30 (UTC+2) et vendredi 14h-16h (TZID)
const AGENDA = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Google Inc//Google Calendar//EN',
  'BEGIN:VEVENT', 'DTSTART:20260527T063000Z', 'DTEND:20260527T073000Z', 'SUMMARY:Cabinet libéral', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTSTART;TZID=Europe/Paris:20260529T140000', 'DTEND;TZID=Europe/Paris:20260529T160000', 'SUMMARY:Formation', 'END:VEVENT',
  'END:VCALENDAR', '',
].join('\r\n');

describe('commande importer (sur une copie de data/test)', () => {
  let racine;
  let dossier;
  let agenda;
  beforeEach(() => {
    racine = mkdtempSync(join(tmpdir(), 'adom-import-'));
    dossier = join(racine, 'plannings');
    cpSync(DONNEES, dossier, { recursive: true, filter: (src) => !src.includes('23_') && !src.includes('invalides') });
    agenda = join(racine, 'agenda.ics');
    writeFileSync(agenda, AGENDA);
  });
  const importer = (...args) => adom('importer', ...args);

  describe('agenda .ics', () => {
    it('range l’agenda dans externes/, liste les indisponibilités de la semaine et les conflits', () => {
      const { status, stdout } = importer(agenda, dossier, '--intervenant', 'C. Smith', '--semaine', '22', '--annee', '2026');
      expect(status).toBe(0);
      expect(existsSync(join(dossier, 'externes', 'C. Smith.ics'))).toBeTrue();
      expect(stdout).toContain('Agenda de C. Smith importé');
      expect(stdout).toContain('mercredi  08h30-09h30  Cabinet libéral');
      expect(stdout).toContain('vendredi  14h00-16h00  Formation');
      expect(stdout).toContain('Type : intervention pendant une indisponibilité externe (Cabinet libéral)');
    });

    it('est pris en compte par conflits, planning-intervenant et modifier', () => {
      importer(agenda, dossier, '--intervenant', 'C. Smith');
      const conflits = adom('conflits', dossier, '--semaine', '22', '--annee', '2026');
      expect(conflits.status).toBe(2);
      expect(conflits.stdout).toContain('4 conflits détectés');
      expect(adom('planning-intervenant', dossier, 'C. Smith', '--semaine', '22', '--annee', '2026', '--liste').stdout).toContain(
        '08h30-09h00  CONFLIT : M. Dupont / Indisponible (Cabinet libéral)',
      );
      const modif = adom('modifier', dossier, 'Laurent', '--semaine', '22', '--annee', '2026', '--jour', 'vendredi', '--debut', '14:00', '--fin', '15:00', '--intervention', 'Infirmière (C. Smith)');
      expect(modif.status).toBe(1);
      expect(modif.stderr).toContain('indisponibilité externe (Formation)');
    });

    it('refuse de remplacer un agenda déjà importé sans --ecraser', () => {
      importer(agenda, dossier, '--intervenant', 'C. Smith');
      const refus = importer(agenda, dossier, '--intervenant', 'C. Smith');
      expect(refus.status).toBe(1);
      expect(refus.stderr).toContain('existe déjà : ajoutez --ecraser');
      expect(importer(agenda, dossier, '--intervenant', 'C. Smith', '--ecraser').status).toBe(0);
    });

    it('exige un intervenant valide et un vrai calendrier', () => {
      expect(importer(agenda, dossier).stderr).toContain('--intervenant est obligatoire');
      expect(importer(agenda, dossier, '--intervenant', 'Smith').stderr).toContain("Nom d'intervenant invalide");
      const faux = join(racine, 'faux.ics');
      writeFileSync(faux, 'pas un agenda');
      const r = importer(faux, dossier, '--intervenant', 'C. Smith');
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('BEGIN:VCALENDAR absent');
      expect(existsSync(join(dossier, 'externes', 'C. Smith.ics'))).toBeFalse();
    });

    it('prévient si aucun événement ne tombe dans la semaine demandée', () => {
      const { status, stderr } = importer(agenda, dossier, '--intervenant', 'C. Smith', '--semaine', '30', '--annee', '2026');
      expect(status).toBe(0);
      expect(stderr).toContain('aucun événement de cet agenda ne tombe dans la semaine 30 de 2026');
    });
  });

  describe('planning .pla', () => {
    it('copie un planning valide et indique les conflits de sa semaine', () => {
      const { status, stdout } = importer(join(DONNEES, '23_Dom_Dupont.pla'), dossier, '--semaine', '23');
      expect(status).toBe(0);
      expect(stdout).toContain('Planning importé');
      expect(stdout).toContain('Aucun conflit pour la semaine 23');
      expect(readdirSync(dossier)).toContain('23_Dom_Dupont.pla');
    });

    it('refuse des semaines incompatibles (CDC SPF01) et un fichier existant sans --ecraser', () => {
      const incompatible = importer(join(DONNEES, '23_Dom_Dupont.pla'), dossier, '--semaine', '22');
      expect(incompatible.status).toBe(1);
      expect(incompatible.stderr).toContain('Semaines incompatibles : 23_Dom_Dupont.pla concerne la semaine 23, la semaine 22 était attendue.');
      expect(importer(join(DONNEES, '22_Dom_Dupont.pla'), dossier).stderr).toContain('existe déjà');
    });

    it('refuse un .pla invalide sans rien copier', () => {
      const r = importer(join(DONNEES, 'invalides', '22_Dom_Court.pla'), dossier);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('Format invalide (22_Dom_Court.pla)');
      expect(readdirSync(dossier)).not.toContain('22_Dom_Court.pla');
    });
  });

  it('signale un fichier ou un dossier introuvable et un format non pris en charge', () => {
    expect(importer(join(racine, 'absent.ics'), dossier).stderr).toContain('Fichier introuvable');
    expect(importer(agenda, join(racine, 'absent')).stderr).toContain('Dossier des plannings introuvable');
    expect(importer(join(DONNEES, 'README.md'), dossier).stderr).toContain('Format non pris en charge : « .md »');
  });
});
