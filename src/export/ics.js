import { lundiSemaineIso } from '../modele/temps.js';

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

function construireDateCreneau(semaine, annee, jour, indexCreneau) {
  const date = lundiSemaineIso(semaine, annee);
  const jourOffset = indexCreneau === 48 ? jour + 1 : jour;
  const creneauEffectif = indexCreneau === 48 ? 0 : indexCreneau;

  date.setDate(date.getDate() + jourOffset);
  const heures = Math.floor(creneauEffectif / 2);
  const minutes = (creneauEffectif % 2) * 30;
  date.setHours(heures, minutes, 0, 0);
  return date;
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
 * @param {Array<Object>} interventions
 * @param {{ intervenant: string, semaine: number, annee: number, maintenant?: Date }} options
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
    const dtStart = construireDateCreneau(semaine, annee, inv.jour, inv.debut);
    const dtEnd = construireDateCreneau(semaine, annee, inv.jour, inv.fin);

    const uid = `${annee}-S${semainePad}-${inv.jour}-${inv.debut}-${slugifier(inv.intervenant)}-${slugifier(inv.beneficiaire)}@adom`;
    const summary = echapperTexte(`${inv.profession} - ${inv.beneficiaire}`);
    const description = echapperTexte(`Intervention ${inv.profession} chez ${inv.beneficiaire}`);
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
  return lignes.join('\r\n') + '\r\n';
}