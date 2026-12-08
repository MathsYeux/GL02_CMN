/**
 * SPF02 — génération de fichiers iCalendar (RFC 5545), voir docs/FORMATS.md §2.1.
 */
import { dateCreneau } from '../modele/temps.js';

/**
 * Échappe un texte selon la syntaxe iCalendar (RFC 5545).
 * @param {string} texte
 * @returns {string}
 */
export function echapperTexte(texte = '') {
  return String(texte)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/** Longueur maximale d'une ligne iCalendar, en octets, CRLF non compris (RFC 5545, §3.1). */
const OCTETS_PAR_LIGNE = 75;

/**
 * Replie une ligne de plus de 75 octets : la suite est placée sur des lignes qui
 * commencent par un espace (RFC 5545, §3.1). Un caractère accentué n'est jamais coupé.
 * @param {string} ligne
 * @returns {string} ligne éventuellement repliée, avec des CRLF internes
 */
export function replierLigne(ligne) {
  const morceaux = [];
  let courant = '';
  let octets = 0;
  for (const caractere of ligne) {
    const taille = Buffer.byteLength(caractere, 'utf8');
    if (octets + taille > OCTETS_PAR_LIGNE) {
      morceaux.push(courant);
      courant = ' ';
      octets = 1;
    }
    courant += caractere;
    octets += taille;
  }
  morceaux.push(courant);
  return morceaux.join('\r\n');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Formate une date locale en format iCalendar sans fuseau : YYYYMMDDTHHmmss
 * @param {Date} date
 * @returns {string}
 */
export function formaterDateIcs(date) {
  const annee = date.getFullYear();
  const mois = pad2(date.getMonth() + 1);
  const jour = pad2(date.getDate());
  const heures = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const secondes = pad2(date.getSeconds());
  return `${annee}${mois}${jour}T${heures}${minutes}${secondes}`;
}

/**
 * Formate une date en UTC : YYYYMMDDTHHmmssZ
 * @param {Date} date
 * @returns {string}
 */
export function formaterDateUtc(date) {
  const annee = date.getUTCFullYear();
  const mois = pad2(date.getUTCMonth() + 1);
  const jour = pad2(date.getUTCDate());
  const heures = pad2(date.getUTCHours());
  const minutes = pad2(date.getUTCMinutes());
  const secondes = pad2(date.getUTCSeconds());
  return `${annee}${mois}${jour}T${heures}${minutes}${secondes}Z`;
}

function slugifier(valeur = '') {
  return String(valeur)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Génère le contenu complet d'un fichier .ics (fins de ligne CRLF).
 * @param {import('../modele/planning.js').Intervention[]} interventions un événement par intervention
 * @param {{ intervenant: string, semaine: number, annee: number, maintenant?: Date }} options
 *   `maintenant` (date de génération, DTSTAMP) est injectable pour les tests
 * @returns {string}
 */
export function genererIcs(interventions, { intervenant, semaine, annee, maintenant = new Date() }) {
  const semainePad = pad2(semaine);
  const dtstamp = formaterDateUtc(maintenant);
  const nomCal = echapperTexte(`Planning de ${intervenant} - semaine ${semaine}`);

  const lignes = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Adom//GL02 CMN//FR',
    `X-WR-CALNAME:${nomCal}`,
  ];

  for (const inv of interventions) {
    // dateCreneau gère la fin à 48 (minuit, jour suivant).
    const dtStart = dateCreneau(semaine, annee, inv.jour, inv.debut);
    const dtEnd = dateCreneau(semaine, annee, inv.jour, inv.fin);
    const profession = inv.profession ?? 'Intervention';

    const uid = `${annee}-S${semainePad}-${inv.jour}-${inv.debut}-${slugifier(inv.intervenant)}-${slugifier(inv.beneficiaire)}@adom`;
    const summary = echapperTexte(`${profession} - ${inv.beneficiaire}`);
    const description = echapperTexte(inv.profession ? `Intervention ${inv.profession} chez ${inv.beneficiaire}` : `Intervention chez ${inv.beneficiaire}`);
    const location = echapperTexte(inv.adresse ?? '');

    lignes.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${formaterDateIcs(dtStart)}`,
      `DTEND:${formaterDateIcs(dtEnd)}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      'END:VEVENT',
    );
  }

  lignes.push('END:VCALENDAR');
  return lignes.map(replierLigne).join('\r\n') + '\r\n';
}
