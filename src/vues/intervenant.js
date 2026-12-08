/**
 * SPF05 — planning hebdomadaire d'un intervenant (ticket M02).
 *
 * Il n'existe pas de fichier par intervenant : son planning est calculé à partir
 * de tous les plannings de domicile de la semaine, ce qui garantit qu'il reste
 * cohérent avec eux (voir docs/ECARTS.md, E8).
 *
 * @typedef {Object} Presence un domicile où l'intervenant est planifié
 * @property {string} beneficiaire ex. « M. Jack »
 * @property {string} adresse
 * @property {string|null} profession
 *
 * @typedef {Object} CaseIntervenant contenu d'un créneau du planning d'un intervenant
 * @property {'intervention'|'conflit'|'externe'} type
 *   « intervention » : un seul domicile ; « externe » : seulement une indisponibilité externe ;
 *   « conflit » : plusieurs domiciles, ou un domicile pendant une indisponibilité externe
 * @property {Presence[]} domiciles domiciles où l'intervenant est planifié sur ce créneau
 * @property {string|null} externe libellé de l'indisponibilité externe (« » si elle n'a pas de libellé), null s'il n'y en a pas
 */
import {
  JOURS,
  NB_CRENEAUX,
  NB_JOURS,
  indexVersHeure,
  libelleBeneficiaire,
  normaliserTexte,
  plageHoraire,
  toutesLesInterventions,
} from '../modele/index.js';
import { formaterTableau } from './tableau.js';

/**
 * Construit la grille 7 × 48 du planning d'un intervenant.
 * @param {import('../modele/planning.js').PlanningDomicile[]} plannings plannings de domicile de la semaine
 * @param {string} intervenant ex. « C. Smith » (casse et accents ignorés)
 * @param {import('../conflits/detection.js').Indisponibilite[]} [indisponibilites] indisponibilités externes (SPF03, ticket M04)
 * @returns {(CaseIntervenant|null)[][]} grille[jour][creneau], null = créneau libre
 */
export function construirePlanningIntervenant(plannings, intervenant, indisponibilites = []) {
  const cle = normaliserTexte(intervenant);
  const grille = Array.from({ length: NB_JOURS }, () => Array(NB_CRENEAUX).fill(null));

  for (let jour = 0; jour < NB_JOURS; jour++) {
    for (let creneau = 0; creneau < NB_CRENEAUX; creneau++) {
      const domiciles = plannings
        .filter((p) => {
          const nom = p.grille[jour][creneau]?.intervenant;
          return nom && normaliserTexte(nom) === cle;
        })
        .map((p) => ({ beneficiaire: libelleBeneficiaire(p), adresse: p.adresse, profession: p.grille[jour][creneau].profession }));
      const indispo = indisponibilites.find(
        (i) => normaliserTexte(i.intervenant) === cle && i.jour === jour && i.debut <= creneau && creneau < i.fin,
      );
      const externe = indispo ? indispo.libelle ?? '' : null;
      if (domiciles.length === 0 && externe === null) continue;

      let type = 'conflit';
      if (domiciles.length === 1 && externe === null) type = 'intervention';
      else if (domiciles.length === 0) type = 'externe';
      grille[jour][creneau] = { type, domiciles, externe };
    }
  }
  return grille;
}

/**
 * Texte court d'une case, pour la grille.
 * @param {CaseIntervenant} cellule
 * @returns {string} ex. « M. Jack (Infirmière) », « CONFLIT : M. Jack / Mme Dupont », « Indisponible (Cabinet) »
 */
export function texteCase(cellule) {
  const externe = cellule.externe ? `Indisponible (${cellule.externe})` : 'Indisponible';
  if (cellule.type === 'externe') return externe;
  if (cellule.type === 'intervention') {
    const [{ beneficiaire, profession }] = cellule.domiciles;
    return profession ? `${beneficiaire} (${profession})` : beneficiaire;
  }
  const parties = cellule.domiciles.map((d) => d.beneficiaire);
  if (cellule.externe !== null) parties.push(externe);
  return `CONFLIT : ${parties.join(' / ')}`;
}

/**
 * Découpe la grille en blocs de créneaux consécutifs identiques, jour par jour.
 * @param {(CaseIntervenant|null)[][]} grille
 * @returns {{ jour: number, debut: number, fin: number, cellule: CaseIntervenant }[]} fin exclusive
 */
export function blocsDeLaSemaine(grille) {
  const blocs = [];
  grille.forEach((creneaux, jour) => {
    let enCours = null;
    creneaux.forEach((cellule, creneau) => {
      if (enCours && cellule && JSON.stringify(cellule) === JSON.stringify(enCours.cellule)) {
        enCours.fin = creneau + 1;
        return;
      }
      enCours = cellule ? { jour, debut: creneau, fin: creneau + 1, cellule } : null;
      if (enCours) blocs.push(enCours);
    });
  });
  return blocs;
}

