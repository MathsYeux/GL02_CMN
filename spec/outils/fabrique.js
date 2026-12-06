/**
 * Fabrique de fichiers .pla pour les tests.
 *
 * @example
 * const texte = fabriquerPla({
 *   beneficiaire: 'Mme Dupont',
 *   cellules: { 'lundi 09h00-10h00': 'Infirmière (C. Smith)', 'mardi 07h00': 'Aide ménagère (L. Durand)' },
 * });
 * const planning = parserPla(texte, '22_Dom_Dupont.pla');
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JOURS, heureVersIndex, indexJour } from '../../src/modele/temps.js';

/**
 * Construit le texte d'un fichier .pla.
 * @param {Object} [options]
 * @param {string} [options.beneficiaire] ex. « M. Jack »
 * @param {string} [options.adresse]
 * @param {Object<string, string>} [options.cellules] clé « <jour> <début>[-<fin>] » (fin exclusive), valeur = texte de cellule
 * @param {string} [options.finLigne] « \r\n » par défaut
 * @returns {string}
 */
export function fabriquerPla({
  beneficiaire = 'M. Jack',
  adresse = '12, rue des Lilas, 10000 Tiloint',
  cellules = {},
  finLigne = '\r\n',
} = {}) {
  const grille = Array.from({ length: 48 }, () => Array(7).fill('vide'));
  for (const [cle, texte] of Object.entries(cellules)) {
    const [jour, plage] = cle.split(' ');
    const [debut, fin] = plage.split('-');
    const indexDebut = heureVersIndex(debut);
    const indexFin = fin ? heureVersIndex(fin) : indexDebut + 1;
    for (let creneau = indexDebut; creneau < indexFin; creneau++) {
      grille[creneau][indexJour(jour)] = texte;
    }
  }
  const lignes = [`${beneficiaire} - - ${adresse}`, JOURS.join(';'), ...grille.map((ligne) => ligne.join(';'))];
  return lignes.join(finLigne) + finLigne;
}

/**
 * Crée un dossier temporaire contenant des fichiers.
 * @param {Object<string, string>} fichiers nom → contenu
 * @returns {string} chemin du dossier
 */
export function creerDossierTemporaire(fichiers = {}) {
  const dossier = mkdtempSync(join(tmpdir(), 'adom-test-'));
  for (const [nom, contenu] of Object.entries(fichiers)) {
    writeFileSync(join(dossier, nom), contenu, 'utf8');
  }
  return dossier;
}
