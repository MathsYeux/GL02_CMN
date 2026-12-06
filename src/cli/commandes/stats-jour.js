/**
 * Commande « stats-jour » (SPF06) — ticket E03 / E04.
 */
import { OPTION_SEMAINE, executer, nonImplementee } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('stats-jour', 'Nombre d\'intervenants différents chaque jour chez un bénéficiaire')
    .help('Exemples :\n  adom stats-jour data/test Jack --semaine 22 --graphique sorties/jack.svg')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<beneficiaire>', 'Nom du bénéficiaire')
    .option(...OPTION_SEMAINE)
    .option('--graphique <fichier.svg>', 'Enregistrer aussi un graphique en barres (SVG)')
    .action(
      executer(async ({ args, options }) => {
        // À implémenter dans le ticket E03 / E04. `args` et `options` contiennent les valeurs déjà validées.
        throw nonImplementee('stats-jour', 'E03 / E04');
      }),
    );
}
