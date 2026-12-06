import { detecterConflits, verifierCreneau } from '../../src/conflits/detection.js';
import { ErreurIntrouvable, ErreurSaisie } from '../../src/modele/erreurs.js';
import { parserPla } from '../../src/pla/parseur.js';
import { fabriquerPla } from '../outils/fabrique.js';

/** Planning de test : domicile('Jack', { 'lundi 09h00-10h00': 'Infirmière (C. Smith)' }) */
const domicile = (nom, cellules = {}) => parserPla(fabriquerPla({ beneficiaire: `M. ${nom}`, cellules }), `22_Dom_${nom}.pla`);

/** Version compacte d'un conflit pour des attentes lisibles. */
const resume = ({ type, jour, debut, fin, intervenant, beneficiaires }) => ({ type, jour, debut, fin, intervenant, beneficiaires });

describe('SPF01 – detecterConflits', () => {
  it('ne trouve aucun conflit dans des plannings compatibles', () => {
    const plannings = [
      domicile('Jack', { 'lundi 09h00-10h00': 'Infirmière (C. Smith)' }),
      domicile('Dupont', { 'lundi 10h00-11h00': 'Infirmière (C. Smith)', 'lundi 09h00': 'Infirmier (M. Picard)' }),
    ];
    expect(detecterConflits(plannings)).toEqual([]);
  });

  it('ne trouve aucun conflit avec un seul planning ou aucun', () => {
    expect(detecterConflits([domicile('Jack', { 'lundi 09h00': 'X (C. Smith)' })])).toEqual([]);
    expect(detecterConflits([])).toEqual([]);
  });

  it('détecte un chevauchement d’un seul créneau', () => {
    const plannings = [domicile('Jack', { 'lundi 09h00': 'Infirmière (C. Smith)' }), domicile('Dupont', { 'lundi 09h00': 'Infirmière (C. Smith)' })];
    expect(detecterConflits(plannings)).toEqual([
      {
        type: 'chevauchement',
        jour: 0,
        debut: 18,
        fin: 19,
        intervenant: 'C. Smith',
        beneficiaires: ['M. Jack', 'M. Dupont'],
        fichiers: ['22_Dom_Jack.pla', '22_Dom_Dupont.pla'],
        libelleExterne: null,
      },
    ]);
  });

  it('fusionne les créneaux consécutifs en un seul conflit, limité à la partie commune', () => {
    const plannings = [
      domicile('Jack', { 'mardi 07h00-08h30': 'Infirmière (C. Smith)' }),
      domicile('Dupont', { 'mardi 07h30-09h00': 'Infirmière (C. Smith)' }),
    ];
    expect(detecterConflits(plannings).map(resume)).toEqual([
      { type: 'chevauchement', jour: 1, debut: 15, fin: 17, intervenant: 'C. Smith', beneficiaires: ['M. Jack', 'M. Dupont'] },
    ]);
  });

  it('détecte un même intervenant chez 3 domiciles', () => {
    const plannings = ['A', 'B', 'C'].map((nom) => domicile(nom, { 'jeudi 12h00-13h00': 'Aide ménagère (L. Durand)' }));
    expect(detecterConflits(plannings).map(resume)).toEqual([
      { type: 'chevauchement', jour: 3, debut: 24, fin: 26, intervenant: 'L. Durand', beneficiaires: ['M. A', 'M. B', 'M. C'] },
    ]);
  });

  it('sépare un conflit à 2 domiciles qui passe à 3 domiciles', () => {
    const plannings = [
      domicile('A', { 'jeudi 12h00-13h00': 'X (L. Durand)' }),
      domicile('B', { 'jeudi 12h00-13h00': 'X (L. Durand)' }),
      domicile('C', { 'jeudi 12h30': 'X (L. Durand)' }),
    ];
    expect(detecterConflits(plannings).map(({ debut, fin, beneficiaires }) => ({ debut, fin, n: beneficiaires.length }))).toEqual([
      { debut: 24, fin: 25, n: 2 },
      { debut: 25, fin: 26, n: 3 },
    ]);
  });

  it('sépare deux conflits distincts le même jour et les trie', () => {
    const plannings = [
      domicile('Jack', { 'lundi 18h00': 'Chef cuisinier (M. Martin)', 'lundi 09h00': 'Infirmière (C. Smith)', 'lundi 11h00': 'Infirmière (C. Smith)' }),
      domicile('Dupont', { 'lundi 18h00': 'Chef cuisinier (M. Martin)', 'lundi 09h00': 'Infirmière (C. Smith)', 'lundi 11h00': 'Infirmière (C. Smith)' }),
    ];
    expect(detecterConflits(plannings).map(({ debut, intervenant }) => [debut, intervenant])).toEqual([
      [18, 'C. Smith'],
      [22, 'C. Smith'],
      [36, 'M. Martin'],
    ]);
  });

  it('trie par jour, puis heure, puis intervenant', () => {
    const cellules = { 'mercredi 08h00': 'X (Z. Zola)', 'lundi 20h00': 'X (B. Bach)' };
    const plannings = [
      domicile('A', cellules),
      domicile('B', cellules),
      domicile('C', { 'mercredi 08h00': 'X (A. Arno)' }),
      domicile('D', { 'mercredi 08h00': 'X (A. Arno)' }),
    ];
    expect(detecterConflits(plannings).map(({ jour, intervenant }) => [jour, intervenant])).toEqual([
      [0, 'B. Bach'],
      [2, 'A. Arno'],
      [2, 'Z. Zola'],
    ]);
  });

  it('ne prolonge pas un conflit d’un jour sur le suivant', () => {
    const cellules = { 'lundi 23h30': 'X (C. Smith)', 'mardi 00h00': 'X (C. Smith)' };
    expect(detecterConflits([domicile('A', cellules), domicile('B', cellules)]).map(({ jour, debut, fin }) => [jour, debut, fin])).toEqual([
      [0, 47, 48],
      [1, 0, 1],
    ]);
  });

  it('reconnaît un intervenant malgré la casse ou les accents', () => {
    const plannings = [domicile('A', { 'lundi 09h00': 'X (E. Leroy)' }), domicile('B', { 'lundi 09h00': 'X (É. Leroy)' })];
    expect(detecterConflits(plannings).length).toBe(1);
  });

  it('ignore les cellules sans intervenant', () => {
    const plannings = [domicile('A', { 'lundi 09h00': 'Infirmière' }), domicile('B', { 'lundi 09h00': 'Infirmière' })];
    expect(detecterConflits(plannings)).toEqual([]);
  });

  describe('indisponibilités externes', () => {
    const plannings = [domicile('Jack', { 'lundi 09h00-11h00': 'Infirmière (C. Smith)' })];

    it('détecte une intervention pendant une indisponibilité, sur la partie commune', () => {
      const indispos = [{ intervenant: 'C. Smith', jour: 0, debut: 20, fin: 24, libelle: 'Cabinet libéral' }];
      expect(detecterConflits(plannings, indispos)).toEqual([
        {
          type: 'indisponibilite',
          jour: 0,
          debut: 20,
          fin: 22,
          intervenant: 'C. Smith',
          beneficiaires: ['M. Jack'],
          fichiers: ['22_Dom_Jack.pla'],
          libelleExterne: 'Cabinet libéral',
        },
      ]);
    });

    it('ignore les indisponibilités d’un autre intervenant, d’un autre jour ou hors des heures', () => {
      const indispos = [
        { intervenant: 'M. Picard', jour: 0, debut: 18, fin: 22 },
        { intervenant: 'C. Smith', jour: 1, debut: 18, fin: 22 },
        { intervenant: 'C. Smith', jour: 0, debut: 22, fin: 30 },
      ];
      expect(detecterConflits(plannings, indispos)).toEqual([]);
    });

    it('accepte une indisponibilité sans libellé', () => {
      const [conflit] = detecterConflits(plannings, [{ intervenant: 'c. smith', jour: 0, debut: 18, fin: 19 }]);
      expect(conflit.libelleExterne).toBeNull();
      expect(conflit.intervenant).toBe('C. Smith');
    });

    it('signale à la fois un chevauchement et une indisponibilité au même moment', () => {
      const deux = [...plannings, domicile('Dupont', { 'lundi 09h00': 'Infirmière (C. Smith)' })];
      const conflits = detecterConflits(deux, [{ intervenant: 'C. Smith', jour: 0, debut: 18, fin: 19, libelle: 'Garde' }]);
      expect(conflits.map((c) => c.type)).toEqual(['chevauchement', 'indisponibilite']);
    });
  });
});

