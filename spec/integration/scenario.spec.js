/**
 * Tests d'intégration de la CLI (ticket L08) : les commandes sont lancées comme par
 * un utilisateur (`node bin/cli.js …`), sur une copie temporaire de data/test.
 *
 * - « Scénario d'une semaine » : enchaînement complet importer → conflits → modifier →
 *   conflits → exporter → statistiques, chaque étape s'appuyant sur la précédente.
 * - « Codes de sortie » : pour chaque commande, un cas nominal et un cas d'erreur.
 * L'aide de chaque commande est vérifiée dans spec/cli/cli.spec.js, et le détail de chaque
 * commande dans spec/cli/<commande>.spec.js.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../../bin/cli.js', import.meta.url));
const DONNEES = fileURLToPath(new URL('../../data/test', import.meta.url));

/** Lance la CLI ; renvoie { code, sortie, erreurs }. */
function adom(...args) {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  return { code: r.status, sortie: r.stdout, erreurs: r.stderr };
}

/** Copie de data/test (sans les fichiers invalides) dans un dossier temporaire. */
function copieDuJeuDeTest() {
  const racine = mkdtempSync(join(tmpdir(), 'adom-integration-'));
  const dossier = join(racine, 'plannings');
  cpSync(DONNEES, dossier, { recursive: true, filter: (chemin) => !chemin.includes('invalides') });
  return { racine, dossier };
}

// Agenda de C. Smith (libéral) : cabinet le mercredi 27/05/2026 de 08h30 à 09h30, heure de Paris (UTC+2).
const AGENDA_SMITH = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Agenda//Test//FR',
  'BEGIN:VEVENT', 'DTSTART:20260527T063000Z', 'DTEND:20260527T073000Z', 'SUMMARY:Cabinet libéral', 'END:VEVENT',
  'END:VCALENDAR', '',
].join('\r\n');

describe('intégration – scénario d’une semaine de chef de secteur (semaine 22 de 2026)', () => {
  const etapes = {};
  let racine;
  let dossier;

  beforeAll(() => {
    ({ racine, dossier } = copieDuJeuDeTest());
    const semaine = ['--semaine', '22', '--annee', '2026'];
    writeFileSync(join(racine, 'smith.ics'), AGENDA_SMITH);

    // Les étapes s'enchaînent dans cet ordre ; chaque « it » vérifie ensuite une étape.
    etapes.conflitsAvant = adom('conflits', dossier, ...semaine);
    etapes.importer = adom('importer', join(racine, 'smith.ics'), dossier, '--intervenant', 'C. Smith', ...semaine);
    etapes.conflitsApresImport = adom('conflits', dossier, ...semaine, '--json');
    etapes.modificationRefusee = adom('modifier', dossier, 'Laurent', ...semaine, '--jour', 'mercredi', '--debut', '09:00', '--fin', '09:30', '--intervention', 'Infirmière (C. Smith)');
    etapes.resolutions = [
      adom('modifier', dossier, 'Martin', ...semaine, '--jour', 'lundi', '--debut', '09:00', '--fin', '10:00', '--vider'),
      adom('modifier', dossier, 'Martin', ...semaine, '--jour', 'mercredi', '--debut', '10:30', '--fin', '11:00', '--vider'),
      adom('modifier', dossier, 'Moreau', ...semaine, '--jour', 'vendredi', '--debut', '14:00', '--fin', '14:30', '--vider'),
      adom('modifier', dossier, 'Moreau', ...semaine, '--jour', 'vendredi', '--debut', '15:00', '--fin', '15:30', '--intervention', 'Accompagnateur (L. Petit)'),
      adom('modifier', dossier, 'Dupont', ...semaine, '--jour', 'mercredi', '--debut', '08:30', '--fin', '09:00', '--vider', '--en-tant-que', 'C. Smith'),
    ];
    etapes.conflitsApres = adom('conflits', dossier, ...semaine);
    etapes.planningSmith = adom('planning-intervenant', dossier, 'C. Smith', ...semaine, '--liste');
    etapes.exporter = adom('exporter', dossier, 'C. Smith', ...semaine, '-o', join(racine, 'export', 'smith.ics'));
    etapes.stats = adom('stats-semaine', dossier, '--semaine', '22', '--par', 'intervenant', '--graphique', join(racine, 'stats.svg'));
    etapes.statsTotal = adom('stats-semaine', dossier, '--semaine', '22');
  });

  afterAll(() => rmSync(racine, { recursive: true, force: true }));

  it('1. part des 3 conflits du jeu de test', () => {
    expect(etapes.conflitsAvant.code).toBe(2);
    expect(etapes.conflitsAvant.sortie).toContain('3 conflits détectés pour la semaine 22');
  });

  it('2. importe l’agenda externe de C. Smith, qui crée un 4e conflit (code 2)', () => {
    expect(etapes.importer.code).toBe(0);
    expect(etapes.importer.sortie).toContain('mercredi  08h30-09h30  Cabinet libéral');
    const rapport = JSON.parse(etapes.conflitsApresImport.sortie);
    expect(etapes.conflitsApresImport.code).toBe(2);
    expect(rapport.nombre).toBe(4);
    expect(rapport.conflits.filter((c) => c.type === 'indisponibilite')).toEqual([
      jasmine.objectContaining({ jour: 'mercredi', horaire: '08h30-09h00', intervenant: 'C. Smith', libelleExterne: 'Cabinet libéral' }),
    ]);
  });

  it('3. refuse une modification qui tomberait pendant l’indisponibilité', () => {
    expect(etapes.modificationRefusee.code).toBe(1);
    expect(etapes.modificationRefusee.erreurs).toContain('indisponibilité externe (Cabinet libéral)');
  });

  it('4. résout chaque conflit avec modifier, puis conflits répond 0', () => {
    for (const r of etapes.resolutions) expect(r.code).withContext(r.sortie + r.erreurs).toBe(0);
    expect(etapes.conflitsApres.code).toBe(0);
    expect(etapes.conflitsApres.sortie.trim()).toBe('Aucun conflit détecté pour la semaine 22.');
  });

  it('5. le planning de C. Smith reflète les modifications et son indisponibilité', () => {
    expect(etapes.planningSmith.code).toBe(0);
    expect(etapes.planningSmith.sortie).toContain('Mercredi\n  08h00-08h30  Infirmière chez M. Dupont');
    expect(etapes.planningSmith.sortie).toContain('08h30-09h30  Indisponible (Cabinet libéral)');
    expect(etapes.planningSmith.sortie).not.toContain('CONFLIT');
  });

  it('6. exporte la semaine corrigée de C. Smith en iCalendar', () => {
    expect(etapes.exporter.code).toBe(0);
    expect(etapes.exporter.sortie).toContain('3 interventions exportées');
    const ics = readFileSync(join(racine, 'export', 'smith.ics'), 'utf8');
    expect(ics.match(/^DTSTART:\S+/gm)).toEqual(['DTSTART:20260525T090000', 'DTSTART:20260527T080000', 'DTSTART:20260530T083000']);
  });

  it('7. calcule les statistiques à jour et en fait un graphique SVG', () => {
    expect(etapes.statsTotal.sortie).toContain('Total                  33');
    expect(etapes.stats.code).toBe(0);
    expect(etapes.stats.sortie).toContain('C. Smith               3');
    expect(readFileSync(join(racine, 'stats.svg'), 'utf8')).toContain('Interventions par intervenant — semaine 22');
  });

  it('garde une sauvegarde .bak de chaque fichier modifié, et ne touche pas aux autres', () => {
    for (const f of ['22_Dom_Martin.pla', '22_Dom_Moreau.pla', '22_Dom_Dupont.pla']) expect(existsSync(join(dossier, `${f}.bak`))).withContext(f).toBeTrue();
    for (const f of ['22_Dom_Bernard.pla', '22_Dom_Laurent.pla']) {
      expect(readFileSync(join(dossier, f), 'utf8')).withContext(f).toBe(readFileSync(join(DONNEES, f), 'utf8'));
    }
  });
});

