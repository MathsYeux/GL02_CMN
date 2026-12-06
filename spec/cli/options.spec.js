import {
  executer,
  nonImplementee,
  resoudreAnnee,
  signalerErreur,
  traduireMessageCaporal,
  validerAnnee,
  validerJour,
  validerSemaine,
} from '../../src/cli/options.js';
import { ErreurAdom, ErreurIntrouvable, ErreurSaisie } from '../../src/modele/erreurs.js';

describe('options de la CLI', () => {
  let codeInitial;
  beforeEach(() => {
    codeInitial = process.exitCode;
  });
  afterEach(() => {
    process.exitCode = codeInitial;
  });

  it('validerSemaine accepte 1 à 53', () => {
    expect(validerSemaine('1')).toBe(1);
    expect(validerSemaine(53)).toBe(53);
    for (const valeur of ['0', '54', '2.5', 'abc', '']) {
      expect(() => validerSemaine(valeur)).toThrowError(ErreurSaisie, /--semaine/);
    }
  });

  it('validerAnnee accepte une année sur 4 chiffres', () => {
    expect(validerAnnee('2026')).toBe(2026);
    expect(validerAnnee(2025)).toBe(2025);
    for (const valeur of ['26', '20266', 'deux mille']) {
      expect(() => validerAnnee(valeur)).toThrowError(ErreurSaisie, /--annee/);
    }
  });

  it('validerJour renvoie l’index du jour', () => {
    expect(validerJour('Mercredi')).toBe(2);
    expect(() => validerJour('mer')).toThrowError(ErreurSaisie);
  });

  describe('resoudreAnnee', () => {
    it('utilise --annee si elle est fournie', () => {
      expect(resoudreAnnee({ semaine: 22, annee: 2024 })).toBe(2024);
    });

    it('applique la règle par défaut sinon', () => {
      expect(resoudreAnnee({ semaine: 22 }, new Date(2026, 11, 6))).toBe(2026);
      expect(resoudreAnnee({ semaine: 50 }, new Date(2026, 11, 6))).toBe(2025);
    });

    it('refuse une semaine 53 dans une année qui n’en a que 52', () => {
      expect(() => resoudreAnnee({ semaine: 53, annee: 2025 })).toThrowError(ErreurSaisie, /n'existe pas en 2025/);
    });
  });

  describe('signalerErreur', () => {
    let sorties;
    const ecrire = (texte) => sorties.push(texte);
    beforeEach(() => {
      sorties = [];
    });

    it('affiche seulement le message d’une erreur prévue et met le code de sortie à 1', () => {
      signalerErreur(new ErreurIntrouvable('Bénéficiaire « X » introuvable.'), { ecrire });
      expect(sorties.length).toBe(1);
      expect(sorties[0]).toContain('Erreur : Bénéficiaire « X » introuvable.');
      expect(process.exitCode).toBe(1);
    });

    it('affiche aussi la pile d’appels d’une erreur imprévue (bug)', () => {
      signalerErreur(new TypeError('x is undefined'), { ecrire });
      expect(sorties.length).toBe(2);
      expect(sorties[1]).toContain('TypeError');
    });

    it('traduit une erreur de saisie de Caporal, sans pile d’appels', () => {
      signalerErreur(new Error('The following error occured:\n- Missing required flag --semaine.\n\nSynopsis: adom conflits'), {
        ecrire,
        saisie: true,
      });
      expect(sorties).toEqual([jasmine.stringContaining('Erreur : Option obligatoire manquante : --semaine')]);
    });
  });

  it('traduireMessageCaporal traduit les messages courants', () => {
    expect(traduireMessageCaporal('Unknown command conflit. Did you mean conflits ?')).toBe(
      'Commande inconnue : conflit. Vouliez-vous dire « conflits » ?',
    );
    expect(traduireMessageCaporal('The following errors occured:\n- Missing required argument dossier.\n- Missing required flag --semaine.')).toBe(
      'Argument obligatoire manquant : dossier\nOption obligatoire manquante : --semaine',
    );
    expect(traduireMessageCaporal("- Invalid value for option --par.\n  Expected one of 'total', but got \"x\".")).toBe(
      "Valeur invalide pour --par : \"x\" (valeurs possibles : 'total')",
    );
    expect(traduireMessageCaporal('Autre message')).toBe('Autre message');
  });

  describe('executer', () => {
    it('transmet le contexte à l’action', async () => {
      const action = jasmine.createSpy('action');
      await executer(action)({ args: { dossier: 'd' }, options: {} });
      expect(action).toHaveBeenCalledWith({ args: { dossier: 'd' }, options: {} });
    });

    it('intercepte les erreurs de l’action', async () => {
      spyOn(process.stderr, 'write');
      await expectAsync(executer(() => { throw new ErreurAdom('oups'); })({})).toBeResolved();
      expect(process.stderr.write).toHaveBeenCalledWith(jasmine.stringContaining('Erreur : oups'));
      expect(process.exitCode).toBe(1);
    });
  });

  it('nonImplementee indique le ticket', () => {
    expect(nonImplementee('conflits', 'L05').message).toBe("La commande « conflits » n'est pas encore implémentée (ticket L05).");
  });
});
