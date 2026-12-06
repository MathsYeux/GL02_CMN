/**
 * SPF01 — présentation des conflits (texte au format du CDC, ou JSON).
 */
import { JOURS, plageHoraire } from '../modele/temps.js';

const LIBELLES_TYPE = {
  chevauchement: "chevauchement d'interventions pour un même intervenant",
  indisponibilite: 'intervention pendant une indisponibilité externe',
};

/**
 * Énumération en français : « A », « A et B », « A, B et C ».
 * @param {string[]} elements
 * @returns {string}
 */
export function enumerer(elements) {
  if (elements.length <= 1) return elements.join('');
  return `${elements.slice(0, -1).join(', ')} et ${elements.at(-1)}`;
}

/**
 * Une ligne de rapport, au format de l'exemple du CDC (SPF01).
 * @param {import('./detection.js').Conflit} conflit
 * @returns {string}
 * @example
 * // Conflit détecté : Jour : lundi / Horaire : 09h00-10h00 / Intervenant : C. Smith /
 * // Bénéficiaires : M. Jack et Mme Dupont / Type : chevauchement d'interventions pour un même intervenant
 */
export function formaterConflit(conflit) {
  const beneficiaires = [...new Set(conflit.beneficiaires)];
  const type = conflit.libelleExterne
    ? `${LIBELLES_TYPE[conflit.type]} (${conflit.libelleExterne})`
    : LIBELLES_TYPE[conflit.type];
  return [
    `Conflit détecté : Jour : ${JOURS[conflit.jour]}`,
    `Horaire : ${plageHoraire(conflit.debut, conflit.fin)}`,
    `Intervenant : ${conflit.intervenant}`,
    `${beneficiaires.length > 1 ? 'Bénéficiaires' : 'Bénéficiaire'} : ${enumerer(beneficiaires)}`,
    `Type : ${type}`,
  ].join(' / ');
}

/**
 * Rapport complet d'une semaine.
 * @param {import('./detection.js').Conflit[]} conflits
 * @param {number} semaine
 * @returns {string}
 */
export function formaterRapport(conflits, semaine) {
  if (conflits.length === 0) return `Aucun conflit détecté pour la semaine ${semaine}.`;
  const titre = `${conflits.length} conflit${conflits.length > 1 ? 's' : ''} détecté${conflits.length > 1 ? 's' : ''} pour la semaine ${semaine} :`;
  return [titre, '', ...conflits.map(formaterConflit)].join('\n');
}

/**
 * Rapport au format JSON (pour un autre programme ou le futur portail départemental).
 * @param {import('./detection.js').Conflit[]} conflits
 * @param {number} semaine
 * @returns {string}
 */
export function rapportJson(conflits, semaine) {
  return JSON.stringify(
    {
      semaine,
      nombre: conflits.length,
      conflits: conflits.map((c) => ({
        type: c.type,
        jour: JOURS[c.jour],
        horaire: plageHoraire(c.debut, c.fin),
        debut: c.debut,
        fin: c.fin,
        intervenant: c.intervenant,
        beneficiaires: c.beneficiaires,
        fichiers: c.fichiers,
        libelleExterne: c.libelleExterne,
      })),
    },
    null,
    2,
  );
}
