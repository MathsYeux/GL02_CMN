/**
 * Erreurs « prévues » du logiciel.
 *
 * Toute erreur due aux données ou à la saisie de l'utilisateur doit être une
 * sous-classe d'`ErreurAdom` : la CLI affiche alors seulement le message, en
 * français, et sort avec le code 1. Une autre erreur est considérée comme un bug
 * (la pile d'appels est affichée).
 */

/** Classe de base de toutes les erreurs prévues. */
export class ErreurAdom extends Error {
  /**
   * @param {string} message message destiné à l'utilisateur
   */
  constructor(message) {
    super(message);
    this.name = new.target.name;
  }
}

/**
 * Fichier qui ne respecte pas le format attendu (voir docs/FORMATS.md).
 * Le message final précise le fichier et la ligne quand ils sont connus.
 */
export class ErreurFormat extends ErreurAdom {
  /**
   * @param {string} raison description du problème
   * @param {{ fichier?: string, ligne?: number }} [position]
   */
  constructor(raison, { fichier, ligne } = {}) {
    const lieu = [fichier, ligne !== undefined ? `ligne ${ligne}` : null].filter(Boolean).join(', ');
    super(lieu ? `Format invalide (${lieu}) : ${raison}` : `Format invalide : ${raison}`);
    this.raison = raison;
    this.fichier = fichier;
    this.ligne = ligne;
  }
}

/** Semaine absente ou incompatible avec les fichiers fournis. */
export class ErreurSemaine extends ErreurAdom {}

/** Données manquantes dans un planning (cellule incomplète…), utilisée par SPF06. */
export class ErreurDonneesManquantes extends ErreurAdom {}

/** Bénéficiaire, intervenant, fichier ou dossier introuvable. */
export class ErreurIntrouvable extends ErreurAdom {}

/** Valeur saisie invalide (option, heure, jour…). */
export class ErreurSaisie extends ErreurAdom {}

/** Opération refusée parce qu'elle créerait un conflit de planning (SPF01) ; `conflits` les décrit. */
export class ErreurConflit extends ErreurAdom {
  /**
   * @param {string} message
   * @param {import('../conflits/detection.js').Conflit[]} conflits
   */
  constructor(message, conflits) {
    super(message);
    this.conflits = conflits;
  }
}
