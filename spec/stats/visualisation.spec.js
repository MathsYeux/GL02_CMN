import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  exporterSvg,
  genererSvg,
  specInterventionsParSemaine,
  specIntervenantsParJour,
  verifierCheminSvg,
} from '../../src/stats/visualisation.js';
import { ErreurSaisie, JOURS } from '../../src/modele/index.js';

const PAR_JOUR = JOURS.map((jour, i) => ({ jour, nombre: i === 0 ? 2 : 1, intervenants: [] }));
const PAR_INTERVENANT = [
  { cle: 'L. Petit', nombre: 6 },
  { cle: 'S. David', nombre: 5 },
  { cle: 'C. Smith', nombre: 4 },
];
/** Textes affichés dans un SVG, dans l'ordre. */
const textes = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1].replaceAll('&#x27;', "'").replaceAll('&apos;', "'"));

describe('SPF06 – visualisations Vega-Lite', () => {
  describe('specIntervenantsParJour', () => {
    const spec = specIntervenantsParJour(PAR_JOUR, { beneficiaire: 'M. Dupont', semaine: 22 });

    it('décrit des barres verticales avec un titre et des axes en français', () => {
      expect(spec.title).toBe('Intervenants par jour — M. Dupont — semaine 22');
      expect(spec.mark.type).toBe('bar');
      expect(spec.encoding.x.title).toBe('Jour');
      expect(spec.encoding.y.title).toBe("Nombre d'intervenants");
      expect(spec.data.values).toEqual(JOURS.map((jour, i) => ({ jour, nombre: i === 0 ? 2 : 1 })));
    });

    it('impose l’ordre lundi → dimanche et des graduations entières', () => {
      expect(spec.encoding.x.sort).toEqual([...JOURS]);
      expect(spec.encoding.y.axis.tickMinStep).toBe(1);
    });
  });

  describe('specInterventionsParSemaine', () => {
    it('décrit des barres horizontales dans l’ordre du résultat, avec les valeurs', () => {
      const spec = specInterventionsParSemaine(PAR_INTERVENANT, { par: 'intervenant', semaine: 22 });
      expect(spec.title).toBe('Interventions par intervenant — semaine 22');
      expect(spec.layer.map((c) => c.mark.type)).toEqual(['bar', 'text']);
      expect(spec.encoding.y).toEqual(jasmine.objectContaining({ field: 'cle', title: 'Intervenant', sort: null }));
      expect(spec.encoding.x.axis.tickMinStep).toBe(1);
    });

    it('adapte le titre au regroupement', () => {
      expect(specInterventionsParSemaine([{ cle: 'Total', nombre: 35 }], { par: 'total', semaine: 22 }).title).toBe('Interventions au total — semaine 22');
      expect(specInterventionsParSemaine([], { par: 'domicile', semaine: 23 }).encoding.y.title).toBe('Domicile');
    });
  });

  it('verifierCheminSvg exige l’extension .svg', () => {
    expect(() => verifierCheminSvg('sorties/a.svg')).not.toThrow();
    expect(() => verifierCheminSvg('a.SVG')).not.toThrow();
    for (const chemin of ['a.png', 'a', 'svg']) expect(() => verifierCheminSvg(chemin)).withContext(chemin).toThrowError(ErreurSaisie, /\.svg/);
  });

  describe('génération SVG', () => {
    it('produit un SVG avec le titre, les jours dans l’ordre et les axes', async () => {
      const svg = await genererSvg(specIntervenantsParJour(PAR_JOUR, { beneficiaire: 'M. Dupont', semaine: 22 }));
      expect(svg.startsWith('<svg')).toBeTrue();
      const t = textes(svg);
      expect(t.filter((x) => JOURS.includes(x))).toEqual([...JOURS]);
      expect(t).toContain('Intervenants par jour — M. Dupont — semaine 22');
      expect(t).toContain("Nombre d'intervenants");
      expect(t).not.toContain('0.5');
    });

    it('garde l’ordre des barres horizontales et affiche les valeurs', async () => {
      const t = textes(await genererSvg(specInterventionsParSemaine(PAR_INTERVENANT, { par: 'intervenant', semaine: 22 })));
      expect(t.filter((x) => x.includes('.'))).toEqual(['L. Petit', 'S. David', 'C. Smith']);
      expect(t).toEqual(jasmine.arrayContaining(['6', '5', '4']));
    });

    it('exporterSvg écrit le fichier, en créant le dossier, et refuse une autre extension', async () => {
      const dossier = mkdtempSync(join(tmpdir(), 'adom-svg-'));
      const chemin = join(dossier, 'sous', 'dossier', 'graphique.svg');
      await exporterSvg(specInterventionsParSemaine(PAR_INTERVENANT, { par: 'intervenant', semaine: 22 }), chemin);
      expect(readFileSync(chemin, 'utf8')).toMatch(/^<svg[\s\S]*<\/svg>$/);
      await expectAsync(exporterSvg({}, join(dossier, 'graphique.png'))).toBeRejectedWithError(ErreurSaisie);
      expect(existsSync(join(dossier, 'graphique.png'))).toBeFalse();
    });
  });
});
