/**
 * SPF06 — visualisations des statistiques en SVG avec Vega-Lite (ticket E04).
 *
 * On décrit chaque graphique par une « spec » Vega-Lite (un objet JSON), que Vega
 * transforme ensuite en image SVG. Les specs sont des fonctions pures, faciles à tester ;
 * seul exporterSvg écrit un fichier.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, extname } from 'node:path';
import { ErreurSaisie } from '../modele/erreurs.js';
import { JOURS } from '../modele/temps.js';

const SCHEMA = 'https://vega.github.io/schema/vega-lite/v6.json';
const CONFIG = {
  font: 'sans-serif',
  title: { fontSize: 15, anchor: 'start', offset: 12 },
  axis: { labelFontSize: 12, titleFontSize: 12 },
  bar: { color: '#3b6ea5' },
};
const LIBELLES_PAR = { total: 'au total', domicile: 'par domicile', intervenant: 'par intervenant' };

/**
 * Spec du nombre d'intervenants différents chaque jour chez un bénéficiaire (barres verticales).
 * @param {Array<{ jour: string, nombre: number }>} resultat résultat de intervenantsParJour (7 jours)
 * @param {{ beneficiaire: string, semaine: number }} contexte
 * @returns {Object} spec Vega-Lite
 */
export function specIntervenantsParJour(resultat, { beneficiaire, semaine }) {
  return {
    $schema: SCHEMA,
    title: `Intervenants par jour — ${beneficiaire} — semaine ${semaine}`,
    width: 420,
    height: 260,
    data: { values: resultat.map(({ jour, nombre }) => ({ jour, nombre })) },
    mark: { type: 'bar', tooltip: true },
    encoding: {
      // Sans « sort », Vega-Lite rangerait les jours par ordre alphabétique (dimanche, jeudi, lundi…).
      x: { field: 'jour', type: 'nominal', title: 'Jour', sort: [...JOURS], axis: { labelAngle: 0 } },
      // tickMinStep : pas de « demi-intervenant » sur l'axe.
      y: { field: 'nombre', type: 'quantitative', title: "Nombre d'intervenants", axis: { tickMinStep: 1, format: 'd' } },
    },
    config: CONFIG,
  };
}

/**
 * Spec du nombre d'interventions de la semaine (barres horizontales, dans l'ordre du résultat).
 * @param {Array<{ cle: string, nombre: number }>} resultat résultat de interventionsParSemaine (déjà trié)
 * @param {{ par: 'total'|'domicile'|'intervenant', semaine: number }} contexte
 * @returns {Object} spec Vega-Lite
 */
export function specInterventionsParSemaine(resultat, { par, semaine }) {
  const titreAxe = { total: '', domicile: 'Domicile', intervenant: 'Intervenant' }[par];
  return {
    $schema: SCHEMA,
    title: `Interventions ${LIBELLES_PAR[par]} — semaine ${semaine}`,
    width: 420,
    height: { step: 26 },
    data: { values: resultat.map(({ cle, nombre }) => ({ cle, nombre })) },
    layer: [
      { mark: { type: 'bar', tooltip: true } },
      // Valeur écrite au bout de chaque barre.
      { mark: { type: 'text', align: 'left', dx: 4 }, encoding: { text: { field: 'nombre', type: 'quantitative' } } },
    ],
    encoding: {
      // Les données arrivent déjà triées (nombre décroissant, puis nom) : on garde cet ordre.
      y: { field: 'cle', type: 'nominal', title: titreAxe, sort: null },
      x: { field: 'nombre', type: 'quantitative', title: "Nombre d'interventions", axis: { tickMinStep: 1, format: 'd' } },
    },
    config: CONFIG,
  };
}

/**
 * Vérifie qu'un chemin de graphique se termine par .svg.
 * @param {string} chemin
 * @throws {ErreurSaisie}
 */
export function verifierCheminSvg(chemin) {
  if (extname(String(chemin)).toLowerCase() !== '.svg') {
    throw new ErreurSaisie(`Le graphique doit être un fichier .svg (reçu : « ${chemin} »).`);
  }
}

/**
 * Transforme une spec Vega-Lite en image SVG.
 * Vega n'est chargé qu'ici, pour que les autres commandes restent rapides.
 * @param {Object} spec spec Vega-Lite
 * @returns {Promise<string>} texte SVG
 */
export async function genererSvg(spec) {
  const [vl, vega] = await Promise.all([import('vega-lite'), import('vega')]);
  const vue = new vega.View(vega.parse(vl.compile(spec).spec), { renderer: 'none' });
  return vue.toSVG();
}

/**
 * Écrit le graphique d'une spec dans un fichier SVG (le dossier est créé si besoin).
 * @param {Object} spec spec Vega-Lite
 * @param {string} chemin fichier .svg
 * @returns {Promise<void>}
 * @throws {ErreurSaisie} si le chemin ne finit pas par .svg
 */
export async function exporterSvg(spec, chemin) {
  verifierCheminSvg(chemin);
  const svg = await genererSvg(spec);
  await mkdir(dirname(chemin), { recursive: true });
  await writeFile(chemin, svg, 'utf8');
}
