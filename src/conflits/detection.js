/**
 * SPF01 — détection des conflits entre plannings.
 *
 * Une cellule .pla ne contient qu'une intervention : il ne peut donc pas y avoir
 * de conflit à l'intérieur d'un même domicile. Un conflit, c'est :
 * - « chevauchement » : un même intervenant dans deux domiciles (ou plus) sur le même créneau ;
 * - « indisponibilite » : un intervenant planifié pendant une indisponibilité externe
 *   (agenda .ics importé, SPF03).
 *
 * @typedef {Object} Indisponibilite créneaux où un intervenant est pris en dehors d'Adom
 * @property {string} intervenant ex. « C. Smith »
 * @property {number} jour 0 (lundi) à 6
 * @property {number} debut premier créneau
 * @property {number} fin créneau de fin, exclusif
 * @property {string} [libelle] ex. « Cabinet libéral »
 *
 * @typedef {Object} Conflit
 * @property {'chevauchement'|'indisponibilite'} type
 * @property {number} jour 0 (lundi) à 6
 * @property {number} debut premier créneau en conflit
 * @property {number} fin créneau de fin, exclusif (les créneaux consécutifs sont fusionnés)
 * @property {string} intervenant
 * @property {string[]} beneficiaires domiciles concernés, ex. ['M. Jack', 'Mme Dupont']
 * @property {string[]} fichiers fichiers .pla concernés, dans le même ordre
 * @property {string|null} libelleExterne libellé de l'indisponibilité (type « indisponibilite »)
 */
import { libelleBeneficiaire, normaliserTexte } from '../modele/planning.js';
import { NB_CRENEAUX, NB_JOURS } from '../modele/temps.js';
import { ErreurIntrouvable, ErreurSaisie } from '../modele/erreurs.js';

/**
 * Détecte tous les conflits d'une semaine.
 * @param {import('../modele/planning.js').PlanningDomicile[]} plannings plannings de la semaine
 * @param {Indisponibilite[]} [indisponibilites] indisponibilités externes (SPF03)
 * @returns {Conflit[]} triés par jour, heure de début puis intervenant
 */
export function detecterConflits(plannings, indisponibilites = []) {
  const parCreneau = [];
  for (let jour = 0; jour < NB_JOURS; jour++) {
    for (let creneau = 0; creneau < NB_CRENEAUX; creneau++) {
      for (const { nom: intervenant, domiciles } of presencesAuCreneau(plannings, jour, creneau).values()) {
        if (domiciles.length > 1) {
          parCreneau.push(conflitUnitaire('chevauchement', jour, creneau, intervenant, domiciles, null));
        }
        for (const indispo of indisponibilitesAuCreneau(indisponibilites, intervenant, jour, creneau)) {
          parCreneau.push(conflitUnitaire('indisponibilite', jour, creneau, intervenant, domiciles, indispo.libelle ?? null));
        }
      }
    }
  }
  return fusionner(parCreneau);
}

/**
 * Conflits que créerait l'ajout d'une intervention, sans modifier les plannings.
 * Sert à refuser une modification qui crée un chevauchement (ticket M03).
 * @param {import('../modele/planning.js').PlanningDomicile[]} plannings plannings de la semaine
 * @param {Object} ajout
 * @param {string} ajout.fichier fichier .pla du domicile modifié (ex. « 22_Dom_Jack.pla »)
 * @param {number} ajout.jour 0 (lundi) à 6
 * @param {number} ajout.debut premier créneau
 * @param {number} ajout.fin créneau de fin, exclusif
 * @param {string} ajout.intervenant
 * @param {Indisponibilite[]} [indisponibilites]
 * @returns {Conflit[]} vide si l'ajout est possible
 * @throws {ErreurIntrouvable} si le fichier n'est pas parmi les plannings
 * @throws {ErreurSaisie} si la plage est invalide
 */
export function verifierCreneau(plannings, { fichier, jour, debut, fin, intervenant }, indisponibilites = []) {
  const cible = plannings.find((p) => p.fichier === fichier);
  if (!cible) throw new ErreurIntrouvable(`Planning « ${fichier} » introuvable parmi les plannings de la semaine.`);
  if (!(Number.isInteger(debut) && Number.isInteger(fin) && debut >= 0 && fin <= NB_CRENEAUX && debut < fin)) {
    throw new ErreurSaisie(`Plage de créneaux invalide : ${debut} à ${fin}.`);
  }

  const autres = plannings.filter((p) => p !== cible);
  const parCreneau = [];
  for (let creneau = debut; creneau < fin; creneau++) {
    const ailleurs = presencesAuCreneau(autres, jour, creneau).get(normaliserTexte(intervenant))?.domiciles ?? [];
    const domiciles = [cible, ...ailleurs];
    if (ailleurs.length > 0) {
      parCreneau.push(conflitUnitaire('chevauchement', jour, creneau, intervenant, domiciles, null));
    }
    for (const indispo of indisponibilitesAuCreneau(indisponibilites, intervenant, jour, creneau)) {
      parCreneau.push(conflitUnitaire('indisponibilite', jour, creneau, intervenant, domiciles, indispo.libelle ?? null));
    }
  }
  return fusionner(parCreneau);
}

/**
 * Intervenants présents à un créneau, avec les domiciles où ils sont planifiés.
 * Les cellules sans intervenant (anomalies) sont ignorées.
 * @returns {Map<string, { nom: string, domiciles: PlanningDomicile[] }>} clé = nom normalisé
 */
function presencesAuCreneau(plannings, jour, creneau) {
  const presences = new Map();
  for (const planning of plannings) {
    const nom = planning.grille[jour][creneau]?.intervenant;
    if (!nom) continue;
    const cle = normaliserTexte(nom);
    if (!presences.has(cle)) presences.set(cle, { nom, domiciles: [] });
    presences.get(cle).domiciles.push(planning);
  }
  return presences;
}

function indisponibilitesAuCreneau(indisponibilites, intervenant, jour, creneau) {
  const cle = normaliserTexte(intervenant);
  return indisponibilites.filter(
    (i) => normaliserTexte(i.intervenant) === cle && i.jour === jour && i.debut <= creneau && creneau < i.fin,
  );
}

function conflitUnitaire(type, jour, creneau, intervenant, domiciles, libelleExterne) {
  return {
    type,
    jour,
    debut: creneau,
    fin: creneau + 1,
    intervenant,
    beneficiaires: domiciles.map(libelleBeneficiaire),
    fichiers: domiciles.map((p) => p.fichier),
    libelleExterne,
  };
}

/** Fusionne les conflits identiques sur des créneaux consécutifs, puis trie. */
function fusionner(conflits) {
  const cle = (c) => JSON.stringify([c.type, c.jour, normaliserTexte(c.intervenant), c.fichiers, c.libelleExterne]);
  const enCours = new Map();
  const resultat = [];
  for (const conflit of conflits) {
    const precedent = enCours.get(cle(conflit));
    if (precedent && precedent.fin === conflit.debut) {
      precedent.fin = conflit.fin;
    } else {
      const copie = { ...conflit };
      enCours.set(cle(conflit), copie);
      resultat.push(copie);
    }
  }
  return resultat.sort(
    (a, b) =>
      a.jour - b.jour ||
      a.debut - b.debut ||
      a.intervenant.localeCompare(b.intervenant, 'fr') ||
      a.type.localeCompare(b.type),
  );
}
