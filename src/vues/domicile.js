/**
 * SPF04 — affichage du planning hebdomadaire d'un domicile.
 */
import { JOURS, NB_CRENEAUX, indexVersHeure, libelleBeneficiaire, normaliserTexte } from '../modele/index.js';
import { formaterTableau } from './tableau.js';

/**
 * Texte d'une case occupée, nom de l'intervenant en premier pour qu'une case
 * étroite coupe la profession plutôt que le nom.
 * @param {import('../modele/planning.js').Cellule} cellule
 * @returns {string} ex. « C. Smith (Infirmière) » ; une cellule incomplète donne ce qui est connu
 */
export function texteCellule(cellule) {
  if (cellule.intervenant && cellule.profession) return `${cellule.intervenant} (${cellule.profession})`;
  return cellule.intervenant ?? cellule.profession ?? '?';
}

/**
 * Formate la grille hebdomadaire d'un domicile pour le terminal.
 * @param {import('../modele/planning.js').PlanningDomicile} planning
 * @param {Object} [options]
 * @param {boolean} [options.complet] afficher les 48 créneaux, y compris les lignes entièrement libres
 * @param {string|null} [options.intervenant] vue d'un intervenant : ses créneaux en clair,
 *   seule la profession apparaît pour les autres
 * @param {number} [options.largeurMax] largeur maximale d'une ligne (largeur du terminal)
 * @returns {string} texte à afficher, avec les avertissements sous le tableau
 */
export function formaterPlanningDomicile(planning, { complet = false, intervenant = null, largeurMax } = {}) {
  const nom = intervenant === null ? null : normaliserTexte(intervenant);
  let present = false;
  const tableau = [['Heure', ...JOURS]];
  for (let index = 0; index < NB_CRENEAUX; index++) {
    const cellules = planning.grille.map((jour) => jour[index]);
    if (!complet && !cellules.some(Boolean)) continue;
    const libelles = cellules.map((cellule) => {
      if (!cellule) return '·';
      if (nom === null) return texteCellule(cellule);
      if (cellule.intervenant && normaliserTexte(cellule.intervenant) === nom) {
        present = true;
        return texteCellule(cellule);
      }
      return `occupé (${cellule.profession ?? 'type inconnu'})`;
    });
    tableau.push([indexVersHeure(index), ...libelles]);
  }

  const lignes = [`Planning semaine ${planning.semaine} — ${libelleBeneficiaire(planning)} — ${planning.adresse}`];
  if (tableau.length === 1) lignes.push('Aucune intervention cette semaine.');
  else lignes.push(...formaterTableau(tableau, largeurMax));
  if (nom !== null && !present) lignes.push(`Information : ${intervenant} n’intervient pas dans ce domicile cette semaine.`);
  for (const anomalie of planning.anomalies) {
    lignes.push(`Avertissement : ligne ${anomalie.ligne}, ${JOURS[anomalie.jour]} à ${indexVersHeure(anomalie.creneau)} — ${anomalie.message}.`);
  }
  return lignes.join('\n');
}
