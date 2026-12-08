import { fileURLToPath } from 'node:url';
import {
  avertissementsAnomalies,
  blocsDeLaSemaine,
  construirePlanningIntervenant,
  formaterDuree,
  formaterPlanningIntervenant,
  resumerSemaine,
  texteCase,
} from '../../src/vues/intervenant.js';
import { chargerDossier, parserPla } from '../../src/pla/index.js';
import { fabriquerPla } from '../outils/fabrique.js';

const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));
const domicile = (nom, cellules = {}) =>
  parserPla(fabriquerPla({ beneficiaire: `M. ${nom}`, adresse: `1, rue ${nom}, 10000 Tiloint`, cellules }), `22_Dom_${nom}.pla`);

describe('SPF05 – planning d’un intervenant', () => {
  describe('construirePlanningIntervenant', () => {
    const plannings = [
      domicile('Jack', { 'lundi 09h00-10h00': 'Infirmière (C. Smith)', 'lundi 11h00': 'Infirmier (M. Picard)' }),
      domicile('Dupont', { 'lundi 09h30': 'Infirmière (C. Smith)', 'mardi 08h00': 'Aide (C. Smith)' }),
    ];

    it('place les interventions de l’intervenant, tous domiciles confondus', () => {
      const grille = construirePlanningIntervenant(plannings, 'C. Smith');
      expect(grille.length).toBe(7);
      expect(grille.every((jour) => jour.length === 48)).toBeTrue();
      expect(grille[0][18]).toEqual({
        type: 'intervention',
        domiciles: [{ beneficiaire: 'M. Jack', adresse: '1, rue Jack, 10000 Tiloint', profession: 'Infirmière' }],
        externe: null,
      });
      expect(grille[1][16].domiciles[0].beneficiaire).toBe('M. Dupont');
      expect(grille[0][22]).toBeNull(); // M. Picard, pas C. Smith
      expect(grille.flat().filter(Boolean).length).toBe(3);
    });

    it('marque en conflit un créneau où l’intervenant est attendu dans deux domiciles', () => {
      const conflit = construirePlanningIntervenant(plannings, 'c. smith')[0][19];
      expect(conflit.type).toBe('conflit');
      expect(conflit.domiciles.map((d) => d.beneficiaire)).toEqual(['M. Jack', 'M. Dupont']);
    });

    it('intègre les indisponibilités externes : seules, ou en conflit avec une intervention', () => {
      const indispos = [{ intervenant: 'C. Smith', jour: 0, debut: 17, fin: 19, libelle: 'Cabinet' }, { intervenant: 'M. Picard', jour: 0, debut: 0, fin: 48 }];
      const grille = construirePlanningIntervenant(plannings, 'C. Smith', indispos);
      expect(grille[0][17]).toEqual({ type: 'externe', domiciles: [], externe: 'Cabinet' });
      expect(grille[0][18].type).toBe('conflit');
      expect(grille[0][18].externe).toBe('Cabinet');
      expect(grille[0][20]).toBeNull();
    });

    it('ignore les cellules sans intervenant', () => {
      const grille = construirePlanningIntervenant([domicile('A', { 'lundi 09h00': 'Infirmière' })], 'C. Smith');
      expect(grille.flat().filter(Boolean)).toEqual([]);
    });
  });

  it('texteCase décrit chaque type de case', () => {
    const jack = { beneficiaire: 'M. Jack', adresse: 'a', profession: 'Infirmière' };
    const dupont = { beneficiaire: 'M. Dupont', adresse: 'b', profession: null };
    expect(texteCase({ type: 'intervention', domiciles: [jack], externe: null })).toBe('M. Jack (Infirmière)');
    expect(texteCase({ type: 'intervention', domiciles: [dupont], externe: null })).toBe('M. Dupont');
    expect(texteCase({ type: 'conflit', domiciles: [jack, dupont], externe: null })).toBe('CONFLIT : M. Jack / M. Dupont');
    expect(texteCase({ type: 'conflit', domiciles: [jack], externe: 'Cabinet' })).toBe('CONFLIT : M. Jack / Indisponible (Cabinet)');
    expect(texteCase({ type: 'externe', domiciles: [], externe: '' })).toBe('Indisponible');
  });

  it('blocsDeLaSemaine regroupe les créneaux consécutifs identiques, sans passer d’un jour à l’autre', () => {
    const grille = construirePlanningIntervenant(
      [domicile('A', { 'lundi 23h00-24h00': 'X (C. Smith)', 'mardi 00h00': 'X (C. Smith)', 'mardi 01h00': 'X (C. Smith)' })],
      'C. Smith',
    );
    expect(blocsDeLaSemaine(grille).map(({ jour, debut, fin }) => [jour, debut, fin])).toEqual([[0, 46, 48], [1, 0, 1], [1, 2, 3]]);
  });

  describe('résumé', () => {
    it('resumerSemaine compte interventions, durée et domiciles (jeu de test, C. Smith)', () => {
      expect(resumerSemaine(chargerDossier(DONNEES, 22), 'c. smith')).toEqual({ interventions: 4, minutes: 210, domiciles: 3 });
    });

    it('formaterDuree', () => {
      expect(formaterDuree(30)).toBe('30 min');
      expect(formaterDuree(60)).toBe('1 h');
      expect(formaterDuree(210)).toBe('3 h 30');
      expect(formaterDuree(0)).toBe('0 min');
    });
  });

  describe('formaterPlanningIntervenant', () => {
    let plannings;
    let grille;
    beforeAll(() => {
      plannings = chargerDossier(DONNEES, 22);
      grille = construirePlanningIntervenant(plannings, 'C. Smith');
    });
    const options = () => ({ intervenant: 'C. Smith', semaine: 22, resume: resumerSemaine(plannings, 'C. Smith') });

    it('grille : en-tête, lignes occupées seulement, conflit signalé, résumé', () => {
      const lignes = formaterPlanningIntervenant(grille, options()).split('\n');
      expect(lignes[0]).toBe('Planning semaine 22 — C. Smith');
      expect(lignes[1]).toMatch(/^Heure \| lundi +\| mardi/);
      expect(lignes.slice(2, -1).map((l) => l.slice(0, 5))).toEqual(['08h00', '08h30', '09h00', '09h30']);
      expect(lignes.find((l) => l.startsWith('09h00'))).toContain('CONFLIT');
      expect(lignes.at(-1)).toBe('Total : 4 interventions (3 h 30) chez 3 domiciles, dont 1 conflit (voir « adom conflits »).');
    });

    it('grille --complet : 48 créneaux', () => {
      const lignes = formaterPlanningIntervenant(grille, { ...options(), complet: true }).split('\n');
      expect(lignes.length).toBe(2 + 48 + 1);
    });

    it('--liste : jour par jour, avec les adresses et les jours libres', () => {
      const texte = formaterPlanningIntervenant(grille, { ...options(), liste: true });
      expect(texte).toContain('Lundi\n  09h00-10h00  CONFLIT : M. Dupont / Mme Martin\nMardi\n  (aucune intervention)');
      expect(texte).toContain('Mercredi\n  08h00-09h00  Infirmière chez M. Dupont — 10, rue de la Paix, 10000 Troyes');
      expect(texte).toContain('Samedi\n  08h30-09h00  Infirmière chez Mme Laurent — 18, impasse des Roses, 10000 Troyes');
    });

    it('annonce une semaine sans intervention et n’affiche pas de résumé vide', () => {
      const vide = construirePlanningIntervenant(plannings, 'Z. Zola');
      expect(formaterPlanningIntervenant(vide, { intervenant: 'Z. Zola', semaine: 22, resume: { interventions: 0, minutes: 0, domiciles: 0 } })).toBe(
        'Planning semaine 22 — Z. Zola\nAucune intervention cette semaine.',
      );
    });

    it('ajoute les avertissements à la fin', () => {
      const p = [domicile('A', { 'mardi 09h00': 'Infirmière' })];
      expect(avertissementsAnomalies(p)).toEqual(['Avertissement : 22_Dom_A.pla, ligne 21 (mardi à 09h00) — intervenant manquant, cellule non prise en compte.']);
      const texte = formaterPlanningIntervenant(grille, { ...options(), avertissements: ['Avertissement : test'] });
      expect(texte.split('\n').at(-1)).toBe('Avertissement : test');
    });
  });
});
