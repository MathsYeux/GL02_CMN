import { join } from 'node:path';
import { chargerDossier, listerFichiersPla } from '../../src/pla/dossier.js';
import { ErreurFormat, ErreurIntrouvable, ErreurSemaine } from '../../src/modele/erreurs.js';
import { creerDossierTemporaire, fabriquerPla } from '../outils/fabrique.js';

describe('chargement d’un dossier', () => {
  let dossier;
  beforeEach(() => {
    dossier = creerDossierTemporaire({
      '22_Dom_Jack.pla': fabriquerPla({ beneficiaire: 'M. Jack' }),
      '22_Dom_Dupont.pla': fabriquerPla({ beneficiaire: 'Mme Dupont' }),
      '23_Dom_Jack.pla': fabriquerPla({ beneficiaire: 'M. Jack' }),
      'notes.txt': 'sans rapport',
      'Dom_SansSemaine.pla': fabriquerPla(),
    });
  });

  it('charge seulement les plannings de la semaine demandée, triés par nom de fichier', () => {
    expect(chargerDossier(dossier, 22).map((p) => p.fichier)).toEqual(['22_Dom_Dupont.pla', '22_Dom_Jack.pla']);
    expect(chargerDossier(dossier, 23).map((p) => p.fichier)).toEqual(['23_Dom_Jack.pla']);
  });

  it('liste les fichiers au nom valide avec leur semaine', () => {
    expect(listerFichiersPla(dossier).map(({ chemin, semaine }) => [chemin, semaine])).toEqual([
      [join(dossier, '22_Dom_Dupont.pla'), 22],
      [join(dossier, '22_Dom_Jack.pla'), 22],
      [join(dossier, '23_Dom_Jack.pla'), 23],
    ]);
  });

  it('indique les semaines disponibles si la semaine est absente', () => {
    expect(() => chargerDossier(dossier, 30)).toThrowError(
      ErreurSemaine,
      `Aucun planning pour la semaine 30 dans ${dossier}. Semaines disponibles : 22, 23.`,
    );
  });

  it('signale un dossier sans fichier .pla', () => {
    expect(() => chargerDossier(creerDossierTemporaire(), 22)).toThrowError(ErreurSemaine, /aucun fichier \.pla/);
  });

  it('signale un dossier introuvable ou un chemin qui n’est pas un dossier', () => {
    expect(() => chargerDossier(join(dossier, 'absent'), 22)).toThrowError(ErreurIntrouvable, /Dossier introuvable/);
    expect(() => chargerDossier(join(dossier, 'notes.txt'), 22)).toThrowError(ErreurIntrouvable, /n'est pas un dossier/);
  });

  it('propage l’erreur de format d’un fichier invalide', () => {
    const avecErreur = creerDossierTemporaire({ '22_Dom_Faux.pla': 'contenu invalide' });
    expect(() => chargerDossier(avecErreur, 22)).toThrowError(ErreurFormat, /22_Dom_Faux\.pla/);
  });
});
