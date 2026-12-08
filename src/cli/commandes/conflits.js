/**
 * Commande « conflits » (SPF01) — ticket L05.
 */
import { styleText } from 'node:util';
import { detecterConflits, formaterRapport, rapportJson } from '../../conflits/index.js';
import { chargerDossier } from '../../pla/index.js';
import { JOURS, indexVersHeure } from '../../modele/temps.js';
import { indisponibilitesDuDossier } from '../indisponibilites.js';
import { OPTION_ANNEE, OPTION_SEMAINE, executer } from '../options.js';

/** Code de sortie quand au moins un conflit est détecté. */
export const CODE_CONFLITS = 2;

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
        const plannings = chargerDossier(args.dossier, options.semaine);
        signalerAnomalies(plannings);

        // Indisponibilités externes : agendas .ics importés (SPF03), dates calculées avec --annee si besoin.
        const indisponibilites = indisponibilitesDuDossier(args.dossier, options);

        const conflits = detecterConflits(plannings, indisponibilites);
        console.log(options.json ? rapportJson(conflits, options.semaine) : formaterRapport(conflits, options.semaine));
        if (conflits.length > 0) process.exitCode = CODE_CONFLITS;
      }),
    );
}

/**
 * Avertit (sur la sortie d'erreur, pour ne pas polluer le JSON) des cellules
 * incomplètes, qui ne sont pas prises en compte dans la détection.
 * @param {import('../../modele/planning.js').PlanningDomicile[]} plannings
 */
function signalerAnomalies(plannings) {
  for (const planning of plannings) {
    for (const anomalie of planning.anomalies) {
      console.error(
        styleText(
          'yellow',
          `Attention : ${planning.fichier}, ligne ${anomalie.ligne} (${JOURS[anomalie.jour]} ${indexVersHeure(anomalie.creneau)}) : ` +
            `${anomalie.message}, cellule ignorée.`,
        ),
      );
    }
  }
}