describe('SPF01 – verifierCreneau', () => {
  const plannings = [
    domicile('Jack', { 'lundi 09h00-10h00': 'Infirmière (C. Smith)' }),
    domicile('Dupont', { 'lundi 10h00-11h00': 'Infirmière (C. Smith)' }),
  ];

  it('ne signale rien pour un créneau libre', () => {
    expect(verifierCreneau(plannings, { fichier: '22_Dom_Jack.pla', jour: 0, debut: 22, fin: 24, intervenant: 'C. Smith' })).toEqual([]);
  });

  it('ignore ce qui est déjà dans le planning modifié (il sera remplacé)', () => {
    expect(verifierCreneau(plannings, { fichier: '22_Dom_Jack.pla', jour: 0, debut: 18, fin: 20, intervenant: 'C. Smith' })).toEqual([]);
  });

  it('signale le chevauchement que créerait l’ajout, sur la partie commune', () => {
    const conflits = verifierCreneau(plannings, { fichier: '22_Dom_Jack.pla', jour: 0, debut: 18, fin: 21, intervenant: 'C. Smith' });
    expect(conflits.map(resume)).toEqual([
      { type: 'chevauchement', jour: 0, debut: 20, fin: 21, intervenant: 'C. Smith', beneficiaires: ['M. Jack', 'M. Dupont'] },
    ]);
  });

  it('signale une indisponibilité externe', () => {
    const conflits = verifierCreneau(
      plannings,
      { fichier: '22_Dom_Dupont.pla', jour: 2, debut: 18, fin: 20, intervenant: 'C. Smith' },
      [{ intervenant: 'C. Smith', jour: 2, debut: 19, fin: 30, libelle: 'Cabinet' }],
    );
    expect(conflits.map(resume)).toEqual([
      { type: 'indisponibilite', jour: 2, debut: 19, fin: 20, intervenant: 'C. Smith', beneficiaires: ['M. Dupont'] },
    ]);
  });

  it('refuse un fichier inconnu ou une plage invalide', () => {
    expect(() => verifierCreneau(plannings, { fichier: '22_Dom_X.pla', jour: 0, debut: 1, fin: 2, intervenant: 'C. Smith' })).toThrowError(
      ErreurIntrouvable,
    );
    for (const [debut, fin] of [[5, 5], [6, 5], [-1, 2], [47, 49]]) {
      expect(() => verifierCreneau(plannings, { fichier: '22_Dom_Jack.pla', jour: 0, debut, fin, intervenant: 'C. Smith' }))
        .withContext(`${debut}-${fin}`)
        .toThrowError(ErreurSaisie);
    }
  });
});
