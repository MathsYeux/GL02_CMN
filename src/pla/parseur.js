/**
 * Lecture des fichiers .pla (format décrit dans docs/FORMATS.md).
 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { ErreurFormat, ErreurIntrouvable } from '../modele/erreurs.js';
import { JOURS, NB_CRENEAUX, NB_JOURS } from '../modele/temps.js';
import { grilleVide } from '../modele/planning.js';

/** Nom de fichier : « 22_Dom_Jack.pla » → semaine 22. */
export const MOTIF_NOM_FICHIER = /^(\d{2})_Dom_([^\\/]+)\.pla$/i;

/** Ligne 1 : « M. Jack - - 12, rue des Lilas, 10000 Tiloint ». */
const MOTIF_ENTETE = /^(M\.|Mme)\s+(.+?)\s+-\s-\s+(.+)$/;

/** Adresse : « 12, rue des Lilas, 10000 Tiloint » ou « 3 bis, place du Marché, 10000 Tiloint ». */
const MOTIF_ADRESSE = /^\d{1,4}( bis)?, [^,]+, \d{5} [^,]+$/;

/** Intervenant : initiale majuscule, point, espace, nom. Ex. « C. Smith ». */
export const MOTIF_INTERVENANT = /^\p{Lu}\. \p{L}[\p{L} '-]*$/u;

/** Intervention complète ou incomplète : « Infirmière (C. Smith) », « Infirmière », « (C. Smith) ». */
const MOTIF_CELLULE = /^([^();]*?)\s*(?:\(([^()]*)\))?$/;

/** Numéro de la première ligne de créneau dans le fichier. */
export const PREMIERE_LIGNE_CRENEAU = 3;

/**
 * Analyse un nom de fichier .pla.
 * @param {string} nomFichier nom ou chemin, ex. « data/22_Dom_Jack.pla »
 * @returns {{ semaine: number, nomCourt: string }}
 * @throws {ErreurFormat} si le nom ne suit pas le motif `<semaine>_Dom_<nom>.pla`
 */
export function analyserNomFichier(nomFichier) {
  const nom = basename(nomFichier);
  const correspondance = MOTIF_NOM_FICHIER.exec(nom);
  if (!correspondance) {
    throw new ErreurFormat('le nom doit suivre le motif <semaine>_Dom_<nom>.pla (ex. 22_Dom_Jack.pla)', { fichier: nom });
  }
  const semaine = Number(correspondance[1]);
  if (semaine < 1 || semaine > 53) {
    throw new ErreurFormat(`numéro de semaine invalide (${correspondance[1]}), attendu 01 à 53`, { fichier: nom });
  }
  return { semaine, nomCourt: correspondance[2] };
}

/**
 * Analyse le contenu d'une cellule.
 * @param {string} texte contenu brut de la cellule
 * @returns {{ cellule: import('../modele/planning.js').Cellule|null, anomalie: string|null }}
 *   `cellule` vaut null pour un créneau libre ; `anomalie` décrit une donnée manquante
 * @throws {Error} message simple si la cellule est mal formée (le parseur ajoute fichier et ligne)
 */
export function analyserCellule(texte) {
  const brut = texte.trim();
  if (brut === '' || brut.toLowerCase() === 'vide') return { cellule: null, anomalie: null };

  const correspondance = MOTIF_CELLULE.exec(brut);
  if (!correspondance) throw new Error(`cellule mal formée : « ${brut} »`);

  const profession = correspondance[1].trim() || null;
  const intervenant = correspondance[2] === undefined ? null : correspondance[2].trim() || null;
  if (intervenant !== null && !MOTIF_INTERVENANT.test(intervenant)) {
    throw new Error(`intervenant mal écrit : « ${intervenant} » (attendu : initiale majuscule, point, espace, nom ; ex. « C. Smith »)`);
  }
  let anomalie = null;
  if (!profession && !intervenant) anomalie = 'profession et intervenant manquants';
  else if (!profession) anomalie = 'profession manquante';
  else if (!intervenant) anomalie = 'intervenant manquant';
  return { cellule: { profession, intervenant }, anomalie };
}

/**
 * Analyse le contenu d'un fichier .pla.
 * @param {string} texte contenu du fichier
 * @param {string} nomFichier nom du fichier (donne la semaine)
 * @returns {import('../modele/planning.js').PlanningDomicile}
 * @throws {ErreurFormat} avec le fichier et la ligne en cause
 */
export function parserPla(texte, nomFichier) {
  const fichier = basename(nomFichier);
  const { semaine } = analyserNomFichier(fichier);
  const erreur = (raison, ligne) => new ErreurFormat(raison, { fichier, ligne });

  const lignes = texte.replace(/^﻿/, '').split(/\r?\n/);
  while (lignes.length > 0 && lignes.at(-1).trim() === '') lignes.pop();

  const attendu = PREMIERE_LIGNE_CRENEAU - 1 + NB_CRENEAUX;
  if (lignes.length !== attendu) {
    throw erreur(`${lignes.length} lignes au lieu de ${attendu} (en-tête, jours, puis ${NB_CRENEAUX} créneaux)`);
  }

  // Ligne 1 : bénéficiaire et adresse
  const entete = MOTIF_ENTETE.exec(lignes[0].trim());
  if (!entete) {
    throw erreur('en-tête attendu : « M. Nom - - adresse » ou « Mme Nom - - adresse »', 1);
  }
  const adresse = entete[3].trim();
  if (!MOTIF_ADRESSE.test(adresse)) {
    throw erreur(`adresse invalide : « ${adresse} » (attendu : « 12, rue des Lilas, 10000 Tiloint »)`, 1);
  }

  // Ligne 2 : jours
  const jours = decouperLigne(lignes[1]);
  if (jours.length !== NB_JOURS || jours.some((jour, i) => jour.trim().toLowerCase() !== JOURS[i])) {
    throw erreur(`ligne des jours attendue : « ${JOURS.join(';')} »`, 2);
  }

  // Lignes 3 à 50 : créneaux
  const grille = grilleVide();
  const anomalies = [];
  for (let creneau = 0; creneau < NB_CRENEAUX; creneau++) {
    const numeroLigne = creneau + PREMIERE_LIGNE_CRENEAU;
    const cellules = decouperLigne(lignes[numeroLigne - 1]);
    if (cellules.length !== NB_JOURS) {
      throw erreur(`${cellules.length} cellule(s) au lieu de ${NB_JOURS}`, numeroLigne);
    }
    cellules.forEach((texteCellule, jour) => {
      let resultat;
      try {
        resultat = analyserCellule(texteCellule);
      } catch (e) {
        throw erreur(`${JOURS[jour]} : ${e.message}`, numeroLigne);
      }
      grille[jour][creneau] = resultat.cellule;
      if (resultat.anomalie) {
        anomalies.push({ jour, creneau, ligne: numeroLigne, message: resultat.anomalie });
      }
    });
  }

  return {
    fichier,
    semaine,
    beneficiaire: { civilite: entete[1], nom: entete[2].trim() },
    adresse,
    grille,
    anomalies,
  };
}

/**
 * Lit et analyse un fichier .pla.
 * @param {string} chemin
 * @returns {import('../modele/planning.js').PlanningDomicile}
 * @throws {ErreurIntrouvable} si le fichier n'existe pas
 * @throws {ErreurFormat}
 */
export function lirePla(chemin) {
  let texte;
  try {
    texte = readFileSync(chemin, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') throw new ErreurIntrouvable(`Fichier introuvable : ${chemin}`);
    throw e;
  }
  return parserPla(texte, chemin);
}

/** Découpe une ligne en cellules ; un « ; » final est toléré. */
function decouperLigne(ligne) {
  const cellules = ligne.split(';');
  if (cellules.length === NB_JOURS + 1 && cellules.at(-1).trim() === '') cellules.pop();
  return cellules;
}
