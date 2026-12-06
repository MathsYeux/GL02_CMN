/**
 * Validateurs et utilitaires communs aux commandes de la CLI.
 */
import { styleText } from 'node:util';
import { ErreurAdom, ErreurSaisie } from '../modele/erreurs.js';
import { anneeParDefaut, indexJour, verifierSemaine } from '../modele/temps.js';

/**
 * Validateur Caporal de `--semaine` : entier de 1 à 53.
 * @param {string|number} valeur
 * @returns {number}
 */
export function validerSemaine(valeur) {
  const semaine = Number(valeur);
  if (!Number.isInteger(semaine) || semaine < 1 || semaine > 53) {
    throw new ErreurSaisie(`--semaine doit être un entier de 1 à 53 (reçu : « ${valeur} »).`);
  }
  return semaine;
}

/**
 * Validateur Caporal de `--annee` : année sur 4 chiffres.
 * @param {string|number} valeur
 * @returns {number}
 */
export function validerAnnee(valeur) {
  if (!/^\d{4}$/.test(String(valeur).trim())) {
    throw new ErreurSaisie(`--annee doit être une année sur 4 chiffres (reçu : « ${valeur} »).`);
  }
  return Number(valeur);
}

/**
 * Validateur Caporal de `--jour` : renvoie l'index du jour (0 = lundi).
 * @param {string} valeur
 * @returns {number}
 */
export function validerJour(valeur) {
  return indexJour(valeur);
}

/**
 * Année à utiliser : `--annee` si elle est fournie, sinon `anneeParDefaut`.
 * Vérifie que la semaine existe cette année-là.
 * @param {{ semaine: number, annee?: number }} options options Caporal de la commande
 * @param {Date} [aujourdHui]
 * @returns {number}
 */
export function resoudreAnnee({ semaine, annee }, aujourdHui = new Date()) {
  const resultat = annee ?? anneeParDefaut(semaine, aujourdHui);
  verifierSemaine(semaine, resultat);
  return resultat;
}

/** Options Caporal réutilisables. */
export const OPTION_SEMAINE = ['--semaine <n>', 'Numéro de semaine ISO (1 à 53)', { required: true, validator: validerSemaine }];
export const OPTION_ANNEE = [
  '--annee <a>',
  "Année de la semaine (par défaut : l'année en cours, ou la précédente si la semaine n'est pas encore arrivée)",
  { validator: validerAnnee },
];

/** Traductions des messages d'erreur de Caporal les plus courants. */
const TRADUCTIONS_CAPORAL = [
  [/^The following errors? occured:\n/, ''],
  [/^- Invalid value for option (\S+)\.\n\s*Expected one of (.+), but got (.+)\.$/m, 'Valeur invalide pour $1 : $3 (valeurs possibles : $2)'],
  [/^- Missing required flag (\S+)\.$/gm, 'Option obligatoire manquante : $1'],
  [/^- Missing required argument (\S+)\.$/gm, 'Argument obligatoire manquant : $1'],
  [/^Unknown command (\S+)\. Did you mean (\S+) \?$/, 'Commande inconnue : $1. Vouliez-vous dire « $2 » ?'],
  [/^Unknown command (\S+)\.?$/, "Commande inconnue : $1. Voir « adom --help »."],
  [/^Synopsis: /m, 'Usage : '],
];

/**
 * Traduit un message d'erreur de Caporal en français (les autres messages sont inchangés).
 * @param {string} message
 * @returns {string}
 */
export function traduireMessageCaporal(message) {
  return TRADUCTIONS_CAPORAL.reduce((texte, [motif, remplacement]) => texte.replace(motif, remplacement), message).trim();
}

/**
 * Affiche une erreur sur la sortie d'erreur et positionne le code de sortie à 1.
 * Une `ErreurAdom` (erreur prévue) n'affiche que son message ; une autre erreur
 * (bug) affiche aussi la pile d'appels.
 * @param {unknown} erreur
 * @param {Object} [options]
 * @param {boolean} [options.saisie] erreur de saisie détectée par Caporal : message traduit, sans pile d'appels
 * @param {(texte: string) => void} [options.ecrire] destination, injectable pour les tests
 */
export function signalerErreur(erreur, { saisie = false, ecrire = (texte) => process.stderr.write(texte + '\n') } = {}) {
  let message = erreur instanceof Error ? erreur.message : String(erreur);
  if (saisie) message = traduireMessageCaporal(message);
  ecrire(styleText('red', `Erreur : ${message}`));
  if (!saisie && !(erreur instanceof ErreurAdom) && erreur instanceof Error && erreur.stack) {
    ecrire(styleText('gray', erreur.stack));
  }
  process.exitCode = 1;
}

/**
 * Enveloppe l'action d'une commande : toute erreur levée est affichée proprement
 * (voir `signalerErreur`) au lieu d'interrompre la CLI.
 * @param {(contexte: { args: Object, options: Object, logger: Object }) => (void|Promise<void>)} action
 * @returns {(contexte: Object) => Promise<void>}
 */
export function executer(action) {
  return async (contexte) => {
    try {
      await action(contexte);
    } catch (erreur) {
      signalerErreur(erreur);
    }
  };
}

/**
 * Erreur levée par une commande pas encore implémentée.
 * @param {string} commande
 * @param {string} ticket identifiant du ticket, ex. « L05 »
 * @returns {ErreurAdom}
 */
export function nonImplementee(commande, ticket) {
  return new ErreurAdom(`La commande « ${commande} » n'est pas encore implémentée (ticket ${ticket}).`);
}
