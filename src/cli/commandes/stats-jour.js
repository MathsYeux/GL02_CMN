/**
 * Commande « stats-jour » (SPF06) — ticket E03 / E04.
 */
import { OPTION_SEMAINE, executer } from '../options.js';
import { chargerDossier } from '../../pla/index.js';
import { libelleBeneficiaire, trouverDomicile } from '../../modele/index.js';
import { intervenantsParJour, verifierDonnees } from '../../stats/calcul.js';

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
        const { semaine } = options;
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
        signalerGraphiqueIndisponible(options);
      }),
    );
}

/** Avertit que --graphique n'est pas encore disponible (ticket E04), au lieu de l'ignorer sans rien dire. */
function signalerGraphiqueIndisponible(options) {
  if (options.graphique) {
    console.error(`Attention : l'option --graphique n'est pas encore disponible (ticket E04), aucun fichier « ${options.graphique} » n'a été créé.`);
  }
}
