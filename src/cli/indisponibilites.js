/**
 * Indisponibilités externes pour une commande de la CLI (SPF03, ticket M04).
 */
import { aDesAgendasExternes, chargerIndisponibilites } from '../import/index.js';
import { resoudreAnnee } from './options.js';

/**
 * Indisponibilités des agendas importés dans un dossier, pour une semaine.
 * L'année (--annee ou règle par défaut) n'est calculée que s'il y a des agendas :
 * sans agenda importé, une commande se comporte exactement comme avant l'import.
 * @param {string} dossier dossier des plannings
 * @param {{ semaine: number, annee?: number }} options options de la commande
 * @returns {import('../conflits/detection.js').Indisponibilite[]}
 */
export function indisponibilitesDuDossier(dossier, { semaine, annee }) {
  if (!aDesAgendasExternes(dossier)) return [];
  return chargerIndisponibilites(dossier, semaine, resoudreAnnee({ semaine, annee }));
}
