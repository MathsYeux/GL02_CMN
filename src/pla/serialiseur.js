/**
 * Écriture des fichiers .pla.
 */
import { writeFileSync } from 'node:fs';
import { JOURS } from '../modele/temps.js';
import { libelleBeneficiaire } from '../modele/planning.js';

/**
 * Texte d'une cellule.
 * @param {import('../modele/planning.js').Cellule|null} cellule
 * @returns {string} « vide », « Infirmière (C. Smith) », ou une cellule incomplète telle qu'elle a été lue
 */
export function formaterCellule(cellule) {
  if (!cellule) return 'vide';
  if (cellule.profession && cellule.intervenant) return `${cellule.profession} (${cellule.intervenant})`;
  if (cellule.profession) return cellule.profession;
  return `(${cellule.intervenant})`;
}

/**
 * Contenu d'un fichier .pla (fins de ligne CRLF).
 * `parserPla(ecrirePla(p), p.fichier)` redonne un planning identique à `p`.
 * @param {import('../modele/planning.js').PlanningDomicile} planning
 * @returns {string}
 */
export function ecrirePla(planning) {
  const lignes = [`${libelleBeneficiaire(planning)} - - ${planning.adresse}`, JOURS.join(';')];
  const nbCreneaux = planning.grille[0].length;
  for (let creneau = 0; creneau < nbCreneaux; creneau++) {
    lignes.push(planning.grille.map((creneaux) => formaterCellule(creneaux[creneau])).join(';'));
  }
  return lignes.join('\r\n') + '\r\n';
}

/**
 * Écrit un planning dans un fichier.
 * @param {string} chemin
 * @param {import('../modele/planning.js').PlanningDomicile} planning
 */
export function ecrireFichierPla(chemin, planning) {
  writeFileSync(chemin, ecrirePla(planning), 'utf8');
}
