/**
 * Contrat du socle : les fonctions sur lesquelles s'appuient les autres tickets.
 * Si ce test échoue, une fonction publique a été renommée ou supprimée :
 * prévenir l'équipe avant de modifier ce test.
 */
import * as modele from '../src/modele/index.js';
import * as pla from '../src/pla/index.js';
import * as conflits from '../src/conflits/index.js';
import * as tableau from '../src/vues/tableau.js';
import * as ics from '../src/export/ics.js';
import * as stats from '../src/stats/calcul.js';
import * as vueIntervenant from '../src/vues/intervenant.js';
import * as modification from '../src/modification/index.js';
import * as importIcs from '../src/import/index.js';
import * as visualisation from '../src/stats/visualisation.js';

describe('contrat du socle', () => {
  it('src/modele/index.js exporte le modèle, les utilitaires de temps et les erreurs', () => {
    const fonctions = [
      'regrouperInterventions', 'toutesLesInterventions', 'listerIntervenants', 'trouverDomicile', 'trouverIntervenant',
      'libelleBeneficiaire', 'grilleVide', 'normaliserTexte', 'comparerTextes',
      'indexJour', 'indexVersHeure', 'heureVersIndex', 'plageHoraire', 'lundiSemaineIso', 'dateCreneau',
      'anneeParDefaut', 'nombreSemainesIso', 'verifierSemaine',
      'ErreurAdom', 'ErreurFormat', 'ErreurSemaine', 'ErreurDonneesManquantes', 'ErreurIntrouvable', 'ErreurSaisie', 'ErreurConflit',
    ];
    for (const nom of fonctions) expect(typeof modele[nom]).withContext(nom).toBe('function');
    expect(modele.JOURS.length).toBe(7);
    expect(modele.NB_JOURS).toBe(7);
    expect(modele.NB_CRENEAUX).toBe(48);
  });

  it('src/pla/index.js exporte la lecture, l’écriture et le chargement de dossier', () => {
    const fonctions = [
      'analyserNomFichier', 'analyserCellule', 'parserPla', 'lirePla',
      'formaterCellule', 'ecrirePla', 'ecrireFichierPla', 'listerFichiersPla', 'chargerDossier',
    ];
    for (const nom of fonctions) expect(typeof pla[nom]).withContext(nom).toBe('function');
    expect(pla.MOTIF_INTERVENANT).toEqual(jasmine.any(RegExp));
    expect(pla.PREMIERE_LIGNE_CRENEAU).toBe(3);
  });

  it('src/conflits/index.js exporte la détection (utilisée par M03 et M04) et le rapport', () => {
    for (const nom of ['detecterConflits', 'verifierCreneau', 'formaterConflit', 'formaterRapport', 'rapportJson', 'enumerer']) {
      expect(typeof conflits[nom]).withContext(nom).toBe('function');
    }
  });

  it('src/vues/tableau.js exporte la mise en forme de tableaux (partagée par M01 et M02)', () => {
    for (const nom of ['longueur', 'ajuster', 'formaterTableau']) expect(typeof tableau[nom]).withContext(nom).toBe('function');
    expect(tableau.LARGEUR_PAR_DEFAUT).toBe(120);
  });

  it('src/export/ics.js exporte la génération iCalendar (réutilisée par M04 pour l’aller-retour)', () => {
    for (const nom of ['genererIcs', 'echapperTexte', 'formaterDateIcs', 'formaterDateUtc']) expect(typeof ics[nom]).withContext(nom).toBe('function');
  });

  it('src/stats/calcul.js exporte les calculs de SPF06 (utilisés par E04)', () => {
    for (const nom of ['intervenantsParJour', 'interventionsParSemaine', 'verifierDonnees']) expect(typeof stats[nom]).withContext(nom).toBe('function');
  });

  it('src/vues/intervenant.js exporte le planning d’un intervenant (M04 y branchera les indisponibilités)', () => {
    for (const nom of ['construirePlanningIntervenant', 'formaterPlanningIntervenant', 'resumerSemaine']) {
      expect(typeof vueIntervenant[nom]).withContext(nom).toBe('function');
    }
  });

  it('src/modification/index.js exporte la modification de créneaux (M03)', () => {
    for (const nom of ['analyserIntervention', 'construireDemande', 'verifierDroits', 'modifierCreneaux', 'preparerModification', 'resumerModification']) {
      expect(typeof modification[nom]).withContext(nom).toBe('function');
    }
  });

  it('src/import/index.js exporte la lecture des agendas importés (M04)', () => {
    for (const nom of ['parserIcs', 'versIndisponibilites', 'chargerIndisponibilites', 'aDesAgendasExternes', 'cheminAgendaExterne']) {
      expect(typeof importIcs[nom]).withContext(nom).toBe('function');
    }
    expect(importIcs.DOSSIER_EXTERNES).toBe('externes');
  });

  it('src/stats/visualisation.js exporte les graphiques de SPF06 (E04)', () => {
    for (const nom of ['specIntervenantsParJour', 'specInterventionsParSemaine', 'genererSvg', 'exporterSvg', 'verifierCheminSvg']) {
      expect(typeof visualisation[nom]).withContext(nom).toBe('function');
    }
  });
});
