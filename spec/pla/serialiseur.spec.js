import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrireFichierPla, ecrirePla, formaterCellule } from '../../src/pla/serialiseur.js';
import { lirePla, parserPla } from '../../src/pla/parseur.js';
import { creerDossierTemporaire, fabriquerPla } from '../outils/fabrique.js';

const REFERENCE = fileURLToPath(new URL('../../data/reference/22_Dom_Jack.pla', import.meta.url));

describe('sérialiseur .pla', () => {
  it('formate les cellules', () => {
    expect(formaterCellule(null)).toBe('vide');
    expect(formaterCellule({ profession: 'Infirmière', intervenant: 'C. Smith' })).toBe('Infirmière (C. Smith)');
    expect(formaterCellule({ profession: 'Infirmière', intervenant: null })).toBe('Infirmière');
    expect(formaterCellule({ profession: null, intervenant: 'C. Smith' })).toBe('(C. Smith)');
  });

  it('réécrit le fichier de référence à l’identique', () => {
    expect(ecrirePla(lirePla(REFERENCE))).toBe(readFileSync(REFERENCE, 'utf8'));
  });

  it('aller-retour : parserPla(ecrirePla(p)) redonne p, anomalies comprises', () => {
    const p = parserPla(
      fabriquerPla({
        beneficiaire: 'Mme Dupont',
        cellules: { 'lundi 09h00-10h30': 'Infirmière (C. Smith)', 'dimanche 23h30': 'Infirmier', 'jeudi 00h00': '(K. Robert)' },
      }),
      '22_Dom_Dupont.pla',
    );
    expect(parserPla(ecrirePla(p), p.fichier)).toEqual(p);
  });

  it('écrit en CRLF, toujours avec « vide »', () => {
    const texte = ecrirePla(parserPla(fabriquerPla({ finLigne: '\n' }).replaceAll('vide', ''), '22_Dom_Jack.pla'));
    expect(texte.split('\r\n').length).toBe(51);
    expect(texte).not.toMatch(/[^\r]\n/);
    expect(texte.split('\r\n')[2]).toBe('vide;vide;vide;vide;vide;vide;vide');
  });

  it('ecrireFichierPla écrit un fichier relisible', () => {
    const chemin = join(creerDossierTemporaire(), '22_Dom_Jack.pla');
    const p = lirePla(REFERENCE);
    ecrireFichierPla(chemin, p);
    expect(lirePla(chemin)).toEqual(p);
  });
});
