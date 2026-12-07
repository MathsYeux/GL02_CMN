import { libelleBeneficiaire, normaliserTexte } from '../modele/planning.js';
import { JOURS, NB_CRENEAUX, indexVersHeure } from '../modele/temps.js';
import { formaterCellule } from '../pla/serialiseur.js';

function ajuster(texte, largeur) {
  const caracteres = Array.from(texte.normalize('NFC'));
  if (caracteres.length > largeur) return caracteres.slice(0, largeur - 1).join('') + '…';
  return caracteres.join('') + ' '.repeat(largeur - caracteres.length);
}

/** Formate la grille hebdomadaire d’un domicile pour un terminal de 120 colonnes. */
export function formaterPlanningDomicile(planning, { complet = false, intervenant = null } = {}) {
  const nom = intervenant === null ? null : normaliserTexte(intervenant);
  let present = false;
  const tableau = [['Heure', ...JOURS]];
  const heure = (index) => indexVersHeure(index).replace(':', 'h');
  for (let index = 0; index < NB_CRENEAUX; index++) {
    const cellules = planning.grille.map((jour) => jour[index]);
    if (!complet && !cellules.some(Boolean)) continue;
    const libelles = cellules.map((cellule) => {
      if (!cellule) return '·';
      if (nom === null) return formaterCellule(cellule);
      if (cellule.intervenant && normaliserTexte(cellule.intervenant) === nom) {
        present = true;
        return formaterCellule(cellule);
      }
      return `occupé (${cellule.profession ?? 'type inconnu'})`;
    });
    tableau.push([heure(index), ...libelles]);
  }

  // Réduire les colonnes les plus longues en premier pour préserver les jours peu chargés.
  const largeurs = tableau[0].map((_, i) => Math.max(...tableau.map((ligne) => Array.from(ligne[i].normalize('NFC')).length)));
  const separateurs = JOURS.length * 3;
  while (largeurs.reduce((somme, largeur) => somme + largeur, separateurs) > 120) {
    largeurs[largeurs.indexOf(Math.max(...largeurs))]--;
  }
  const lignes = [`Planning semaine ${planning.semaine} — ${libelleBeneficiaire(planning)} — ${planning.adresse}`];
  for (const ligne of tableau) lignes.push(ligne.map((texte, i) => ajuster(texte, largeurs[i])).join(' | ').trimEnd());
  if (nom !== null && !present) lignes.push(`Information : ${intervenant} n’intervient pas dans ce domicile cette semaine.`);
  for (const anomalie of planning.anomalies) {
    lignes.push(`Avertissement : ligne ${anomalie.ligne}, ${JOURS[anomalie.jour]} à ${heure(anomalie.creneau)} — ${anomalie.message}.`);
  }
  return lignes.join('\n');
}
