import { echapperTexte, formaterDateIcs, formaterDateUtc, genererIcs, replierLigne } from '../../src/export/ics.js';
import { parserIcs } from '../../src/import/index.js';

const MAINTENANT = new Date(Date.UTC(2026, 11, 6, 19, 0, 0));
const intervention = (surcharge = {}) => ({
  jour: 0,
  debut: 13,
  fin: 16,
  profession: 'Infirmière',
  intervenant: 'C. Smith',
  beneficiaire: 'M. Jack',
  adresse: '12, rue des Lilas, 10000 Tiloint',
  fichier: '22_Dom_Jack.pla',
  ...surcharge,
});
const generer = (interventions, options = {}) =>
  genererIcs(interventions, { intervenant: 'C. Smith', semaine: 22, annee: 2026, maintenant: MAINTENANT, ...options });

describe('SPF02 – génération iCalendar', () => {
  it('produit l’exemple du ticket E02', () => {
    expect(generer([intervention()])).toBe(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Adom//GL02 CMN//FR',
        'X-WR-CALNAME:Planning de C. Smith - semaine 22',
        'BEGIN:VEVENT',
        'UID:2026-S22-0-13-c-smith-m-jack@adom',
        'DTSTAMP:20261206T190000Z',
        'DTSTART:20260525T063000',
        'DTEND:20260525T080000',
        'SUMMARY:Infirmière - M. Jack',
        'DESCRIPTION:Intervention Infirmière chez M. Jack',
        'LOCATION:12\\, rue des Lilas\\, 10000 Tiloint',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ].join('\r\n'),
    );
  });

  it('termine chaque ligne par CRLF, y compris la dernière', () => {
    const texte = generer([intervention(), intervention({ jour: 3 })]);
    expect(texte.endsWith('END:VCALENDAR\r\n')).toBeTrue();
    expect(texte.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/);
  });

  it('équilibre les BEGIN et END et crée un événement par intervention', () => {
    const texte = generer([intervention(), intervention({ jour: 1 }), intervention({ jour: 2 })]);
    expect(texte.match(/^BEGIN:VEVENT$/gm).length).toBe(3);
    expect(texte.match(/^END:VEVENT$/gm).length).toBe(3);
    expect(texte.match(/^BEGIN:/gm).length).toBe(texte.match(/^END:/gm).length);
  });

  it('calcule les dates : mercredi, et une fin à minuit le lendemain', () => {
    const texte = generer([intervention({ jour: 2, debut: 18, fin: 20 }), intervention({ jour: 6, debut: 47, fin: 48 })]);
    expect(texte).toContain('DTSTART:20260527T090000\r\nDTEND:20260527T100000');
    expect(texte).toContain('DTSTART:20260531T233000\r\nDTEND:20260601T000000');
  });

  it('donne des UID uniques et stables d’un export à l’autre', () => {
    const interventions = [intervention(), intervention({ jour: 1 }), intervention({ beneficiaire: 'Mme Léa Dupont' })];
    const uids = (texte) => texte.match(/^UID:.*$/gm);
    const premier = uids(generer(interventions));
    expect(new Set(premier).size).toBe(3);
    expect(uids(generer(interventions, { maintenant: new Date() }))).toEqual(premier);
    expect(premier[2]).toBe('UID:2026-S22-0-13-c-smith-mme-lea-dupont@adom');
  });

  it('remplace une profession manquante', () => {
    const texte = generer([intervention({ profession: null })]);
    expect(texte).toContain('SUMMARY:Intervention - M. Jack');
    expect(texte).toContain('DESCRIPTION:Intervention chez M. Jack');
    expect(texte).not.toContain('null');
  });

  it('produit un calendrier valide sans événement', () => {
    expect(generer([]).split('\r\n')).toEqual([
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Adom//GL02 CMN//FR', 'X-WR-CALNAME:Planning de C. Smith - semaine 22', 'END:VCALENDAR', '',
    ]);
  });

  it('replie les lignes de plus de 75 octets sans couper un caractère accentué (RFC 5545)', () => {
    const ligne = 'LOCATION:' + 'é'.repeat(60);
    const repliee = replierLigne(ligne);
    const morceaux = repliee.split('\r\n');
    expect(morceaux.length).toBe(2);
    for (const m of morceaux) expect(Buffer.byteLength(m)).toBeLessThanOrEqual(75);
    expect(morceaux[1].startsWith(' ')).toBeTrue();
    expect(morceaux.map((m, i) => (i === 0 ? m : m.slice(1))).join('')).toBe(ligne);
    expect(replierLigne('SUMMARY:court')).toBe('SUMMARY:court');
  });

  it('un export avec des textes longs reste relisible à l’identique', () => {
    const longue = intervention({
      profession: 'Technicien de surface et entretien des parties communes',
      beneficiaire: 'Mme Le Gall-Durand',
      adresse: '123 bis, boulevard du Maréchal de Lattre de Tassigny, 10000 Saint-Julien-les-Villas',
    });
    const texte = generer([longue]);
    for (const l of texte.split('\r\n')) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
    expect(parserIcs(texte)[0].resume).toBe('Technicien de surface et entretien des parties communes - Mme Le Gall-Durand');
  });

  it('echapperTexte échappe \\ ; , et les retours à la ligne (RFC 5545)', () => {
    expect(echapperTexte('a\\b;c,d\ne\r\nf')).toBe('a\\\\b\\;c\\,d\\ne\\nf');
    expect(echapperTexte()).toBe('');
  });

  it('formate les dates locales et UTC', () => {
    expect(formaterDateIcs(new Date(2026, 4, 25, 6, 30))).toBe('20260525T063000');
    expect(formaterDateUtc(MAINTENANT)).toBe('20261206T190000Z');
  });
});
