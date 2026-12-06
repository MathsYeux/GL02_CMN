/**
 * Chargement de tous les plannings d'une semaine depuis un dossier.
 */
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ErreurIntrouvable, ErreurSemaine } from '../modele/erreurs.js';
import { comparerTextes } from '../modele/planning.js';
import { MOTIF_NOM_FICHIER, lirePla } from './parseur.js';

/**
 * Liste les fichiers .pla d'un dossier dont le nom est valide, avec leur semaine.
 * @param {string} dossier
 * @returns {{ chemin: string, semaine: number }[]}
 * @throws {ErreurIntrouvable} si le dossier n'existe pas
 */
export function listerFichiersPla(dossier) {
  let noms;
  try {
    if (!statSync(dossier).isDirectory()) throw new ErreurIntrouvable(`« ${dossier} » n'est pas un dossier.`);
    noms = readdirSync(dossier);
  } catch (e) {
    if (e.code === 'ENOENT') throw new ErreurIntrouvable(`Dossier introuvable : ${dossier}`);
    throw e;
  }
  return noms
    .map((nom) => ({ nom, correspondance: MOTIF_NOM_FICHIER.exec(nom) }))
    .filter(({ correspondance }) => correspondance)
    .sort((a, b) => comparerTextes(a.nom, b.nom))
    .map(({ nom, correspondance }) => ({ chemin: join(dossier, nom), semaine: Number(correspondance[1]) }));
}

/**
 * Lit tous les plannings d'une semaine présents dans un dossier.
 * Les fichiers des autres semaines et ceux dont le nom n'est pas au format
 * `<semaine>_Dom_<nom>.pla` sont ignorés.
 * @param {string} dossier
 * @param {number} semaine
 * @returns {import('../modele/planning.js').PlanningDomicile[]} triés par nom de fichier
 * @throws {ErreurSemaine} si aucun fichier ne correspond à la semaine
 * @throws {ErreurFormat} si l'un des fichiers est invalide
 */
export function chargerDossier(dossier, semaine) {
  const fichiers = listerFichiersPla(dossier);
  const retenus = fichiers.filter((f) => f.semaine === semaine);
  if (retenus.length === 0) {
    const disponibles = [...new Set(fichiers.map((f) => f.semaine))].sort((a, b) => a - b);
    throw new ErreurSemaine(
      `Aucun planning pour la semaine ${semaine} dans ${dossier}. ` +
        (disponibles.length ? `Semaines disponibles : ${disponibles.join(', ')}.` : 'Le dossier ne contient aucun fichier .pla.'),
    );
  }
  return retenus.map((f) => lirePla(f.chemin));
}
