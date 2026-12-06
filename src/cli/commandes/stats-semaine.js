/**
 * Commande « stats-semaine » (SPF06) — ticket E03 / E04.
 */
import { OPTION_SEMAINE, executer, nonImplementee } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('stats-semaine', 'Nombre d\'interventions dans la semaine, au total, par domicile ou par intervenant')
    .help('Exemples :\n  adom stats-semaine data/test --semaine 22 --par intervenant')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .option(...OPTION_SEMAINE)
    .option('--par <critere>', 'Regroupement : total, domicile ou intervenant', { default: 'total', validator: ['total', 'domicile', 'intervenant'] })
    .option('--graphique <fichier.svg>', 'Enregistrer aussi un graphique en barres (SVG)')
    .action(
      executer(async ({ args, options }) => {
        // À implémenter dans le ticket E03 / E04. `args` et `options` contiennent les valeurs déjà validées.
        throw nonImplementee('stats-semaine', 'E03 / E04');
      }),
    );
}
