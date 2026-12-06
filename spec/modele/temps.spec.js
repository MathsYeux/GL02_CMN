import {
  JOURS,
  anneeParDefaut,
  dateCreneau,
  heureVersIndex,
  indexJour,
  indexVersHeure,
  lundiSemaineIso,
  nombreSemainesIso,
  plageHoraire,
  verifierSemaine,
} from '../../src/modele/temps.js';
import { ErreurSaisie } from '../../src/modele/erreurs.js';

const date = (a, m, j) => new Date(a, m - 1, j);

describe('temps', () => {
  describe('JOURS et indexJour', () => {
    it('liste les 7 jours dans l’ordre du fichier .pla', () => {
      expect(JOURS).toEqual(['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']);
    });

    it('retrouve l’index d’un jour sans tenir compte de la casse', () => {
      expect(indexJour('lundi')).toBe(0);
      expect(indexJour(' Dimanche ')).toBe(6);
    });

    it('refuse un jour inconnu', () => {
      expect(() => indexJour('lun')).toThrowError(ErreurSaisie, /Jour inconnu/);
    });
  });

  describe('indexVersHeure', () => {
    it('convertit un index de créneau en heure', () => {
      expect(indexVersHeure(0)).toBe('00h00');
      expect(indexVersHeure(13)).toBe('06h30');
      expect(indexVersHeure(47)).toBe('23h30');
      expect(indexVersHeure(48)).toBe('24h00');
    });

    it('refuse un index hors de la journée', () => {
      expect(() => indexVersHeure(-1)).toThrowError(RangeError);
      expect(() => indexVersHeure(49)).toThrowError(RangeError);
      expect(() => indexVersHeure(1.5)).toThrowError(RangeError);
    });
  });

  describe('heureVersIndex', () => {
    it('accepte plusieurs écritures d’une heure', () => {
      expect(heureVersIndex('06:30')).toBe(13);
      expect(heureVersIndex('06h30')).toBe(13);
      expect(heureVersIndex('6h30')).toBe(13);
      expect(heureVersIndex('9h')).toBe(18);
      expect(heureVersIndex('09:00')).toBe(18);
      expect(heureVersIndex('00:00')).toBe(0);
      expect(heureVersIndex('24:00')).toBe(48);
    });

    it('refuse une heure non alignée sur une demi-heure', () => {
      expect(() => heureVersIndex('09:15')).toThrowError(ErreurSaisie, /demi-heure/);
    });

    it('refuse une heure mal écrite ou hors de la journée', () => {
      expect(() => heureVersIndex('neuf heures')).toThrowError(ErreurSaisie, /Heure invalide/);
      expect(() => heureVersIndex('24:30')).toThrowError(ErreurSaisie, /hors de la journée/);
      expect(() => heureVersIndex('25:00')).toThrowError(ErreurSaisie, /hors de la journée/);
    });

    it('est l’inverse de indexVersHeure', () => {
      for (let i = 0; i <= 48; i++) expect(heureVersIndex(indexVersHeure(i))).toBe(i);
    });
  });

  it('plageHoraire formate une plage [début, fin[', () => {
    expect(plageHoraire(18, 20)).toBe('09h00-10h00');
    expect(plageHoraire(47, 48)).toBe('23h30-24h00');
  });

  describe('semaines ISO 8601', () => {
    it('calcule le lundi d’une semaine', () => {
      expect(lundiSemaineIso(1, 2026)).toEqual(date(2025, 12, 29));
      expect(lundiSemaineIso(22, 2026)).toEqual(date(2026, 5, 25));
      expect(lundiSemaineIso(53, 2020)).toEqual(date(2020, 12, 28));
      expect(lundiSemaineIso(1, 2021)).toEqual(date(2021, 1, 4));
    });

    it('compte les semaines d’une année', () => {
      expect(nombreSemainesIso(2020)).toBe(53);
      expect(nombreSemainesIso(2025)).toBe(52);
      expect(nombreSemainesIso(2026)).toBe(53);
      expect(nombreSemainesIso(2027)).toBe(52);
    });

    it('refuse une semaine qui n’existe pas', () => {
      expect(() => lundiSemaineIso(53, 2025)).toThrowError(ErreurSaisie, /n'existe pas en 2025/);
      expect(() => verifierSemaine(0, 2026)).toThrowError(ErreurSaisie);
      expect(() => verifierSemaine(2.5, 2026)).toThrowError(ErreurSaisie);
    });

    it('donne la date et l’heure d’un créneau', () => {
      expect(dateCreneau(22, 2026, 0, 13)).toEqual(new Date(2026, 4, 25, 6, 30));
      expect(dateCreneau(22, 2026, 6, 47)).toEqual(new Date(2026, 4, 31, 23, 30));
      expect(dateCreneau(22, 2026, 6, 48)).toEqual(new Date(2026, 5, 1, 0, 0));
    });
  });

  describe('anneeParDefaut', () => {
    it('prend l’année en cours si la semaine a déjà commencé', () => {
      expect(anneeParDefaut(22, date(2026, 12, 6))).toBe(2026);
      expect(anneeParDefaut(22, date(2026, 5, 25))).toBe(2026);
    });

    it('prend l’année précédente si la semaine n’est pas encore arrivée', () => {
      expect(anneeParDefaut(22, date(2026, 5, 24))).toBe(2025);
      expect(anneeParDefaut(50, date(2026, 1, 10))).toBe(2025);
    });

    it('prend l’année précédente si la semaine 53 n’existe pas cette année', () => {
      expect(anneeParDefaut(53, date(2027, 12, 31))).toBe(2026);
    });
  });
});
