/**
 * Modification des créneaux d'un planning de domicile (SPF04 / SPF05, ticket M03).
 *
 * Les fonctions de ce module sont pures : elles calculent le nouveau planning et
 * contrôlent la demande, l'écriture du fichier est faite par la commande « modifier ».
 *
 * @typedef {Object} Demande créneaux à modifier, le même jour
 * @property {number} jour 0 (lundi) à 6
 * @property {number} debut premier créneau
 * @property {number} fin créneau de fin, exclusif
 * @property {import('../modele/planning.js').Cellule|null} intervention à placer ; null pour libérer les créneaux
 */
import { ErreurConflit, ErreurSaisie } from '../modele/erreurs.js';
import { JOURS, NB_CRENEAUX, heureVersIndex, indexVersHeure, plageHoraire } from '../modele/temps.js';
import { libelleBeneficiaire, normaliserTexte } from '../modele/planning.js';
import { analyserCellule, formaterCellule } from '../pla/index.js';
import { formaterConflit, verifierCreneau } from '../conflits/index.js';

/**
 * Lit le texte d'une intervention saisi par l'utilisateur, avec la même règle que le parseur .pla.
 * @param {string} texte ex. « Infirmière (C. Smith) »
 * @returns {import('../modele/planning.js').Cellule}
 * @throws {ErreurSaisie} si le texte est mal formé ou incomplet
 */
export function analyserIntervention(texte) {
  const attendu = 'attendu : « Profession (I. Nom) », ex. « Infirmière (C. Smith) »';
  let resultat;
  try {
    resultat = analyserCellule(String(texte));
  } catch (e) {
    throw new ErreurSaisie(`Intervention invalide : ${e.message} (${attendu}).`);
  }
  if (!resultat.cellule || resultat.anomalie) {
    throw new ErreurSaisie(`Intervention invalide : « ${texte} » (${attendu}).`);
  }
  return resultat.cellule;
}

/**
 * Construit et valide une demande à partir des options de la commande.
 * @param {{ jour: number, debut: string, fin: string, intervention?: string, vider?: boolean }} options
 * @returns {Demande}
 * @throws {ErreurSaisie}
 */
export function construireDemande({ jour, debut, fin, intervention, vider }) {
  if (Boolean(intervention) === Boolean(vider)) {
    throw new ErreurSaisie('Indiquez soit --intervention "Profession (I. Nom)", soit --vider (et pas les deux).');
  }
  const indexDebut = heureVersIndex(debut);
  const indexFin = heureVersIndex(fin);
  if (indexDebut >= indexFin) {
    throw new ErreurSaisie(`L'heure de début (${indexVersHeure(indexDebut)}) doit précéder l'heure de fin (${indexVersHeure(indexFin)}).`);
  }
  if (indexDebut >= NB_CRENEAUX) throw new ErreurSaisie('L’heure de début doit être au plus 23h30.');
  return { jour, debut: indexDebut, fin: indexFin, intervention: vider ? null : analyserIntervention(intervention) };
}

/**
 * Vérifie qu'un intervenant (mode --en-tant-que) a le droit de faire la demande :
 * il ne place que ses propres interventions et ne touche que des créneaux libres ou les siens
 * (« cases grisées » du CDC). Le nom des autres intervenants n'est pas révélé.
 * @param {import('../modele/planning.js').PlanningDomicile} planning
 * @param {Demande} demande
 * @param {string} enTantQue nom de l'intervenant
 * @throws {ErreurSaisie}
 */
export function verifierDroits(planning, demande, enTantQue) {
  const moi = normaliserTexte(enTantQue);
  if (demande.intervention && normaliserTexte(demande.intervention.intervenant) !== moi) {
    throw new ErreurSaisie(`En tant que ${enTantQue}, vous ne pouvez placer que vos propres interventions.`);
  }
  for (let creneau = demande.debut; creneau < demande.fin; creneau++) {
    const cellule = planning.grille[demande.jour][creneau];
    if (cellule && (!cellule.intervenant || normaliserTexte(cellule.intervenant) !== moi)) {
      throw new ErreurSaisie(
        `Le créneau ${JOURS[demande.jour]} ${indexVersHeure(creneau)} est occupé par une autre intervention ` +
          `(${cellule.profession ?? 'type inconnu'}) : modification refusée en tant que ${enTantQue}.`,
      );
    }
  }
}

/**
 * Applique la demande sur une copie du planning (le planning d'origine n'est pas modifié).
 * @param {import('../modele/planning.js').PlanningDomicile} planning
 * @param {Demande} demande
 * @returns {import('../modele/planning.js').PlanningDomicile} nouveau planning ; les anomalies des créneaux remplacés disparaissent
 */
export function modifierCreneaux(planning, { jour, debut, fin, intervention }) {
  const grille = planning.grille.map((creneaux) => [...creneaux]);
  for (let creneau = debut; creneau < fin; creneau++) grille[jour][creneau] = intervention ? { ...intervention } : null;
  const anomalies = planning.anomalies.filter((a) => !(a.jour === jour && a.creneau >= debut && a.creneau < fin));
  return { ...planning, grille, anomalies };
}

/**
 * Contrôle complet d'une modification : droits, conflits, puis calcul du nouveau planning.
 * @param {import('../modele/planning.js').PlanningDomicile[]} plannings plannings de la semaine
 * @param {import('../modele/planning.js').PlanningDomicile} planning domicile modifié (élément de `plannings`)
 * @param {Demande} demande
 * @param {{ enTantQue?: string, forcer?: boolean, indisponibilites?: import('../conflits/detection.js').Indisponibilite[] }} [options]
 * @returns {{ planning: import('../modele/planning.js').PlanningDomicile, conflits: import('../conflits/detection.js').Conflit[], change: boolean }}
 *   `conflits` n'est non vide qu'avec `forcer`
 * @throws {ErreurSaisie} droits insuffisants
 * @throws {ErreurConflit} si la modification crée un conflit et que `forcer` est faux
 */
export function preparerModification(plannings, planning, demande, { enTantQue, forcer = false, indisponibilites = [] } = {}) {
  if (enTantQue) verifierDroits(planning, demande, enTantQue);

  const conflits = demande.intervention
    ? verifierCreneau(plannings, { fichier: planning.fichier, ...demande, intervenant: demande.intervention.intervenant }, indisponibilites)
    : [];
  if (conflits.length > 0 && !forcer) {
    throw new ErreurConflit(
      [
        `Modification refusée : elle créerait ${conflits.length > 1 ? `${conflits.length} conflits` : 'un conflit'}.`,
        ...conflits.map(formaterConflit),
        'Ajoutez --forcer pour l’appliquer quand même.',
      ].join('\n'),
      conflits,
    );
  }

  const nouveau = modifierCreneaux(planning, demande);
  const change = JSON.stringify(nouveau.grille[demande.jour]) !== JSON.stringify(planning.grille[demande.jour]);
  return { planning: nouveau, conflits, change };
}

/**
 * Phrase de résumé d'une modification.
 * @param {import('../modele/planning.js').PlanningDomicile} planning
 * @param {Demande} demande
 * @returns {string} ex. « Modifié : lundi 09h00-10h00 chez M. Jack → Infirmière (C. Smith) »
 */
export function resumerModification(planning, { jour, debut, fin, intervention }) {
  const cible = intervention ? formaterCellule(intervention) : 'créneaux libérés';
  return `Modifié : ${JOURS[jour]} ${plageHoraire(debut, fin)} chez ${libelleBeneficiaire(planning)} → ${cible}`;
}
