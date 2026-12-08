import { fileURLToPath } from 'node:url';
import { MESSAGE_CDC, interventionsParSemaine, intervenantsParJour, verifierDonnees } from '../../src/stats/calcul.js';
import { ErreurDonneesManquantes } from '../../src/modele/index.js';
import { chargerDossier, parserPla } from '../../src/pla/index.js';
import { fabriquerPla } from '../outils/fabrique.js';

const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));
const domicile = (nom, cellules = {}) => parserPla(fabriquerPla({ beneficiaire: `M. ${nom}`, cellules }), `22_Dom_${nom}.pla`);

describe('SPF06 – calcul des statistiques', () => {
  describe('intervenantsParJour', () => {
    it('renvoie toujours les 7 jours dans l’ordre, même vides', () => {
      expect(intervenantsParJour(domicile('Vide')).map(({ jour, nombre }) => [jour, nombre])).toEqual([
        ['lundi', 0], ['mardi', 0], ['mercredi', 0], ['jeudi', 0], ['vendredi', 0], ['samedi', 0], ['dimanche', 0],
      ]);
    });

    it('compte une seule fois un intervenant venu deux fois le même jour, noms triés', () => {
      const [lundi] = intervenantsParJour(
        domicile('A', {
          'lundi 08h00': 'Infirmière (S. David)',
          'lundi 12h00': 'Aide ménagère (C. Smith)',
          'lundi 18h00': 'Infirmière (S. David)',
        }),
      );
      expect(lundi).toEqual({ jour: 'lundi', nombre: 2, intervenants: ['C. Smith', 'S. David'] });
    });

    it('donne les chiffres de l’oracle pour M. Dupont (data/test/README.md)', () => {
      const dupont = chargerDossier(DONNEES, 22).find((p) => p.fichier === '22_Dom_Dupont.pla');
      expect(intervenantsParJour(dupont).map((j) => j.nombre)).toEqual([2, 1, 1, 1, 1, 1, 1]);
      expect(intervenantsParJour(dupont)[0].intervenants).toEqual(['C. Smith', 'M. Leroy']);
    });
  });

  describe('interventionsParSemaine', () => {
    let plannings;
    beforeAll(() => {
      plannings = chargerDossier(DONNEES, 22);
    });

    it('au total (par défaut) : 35 interventions', () => {
      expect(interventionsParSemaine(plannings)).toEqual([{ cle: 'Total', nombre: 35 }]);
    });

    it('par domicile, trié par nombre décroissant puis par nom', () => {
      expect(interventionsParSemaine(plannings, 'domicile')).toEqual([
        { cle: 'M. Dupont', nombre: 8 },
        { cle: 'M. Bernard', nombre: 7 },
        { cle: 'Mme Laurent', nombre: 7 },
        { cle: 'Mme Martin', nombre: 7 },
        { cle: 'M. Moreau', nombre: 6 },
      ]);
    });

    it('par intervenant', () => {
      expect(interventionsParSemaine(plannings, 'intervenant')).toEqual([
        { cle: 'L. Petit', nombre: 6 },
        { cle: 'S. David', nombre: 5 },
        { cle: 'C. Smith', nombre: 4 },
        { cle: 'J. Didier', nombre: 4 },
        { cle: 'K. Robert', nombre: 4 },
        { cle: 'M. Leroy', nombre: 4 },
        { cle: 'M. Picard', nombre: 4 },
        { cle: 'P. Moreau', nombre: 4 },
      ]);
    });

    it('compte des blocs de créneaux consécutifs, pas des créneaux', () => {
      const p = domicile('A', { 'mardi 07h00-08h30': 'Infirmière (C. Smith)', 'mardi 09h00': 'Infirmière (C. Smith)' });
      expect(interventionsParSemaine([p])).toEqual([{ cle: 'Total', nombre: 2 }]);
    });

    it('gère une semaine sans planning', () => {
      expect(interventionsParSemaine([])).toEqual([{ cle: 'Total', nombre: 0 }]);
      expect(interventionsParSemaine([], 'intervenant')).toEqual([]);
    });
  });

  describe('verifierDonnees', () => {
    it('accepte des plannings complets', () => {
      expect(() => verifierDonnees(chargerDossier(DONNEES, 22))).not.toThrow();
    });

    it('lève le message exact du CDC, avec le fichier et la ligne', () => {
      const incomplet = domicile('Trou', { 'mardi 09h00': 'Infirmière', 'jeudi 10h00': '(C. Smith)' });
      expect(() => verifierDonnees([domicile('A'), incomplet])).toThrowError(
        ErreurDonneesManquantes,
        `${MESSAGE_CDC} (22_Dom_Trou.pla, ligne 21)`,
      );
      expect(MESSAGE_CDC).toBe('Données manquantes dans le fichier, veuillez le vérifier et le compléter.');
    });
  });
});
