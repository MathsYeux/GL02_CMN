/**
 * Commande « planning-intervenant » (SPF05) — ticket M02.
 */
import { OPTION_ANNEE, OPTION_SEMAINE, executer, nonImplementee } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('planning-intervenant', 'Afficher le planning hebdomadaire d\'un intervenant, tous domiciles confondus')
    .help('Exemples :\n  adom planning-intervenant data/test "C. Smith" --semaine 22 --liste')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<intervenant>', 'Nom de l\'intervenant (ex. « C. Smith »)')
    .option(...OPTION_SEMAINE)
    .option(...OPTION_ANNEE)
    .option('--complet', 'Afficher les 48 créneaux, y compris les lignes vides')
    .option('--liste', 'Affichage chronologique avec les adresses')
    .action(
      executer(async ({ args, options }) => {
        // À implémenter dans le ticket M02. `args` et `options` contiennent les valeurs déjà validées.
        throw nonImplementee('planning-intervenant', 'M02');
      }),
    );
}
