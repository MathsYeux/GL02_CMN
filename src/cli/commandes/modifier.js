/**
 * Commande « modifier » (SPF04 / SPF05) — ticket M03.
 */
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { styleText } from 'node:util';
import { chargerDossier, ecrireFichierPla } from '../../pla/index.js';
import { trouverDomicile } from '../../modele/index.js';
import { formaterConflit } from '../../conflits/index.js';
import { construireDemande, preparerModification, resumerModification } from '../../modification/index.js';
import { indisponibilitesDuDossier } from '../indisponibilites.js';
import { OPTION_ANNEE, OPTION_SEMAINE, executer, validerJour } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('modifier', 'Modifier des créneaux du planning d\'un domicile (refusé s\'il en résulte un conflit)')
    .help(
      'Le fichier .pla est réécrit après une sauvegarde <fichier>.bak. Une modification qui créerait un conflit est refusée, sauf avec --forcer.\n' +
        'Exemples :\n  adom modifier data/test Jack --semaine 22 --jour lundi --debut 09:00 --fin 10:00 --intervention "Infirmière (C. Smith)"\n' +
        '  adom modifier data/test Jack --semaine 22 --jour lundi --debut 09:00 --fin 10:00 --vider\n' +
        '  adom modifier data/test Jack --semaine 22 --jour mardi --debut 07:00 --fin 08:00 --vider --en-tant-que "C. Smith"',
    )
    .argument('<dossier>', 'Dossier contenant les fichiers .pla')
    .argument('<beneficiaire>', 'Nom du bénéficiaire')
    .option(...OPTION_SEMAINE)
    .option(...OPTION_ANNEE)
    .option('--jour <jour>', 'Jour (lundi à dimanche)', { required: true, validator: validerJour })
    .option('--debut <heure>', 'Heure de début (ex. 09:00)', { required: true })
    .option('--fin <heure>', 'Heure de fin, exclue (ex. 10:30)', { required: true })
    .option('--intervention <texte>', 'Intervention à placer, ex. « Infirmière (C. Smith) »')
    .option('--vider', 'Libérer les créneaux')
    .option('--en-tant-que <nom>', 'Modifier en tant qu\'intervenant : seuls ses créneaux et les créneaux libres sont modifiables')
    .option('--forcer', 'Appliquer la modification même si elle crée un conflit')
    .action(
      executer(async ({ args, options }) => {
        const demande = construireDemande(options);
        const plannings = chargerDossier(args.dossier, options.semaine);
        const planning = trouverDomicile(plannings, args.beneficiaire);

        // Indisponibilités externes : agendas .ics importés (SPF03), dates calculées avec --annee si besoin.
        const indisponibilites = indisponibilitesDuDossier(args.dossier, options);

        const resultat = preparerModification(plannings, planning, demande, {
          enTantQue: options.enTantQue,
          forcer: options.forcer,
          indisponibilites,
        });
        if (!resultat.change) {
          console.log('Aucun changement : les créneaux contiennent déjà cette valeur.');
          return;
        }

        const chemin = join(args.dossier, planning.fichier);
        copyFileSync(chemin, `${chemin}.bak`);
        ecrireFichierPla(chemin, resultat.planning);

        console.log(resumerModification(planning, demande));
        console.log(`Fichier mis à jour : ${chemin} (sauvegarde : ${planning.fichier}.bak)`);
        for (const conflit of resultat.conflits) {
          console.error(styleText('yellow', `Attention (appliqué avec --forcer) : ${formaterConflit(conflit)}`));
        }
      }),
    );
}
