import { fileURLToPath } from 'node:url';
import { formaterPlanningDomicile, texteCellule } from '../../src/vues/domicile.js';
import { lirePla, parserPla } from '../../src/pla/index.js';
import { longueur } from '../../src/vues/tableau.js';
import { fabriquerPla } from '../outils/fabrique.js';

const REFERENCE = fileURLToPath(new URL('../../data/reference/22_Dom_Jack.pla', import.meta.url));
const domicile = (cellules) => parserPla(fabriquerPla({ beneficiaire: 'Mme Dupont', cellules }), '22_Dom_Dupont.pla');

describe('SPF04 – planning d’un domicile', () => {
  it('texteCellule met le nom de l’intervenant en premier', () => {
    expect(texteCellule({ profession: 'Infirmière', intervenant: 'C. Smith' })).toBe('C. Smith (Infirmière)');
    expect(texteCellule({ profession: 'Infirmière', intervenant: null })).toBe('Infirmière');
    expect(texteCellule({ profession: null, intervenant: 'C. Smith' })).toBe('C. Smith');
    expect(texteCellule({ profession: null, intervenant: null })).toBe('?');
  });

  describe('vue chef de secteur', () => {
    let lignes;
    beforeAll(() => {
      lignes = formaterPlanningDomicile(lirePla(REFERENCE)).split('\n');
    });

    it('affiche l’en-tête du domicile puis les jours', () => {
      expect(lignes[0]).toBe('Planning semaine 22 — M. Jack — 12, rue des Lilas, 10000 Tiloint');
      expect(lignes[1]).toMatch(/^Heure \| lundi +\| mardi +\| .* \| dimanche$/);
    });

    it('masque les lignes entièrement libres', () => {
      expect(lignes.length).toBe(2 + 10);
      expect(lignes[2]).toMatch(/^07h00 \| · +\| C\. Smith/);
      expect(lignes.at(-1)).toMatch(/^20h00 /);
    });

    it('reste dans 120 caractères en gardant le nom des intervenants', () => {
      for (const ligne of lignes.slice(1)) expect(longueur(ligne)).toBeLessThanOrEqual(120);
      expect(lignes.find((l) => l.startsWith('12h30'))).toContain('S. David');
    });

    it('affiche les 48 créneaux avec --complet', () => {
      const complet = formaterPlanningDomicile(lirePla(REFERENCE), { complet: true }).split('\n');
      expect(complet.length).toBe(2 + 48);
      expect(complet[2]).toMatch(/^00h00 \| · /);
      expect(complet.at(-1)).toMatch(/^23h30 \| · /);
    });

    it('s’adapte à une largeur de terminal plus grande', () => {
      const large = formaterPlanningDomicile(lirePla(REFERENCE), { largeurMax: 250 }).split('\n');
      expect(large.find((l) => l.startsWith('07h00'))).toContain('C. Smith (Infirmière)');
    });
  });

  describe('vue intervenant (--intervenant)', () => {
    const planning = domicile({ 'lundi 09h00': 'Infirmière (C. Smith)', 'lundi 10h00': 'Aide ménagère (L. Durand)' });

    it('montre ses créneaux en clair et seulement la profession des autres', () => {
      const texte = formaterPlanningDomicile(planning, { intervenant: 'c. smith' });
      expect(texte).toContain('09h00 | C. Smith (Infirmière)');
      expect(texte).toContain('10h00 | occupé (Aide ménagère)');
      expect(texte).not.toContain('L. Durand');
      expect(texte).not.toContain('Information');
    });

    it('informe si l’intervenant ne vient pas dans ce domicile', () => {
      expect(formaterPlanningDomicile(planning, { intervenant: 'Z. Zola' })).toContain(
        'Information : Z. Zola n’intervient pas dans ce domicile cette semaine.',
      );
    });

    it('affiche « type inconnu » pour une profession manquante', () => {
      const texte = formaterPlanningDomicile(domicile({ 'lundi 09h00': '(L. Durand)' }), { intervenant: 'C. Smith' });
      expect(texte).toContain('occupé (type inconnu)');
    });
  });

  it('annonce un planning vide au lieu d’un tableau sans lignes', () => {
    const texte = formaterPlanningDomicile(domicile({})).split('\n');
    expect(texte).toEqual(['Planning semaine 22 — Mme Dupont — 12, rue des Lilas, 10000 Tiloint', 'Aucune intervention cette semaine.']);
    expect(formaterPlanningDomicile(domicile({}), { complet: true }).split('\n').length).toBe(50);
  });

  it('liste les cellules incomplètes sous le tableau', () => {
    const texte = formaterPlanningDomicile(domicile({ 'mardi 09h00': 'Infirmière' }));
    expect(texte.split('\n').at(-1)).toBe('Avertissement : ligne 21, mardi à 09h00 — intervenant manquant.');
  });
});
