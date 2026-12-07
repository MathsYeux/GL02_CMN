/**
 * Commande « planning-domicile » (SPF04) — ticket M01.
 */
import { chargerDossier } from '../../pla/index.js';
import { trouverDomicile } from '../../modele/index.js';
import { formaterPlanningDomicile } from '../../vues/domicile.js';
import { OPTION_SEMAINE, executer } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('planning-domicile', 'Afficher le planning hebdomadaire d\'un domicile')
    .help('Les lignes entièrement libres sont masquées par défaut.\nExemples :\n  adom planning-domicile data/test Jack --semaine 22\n  adom planning-domicile data/test Jack --semaine 22 --intervenant "C. Smith"')
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<beneficiaire>', 'Nom du bénéficiaire (ex. « Jack » ou « M. Jack »)')
    .option(...OPTION_SEMAINE)
    .option('--complet', 'Afficher les 48 créneaux, y compris les lignes vides')
    .option('--intervenant <nom>', 'Vue d\'un intervenant : ses créneaux en clair, seule la profession apparaît pour les autres')
    .action(
      executer(async ({ args, options }) => {
        const plannings = chargerDossier(args.dossier, options.semaine);
        const domicile = trouverDomicile(plannings, args.beneficiaire);
        // Largeur du terminal ; inconnue si la sortie est redirigée (valeur par défaut : 120).
        console.log(formaterPlanningDomicile(domicile, { ...options, largeurMax: process.stdout.columns }));
      }),
    );
}
