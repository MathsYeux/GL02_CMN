import {
  comparerTextes,
  libelleBeneficiaire,
  listerIntervenants,
  normaliserTexte,
  regrouperInterventions,
  toutesLesInterventions,
  trouverDomicile,
  trouverIntervenant,
} from '../../src/modele/planning.js';
import { ErreurIntrouvable } from '../../src/modele/erreurs.js';
import { parserPla } from '../../src/pla/parseur.js';
import { fabriquerPla } from '../outils/fabrique.js';

const planning = (nomFichier, options) => parserPla(fabriquerPla(options), nomFichier);

describe('planning', () => {
  describe('regrouperInterventions', () => {
    it('regroupe les créneaux consécutifs d’un même intervenant', () => {
      const p = planning('22_Dom_Jack.pla', { cellules: { 'mardi 07h00-08h30': 'Infirmière (C. Smith)' } });
      expect(regrouperInterventions(p)).toEqual([
        {
          jour: 1,
          debut: 14,
          fin: 17,
          profession: 'Infirmière',
          intervenant: 'C. Smith',
          beneficiaire: 'M. Jack',
          adresse: '12, rue des Lilas, 10000 Tiloint',
          fichier: '22_Dom_Jack.pla',
        },
      ]);
    });

    it('coupe entre deux intervenants qui se suivent', () => {
      const p = planning('22_Dom_Jack.pla', {
        cellules: { 'lundi 09h00-10h00': 'Infirmière (C. Smith)', 'lundi 10h00-11h00': 'Infirmier (M. Picard)' },
      });
      expect(regrouperInterventions(p).map(({ debut, fin, intervenant }) => ({ debut, fin, intervenant }))).toEqual([
        { debut: 18, fin: 20, intervenant: 'C. Smith' },
        { debut: 20, fin: 22, intervenant: 'M. Picard' },
      ]);
    });

    it('coupe entre deux passages séparés d’un créneau libre', () => {
      const p = planning('22_Dom_Jack.pla', {
        cellules: { 'lundi 09h00': 'Infirmière (C. Smith)', 'lundi 10h00': 'Infirmière (C. Smith)' },
      });
      expect(regrouperInterventions(p).length).toBe(2);
    });

    it('coupe quand la profession change pour un même intervenant', () => {
      const p = planning('22_Dom_Jack.pla', {
        cellules: { 'lundi 09h00': 'Infirmière (C. Smith)', 'lundi 09h30': 'Aide ménagère (C. Smith)' },
      });
      expect(regrouperInterventions(p).length).toBe(2);
    });

    it('ne prolonge pas une intervention d’un jour sur le suivant', () => {
      const p = planning('22_Dom_Jack.pla', {
        cellules: { 'lundi 23h30': 'Infirmière (C. Smith)', 'mardi 00h00': 'Infirmière (C. Smith)' },
      });
      expect(regrouperInterventions(p).map(({ jour, debut, fin }) => ({ jour, debut, fin }))).toEqual([
        { jour: 0, debut: 47, fin: 48 },
        { jour: 1, debut: 0, fin: 1 },
      ]);
    });

    it('trie par jour puis par heure et renvoie une liste vide pour un planning vide', () => {
      const p = planning('22_Dom_Jack.pla', {
        cellules: { 'mardi 08h00': 'A (B. Cc)', 'lundi 20h00': 'A (B. Cc)', 'lundi 06h00': 'A (B. Cc)' },
      });
      expect(regrouperInterventions(p).map(({ jour, debut }) => [jour, debut])).toEqual([[0, 12], [0, 40], [1, 16]]);
      expect(regrouperInterventions(planning('22_Dom_Vide.pla'))).toEqual([]);
    });

    it('conserve les interventions incomplètes avec null', () => {
      const p = planning('22_Dom_Jack.pla', { cellules: { 'lundi 09h00-10h00': 'Infirmière' } });
      expect(regrouperInterventions(p)).toEqual([jasmine.objectContaining({ debut: 18, fin: 20, intervenant: null })]);
    });
  });

  it('toutesLesInterventions réunit les interventions de plusieurs plannings', () => {
    const a = planning('22_Dom_A.pla', { beneficiaire: 'M. A', cellules: { 'lundi 09h00': 'X (C. Smith)' } });
    const b = planning('22_Dom_B.pla', { beneficiaire: 'Mme B', cellules: { 'lundi 09h00': 'X (C. Smith)' } });
    expect(toutesLesInterventions([a, b]).map((i) => i.beneficiaire)).toEqual(['M. A', 'Mme B']);
  });

  it('listerIntervenants donne les noms sans doublons, triés, sans les cellules incomplètes', () => {
    const a = planning('22_Dom_A.pla', {
      cellules: { 'lundi 09h00': 'X (S. David)', 'mardi 09h00': 'X (C. Smith)', 'jeudi 09h00': 'Infirmière' },
    });
    const b = planning('22_Dom_B.pla', { cellules: { 'lundi 09h00': 'X (C. Smith)', 'lundi 10h00': 'X (É. Zola)' } });
    expect(listerIntervenants([a, b])).toEqual(['C. Smith', 'É. Zola', 'S. David']) // tri français : É se range avec les E;
  });

  describe('trouverDomicile', () => {
    const plannings = [
      planning('22_Dom_Jack.pla', { beneficiaire: 'M. Jack' }),
      planning('22_Dom_Lea.pla', { beneficiaire: 'Mme Léa Dupont' }),
    ];

    it('ignore la casse, les accents et la civilité', () => {
      expect(trouverDomicile(plannings, 'jack').fichier).toBe('22_Dom_Jack.pla');
      expect(trouverDomicile(plannings, 'M. JACK').fichier).toBe('22_Dom_Jack.pla');
      expect(trouverDomicile(plannings, 'lea dupont').fichier).toBe('22_Dom_Lea.pla');
      expect(trouverDomicile(plannings, 'Mme Léa  Dupont').fichier).toBe('22_Dom_Lea.pla');
    });

    it('liste les bénéficiaires disponibles si le nom est inconnu', () => {
      expect(() => trouverDomicile(plannings, 'Martin')).toThrowError(
        ErreurIntrouvable,
        'Bénéficiaire « Martin » introuvable. Bénéficiaires disponibles : M. Jack, Mme Léa Dupont.',
      );
    });

    it('signale une homonymie', () => {
      const homonymes = [
        planning('22_Dom_Jack.pla', { beneficiaire: 'M. Jack' }),
        planning('22_Dom_Jack2.pla', { beneficiaire: 'Mme Jack' }),
      ];
      expect(() => trouverDomicile(homonymes, 'Jack')).toThrowError(ErreurIntrouvable, /Plusieurs plannings/);
      expect(trouverDomicile(homonymes, 'Mme Jack').fichier).toBe('22_Dom_Jack2.pla');
    });
  });

  describe('trouverIntervenant', () => {
    const plannings = [planning('22_Dom_A.pla', { cellules: { 'lundi 09h00': 'X (C. Smith)' } })];

    it('renvoie le nom exact', () => {
      expect(trouverIntervenant(plannings, 'c.  smith')).toBe('C. Smith');
    });

    it('liste les intervenants disponibles si le nom est inconnu', () => {
      expect(() => trouverIntervenant(plannings, 'Smith')).toThrowError(ErreurIntrouvable, /disponibles : C\. Smith\./);
    });
  });

  it('libelleBeneficiaire, normaliserTexte et comparerTextes', () => {
    expect(libelleBeneficiaire(planning('22_Dom_A.pla', { beneficiaire: 'Mme Léa Dupont' }))).toBe('Mme Léa Dupont');
    expect(normaliserTexte('  Éléonore   DUPONT ')).toBe('eleonore dupont');
    expect(['Zoé', 'élise', 'Bob'].sort(comparerTextes)).toEqual(['Bob', 'élise', 'Zoé']);
  });
});
