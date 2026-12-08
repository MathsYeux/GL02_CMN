/**
 * SPF03 — lecture des fichiers iCalendar importés (ticket M04).
 * Sous-ensemble de la RFC 5545 décrit dans docs/FORMATS.md §2.2.
 *
 * Toutes les dates sont manipulées en « heure murale » : un objet Date local dont
 * les heures et minutes sont celles affichées à Paris, comme dans le reste du logiciel
 * (voir dateCreneau). Une heure UTC (suffixe Z) est donc convertie en heure de Paris.
 *
 * @typedef {Object} Evenement
 * @property {Date} debut
 * @property {Date} fin exclusive
 * @property {string} resume libellé (SUMMARY), éventuellement vide
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ErreurFormat } from '../modele/erreurs.js';
import { NB_CRENEAUX, NB_JOURS, dateCreneau } from '../modele/temps.js';

/** Sous-dossier du dossier des plannings où sont rangés les agendas importés. */
export const DOSSIER_EXTERNES = 'externes';

const FUSEAU_ADOM = 'Europe/Paris';

/**
 * Déplie les lignes repliées : une ligne qui commence par un espace ou une tabulation prolonge la précédente.
 * @param {string} texte
 * @returns {string[]}
 */
export function deplierLignes(texte) {
  const lignes = [];
  for (const ligne of texte.replace(/^﻿/, '').split(/\r?\n/)) {
    if (/^[ \t]/.test(ligne) && lignes.length > 0) lignes[lignes.length - 1] += ligne.slice(1);
    else if (ligne !== '') lignes.push(ligne);
  }
  return lignes;
}

/**
 * Découpe une ligne « NOM;PARAM=valeur:VALEUR » (le « : » d'une valeur entre guillemets est ignoré).
 * @param {string} ligne
 * @returns {{ nom: string, parametres: Object<string, string>, valeur: string }|null}
 */
export function analyserPropriete(ligne) {
  let entreGuillemets = false;
  let separateur = -1;
  for (let i = 0; i < ligne.length; i++) {
    if (ligne[i] === '"') entreGuillemets = !entreGuillemets;
    else if (ligne[i] === ':' && !entreGuillemets) {
      separateur = i;
      break;
    }
  }
  if (separateur === -1) return null;
  const [nom, ...parametres] = ligne.slice(0, separateur).split(';');
  return {
    nom: nom.toUpperCase(),
    parametres: Object.fromEntries(
      parametres.map((p) => {
        const [cle, ...valeur] = p.split('=');
        return [cle.toUpperCase(), valeur.join('=').replace(/^"|"$/g, '')];
      }),
    ),
    valeur: ligne.slice(separateur + 1),
  };
}

/**
 * Convertit un instant UTC en heure murale de Paris (été comme hiver).
 * @param {Date} instant
 * @returns {Date} Date locale portant les heures et minutes affichées à Paris
 */
