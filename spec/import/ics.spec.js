import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  aDesAgendasExternes,
  analyserPropriete,
  chargerIndisponibilites,
  deplierLignes,
  lireDateIcs,
  lireDuree,
  parserIcs,
  versHeureDeParis,
  versIndisponibilites,
} from '../../src/import/index.js';
import { genererIcs } from '../../src/export/ics.js';
import { ErreurFormat, toutesLesInterventions } from '../../src/modele/index.js';
import { chargerDossier } from '../../src/pla/index.js';
import { creerDossierTemporaire } from '../outils/fabrique.js';

const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));
const calendrier = (...lignes) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...lignes, 'END:VCALENDAR'].join('\r\n') + '\r\n';
const evenement = (...lignes) => ['BEGIN:VEVENT', ...lignes, 'END:VEVENT'];
const local = (a, m, j, h = 0, mi = 0) => new Date(a, m - 1, j, h, mi);

describe('SPF03 – lecture iCalendar', () => {
  describe('lignes et propriétés', () => {
    it('déplie les lignes repliées (espace ou tabulation), en CRLF ou LF, BOM ignoré', () => {
      expect(deplierLignes('﻿SUMMARY:Garde de\r\n  nuit\r\n\tet de jour\nEND:VEVENT\n')).toEqual(['SUMMARY:Garde de nuitet de jour', 'END:VEVENT']);
    });

    it('lit nom, paramètres et valeur, y compris un « : » entre guillemets', () => {
      expect(analyserPropriete('dtstart;TZID=Europe/Paris:20260525T090000')).toEqual({
        nom: 'DTSTART',
        parametres: { TZID: 'Europe/Paris' },
        valeur: '20260525T090000',
      });
      expect(analyserPropriete('ATTENDEE;CN="Smith: C.":mailto:c@x.fr').valeur).toBe('mailto:c@x.fr');
      expect(analyserPropriete('ligne sans deux-points')).toBeNull();
    });
  });

  describe('dates et durées', () => {
    it('convertit l’UTC en heure de Paris, en été (+2 h) comme en hiver (+1 h)', () => {
      expect(versHeureDeParis(new Date(Date.UTC(2026, 4, 25, 7, 0)))).toEqual(local(2026, 5, 25, 9, 0));
      expect(versHeureDeParis(new Date(Date.UTC(2026, 11, 7, 8, 0)))).toEqual(local(2026, 12, 7, 9, 0));
      expect(versHeureDeParis(new Date(Date.UTC(2026, 2, 29, 1, 30)))).toEqual(local(2026, 3, 29, 3, 30)); // passage à l'heure d'été
    });

    it('lit les dates locales, UTC et journées entières', () => {
      expect(lireDateIcs('20260525T091500')).toEqual({ date: local(2026, 5, 25, 9, 15), journeeEntiere: false });
      expect(lireDateIcs('20260525T0700Z')).toEqual({ date: local(2026, 5, 25, 9, 0), journeeEntiere: false });
      expect(lireDateIcs('20260530')).toEqual({ date: local(2026, 5, 30), journeeEntiere: true });
      expect(lireDateIcs('25/05/2026')).toBeNull();
    });

    it('lit les durées', () => {
      expect(lireDuree('PT1H30M')).toEqual({ jours: 0, minutes: 90 });
      expect(lireDuree('P1DT2H')).toEqual({ jours: 1, minutes: 120 });
      expect(lireDuree('P1W')).toEqual({ jours: 7, minutes: 0 });
      expect(lireDuree('PT')).toBeNull();
      expect(lireDuree('1 heure')).toBeNull();
    });
  });

  describe('parserIcs', () => {
    it('lit les événements et ignore les autres composants (VTIMEZONE…)', () => {
      const texte = calendrier(
        'BEGIN:VTIMEZONE', 'TZID:Europe/Paris', 'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'END:STANDARD', 'END:VTIMEZONE',
        ...evenement('DTSTART;TZID=Europe/Paris:20260525T081500', 'DTEND;TZID=Europe/Paris:20260525T094500', 'SUMMARY:Cabinet\\, consultations'),
        ...evenement('DTSTART:20260601T090000', 'DURATION:PT1H', 'SUMMARY:Avec durée'),
        ...evenement('DTSTART;VALUE=DATE:20260530', 'SUMMARY:Congé'),
        ...evenement('DTSTART:20260602T090000', 'SUMMARY:Ponctuel, ignoré'),
        ...evenement('DTSTART:20260603T090000', 'DTEND:20260603T090000'),
      );
      expect(parserIcs(texte)).toEqual([
        { debut: local(2026, 5, 25, 8, 15), fin: local(2026, 5, 25, 9, 45), resume: 'Cabinet, consultations' },
        { debut: local(2026, 6, 1, 9), fin: local(2026, 6, 1, 10), resume: 'Avec durée' },
        { debut: local(2026, 5, 30), fin: local(2026, 5, 31), resume: 'Congé' },
      ]);
    });

    it('refuse un fichier qui n’est pas un calendrier', () => {
      expect(() => parserIcs('# Un fichier markdown', 'notes.ics')).toThrowError(ErreurFormat, /notes\.ics.*BEGIN:VCALENDAR absent/);
    });

    it('refuse un événement sans début ou avec une fin illisible', () => {
      expect(() => parserIcs(calendrier(...evenement('SUMMARY:Sans date')))).toThrowError(ErreurFormat, /événement n° 1 : DTSTART absent/);
      expect(() => parserIcs(calendrier(...evenement('DTSTART:20260525T090000', 'DTEND:demain')))).toThrowError(ErreurFormat, /DTEND illisible/);
      expect(() => parserIcs(calendrier(...evenement('DTSTART:20260525T090000', 'DURATION:une heure')))).toThrowError(ErreurFormat, /DURATION illisible/);
    });
  });

  describe('versIndisponibilites', () => {
    const ev = (debut, fin, resume = 'X') => ({ debut, fin, resume });

    it('arrondit à la demi-heure : début vers le bas, fin vers le haut', () => {
      expect(versIndisponibilites([ev(local(2026, 5, 25, 8, 15), local(2026, 5, 25, 9, 45), 'Cabinet')], 22, 2026, 'C. Smith')).toEqual([
        { intervenant: 'C. Smith', jour: 0, debut: 16, fin: 20, libelle: 'Cabinet' },
      ]);
    });

    it('découpe un événement à cheval sur deux jours et une journée entière', () => {
      const r = versIndisponibilites([ev(local(2026, 5, 30), local(2026, 5, 31)), ev(local(2026, 5, 26, 22), local(2026, 5, 27, 8))], 22, 2026, 'C. Smith');
      expect(r.map(({ jour, debut, fin }) => [jour, debut, fin])).toEqual([[1, 44, 48], [2, 0, 16], [5, 0, 48]]);
    });

    it('ignore ce qui est hors de la semaine (y compris un événement qui finit à minuit pile le lundi)', () => {
      const r = versIndisponibilites([ev(local(2026, 5, 24, 20), local(2026, 5, 25, 0)), ev(local(2026, 6, 1, 9), local(2026, 6, 1, 10))], 22, 2026, 'C. Smith');
      expect(r).toEqual([]);
    });
  });

  it('aller-retour : exporter (E02) puis importer redonne exactement les créneaux', () => {
    const interventions = toutesLesInterventions(chargerDossier(DONNEES, 22)).filter((i) => i.intervenant === 'L. Petit');
    const ics = genererIcs(interventions, { intervenant: 'L. Petit', semaine: 22, annee: 2026 });
    const relues = versIndisponibilites(parserIcs(ics), 22, 2026, 'L. Petit');
    const cle = ({ jour, debut, fin }) => `${jour}-${debut}-${fin}`;
    expect(relues.map(cle).sort()).toEqual(interventions.map(cle).sort());
    expect(relues[0].libelle).toMatch(/^Accompagnateur - /);
  });

  describe('chargerIndisponibilites', () => {
    it('ne renvoie rien sans dossier « externes »', () => {
      const dossier = creerDossierTemporaire();
      expect(aDesAgendasExternes(dossier)).toBeFalse();
      expect(chargerIndisponibilites(dossier, 22, 2026)).toEqual([]);
    });

    it('lit chaque agenda, l’intervenant étant le nom du fichier', () => {
      const dossier = creerDossierTemporaire();
      mkdirSync(join(dossier, 'externes'));
      writeFileSync(join(dossier, 'externes', 'C. Smith.ics'), calendrier(...evenement('DTSTART:20260527T083000', 'DTEND:20260527T093000', 'SUMMARY:Cabinet')));
      writeFileSync(join(dossier, 'externes', 'notes.txt'), 'ignoré');
      expect(aDesAgendasExternes(dossier)).toBeTrue();
      expect(chargerIndisponibilites(dossier, 22, 2026)).toEqual([{ intervenant: 'C. Smith', jour: 2, debut: 17, fin: 19, libelle: 'Cabinet' }]);
    });
  });
});
