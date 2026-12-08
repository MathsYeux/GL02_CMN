import { JOURS, libelleBeneficiaire, regrouperInterventions } from '../modele/index.js';
import { ErreurDonneesManquantes } from '../modele/erreurs.js';

const MESSAGE_CDC =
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
 * @param {import('../modele/planning.js').PlanningDomicile} planning
 * @returns {Array<{ jour: string, nombre: number, intervenants: string[] }>}
 */
export function intervenantsParJour(planning) {
  const interventions = regrouperInterventions(planning);
  const parJour = Array.from({ length: JOURS.length }, () => new Set());

  for (const inv of interventions) {
    if (inv.intervenant && Number.isInteger(inv.jour) && inv.jour >= 0 && inv.jour < JOURS.length) {
      parJour[inv.jour].add(inv.intervenant);
    }
  }

  return JOURS.map((jour, index) => {
    const intervenants = Array.from(parJour[index]);
    return {
      jour,
      nombre: intervenants.length,
      intervenants,
    };
  });
}

/**
 * Calcule le nombre d'interventions dans la semaine selon 'total', 'domicile' ou 'intervenant'.
 * @param {Array<import('../modele/planning.js').PlanningDomicile>} plannings
 * @param {'total'|'domicile'|'intervenant'} [par='total']
 * @returns {Array<{ cle: string, nombre: number }>}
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
    const interventions = regrouperInterventions(planning);
    const domicileParDefaut = libelleBeneficiaire(planning);

    for (const inv of interventions) {
      const cle = par === 'domicile' ? (inv.beneficiaire || domicileParDefaut) : inv.intervenant;
      if (!cle) continue;
      compteurs.set(cle, (compteurs.get(cle) ?? 0) + 1);
    }
  }

  const entrees = Array.from(compteurs.entries()).map(([cle, nombre]) => ({ cle, nombre }));
  return trierStats(entrees);
}

/**
 * Vérifie que les plannings ne contiennent pas d'anomalies ou de champs requis manquants.
 * @param {Array<import('../modele/planning.js').PlanningDomicile>} plannings
 */
export function verifierDonnees(plannings) {
  for (const planning of plannings) {
    const fichier = planning.fichier || 'fichier inconnu';

    if (Array.isArray(planning.anomalies) && planning.anomalies.length > 0) {
      const premiere = planning.anomalies[0];
      const ligneInfo = premiere.ligne != null ? `ligne ${premiere.ligne}` : 'ligne inconnue';
      throw new ErreurDonneesManquantes(`${MESSAGE_CDC} (${fichier}, ${ligneInfo})`);
    }

    const interventions = regrouperInterventions(planning);
    for (const inv of interventions) {
      const intervenantManquant = !inv.intervenant || String(inv.intervenant).trim() === '';
      const professionManquante = !inv.profession || String(inv.profession).trim() === '';

      if (intervenantManquant || professionManquante) {
        throw new ErreurDonneesManquantes(`${MESSAGE_CDC} (${fichier}, ligne inconnue)`);
      }
    }
  }
}