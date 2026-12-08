cat << 'EOF' > src/cli/commandes/stats-semaine.js
/**
 * Commande « stats-semaine » (SPF06) — ticket E03 / E04.
 */
import { OPTION_SEMAINE, executer } from '../options.js';
import { chargerDossier } from '../../pla/index.js';
import { interventionsParSemaine, verifierDonnees } from '../../stats/calcul.js';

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
        const semaine = Number(options.semaine);
        const par = options.par || 'total';
        const plannings = chargerDossier(args.dossier, semaine);
        verifierDonnees(plannings);

        const resultats = interventionsParSemaine(plannings, par);

        console.log(`Interventions par semaine (${par}) — semaine ${semaine}`);
        for (const item of resultats) {
          console.log(`${item.cle.padEnd(22)} ${item.nombre}`);
        }
      }),
    );
}
EOF