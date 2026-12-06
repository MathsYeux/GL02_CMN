/**
 * Commande « exporter » (SPF02) — ticket E02.
 */
import { OPTION_ANNEE, OPTION_SEMAINE, executer, nonImplementee } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('exporter', 'Exporter le planning d\'un intervenant au format iCalendar (.ics) pour son agenda personnel')
    .help('Exemples :\n  adom exporter data/test "C. Smith" --semaine 22 --annee 2026')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<intervenant>', 'Nom de l\'intervenant (ex. « C. Smith »)')
    .option(...OPTION_SEMAINE)
    .option(...OPTION_ANNEE)
    .option('--plateforme <p>', 'Agenda de destination (google, thunderbird, zimbra…) ; toujours exporté en iCalendar')
    .option('-o, --sortie <fichier>', 'Fichier de sortie (par défaut : sorties/S<semaine>_<intervenant>.ics)')
    .action(
      executer(async ({ args, options }) => {
        // À implémenter dans le ticket E02. `args` et `options` contiennent les valeurs déjà validées.
        throw nonImplementee('exporter', 'E02');
      }),
    );
}
