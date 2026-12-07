/**
 * Commande « exporter » (SPF02) — ticket E02.
 */
import fs from 'node:fs';
import path from 'node:path';
import { OPTION_ANNEE, OPTION_SEMAINE, executer } from '../options.js';
import { chargerDossier } from '../../pla/index.js';
import { regrouperInterventions, listerIntervenants } from '../../modele/index.js';
import { ErreurIntrouvable } from '../../modele/erreurs.js';
import { genererIcs } from '../../export/ics.js';

const PLATEFORMES_CONNUES = new Set(['google', 'thunderbird', 'zimbra']);

function nomFichierParDefaut(semaine, intervenant) {
  const semainePad = String(semaine).padStart(2, '0');
  const nomNettoye = String(intervenant)
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return path.join('sorties', `S${semainePad}_${nomNettoye}.ics`);
}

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
        const annee = Number(options.annee ?? new Date().getFullYear());
        const semaine = Number(options.semaine);
        const intervenant = args.intervenant;

        const plannings = chargerDossier(args.dossier, semaine);
        const intervenantsConnus = listerIntervenants(plannings);

        if (!intervenantsConnus.includes(intervenant)) {
          const liste = intervenantsConnus.length > 0 ? intervenantsConnus.join(', ') : 'aucun';
          throw new ErreurIntrouvable(
            `Intervenant « ${intervenant} » introuvable. Intervenants connus : ${liste}`,
          );
        }

        const interventions = plannings
          .flatMap((planning) => regrouperInterventions(planning))
          .filter((inv) => inv.intervenant === intervenant);

        if (interventions.length === 0) {
          console.log(`Aucune intervention cette semaine pour ${intervenant}.`);
          return;
        }

        if (options.plateforme && !PLATEFORMES_CONNUES.has(String(options.plateforme).toLowerCase())) {
          console.log(
            `La plateforme "${options.plateforme}" n'est pas prise en charge spécifiquement : export au format iCalendar générique, compatible avec la plupart des agendas.`,
          );
        }

        const contenuIcs = genererIcs(interventions, {
          intervenant,
          semaine,
          annee,
        });

        const cheminSortie = options.sortie || nomFichierParDefaut(semaine, intervenant);
        fs.mkdirSync(path.dirname(cheminSortie), { recursive: true });
        fs.writeFileSync(cheminSortie, contenuIcs, { encoding: 'utf8' });

        const pluriel = interventions.length > 1 ? 's' : '';
        console.log(`${interventions.length} intervention${pluriel} exportée${pluriel} dans ${cheminSortie}`);
      }),
    );
}