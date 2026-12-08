/**
 * Commande « stats-jour » (SPF06) — ticket E03 / E04.
 */
import { OPTION_SEMAINE, executer } from '../options.js';
import { chargerDossier } from '../../pla/index.js';
import { libelleBeneficiaire, trouverDomicile } from '../../modele/index.js';
import { intervenantsParJour, verifierDonnees } from '../../stats/calcul.js';
import { exporterSvg, specIntervenantsParJour, verifierCheminSvg } from '../../stats/visualisation.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('stats-jour', 'Nombre d\'intervenants différents chaque jour chez un bénéficiaire')
    .help('Exemples :\n  adom stats-jour data/test Dupont --semaine 22 --graphique sorties/dupont.svg')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<beneficiaire>', 'Nom du bénéficiaire')
    .option(...OPTION_SEMAINE)
    .option('--graphique <fichier.svg>', 'Enregistrer aussi un graphique en barres (SVG)')
    .action(
      executer(async ({ args, options }) => {
        const { semaine } = options;
        if (options.graphique) verifierCheminSvg(options.graphique); // avant tout calcul
        const plannings = chargerDossier(args.dossier, semaine);
        const planning = trouverDomicile(plannings, args.beneficiaire);
        // Seul le domicile demandé compte : une anomalie chez un autre bénéficiaire ne doit pas bloquer.
        verifierDonnees([planning]);
        const lignes = intervenantsParJour(planning);

        console.log(`Intervenants par jour — ${libelleBeneficiaire(planning)} — semaine ${semaine}`);
        for (const ligne of lignes) {
          const liste = ligne.intervenants.join(', ');
          console.log(`${ligne.jour.padEnd(10)} ${String(ligne.nombre).padEnd(2)} ${liste}`.trimEnd());
        }
        if (options.graphique) {
          await exporterSvg(specIntervenantsParJour(lignes, { beneficiaire: libelleBeneficiaire(planning), semaine }), options.graphique);
          console.log(`Graphique enregistré dans ${options.graphique}`);
        }
      }),
    );
}