describe('intégration – codes de sortie de chaque commande', () => {
  let racine;
  let dossier;
  beforeAll(() => ({ racine, dossier } = copieDuJeuDeTest()));
  afterAll(() => rmSync(racine, { recursive: true, force: true }));

  // [commande, arguments nominaux, code nominal, arguments en erreur, extrait du message d'erreur]
  const CAS = [
    ['conflits', (d) => [d, '--semaine', '23'], 0, (d) => [d, '--semaine', '30'], 'Aucun planning pour la semaine 30'],
    ['planning-domicile', (d) => [d, 'Dupont', '--semaine', '22'], 0, (d) => [d, 'Inconnu', '--semaine', '22'], 'Bénéficiaire « Inconnu » introuvable'],
    ['planning-intervenant', (d) => [d, 'S. David', '--semaine', '22'], 0, (d) => [d, 'X. Y', '--semaine', '22'], 'Intervenant « X. Y » introuvable'],
    ['modifier', (d) => [d, 'Laurent', '--semaine', '22', '--jour', 'mardi', '--debut', '09:00', '--fin', '09:30', '--vider'], 0,
      (d) => [d, 'Laurent', '--semaine', '22', '--jour', 'mardi', '--debut', '09:15', '--fin', '10:00', '--vider'], 'non alignée sur une demi-heure'],
    ['importer', (d) => [join(DONNEES, '23_Dom_Dupont.pla'), d, '--semaine', '23', '--ecraser'], 0, (d) => [join(DONNEES, '23_Dom_Dupont.pla'), d, '--semaine', '22'], 'Semaines incompatibles'],
    ['exporter', (d) => [d, 'K. Robert', '--semaine', '22', '--annee', '2026', '-o', join(d, '..', 'robert.ics')], 0,
      (d) => [d, 'K. Robert', '--semaine', '53', '--annee', '2025'], "La semaine 53 n'existe pas en 2025"],
    ['stats-jour', (d) => [d, 'Bernard', '--semaine', '22'], 0, (d) => [d, 'Bernard', '--semaine', '22', '--graphique', 'x.png'], 'doit être un fichier .svg'],
    ['stats-semaine', (d) => [d, '--semaine', '22', '--par', 'domicile'], 0, (d) => [d, '--semaine', '22', '--par', 'jour'], 'Valeur invalide pour --par'],
  ];

  for (const [commande, nominal, codeNominal, erreur, message] of CAS) {
    it(`${commande} : code ${codeNominal} en cas nominal, 1 avec un message clair en cas d’erreur`, () => {
      const ok = adom(commande, ...nominal(dossier));
      expect(ok.code).withContext(ok.erreurs).toBe(codeNominal);
      const ko = adom(commande, ...erreur(dossier));
      expect(ko.code).toBe(1);
      expect(ko.erreurs).toContain(message);
      expect(ko.erreurs).not.toContain('    at '); // pas de pile d'appels pour une erreur prévue
    });
  }
});
