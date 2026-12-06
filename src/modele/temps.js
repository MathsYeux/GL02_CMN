/**
 * Utilitaires de temps : jours, créneaux de 30 minutes, semaines ISO 8601.
 *
 * Un créneau est repéré par son index (0 = 00h00-00h30, 47 = 23h30-24h00).
 * Une plage de créneaux est notée [debut, fin[ : `fin` est exclusive et peut
 * valoir 48 (minuit, fin de journée).
 */
import { ErreurSaisie } from './erreurs.js';

/** Jours de la semaine, dans l'ordre du fichier .pla. */
export const JOURS = Object.freeze(['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']);

/** Nombre de jours dans une semaine. */
export const NB_JOURS = 7;

/** Nombre de créneaux de 30 minutes dans une journée. */
export const NB_CRENEAUX = 48;

/**
 * Index d'un jour à partir de son nom (insensible à la casse).
 * @param {string} nom ex. « Lundi »
 * @returns {number} 0 (lundi) à 6 (dimanche)
 * @throws {ErreurSaisie} si le jour est inconnu
 */
export function indexJour(nom) {
  const index = JOURS.indexOf(String(nom).trim().toLowerCase());
  if (index === -1) {
    throw new ErreurSaisie(`Jour inconnu : « ${nom} ». Jours possibles : ${JOURS.join(', ')}.`);
  }
  return index;
}

/**
 * Heure de début d'un créneau.
 * @param {number} index 0 à 48 (48 = « 24h00 », utile pour une fin de plage)
 * @returns {string} ex. 13 → « 06h30 »
 */
export function indexVersHeure(index) {
  if (!Number.isInteger(index) || index < 0 || index > NB_CRENEAUX) {
    throw new RangeError(`Index de créneau invalide : ${index}`);
  }
  const heures = String(Math.floor(index / 2)).padStart(2, '0');
  const minutes = index % 2 === 0 ? '00' : '30';
  return `${heures}h${minutes}`;
}

/**
 * Index du créneau qui commence à une heure donnée.
 * Formats acceptés : « 06:30 », « 06h30 », « 6h30 », « 9h », « 9:00 », « 24:00 ».
 * @param {string} heure
 * @returns {number} 0 à 48
 * @throws {ErreurSaisie} si l'heure est invalide ou n'est pas alignée sur une demi-heure
 */
export function heureVersIndex(heure) {
  const correspondance = /^(\d{1,2})\s*[h:]\s*(\d{2})?$/i.exec(String(heure).trim());
  if (!correspondance) {
    throw new ErreurSaisie(`Heure invalide : « ${heure} » (exemples : 09:00, 9h30).`);
  }
  const heures = Number(correspondance[1]);
  const minutes = correspondance[2] === undefined ? 0 : Number(correspondance[2]);
  if (minutes !== 0 && minutes !== 30) {
    throw new ErreurSaisie(`Heure « ${heure} » non alignée sur une demi-heure (minutes : 00 ou 30).`);
  }
  const index = heures * 2 + (minutes === 30 ? 1 : 0);
  if (heures > 24 || index > NB_CRENEAUX) {
    throw new ErreurSaisie(`Heure hors de la journée : « ${heure} ».`);
  }
  return index;
}

/**
 * Plage horaire lisible.
 * @param {number} debut index du premier créneau
 * @param {number} fin index exclusif
 * @returns {string} ex. (18, 20) → « 09h00-10h00 »
 */
export function plageHoraire(debut, fin) {
  return `${indexVersHeure(debut)}-${indexVersHeure(fin)}`;
}

/**
 * Nombre de semaines ISO 8601 d'une année (52 ou 53).
 * @param {number} annee
 * @returns {number}
 */
export function nombreSemainesIso(annee) {
  // Le 28 décembre est toujours dans la dernière semaine ISO de l'année.
  const dernierLundi = lundiDeLaSemaineDu(new Date(annee, 11, 28));
  const premierLundi = lundiSemaine1(annee);
  return Math.round((dernierLundi - premierLundi) / (7 * 24 * 3600 * 1000)) + 1;
}

/**
 * Date (heure locale, minuit) du lundi d'une semaine ISO 8601.
 * @param {number} semaine 1 à 52 ou 53
 * @param {number} annee
 * @returns {Date}
 * @throws {ErreurSaisie} si la semaine n'existe pas cette année-là
 * @example lundiSemaineIso(22, 2026) // lundi 25 mai 2026
 */
export function lundiSemaineIso(semaine, annee) {
  verifierSemaine(semaine, annee);
  const lundi = lundiSemaine1(annee);
  lundi.setDate(lundi.getDate() + (semaine - 1) * 7);
  return lundi;
}

/**
 * Date et heure de début d'un créneau.
 * @param {number} semaine
 * @param {number} annee
 * @param {number} jour 0 (lundi) à 6
 * @param {number} creneau 0 à 48 (48 = minuit du jour suivant)
 * @returns {Date}
 */
export function dateCreneau(semaine, annee, jour, creneau) {
  const date = lundiSemaineIso(semaine, annee);
  date.setDate(date.getDate() + jour);
  date.setHours(Math.floor(creneau / 2), (creneau % 2) * 30, 0, 0);
  return date;
}

/**
 * Année à utiliser quand l'utilisateur ne précise pas `--annee` :
 * l'année en cours si le lundi de la semaine est déjà arrivé, l'année précédente sinon.
 * @param {number} semaine
 * @param {Date} [aujourdHui] injectable pour les tests
 * @returns {number}
 */
export function anneeParDefaut(semaine, aujourdHui = new Date()) {
  const annee = aujourdHui.getFullYear();
  if (semaine <= nombreSemainesIso(annee) && lundiSemaineIso(semaine, annee) <= aujourdHui) {
    return annee;
  }
  return annee - 1;
}

/**
 * Vérifie qu'un numéro de semaine existe pour une année.
 * @param {number} semaine
 * @param {number} annee
 * @throws {ErreurSaisie}
 */
export function verifierSemaine(semaine, annee) {
  if (!Number.isInteger(semaine) || semaine < 1 || semaine > nombreSemainesIso(annee)) {
    throw new ErreurSaisie(`La semaine ${semaine} n'existe pas en ${annee} (1 à ${nombreSemainesIso(annee)}).`);
  }
}

function lundiDeLaSemaineDu(date) {
  const lundi = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
  return lundi;
}

function lundiSemaine1(annee) {
  // La semaine 1 est celle qui contient le 4 janvier.
  return lundiDeLaSemaineDu(new Date(annee, 0, 4));
}