export function versHeureDeParis(instant) {
  const parties = Object.fromEntries(
    new Intl.DateTimeFormat('fr-FR', {
      timeZone: FUSEAU_ADOM,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((p) => [p.type, Number(p.value)]),
  );
  return new Date(parties.year, parties.month - 1, parties.day, parties.hour, parties.minute, parties.second);
}

/**
 * Lit une date iCalendar.
 * @param {string} valeur « 20260525 », « 20260525T090000 » ou « 20260525T070000Z »
 * @returns {{ date: Date, journeeEntiere: boolean }|null} null si le format n'est pas reconnu
 */
export function lireDateIcs(valeur) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(valeur.trim());
  if (!m) return null;
  const [, a, mo, j, h, mi, s = '0', utc] = m;
  if (h === undefined) return { date: new Date(+a, +mo - 1, +j), journeeEntiere: true };
  if (utc) return { date: versHeureDeParis(new Date(Date.UTC(+a, +mo - 1, +j, +h, +mi, +s))), journeeEntiere: false };
  return { date: new Date(+a, +mo - 1, +j, +h, +mi, +s), journeeEntiere: false };
}

/**
 * Lit une durée iCalendar simple (P1D, PT1H30M, P1DT2H…).
 * @param {string} valeur
 * @returns {{ jours: number, minutes: number }|null}
 */
export function lireDuree(valeur) {
  const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(valeur.trim());
  if (!m || valeur.trim() === 'P' || valeur.trim() === 'PT') return null;
  const [, semaines = 0, jours = 0, heures = 0, minutes = 0, secondes = 0] = m.map((x) => (x === undefined ? undefined : Number(x)));
  return { jours: semaines * 7 + jours, minutes: heures * 60 + minutes + Math.ceil(secondes / 60) };
}

/** Texte d'une propriété iCalendar, sans échappements (\\n, \\, \\; \\\\). */
function lireTexte(valeur) {
  return valeur.replace(/\\([nN,;\\])/g, (_, c) => (c === 'n' || c === 'N' ? ' ' : c)).trim();
}

/**
 * Analyse le contenu d'un fichier iCalendar.
 * @param {string} texte
 * @param {string} [nomFichier] pour les messages d'erreur
 * @returns {Evenement[]} événements de durée non nulle, dans l'ordre du fichier
 * @throws {ErreurFormat} fichier qui n'est pas un calendrier, ou événement sans date de début lisible
 */
export function parserIcs(texte, nomFichier = 'fichier .ics') {
  const fichier = basename(nomFichier);
  const lignes = deplierLignes(texte);
  if (!lignes.some((l) => l.trim().toUpperCase() === 'BEGIN:VCALENDAR')) {
    throw new ErreurFormat('ce n’est pas un fichier iCalendar (BEGIN:VCALENDAR absent)', { fichier });
  }

  const evenements = [];
  let courant = null;
  let numero = 0;
  for (const ligne of lignes) {
    const propriete = analyserPropriete(ligne);
    if (!propriete) continue;
    const { nom, parametres, valeur } = propriete;
    if (nom === 'BEGIN' && valeur.toUpperCase() === 'VEVENT') {
      numero += 1;
      courant = {};
    } else if (nom === 'END' && valeur.toUpperCase() === 'VEVENT' && courant) {
      const evenement = construireEvenement(courant, fichier, numero);
      if (evenement) evenements.push(evenement);
      courant = null;
    } else if (courant && ['DTSTART', 'DTEND', 'DURATION', 'SUMMARY'].includes(nom)) {
      courant[nom] = { parametres, valeur };
    }
  }
  return evenements;
}

function construireEvenement(proprietes, fichier, numero) {
  const debut = proprietes.DTSTART && lireDateIcs(proprietes.DTSTART.valeur);
  if (!debut) {
    throw new ErreurFormat(`événement n° ${numero} : DTSTART absent ou illisible`, { fichier });
  }
  let fin;
  if (proprietes.DTEND) {
    const lue = lireDateIcs(proprietes.DTEND.valeur);
    if (!lue) throw new ErreurFormat(`événement n° ${numero} : DTEND illisible (« ${proprietes.DTEND.valeur} »)`, { fichier });
    fin = lue.date;
  } else if (proprietes.DURATION) {
    const duree = lireDuree(proprietes.DURATION.valeur);
    if (!duree) throw new ErreurFormat(`événement n° ${numero} : DURATION illisible (« ${proprietes.DURATION.valeur} »)`, { fichier });
    fin = new Date(debut.date);
    fin.setDate(fin.getDate() + duree.jours);
    fin.setMinutes(fin.getMinutes() + duree.minutes);
  } else {
    // RFC 5545 : sans fin, une journée entière dure un jour, un horaire est ponctuel.
    fin = new Date(debut.date);
    if (debut.journeeEntiere) fin.setDate(fin.getDate() + 1);
  }
  if (fin <= debut.date) return null;
  return { debut: debut.date, fin, resume: proprietes.SUMMARY ? lireTexte(proprietes.SUMMARY.valeur) : '' };
}

/**
 * Ramène des événements à la grille d'une semaine : un événement à cheval sur plusieurs
 * jours est découpé ; début arrondi à la demi-heure inférieure, fin à la demi-heure supérieure.
 * @param {Evenement[]} evenements
 * @param {number} semaine
 * @param {number} annee
 * @param {string} intervenant
 * @returns {import('../conflits/detection.js').Indisponibilite[]} triées par jour puis début
 */
export function versIndisponibilites(evenements, semaine, annee, intervenant) {
  const indisponibilites = [];
  for (let jour = 0; jour < NB_JOURS; jour++) {
    const debutJour = dateCreneau(semaine, annee, jour, 0);
    const finJour = dateCreneau(semaine, annee, jour, NB_CRENEAUX);
    for (const { debut, fin, resume } of evenements) {
      const s = debut > debutJour ? debut : debutJour;
      const e = fin < finJour ? fin : finJour;
      if (s >= e) continue;
      // Heures murales (et non écarts en millisecondes) : juste même les jours de changement d'heure.
      const creneauDebut = s.getTime() === debutJour.getTime() ? 0 : Math.floor((s.getHours() * 60 + s.getMinutes()) / 30);
      const creneauFin =
        e.getTime() === finJour.getTime() ? NB_CRENEAUX : Math.ceil((e.getHours() * 60 + e.getMinutes() + e.getSeconds() / 60) / 30);
      if (creneauDebut < creneauFin) indisponibilites.push({ intervenant, jour, debut: creneauDebut, fin: creneauFin, libelle: resume });
    }
  }
  return indisponibilites.sort((a, b) => a.jour - b.jour || a.debut - b.debut);
}

/**
 * Nom du fichier où est rangé l'agenda d'un intervenant : « <dossier>/externes/C. Smith.ics ».
 * @param {string} dossier dossier des plannings
 * @param {string} intervenant
 * @returns {string}
 */
export function cheminAgendaExterne(dossier, intervenant) {
  return join(dossier, DOSSIER_EXTERNES, `${intervenant}.ics`);
}

/**
 * Indique si des agendas ont été importés dans le dossier des plannings.
 * @param {string} dossier
 * @returns {boolean}
 */
export function aDesAgendasExternes(dossier) {
  try {
    return readdirSync(join(dossier, DOSSIER_EXTERNES)).some((nom) => nom.toLowerCase().endsWith('.ics'));
  } catch (e) {
    if (e.code === 'ENOENT') return false;
    throw e;
  }
}

/**
 * Charge les indisponibilités de tous les agendas importés (dossier « externes ») pour une semaine.
 * Le nom de chaque fichier est celui de l'intervenant. Sans dossier « externes », aucune indisponibilité.
 * @param {string} dossier dossier des plannings
 * @param {number} semaine
 * @param {number} annee
 * @returns {import('../conflits/detection.js').Indisponibilite[]}
 * @throws {ErreurFormat} si un agenda importé est illisible
 */
export function chargerIndisponibilites(dossier, semaine, annee) {
  let noms;
  try {
    noms = readdirSync(join(dossier, DOSSIER_EXTERNES));
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
  return noms
    .filter((nom) => nom.toLowerCase().endsWith('.ics'))
    .sort()
    .flatMap((nom) => {
      const chemin = join(dossier, DOSSIER_EXTERNES, nom);
      const evenements = parserIcs(readFileSync(chemin, 'utf8'), chemin);
      return versIndisponibilites(evenements, semaine, annee, nom.slice(0, -'.ics'.length));
    });
}
