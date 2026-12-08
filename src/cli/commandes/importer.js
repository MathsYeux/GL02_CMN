/**
 * Commande « importer » (SPF03) — ticket M04.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { styleText } from 'node:util';
import { MOTIF_INTERVENANT, chargerDossier, lirePla } from '../../pla/index.js';
import { ErreurIntrouvable, ErreurSaisie, ErreurSemaine, JOURS, plageHoraire } from '../../modele/index.js';
import { detecterConflits, formaterRapport } from '../../conflits/index.js';
import { cheminAgendaExterne, parserIcs, versIndisponibilites } from '../../import/index.js';
import { indisponibilitesDuDossier } from '../indisponibilites.js';
import { OPTION_ANNEE, executer, resoudreAnnee, validerSemaine } from '../options.js';

/**
 * Déclare la commande dans le programme Caporal.
 * @param {import('@caporal/core').Program} program
 */
export function enregistrer(program) {
  program
    .command('importer', 'Importer un planning externe : un .pla de domicile, ou l\'agenda .ics d\'un intervenant (indisponibilités)')
    .help(
      'Un .pla est vérifié puis copié dans le dossier des plannings. Un .ics est copié dans <dossier>/externes/<intervenant>.ics :\n' +
        'ses événements deviennent des indisponibilités, prises en compte par conflits, planning-intervenant et modifier.\n' +
        'Exemples :\n  adom importer 22_Dom_Martin.pla data/test --semaine 22\n  adom importer agenda.ics data/test --intervenant "C. Smith" --semaine 22',
    )
    .argument('<fichier>', 'Fichier à importer (.pla ou .ics)')
    .argument('<dossier>', 'Dossier des plannings')
    .option('--intervenant <nom>', 'Intervenant concerné (obligatoire pour un .ics)')
    .option('--semaine <n>', 'Semaine attendue (vérifiée pour un .pla, retenue pour un .ics)', { validator: validerSemaine })
    .option(...OPTION_ANNEE)
    .option('--ecraser', 'Remplacer un fichier existant')
    .action(
      executer(async ({ args, options }) => {
        if (!existsSync(args.fichier)) throw new ErreurIntrouvable(`Fichier introuvable : ${args.fichier}`);
        if (!existsSync(args.dossier) || !statSync(args.dossier).isDirectory()) {
          throw new ErreurIntrouvable(`Dossier des plannings introuvable : ${args.dossier}`);
        }
        const extension = extname(args.fichier).toLowerCase();
        if (extension === '.pla') importerPla(args, options);
        else if (extension === '.ics') importerIcs(args, options);
        else throw new ErreurSaisie(`Format non pris en charge : « ${extension || 'sans extension'} » (attendu : .pla ou .ics).`);
      }),
    );
}

/** Import d'un planning de domicile .pla : validation, contrôle de la semaine, copie, conflits. */
function importerPla(args, options) {
  const planning = lirePla(args.fichier);
  if (options.semaine !== undefined && options.semaine !== planning.semaine) {
    throw new ErreurSemaine(
      `Semaines incompatibles : ${planning.fichier} concerne la semaine ${planning.semaine}, la semaine ${options.semaine} était attendue.`,
    );
  }
  const destination = join(args.dossier, planning.fichier);
  copierSansEcraser(args.fichier, destination, options.ecraser);
  console.log(`Planning importé : ${destination} (semaine ${planning.semaine}, ${planning.beneficiaire.civilite} ${planning.beneficiaire.nom}).`);
  if (planning.anomalies.length > 0) {
    console.error(styleText('yellow', `Attention : ${planning.anomalies.length} cellule(s) incomplète(s) dans ce planning.`));
  }
  afficherConflits(args.dossier, planning.semaine, options);
}

/** Import de l'agenda .ics d'un intervenant : validation, copie dans « externes », résumé de la semaine. */
function importerIcs(args, options) {
  if (!options.intervenant) {
    throw new ErreurSaisie('--intervenant est obligatoire pour importer un .ics (ex. --intervenant "C. Smith").');
  }
  const intervenant = options.intervenant.trim().replace(/\s+/g, ' ');
  if (!MOTIF_INTERVENANT.test(intervenant)) {
    throw new ErreurSaisie(`Nom d'intervenant invalide : « ${intervenant} » (attendu : initiale, point, espace, nom ; ex. « C. Smith »).`);
  }
  const evenements = parserIcs(readFileSync(args.fichier, 'utf8'), args.fichier);

  const destination = cheminAgendaExterne(args.dossier, intervenant);
  mkdirSync(join(args.dossier, 'externes'), { recursive: true });
  copierSansEcraser(args.fichier, destination, options.ecraser);
  console.log(`Agenda de ${intervenant} importé : ${destination} (${evenements.length} événement${evenements.length > 1 ? 's' : ''}).`);

  if (options.semaine === undefined) return;
  const annee = resoudreAnnee(options);
  const indisponibilites = versIndisponibilites(evenements, options.semaine, annee, intervenant);
  if (indisponibilites.length === 0) {
    console.error(styleText('yellow', `Attention : aucun événement de cet agenda ne tombe dans la semaine ${options.semaine} de ${annee}.`));
    return;
  }
  console.log(`Indisponibilités de la semaine ${options.semaine} de ${annee} :`);
  for (const i of indisponibilites) console.log(`  ${JOURS[i.jour].padEnd(9)} ${plageHoraire(i.debut, i.fin)}  ${i.libelle || '(sans titre)'}`);
  afficherConflits(args.dossier, options.semaine, options);
}

/** Copie un fichier, sans remplacer un fichier existant sauf avec --ecraser. */
function copierSansEcraser(source, destination, ecraser) {
  if (existsSync(destination) && !ecraser) {
    throw new ErreurSaisie(`${destination} existe déjà : ajoutez --ecraser pour le remplacer.`);
  }
  copyFileSync(source, destination);
}

/** Après un import, signale les conflits de la semaine (information, pas un refus). */
function afficherConflits(dossier, semaine, options) {
  let plannings;
  try {
    plannings = chargerDossier(dossier, semaine);
  } catch (e) {
    if (e instanceof ErreurSemaine) return; // aucun planning de domicile pour cette semaine : rien à comparer
    throw e;
  }
  const conflits = detecterConflits(plannings, indisponibilitesDuDossier(dossier, { semaine, annee: options.annee }));
  if (conflits.length > 0) console.log(`\n${formaterRapport(conflits, semaine)}`);
  else console.log(`Aucun conflit pour la semaine ${semaine} après l'import.`);
}
