/**
 * Commande « planning-intervenant » (SPF05) — ticket M02.
 */
import { chargerDossier } from '../../pla/index.js';
import { trouverIntervenant } from '../../modele/index.js';
import {
  avertissementsAnomalies,
  construirePlanningIntervenant,
  formaterPlanningIntervenant,
  resumerSemaine,
} from '../../vues/intervenant.js';
import { OPTION_ANNEE, OPTION_SEMAINE, executer } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('planning-intervenant', 'Afficher le planning hebdomadaire d\'un intervenant, tous domiciles confondus')
    .help(
      'Les lignes entièrement libres sont masquées par défaut. Les créneaux où l\'intervenant est attendu à deux endroits apparaissent en CONFLIT.\n' +
        'Exemples :\n  adom planning-intervenant data/test "C. Smith" --semaine 22\n  adom planning-intervenant data/test "C. Smith" --semaine 22 --liste',
    )
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<intervenant>', 'Nom de l\'intervenant (ex. « C. Smith »)')
    .option(...OPTION_SEMAINE)
    .option(...OPTION_ANNEE)
    .option('--complet', 'Afficher les 48 créneaux, y compris les lignes vides')
    .option('--liste', 'Affichage chronologique avec les adresses')
    .action(
      executer(async ({ args, options }) => {
        const { semaine } = options;
        const plannings = chargerDossier(args.dossier, semaine);
        const intervenant = trouverIntervenant(plannings, args.intervenant);

        // Indisponibilités externes : branchées par le ticket M04 (SPF03),
        // via chargerIndisponibilites(args.dossier, semaine, resoudreAnnee(options)).
        // --annee ne sert qu'à ce moment-là (dates des fichiers .ics).
        const indisponibilites = [];

        const grille = construirePlanningIntervenant(plannings, intervenant, indisponibilites);
        console.log(
          formaterPlanningIntervenant(grille, {
            intervenant,
            semaine,
            complet: options.complet,
            liste: options.liste,
            largeurMax: process.stdout.columns,
            resume: resumerSemaine(plannings, intervenant),
            avertissements: avertissementsAnomalies(plannings),
          }),
        );
      }),
    );
}
