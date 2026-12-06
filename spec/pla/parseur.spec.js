import { fileURLToPath } from 'node:url';
import { analyserCellule, analyserNomFichier, lirePla, parserPla } from '../../src/pla/parseur.js';
import { ErreurFormat, ErreurIntrouvable } from '../../src/modele/erreurs.js';
import { fabriquerPla } from '../outils/fabrique.js';

const REFERENCE = fileURLToPath(new URL('../../data/reference/22_Dom_Jack.pla', import.meta.url));

/** Remplace la ligne n (numérotée à partir de 1) d'un fichier fabriqué. */
function avecLigne(numero, contenu, options) {
  const lignes = fabriquerPla(options).split('\r\n');
  lignes[numero - 1] = contenu;
  return lignes.join('\r\n');
}

describe('parseur .pla', () => {
  describe('fichier de référence (annexe du CDC)', () => {
    let planning;
    beforeAll(() => {
      planning = lirePla(REFERENCE);
    });

    it('lit l’en-tête et la semaine', () => {
      expect(planning.fichier).toBe('22_Dom_Jack.pla');
      expect(planning.semaine).toBe(22);
      expect(planning.beneficiaire).toEqual({ civilite: 'M.', nom: 'Jack' });
      expect(planning.adresse).toBe('12, rue des Lilas, 10000 Tiloint');
      expect(planning.anomalies).toEqual([]);
    });

    it('place les interventions au bon jour et au bon créneau', () => {
      expect(planning.grille.length).toBe(7);
      expect(planning.grille.every((jour) => jour.length === 48)).toBeTrue();
      expect(planning.grille[1][14]).toEqual({ profession: 'Infirmière', intervenant: 'C. Smith' }); // mardi 07h00
      expect(planning.grille[1][13]).toBeNull(); // mardi 06h30
      expect(planning.grille[4][40]).toEqual({ profession: 'Infirmier', intervenant: 'M. Picard' }); // vendredi 20h00
      expect(planning.grille[6][36]).toEqual({ profession: 'Chef cuisinier', intervenant: 'J. Didier' }); // dimanche 18h00
    });
  });

  describe('tolérances', () => {
    it('accepte les fins de ligne LF', () => {
      const p = parserPla(fabriquerPla({ finLigne: '\n', cellules: { 'lundi 09h00': 'X (C. Smith)' } }), '22_Dom_Jack.pla');
      expect(p.grille[0][18]).toEqual({ profession: 'X', intervenant: 'C. Smith' });
    });

    it('ignore un BOM, les lignes vides finales et un « ; » en fin de ligne', () => {
      const texte = '﻿' + fabriquerPla().split('\r\n').map((l, i) => (i > 0 && l ? l + ';' : l)).join('\r\n') + '\r\n\r\n';
      expect(() => parserPla(texte, '22_Dom_Jack.pla')).not.toThrow();
    });

    it('accepte une cellule vide à la place de « vide »', () => {
      const p = parserPla(avecLigne(21, ';;;;;;'), '22_Dom_Jack.pla');
      expect(p.grille.every((jour) => jour[18] === null)).toBeTrue();
    });

    it('accepte « Mme », « bis » et des noms composés', () => {
      const p = parserPla(
        fabriquerPla({
          beneficiaire: 'Mme Le Gall-Durand',
          adresse: '3 bis, place du Marché, 10000 Tiloint',
          cellules: { 'lundi 09h00': "Aide ménagère (É. D'Arc-Lefèvre)" },
        }),
        '22_Dom_LeGall.pla',
      );
      expect(p.beneficiaire).toEqual({ civilite: 'Mme', nom: 'Le Gall-Durand' });
      expect(p.grille[0][18].intervenant).toBe("É. D'Arc-Lefèvre");
    });
  });

  describe('cellules incomplètes', () => {
    it('les lit comme des anomalies avec leur ligne', () => {
      const p = parserPla(
        fabriquerPla({ cellules: { 'lundi 07h00': 'Infirmière', 'mardi 07h00': '(C. Smith)', 'mercredi 07h00': 'Infirmière ()' } }),
        '22_Dom_Jack.pla',
      );
      expect(p.grille[0][14]).toEqual({ profession: 'Infirmière', intervenant: null });
      expect(p.grille[1][14]).toEqual({ profession: null, intervenant: 'C. Smith' });
      expect(p.anomalies).toEqual([
        { jour: 0, creneau: 14, ligne: 17, message: 'intervenant manquant' },
        { jour: 1, creneau: 14, ligne: 17, message: 'profession manquante' },
        { jour: 2, creneau: 14, ligne: 17, message: 'intervenant manquant' },
      ]);
    });

    it('analyserCellule signale profession et intervenant manquants ensemble', () => {
      expect(analyserCellule('()')).toEqual({ cellule: { profession: null, intervenant: null }, anomalie: 'profession et intervenant manquants' });
      expect(analyserCellule(' vide ')).toEqual({ cellule: null, anomalie: null });
      expect(analyserCellule('VIDE')).toEqual({ cellule: null, anomalie: null });
    });
  });

  describe('erreurs de format', () => {
    const attendreErreur = (texte, motif, nom = '22_Dom_Jack.pla') =>
      expect(() => parserPla(texte, nom)).toThrowError(ErreurFormat, motif);

    it('fichier trop court', () => {
      const lignes = fabriquerPla().split('\r\n');
      lignes.splice(10, 1);
      attendreErreur(lignes.join('\r\n'), /49 lignes au lieu de 50/);
    });

    it('fichier trop long', () => {
      attendreErreur(fabriquerPla() + 'vide;vide;vide;vide;vide;vide;vide\r\n', /51 lignes au lieu de 50/);
    });

    it('en-tête invalide', () => {
      attendreErreur(avecLigne(1, 'Jack - 12 rue des Lilas'), /ligne 1\) : en-tête attendu/);
      attendreErreur(avecLigne(1, 'Dr. Jack - - 12, rue des Lilas, 10000 Tiloint'), /ligne 1\) : en-tête attendu/);
    });

    it('adresse invalide', () => {
      attendreErreur(avecLigne(1, 'M. Jack - - rue des Lilas, Tiloint'), /ligne 1\) : adresse invalide/);
    });

    it('ligne des jours invalide', () => {
      attendreErreur(avecLigne(2, 'lundi;mardi;mercredi;jeudi;vendredi;samedi'), /ligne 2\) : ligne des jours/);
      attendreErreur(avecLigne(2, 'mardi;lundi;mercredi;jeudi;vendredi;samedi;dimanche'), /ligne 2\)/);
    });

    it('ligne de créneau avec 6 ou 8 cellules', () => {
      attendreErreur(avecLigne(21, 'vide;vide;vide;vide;vide;vide'), /ligne 21\) : 6 cellule\(s\) au lieu de 7/);
      attendreErreur(avecLigne(21, 'vide;vide;vide;vide;vide;vide;vide;vide'), /ligne 21\) : 8 cellule\(s\) au lieu de 7/);
    });

    it('intervenant mal écrit, avec le jour en cause', () => {
      attendreErreur(avecLigne(21, 'vide;Infirmière (Smith);vide;vide;vide;vide;vide'), /ligne 21\) : mardi : intervenant mal écrit/);
      attendreErreur(avecLigne(21, 'Infirmière (c. smith);vide;vide;vide;vide;vide;vide'), /lundi : intervenant mal écrit/);
    });

    it('cellule mal formée', () => {
      attendreErreur(avecLigne(21, 'Infirmière (C. Smith) en retard;vide;vide;vide;vide;vide;vide'), /cellule mal formée/);
    });

    it('nom de fichier invalide', () => {
      attendreErreur(fabriquerPla(), /22_Dom_Jack\.pla/, 'Dom_Jack.pla');
      attendreErreur(fabriquerPla(), /semaine invalide \(00\)/, '00_Dom_Jack.pla');
      attendreErreur(fabriquerPla(), /semaine invalide \(54\)/, '54_Dom_Jack.pla');
    });
  });

  describe('analyserNomFichier', () => {
    it('extrait la semaine d’un nom ou d’un chemin', () => {
      expect(analyserNomFichier('data/test/07_Dom_Dupont.pla')).toEqual({ semaine: 7, nomCourt: 'Dupont' });
      expect(analyserNomFichier('53_dom_x.PLA')).toEqual({ semaine: 53, nomCourt: 'x' });
    });
  });

  it('lirePla signale un fichier introuvable', () => {
    expect(() => lirePla('nexiste/pas/22_Dom_X.pla')).toThrowError(ErreurIntrouvable, /Fichier introuvable/);
  });
});
