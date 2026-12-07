/**
 * Oracle du jeu de données de test (data/test/README.md, ticket E01).
 * Si ce test échoue après une modification de data/test, mettre à jour le README
 * et ce test ensemble.
 */
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { analyserNomFichier, chargerDossier, lirePla } from '../../src/pla/index.js';
import { ErreurFormat, regrouperInterventions, toutesLesInterventions } from '../../src/modele/index.js';
import { detecterConflits } from '../../src/conflits/index.js';

const DOSSIER = fileURLToPath(new URL('../../data/test', import.meta.url));
const INVALIDES = join(DOSSIER, 'invalides');

/** Compte les éléments d'une liste par clé. */
const compter = (elements, cle) => elements.reduce((acc, e) => ({ ...acc, [cle(e)]: (acc[cle(e)] ?? 0) + 1 }), {});

describe('jeu de données de test (oracle data/test/README.md)', () => {
  describe('semaine 22', () => {
    let plannings;
    beforeAll(() => {
      plannings = chargerDossier(DOSSIER, 22);
    });

    it('contient 5 domiciles valides, sans anomalie', () => {
      expect(plannings.map((p) => p.fichier)).toEqual([
        '22_Dom_Bernard.pla',
        '22_Dom_Dupont.pla',
        '22_Dom_Laurent.pla',
        '22_Dom_Martin.pla',
        '22_Dom_Moreau.pla',
      ]);
      for (const p of plannings) expect(p.anomalies).withContext(p.fichier).toEqual([]);
    });

    it('compte 35 interventions, réparties par domicile comme dans le README', () => {
      const interventions = toutesLesInterventions(plannings);
      expect(interventions.length).toBe(35);
      expect(compter(interventions, (i) => i.fichier)).toEqual({
        '22_Dom_Dupont.pla': 8,
        '22_Dom_Martin.pla': 7,
        '22_Dom_Bernard.pla': 7,
        '22_Dom_Laurent.pla': 7,
        '22_Dom_Moreau.pla': 6,
      });
    });

    it('compte les interventions par intervenant comme dans le README', () => {
      expect(compter(toutesLesInterventions(plannings), (i) => i.intervenant)).toEqual({
        'C. Smith': 4,
        'M. Leroy': 4,
        'P. Moreau': 4,
        'S. David': 5,
        'L. Petit': 6,
        'M. Picard': 4,
        'K. Robert': 4,
        'J. Didier': 4,
      });
    });

    it('a le nombre d’intervenants différents par jour du README', () => {
      const parJour = (fichier) => {
        const planning = plannings.find((p) => p.fichier === fichier);
        return planning.grille.map((jour) => new Set(jour.filter(Boolean).map((c) => c.intervenant)).size);
      };
      expect(parJour('22_Dom_Dupont.pla')).toEqual([2, 1, 1, 1, 1, 1, 1]);
      expect(parJour('22_Dom_Martin.pla')).toEqual([1, 1, 1, 1, 1, 1, 1]);
      expect(parJour('22_Dom_Bernard.pla')).toEqual([1, 1, 1, 1, 1, 1, 1]);
      expect(parJour('22_Dom_Laurent.pla')).toEqual([1, 1, 1, 1, 1, 1, 1]);
      expect(parJour('22_Dom_Moreau.pla')).toEqual([1, 1, 1, 1, 1, 1, 0]);
    });

    it('contient exactement les 3 conflits du README (SPF01, ticket L05)', () => {
      const conflits = detecterConflits(plannings).map(({ type, jour, debut, fin, intervenant, fichiers }) => ({
        type,
        jour,
        debut,
        fin,
        intervenant,
        fichiers: [...fichiers].sort(),
      }));
      expect(conflits).toEqual([
        { type: 'chevauchement', jour: 0, debut: 18, fin: 20, intervenant: 'C. Smith', fichiers: ['22_Dom_Dupont.pla', '22_Dom_Martin.pla'] },
        { type: 'chevauchement', jour: 2, debut: 21, fin: 22, intervenant: 'S. David', fichiers: ['22_Dom_Bernard.pla', '22_Dom_Martin.pla'] },
        { type: 'chevauchement', jour: 4, debut: 28, fin: 29, intervenant: 'L. Petit', fichiers: ['22_Dom_Bernard.pla', '22_Dom_Moreau.pla'] },
      ]);
    });

    it('n’a aucun conflit chez Mme Laurent', () => {
      expect(detecterConflits(plannings).filter((c) => c.fichiers.includes('22_Dom_Laurent.pla'))).toEqual([]);
    });
  });

  describe('semaine 23', () => {
    it('contient 2 domiciles, 4 interventions et aucun conflit', () => {
      const plannings = chargerDossier(DOSSIER, 23);
      expect(plannings.map((p) => p.fichier)).toEqual(['23_Dom_Dupont.pla', '23_Dom_Martin.pla']);
      expect(plannings.map((p) => regrouperInterventions(p).length)).toEqual([2, 2]);
      expect(detecterConflits(plannings)).toEqual([]);
    });
  });

  describe('fichiers invalides', () => {
    it('22_Dom_Court.pla : 47 créneaux au lieu de 48', () => {
      expect(() => lirePla(join(INVALIDES, '22_Dom_Court.pla'))).toThrowError(ErreurFormat, /49 lignes au lieu de 50/);
    });

    it('22_Dom_Cellules.pla : 6 cellules à la ligne 20 (08h30)', () => {
      expect(() => lirePla(join(INVALIDES, '22_Dom_Cellules.pla'))).toThrowError(ErreurFormat, /ligne 20\) : 6 cellule\(s\) au lieu de 7/);
    });

    it('22_Dom_Incomplet.pla : se lit, avec une anomalie (intervenant manquant le lundi à 09h00)', () => {
      const planning = lirePla(join(INVALIDES, '22_Dom_Incomplet.pla'));
      expect(planning.anomalies).toEqual([{ jour: 0, creneau: 18, ligne: 21, message: 'intervenant manquant' }]);
    });

    it('Dom_SansSemaine.pla : nom de fichier sans numéro de semaine', () => {
      expect(() => analyserNomFichier('Dom_SansSemaine.pla')).toThrowError(ErreurFormat, /<semaine>_Dom_<nom>\.pla/);
      expect(() => lirePla(join(INVALIDES, 'Dom_SansSemaine.pla'))).toThrowError(ErreurFormat, /Dom_SansSemaine\.pla/);
    });
  });
});
