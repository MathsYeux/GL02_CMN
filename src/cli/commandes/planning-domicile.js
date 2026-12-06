/**
 * Commande « planning-domicile » (SPF04) — ticket M01.
 */
import { OPTION_SEMAINE, executer, nonImplementee } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('planning-domicile', 'Afficher le planning hebdomadaire d\'un domicile')
    .help('Exemples :\n  adom planning-domicile data/test Jack --semaine 22\n  adom planning-domicile data/test Jack --semaine 22 --intervenant "C. Smith"')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<beneficiaire>', 'Nom du bénéficiaire (ex. « Jack » ou « M. Jack »)')
    .option(...OPTION_SEMAINE)
    .option('--complet', 'Afficher les 48 créneaux, y compris les lignes vides')
    .option('--intervenant <nom>', 'Vue d\'un intervenant : ses créneaux en clair, ceux des autres masqués')
    .action(
      executer(async ({ args, options }) => {
        // À implémenter dans le ticket M01. `args` et `options` contiennent les valeurs déjà validées.
        throw nonImplementee('planning-domicile', 'M01');
      }),
    );
}
