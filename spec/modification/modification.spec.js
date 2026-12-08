import {
  analyserIntervention,
  construireDemande,
  modifierCreneaux,
  preparerModification,
  resumerModification,
  verifierDroits,
} from '../../src/modification/index.js';
import { ErreurConflit, ErreurSaisie } from '../../src/modele/index.js';
import { parserPla } from '../../src/pla/index.js';
import { fabriquerPla } from '../outils/fabrique.js';

const domicile = (nom, cellules = {}) => parserPla(fabriquerPla({ beneficiaire: `M. ${nom}`, cellules }), `22_Dom_${nom}.pla`);
const SMITH = { profession: 'Infirmière', intervenant: 'C. Smith' };

describe('M03 – modification de créneaux', () => {
  describe('analyserIntervention', () => {
    it('lit une intervention complète', () => {
      expect(analyserIntervention(' Infirmière (C. Smith) ')).toEqual(SMITH);
    });

    it('refuse une intervention incomplète, vide ou mal écrite', () => {
      for (const texte of ['Infirmière', '(C. Smith)', 'vide', '', 'Infirmière (Smith)', 'A (B. C) en plus']) {
        expect(() => analyserIntervention(texte)).withContext(texte).toThrowError(ErreurSaisie, /Intervention invalide/);
      }
    });
  });

  describe('construireDemande', () => {
    it('convertit les heures en créneaux (fin exclue)', () => {
      expect(construireDemande({ jour: 0, debut: '09:00', fin: '10h30', intervention: 'Infirmière (C. Smith)' })).toEqual({
        jour: 0,
        debut: 18,
        fin: 21,
        intervention: SMITH,
      });
      expect(construireDemande({ jour: 6, debut: '23:30', fin: '24:00', vider: true })).toEqual({ jour: 6, debut: 47, fin: 48, intervention: null });
    });

    it('exige exactement une option parmi --intervention et --vider', () => {
      expect(() => construireDemande({ jour: 0, debut: '09:00', fin: '10:00' })).toThrowError(ErreurSaisie, /soit --intervention/);
      expect(() => construireDemande({ jour: 0, debut: '09:00', fin: '10:00', vider: true, intervention: 'A (B. C)' })).toThrowError(ErreurSaisie);
    });

    it('refuse un début après la fin ou une heure non alignée', () => {
      expect(() => construireDemande({ jour: 0, debut: '10:00', fin: '10:00', vider: true })).toThrowError(ErreurSaisie, /précéder/);
      expect(() => construireDemande({ jour: 0, debut: '09:15', fin: '10:00', vider: true })).toThrowError(ErreurSaisie, /demi-heure/);
    });
  });

  describe('modifierCreneaux', () => {
    it('place une intervention sur une copie, sans modifier l’original', () => {
      const original = domicile('Jack');
      const nouveau = modifierCreneaux(original, { jour: 1, debut: 18, fin: 20, intervention: SMITH });
      expect(nouveau.grille[1].slice(17, 21)).toEqual([null, SMITH, SMITH, null]);
      expect(original.grille[1][18]).toBeNull();
      expect(nouveau.grille[1][18]).not.toBe(nouveau.grille[1][19]);
    });

    it('libère des créneaux et retire les anomalies remplacées', () => {
      const original = domicile('Jack', { 'lundi 09h00-10h00': 'Infirmière', 'mardi 09h00': 'Infirmière' });
      const nouveau = modifierCreneaux(original, { jour: 0, debut: 18, fin: 20, intervention: null });
      expect(nouveau.grille[0][18]).toBeNull();
      expect(nouveau.anomalies.map((a) => a.jour)).toEqual([1]);
      expect(original.anomalies.length).toBe(3);
    });
  });

  describe('verifierDroits (--en-tant-que)', () => {
    const planning = domicile('Jack', { 'lundi 09h00': 'Infirmière (C. Smith)', 'lundi 10h00': 'Aide ménagère (M. Leroy)' });

    it('autorise ses créneaux et les créneaux libres', () => {
      expect(() => verifierDroits(planning, { jour: 0, debut: 17, fin: 19, intervention: SMITH }, 'c. smith')).not.toThrow();
      expect(() => verifierDroits(planning, { jour: 0, debut: 18, fin: 19, intervention: null }, 'C. Smith')).not.toThrow();
    });

    it('refuse un créneau occupé par un autre, sans révéler son nom', () => {
      expect(() => verifierDroits(planning, { jour: 0, debut: 18, fin: 21, intervention: null }, 'C. Smith')).toThrowError(
        ErreurSaisie,
        'Le créneau lundi 10h00 est occupé par une autre intervention (Aide ménagère) : modification refusée en tant que C. Smith.',
      );
    });

    it('refuse de placer l’intervention d’un autre', () => {
      expect(() => verifierDroits(planning, { jour: 2, debut: 0, fin: 1, intervention: { profession: 'Aide', intervenant: 'M. Leroy' } }, 'C. Smith'))
        .toThrowError(ErreurSaisie, /que vos propres interventions/);
    });
  });

  describe('preparerModification', () => {
    let plannings;
    beforeEach(() => {
      plannings = [
        domicile('Jack', { 'lundi 09h00-10h00': 'Infirmière (C. Smith)' }),
        domicile('Dupont', { 'lundi 11h00': 'Aide ménagère (M. Leroy)' }),
      ];
    });

    it('renvoie le nouveau planning quand il n’y a pas de conflit', () => {
      const r = preparerModification(plannings, plannings[1], { jour: 0, debut: 20, fin: 22, intervention: SMITH });
      expect(r.change).toBeTrue();
      expect(r.conflits).toEqual([]);
      expect(r.planning.grille[0][21]).toEqual(SMITH);
    });

    it('refuse une modification qui crée un conflit, avec le rapport', () => {
      let erreur;
      try {
        preparerModification(plannings, plannings[1], { jour: 0, debut: 19, fin: 21, intervention: SMITH });
      } catch (e) {
        erreur = e;
      }
      expect(erreur).toEqual(jasmine.any(ErreurConflit));
      expect(erreur.conflits.map(({ debut, fin }) => [debut, fin])).toEqual([[19, 20]]);
      expect(erreur.message).toContain('Modification refusée : elle créerait un conflit.');
      expect(erreur.message).toContain('Conflit détecté : Jour : lundi / Horaire : 09h30-10h00 / Intervenant : C. Smith');
      expect(erreur.message).toContain('--forcer');
    });

    it('applique malgré le conflit avec forcer, et renvoie les conflits', () => {
      const r = preparerModification(plannings, plannings[1], { jour: 0, debut: 19, fin: 21, intervention: SMITH }, { forcer: true });
      expect(r.change).toBeTrue();
      expect(r.conflits.length).toBe(1);
    });

    it('tient compte des indisponibilités externes', () => {
      const indispos = [{ intervenant: 'C. Smith', jour: 3, debut: 0, fin: 48, libelle: 'Cabinet' }];
      expect(() => preparerModification(plannings, plannings[1], { jour: 3, debut: 18, fin: 19, intervention: SMITH }, { indisponibilites: indispos }))
        .toThrowError(ErreurConflit, /indisponibilité externe \(Cabinet\)/);
    });

    it('vérifie les droits avant les conflits, et signale l’absence de changement', () => {
      expect(() => preparerModification(plannings, plannings[1], { jour: 0, debut: 22, fin: 23, intervention: null }, { enTantQue: 'C. Smith' }))
        .toThrowError(ErreurSaisie, /occupé par une autre intervention/);
      expect(preparerModification(plannings, plannings[0], { jour: 0, debut: 18, fin: 20, intervention: SMITH }).change).toBeFalse();
    });
  });

  it('resumerModification', () => {
    const p = domicile('Jack');
    expect(resumerModification(p, { jour: 0, debut: 18, fin: 20, intervention: SMITH })).toBe('Modifié : lundi 09h00-10h00 chez M. Jack → Infirmière (C. Smith)');
    expect(resumerModification(p, { jour: 6, debut: 47, fin: 48, intervention: null })).toBe('Modifié : dimanche 23h30-24h00 chez M. Jack → créneaux libérés');
  });
});
