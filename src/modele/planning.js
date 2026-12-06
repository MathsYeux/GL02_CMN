/**
 * Modèle de données et fonctions de consultation des plannings.
 *
 * @typedef {Object} Cellule une case occupée de la grille
 * @property {string|null} profession ex. « Infirmière » (null si absente du fichier)
 * @property {string|null} intervenant ex. « C. Smith » (null si absent du fichier)
 *
 * @typedef {Object} Anomalie donnée manquante dans une cellule
 * @property {number} jour 0 (lundi) à 6
 * @property {number} creneau 0 à 47
 * @property {number} ligne numéro de ligne dans le fichier .pla
 * @property {string} message ex. « intervenant manquant »
 *
 * @typedef {Object} PlanningDomicile planning d'un domicile pour une semaine
 * @property {string} fichier nom du fichier, ex. « 22_Dom_Jack.pla »
 * @property {number} semaine numéro de semaine ISO
 * @property {{ civilite: string, nom: string }} beneficiaire
 * @property {string} adresse ex. « 12, rue des Lilas, 10000 Tiloint »
 * @property {(Cellule|null)[][]} grille grille[jour][creneau], 7 × 48, null = créneau libre
 * @property {Anomalie[]} anomalies cellules incomplètes
 *
 * @typedef {Object} Intervention créneaux consécutifs d'un même intervenant, le même jour, chez un même bénéficiaire
 * @property {number} jour 0 (lundi) à 6
 * @property {number} debut premier créneau
 * @property {number} fin créneau de fin, exclusif (debut + nombre de créneaux)
 * @property {string|null} profession
 * @property {string|null} intervenant
 * @property {string} beneficiaire libellé, ex. « M. Jack »
 * @property {string} adresse
 * @property {string} fichier fichier .pla d'origine
 */
import { ErreurIntrouvable } from './erreurs.js';
import { NB_CRENEAUX, NB_JOURS } from './temps.js';

/**
 * Libellé du bénéficiaire d'un planning.
 * @param {PlanningDomicile} planning
 * @returns {string} ex. « M. Jack »
 */
export function libelleBeneficiaire(planning) {
  return `${planning.beneficiaire.civilite} ${planning.beneficiaire.nom}`;
}

/**
 * Crée une grille vide de 7 jours × 48 créneaux.
 * @returns {null[][]}
 */
export function grilleVide() {
  return Array.from({ length: NB_JOURS }, () => Array(NB_CRENEAUX).fill(null));
}

/**
 * Découpe un planning en interventions (créneaux consécutifs identiques).
 * @param {PlanningDomicile} planning
 * @returns {Intervention[]} triées par jour puis par heure de début
 * @example
 * // C. Smith le mardi de 07h00 à 08h30 → une seule intervention { jour: 1, debut: 14, fin: 17 }
 */
export function regrouperInterventions(planning) {
  const interventions = [];
  planning.grille.forEach((creneaux, jour) => {
    let enCours = null;
    creneaux.forEach((cellule, creneau) => {
      if (enCours && memeCellule(cellule, enCours)) {
        enCours.fin = creneau + 1;
        return;
      }
      enCours = null;
      if (cellule) {
        enCours = {
          jour,
          debut: creneau,
          fin: creneau + 1,
          profession: cellule.profession,
          intervenant: cellule.intervenant,
          beneficiaire: libelleBeneficiaire(planning),
          adresse: planning.adresse,
          fichier: planning.fichier,
        };
        interventions.push(enCours);
      }
    });
  });
  return interventions;
}

/**
 * Interventions de plusieurs plannings (ex. toute une semaine).
 * @param {PlanningDomicile[]} plannings
 * @returns {Intervention[]}
 */
export function toutesLesInterventions(plannings) {
  return plannings.flatMap(regrouperInterventions);
}

/**
 * Liste des intervenants présents dans des plannings.
 * @param {PlanningDomicile[]} plannings
 * @returns {string[]} sans doublons, triés par ordre alphabétique
 */
export function listerIntervenants(plannings) {
  const noms = new Set();
  for (const planning of plannings) {
    for (const creneaux of planning.grille) {
      for (const cellule of creneaux) {
        if (cellule?.intervenant) noms.add(cellule.intervenant);
      }
    }
  }
  return [...noms].sort(comparerTextes);
}

/**
 * Retrouve le planning d'un bénéficiaire. La recherche ignore la casse, les accents
 * et la civilité : « jack », « M. Jack » et « M JACK » trouvent « M. Jack ».
 * @param {PlanningDomicile[]} plannings
 * @param {string} nom
 * @returns {PlanningDomicile}
 * @throws {ErreurIntrouvable} si aucun ou plusieurs plannings correspondent
 */
export function trouverDomicile(plannings, nom) {
  // D'abord le libellé complet (« Mme Jack »), puis le nom seul (« Jack »).
  const exacts = plannings.filter((p) => normaliserNomPersonne(libelleBeneficiaire(p), false) === normaliserNomPersonne(nom, false));
  const trouves = exacts.length > 0
    ? exacts
    : plannings.filter((p) => normaliserNomPersonne(p.beneficiaire.nom) === normaliserNomPersonne(nom));
  if (trouves.length === 1) return trouves[0];
  const disponibles = plannings.map(libelleBeneficiaire).sort(comparerTextes);
  if (trouves.length === 0) {
    throw new ErreurIntrouvable(
      `Bénéficiaire « ${nom} » introuvable. Bénéficiaires disponibles : ${disponibles.join(', ') || 'aucun'}.`,
    );
  }
  throw new ErreurIntrouvable(
    `Plusieurs plannings correspondent à « ${nom} » : ${trouves.map((p) => p.fichier).join(', ')}. Précisez la civilité.`,
  );
}

/**
 * Retrouve le nom exact d'un intervenant (insensible à la casse, aux accents et aux espaces).
 * @param {PlanningDomicile[]} plannings
 * @param {string} nom ex. « c. smith »
 * @returns {string} ex. « C. Smith »
 * @throws {ErreurIntrouvable}
 */
export function trouverIntervenant(plannings, nom) {
  const intervenants = listerIntervenants(plannings);
  const trouve = intervenants.find((i) => normaliserTexte(i) === normaliserTexte(nom));
  if (!trouve) {
    throw new ErreurIntrouvable(
      `Intervenant « ${nom} » introuvable. Intervenants disponibles : ${intervenants.join(', ') || 'aucun'}.`,
    );
  }
  return trouve;
}

/**
 * Forme comparable d'un texte : minuscules, sans accents, espaces simplifiés.
 * @param {string} texte
 * @returns {string}
 */
export function normaliserTexte(texte) {
  return String(texte)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Comparaison alphabétique « à la française » (accents et casse ignorés).
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function comparerTextes(a, b) {
  return a.localeCompare(b, 'fr', { sensitivity: 'base' });
}

function normaliserNomPersonne(nom, sansCivilite = true) {
  const texte = normaliserTexte(nom).replace(/^(m|mme)\.?\s+/, '$1 ');
  return sansCivilite ? texte.replace(/^(m|mme) /, '') : texte;
}

function memeCellule(cellule, intervention) {
  return (
    cellule !== null &&
    cellule.profession === intervention.profession &&
    cellule.intervenant === intervention.intervenant
  );
}
