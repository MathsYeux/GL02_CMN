/**
 * Commande « conflits » (SPF01) — ticket L05.
 */
import { OPTION_ANNEE, OPTION_SEMAINE, executer, nonImplementee } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('conflits', 'Détecter les conflits entre les plannings d\'une semaine (même intervenant à deux endroits en même temps)')
    .help('Exemples :\n  adom conflits data/test --semaine 22\n  adom conflits data/test --semaine 22 --json\n\nCode de sortie : 0 sans conflit, 2 si au moins un conflit est détecté.')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .option(...OPTION_SEMAINE)
    .option(...OPTION_ANNEE)
    .option('--json', 'Afficher le rapport au format JSON')
    .action(
      executer(async ({ args, options }) => {
        // À implémenter dans le ticket L05. `args` et `options` contiennent les valeurs déjà validées.
        throw nonImplementee('conflits', 'L05');
      }),
    );
}