/**
 * Résumé de la semaine d'un intervenant.
 * @param {import('../modele/planning.js').PlanningDomicile[]} plannings
 * @param {string} intervenant
 * @returns {{ interventions: number, minutes: number, domiciles: number }}
 *   minutes planifiées (deux interventions en conflit comptent toutes les deux)
 */
export function resumerSemaine(plannings, intervenant) {
  const cle = normaliserTexte(intervenant);
  const siennes = toutesLesInterventions(plannings).filter((i) => i.intervenant && normaliserTexte(i.intervenant) === cle);
  return {
    interventions: siennes.length,
    minutes: siennes.reduce((total, i) => total + (i.fin - i.debut) * 30, 0),
    domiciles: new Set(siennes.map((i) => i.fichier)).size,
  };
}

/**
 * Durée lisible : 30 → « 30 min », 60 → « 1 h », 270 → « 4 h 30 ».
 * @param {number} minutes
 * @returns {string}
 */
export function formaterDuree(minutes) {
  const heures = Math.floor(minutes / 60);
  const reste = minutes % 60;
  if (heures === 0) return `${reste} min`;
  return reste === 0 ? `${heures} h` : `${heures} h ${String(reste).padStart(2, '0')}`;
}

/**
 * Lignes d'avertissement pour les cellules incomplètes de la semaine (non prises en compte).
 * @param {import('../modele/planning.js').PlanningDomicile[]} plannings
 * @returns {string[]}
 */
export function avertissementsAnomalies(plannings) {
  return plannings.flatMap((p) =>
    p.anomalies.map(
      (a) => `Avertissement : ${p.fichier}, ligne ${a.ligne} (${JOURS[a.jour]} à ${indexVersHeure(a.creneau)}) — ${a.message}, cellule non prise en compte.`,
    ),
  );
}

/**
 * Formate le planning d'un intervenant pour le terminal.
 * @param {(CaseIntervenant|null)[][]} grille résultat de construirePlanningIntervenant
 * @param {Object} options
 * @param {string} options.intervenant nom affiché
 * @param {number} options.semaine
 * @param {boolean} [options.complet] grille : afficher les 48 créneaux
 * @param {boolean} [options.liste] affichage chronologique avec les adresses, au lieu de la grille
 * @param {number} [options.largeurMax] largeur du terminal (grille)
 * @param {{ interventions: number, minutes: number, domiciles: number }} [options.resume] résultat de resumerSemaine
 * @param {string[]} [options.avertissements] lignes ajoutées à la fin
 * @returns {string}
 */
export function formaterPlanningIntervenant(
  grille,
  { intervenant, semaine, complet = false, liste = false, largeurMax, resume, avertissements = [] },
) {
  const lignes = [`Planning semaine ${semaine} — ${intervenant}`];
  const blocs = blocsDeLaSemaine(grille);

  if (blocs.length === 0 && (liste || !complet)) {
    lignes.push('Aucune intervention cette semaine.');
  } else if (liste) {
    JOURS.forEach((nomJour, jour) => {
      lignes.push(nomJour[0].toUpperCase() + nomJour.slice(1));
      const duJour = blocs.filter((b) => b.jour === jour);
      if (duJour.length === 0) lignes.push('  (aucune intervention)');
      for (const { debut, fin, cellule } of duJour) lignes.push(`  ${plageHoraire(debut, fin)}  ${texteListe(cellule)}`);
    });
  } else {
    const tableau = [['Heure', ...JOURS]];
    for (let creneau = 0; creneau < NB_CRENEAUX; creneau++) {
      const cellules = grille.map((jour) => jour[creneau]);
      if (!complet && !cellules.some(Boolean)) continue;
      tableau.push([indexVersHeure(creneau), ...cellules.map((c) => (c ? texteCase(c) : '·'))]);
    }
    lignes.push(...formaterTableau(tableau, largeurMax));
  }

  if (resume && resume.interventions > 0) {
    const conflits = blocs.filter((b) => b.cellule.type === 'conflit').length;
    const s = (n) => (n > 1 ? 's' : '');
    lignes.push(
      `Total : ${resume.interventions} intervention${s(resume.interventions)} (${formaterDuree(resume.minutes)}) ` +
        `chez ${resume.domiciles} domicile${s(resume.domiciles)}` +
        (conflits > 0 ? `, dont ${conflits} conflit${s(conflits)} (voir « adom conflits »).` : '.'),
    );
  }
  lignes.push(...avertissements);
  return lignes.join('\n');
}

/** Texte d'un bloc dans l'affichage --liste, avec les adresses. */
function texteListe(cellule) {
  if (cellule.type === 'intervention') {
    const [{ beneficiaire, adresse, profession }] = cellule.domiciles;
    return `${profession ?? 'Intervention'} chez ${beneficiaire} — ${adresse}`;
  }
  return texteCase(cellule);
}
