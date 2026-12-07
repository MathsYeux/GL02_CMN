import { LARGEUR_PAR_DEFAUT, ajuster, formaterTableau, longueur } from '../../src/vues/tableau.js';

describe('vues – tableau texte', () => {
  it('longueur compte les caractères, accents compris (forme composée ou décomposée)', () => {
    expect(longueur('Infirmière')).toBe(10);
    expect(longueur('Infirmière')).toBe(10);
    expect(longueur('·')).toBe(1);
  });

  describe('ajuster', () => {
    it('complète un texte court par des espaces', () => {
      expect(ajuster('lundi', 8)).toBe('lundi   ');
    });

    it('laisse un texte de la bonne largeur inchangé', () => {
      expect(ajuster('lundi', 5)).toBe('lundi');
    });

    it('coupe un texte trop long avec « … » et garde la largeur exacte', () => {
      expect(ajuster('Infirmière (C. Smith)', 10)).toBe('Infirmièr…');
      expect(longueur(ajuster('Infirmière (C. Smith)', 10))).toBe(10);
    });

    it('ne laisse pas d’espace avant « … » et complète pour garder l’alignement', () => {
      expect(ajuster('Chef cuisinier', 6)).toBe('Chef… ');
    });
  });

  describe('formaterTableau', () => {
    const lignes = [
      ['Heure', 'lundi', 'mardi'],
      ['09h00', 'C. Smith (Infirmière)', '·'],
    ];

    it('aligne les colonnes séparées par « | » sans espaces finaux', () => {
      expect(formaterTableau(lignes)).toEqual([
        'Heure | lundi                 | mardi',
        '09h00 | C. Smith (Infirmière) | ·',
      ]);
    });

    it('réduit d’abord la colonne la plus large pour tenir dans la largeur demandée', () => {
      const resultat = formaterTableau(lignes, 25);
      expect(resultat).toEqual(['Heure | lundi     | mardi', '09h00 | C. Smith… | ·']);
      expect(Math.max(...resultat.map(longueur))).toBeLessThanOrEqual(25);
    });

    it('ne réduit pas une colonne sous 5 caractères, quitte à dépasser', () => {
      const resultat = formaterTableau(lignes, 10);
      expect(resultat[1]).toBe('09h00 | C. S… | ·');
    });

    it('utilise 120 caractères par défaut', () => {
      expect(LARGEUR_PAR_DEFAUT).toBe(120);
      const large = [['a'.repeat(100), 'b'.repeat(100)]];
      expect(longueur(formaterTableau(large)[0])).toBe(120);
    });
  });
});
