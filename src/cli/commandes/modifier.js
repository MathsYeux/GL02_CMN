/**
 * Commande « modifier » (SPF04 / SPF05) — ticket M03.
 */
import { OPTION_SEMAINE, executer, nonImplementee, validerJour } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('modifier', 'Modifier des créneaux du planning d\'un domicile (refusé s\'il en résulte un conflit)')
    .help('Exemples :\n  adom modifier data/test Jack --semaine 22 --jour lundi --debut 09:00 --fin 10:00 --intervention "Infirmière (C. Smith)"\n  adom modifier data/test Jack --semaine 22 --jour lundi --debut 09:00 --fin 10:00 --vider')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<beneficiaire>', 'Nom du bénéficiaire')
    .option(...OPTION_SEMAINE)
    .option('--jour <jour>', 'Jour (lundi à dimanche)', { required: true, validator: validerJour })
    .option('--debut <heure>', 'Heure de début (ex. 09:00)', { required: true })
    .option('--fin <heure>', 'Heure de fin, exclue (ex. 10:30)', { required: true })
    .option('--intervention <texte>', 'Intervention à placer, ex. « Infirmière (C. Smith) »')
    .option('--vider', 'Libérer les créneaux')
    .option('--en-tant-que <nom>', 'Modifier en tant qu\'intervenant : seuls ses créneaux et les créneaux libres sont modifiables')
    .option('--forcer', 'Appliquer la modification même si elle crée un conflit')
    .action(
      executer(async ({ args, options }) => {
        // À implémenter dans le ticket M03. `args` et `options` contiennent les valeurs déjà validées.
        throw nonImplementee('modifier', 'M03');
      }),
    );
}
