/**
 * SPF06 — calcul des statistiques d'interventions (ticket E03).
 */
import { JOURS, comparerTextes, libelleBeneficiaire, regrouperInterventions } from '../modele/index.js';
import { ErreurDonneesManquantes } from '../modele/erreurs.js';

/** Message imposé par le CDC (SPF06, gestion des erreurs). */
export const MESSAGE_CDC =
  'Données manquantes dans le fichier, veuillez le vérifier et le compléter.';

function trierStats(entrees) {
  return [...entrees].sort((a, b) => {
    if (b.nombre !== a.nombre) {
      return b.nombre - a.nombre;
    }
    return String(a.cle).localeCompare(String(b.cle), 'fr', { sensitivity: 'base' });
  });
}

/**
 * Calcule les intervenants distincts pour chacun des 7 jours (lundi -> dimanche).
 * Un intervenant venu deux fois le même jour ne compte qu'une fois.
 * @param {import('../modele/planning.js').PlanningDomicile} planning
 * @returns {Array<{ jour: string, nombre: number, intervenants: string[] }>} intervenants triés par ordre alphabétique
 */
export function intervenantsParJour(planning) {
  const interventions = regrouperInterventions(planning);
  const parJour = Array.from({ length: JOURS.length }, () => new Set());

  for (const inv of interventions) {
    if (inv.intervenant) parJour[inv.jour].add(inv.intervenant);
  }

  return JOURS.map((jour, index) => {
    const intervenants = Array.from(parJour[index]).sort(comparerTextes);
    return {
      jour,
      nombre: intervenants.length,
      intervenants,
    };
  });
}

/**
 * Calcule le nombre d'interventions dans la semaine selon 'total', 'domicile' ou 'intervenant'.
 * Une intervention = des créneaux consécutifs du même intervenant, le même jour (regrouperInterventions).
 * @param {Array<import('../modele/planning.js').PlanningDomicile>} plannings
 * @param {'total'|'domicile'|'intervenant'} [par='total']
 * @returns {Array<{ cle: string, nombre: number }>} trié par nombre décroissant, puis par clé
 */
export function interventionsParSemaine(plannings, par = 'total') {
  if (par === 'total') {
    const total = plannings.reduce(
      (somme, planning) => somme + regrouperInterventions(planning).length,
      0,
    );
    return [{ cle: 'Total', nombre: total }];
  }

  const compteurs = new Map();

  for (const planning of plannings) {
    for (const inv of regrouperInterventions(planning)) {
      const cle = par === 'domicile' ? libelleBeneficiaire(planning) : inv.intervenant;
      if (!cle) continue;
      compteurs.set(cle, (compteurs.get(cle) ?? 0) + 1);
    }
  }

  const entrees = Array.from(compteurs.entries()).map(([cle, nombre]) => ({ cle, nombre }));
  return trierStats(entrees);
}

/**
 * Vérifie qu'aucun planning ne contient de cellule incomplète (anomalie du parseur).
 * @param {Array<import('../modele/planning.js').PlanningDomicile>} plannings plannings utilisés par le calcul
 * @throws {ErreurDonneesManquantes} message du CDC, suivi du fichier et de la ligne de la première anomalie
 */
export function verifierDonnees(plannings) {
  for (const planning of plannings) {
    const [premiere] = planning.anomalies;
    if (premiere) {
      throw new ErreurDonneesManquantes(`${MESSAGE_CDC} (${planning.fichier}, ligne ${premiere.ligne})`);
    }
  }
}
