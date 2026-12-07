/**
 * Mise en forme de tableaux texte pour le terminal, partagée par les vues
 * SPF04 (planning d'un domicile) et SPF05 (planning d'un intervenant).
 */

/** Largeur utilisée quand celle du terminal est inconnue (sortie redirigée vers un fichier…). */
export const LARGEUR_PAR_DEFAUT = 120;

const SEPARATEUR = ' | ';

/** Largeur en dessous de laquelle une colonne n'est plus réduite. */
const LARGEUR_MIN = 5;

/**
 * Longueur d'un texte en caractères affichés (et non en octets ou en unités UTF-16).
 * @param {string} texte
 * @returns {number} ex. « Infirmière » → 10
 */
export function longueur(texte) {
  return Array.from(texte.normalize('NFC')).length;
}

/**
 * Ajuste un texte à une largeur exacte : complété par des espaces, ou coupé avec « … ».
 * @param {string} texte
 * @param {number} largeur au moins 1
 * @returns {string} texte d'exactement `largeur` caractères
 * @example ajuster('Chef cuisinier', 6) // « Chef… »
 */
export function ajuster(texte, largeur) {
  const caracteres = Array.from(texte.normalize('NFC'));
  const affiche = caracteres.length > largeur ? caracteres.slice(0, largeur - 1).join('').trimEnd() + '…' : caracteres.join('');
  return affiche + ' '.repeat(largeur - longueur(affiche));
}

/**
 * Met en forme un tableau dont les colonnes sont séparées par « | ».
 * Si le tableau dépasse `largeurMax`, les colonnes les plus larges sont réduites
 * en premier, pour préserver les colonnes peu remplies, sans descendre sous
 * 5 caractères (le tableau dépasse alors `largeurMax`).
 * @param {string[][]} lignes première ligne = en-têtes ; toutes les lignes ont le même nombre de colonnes
 * @param {number} [largeurMax] largeur maximale d'une ligne, en caractères
 * @returns {string[]} lignes mises en forme, sans espaces finaux
 */
export function formaterTableau(lignes, largeurMax = LARGEUR_PAR_DEFAUT) {
  const largeurs = lignes[0].map((_, i) => Math.max(...lignes.map((ligne) => longueur(ligne[i]))));
  // Une colonne n'est jamais réduite sous LARGEUR_MIN (une heure « 13h00 » reste lisible).
  const minimums = largeurs.map((largeur) => Math.min(largeur, LARGEUR_MIN));
  const separateurs = SEPARATEUR.length * (largeurs.length - 1);
  const total = () => largeurs.reduce((somme, largeur) => somme + largeur, separateurs);
  while (total() > largeurMax) {
    const reductibles = largeurs.filter((largeur, i) => largeur > minimums[i]);
    if (reductibles.length === 0) break; // trop étroit : on dépasse plutôt que de tout rendre illisible
    const plusLarge = Math.max(...reductibles);
    largeurs[largeurs.findIndex((largeur, i) => largeur === plusLarge && largeur > minimums[i])]--;
  }
  return lignes.map((ligne) => ligne.map((texte, i) => ajuster(texte, largeurs[i])).join(SEPARATEUR).trimEnd());
}
