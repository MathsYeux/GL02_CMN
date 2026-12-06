/**
 * Commande « importer » (SPF03) — ticket M04.
 */
import { OPTION_ANNEE, executer, nonImplementee, validerSemaine } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('importer', 'Importer un planning externe : un .pla de domicile, ou l\'agenda .ics d\'un intervenant (indisponibilités)')
    .help('Exemples :\n  adom importer 22_Dom_Martin.pla data/test --semaine 22\n  adom importer agenda.ics data/test --intervenant "C. Smith" --semaine 22')
    .argument('<fichier>', 'Fichier à importer (.pla ou .ics)')
    .argument('<dossier>', 'Dossier des plannings')
    .option('--intervenant <nom>', 'Intervenant concerné (obligatoire pour un .ics)')
    .option('--semaine <n>', 'Semaine attendue (vérifiée pour un .pla, retenue pour un .ics)', { validator: validerSemaine })
    .option(...OPTION_ANNEE)
    .option('--ecraser', 'Remplacer un fichier existant')
    .action(
      executer(async ({ args, options }) => {
        // À implémenter dans le ticket M04. `args` et `options` contiennent les valeurs déjà validées.
        throw nonImplementee('importer', 'M04');
      }),
    );
}
