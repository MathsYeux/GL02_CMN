import { enumerer, formaterConflit, formaterRapport, rapportJson } from '../../src/conflits/rapport.js';

const conflit = (surcharge = {}) => ({
  type: 'chevauchement',
  jour: 0,
  debut: 18,
  fin: 20,
  intervenant: 'C. Smith',
  beneficiaires: ['M. Jack', 'Mme Dupont'],
  fichiers: ['22_Dom_Jack.pla', '22_Dom_Dupont.pla'],
  libelleExterne: null,
  ...surcharge,
});

describe('SPF01 – rapport', () => {
  it('enumerer construit une énumération en français', () => {
    expect(enumerer([])).toBe('');
    expect(enumerer(['A'])).toBe('A');
    expect(enumerer(['A', 'B'])).toBe('A et B');
    expect(enumerer(['A', 'B', 'C'])).toBe('A, B et C');
  });

  it('formate un chevauchement comme l’exemple du CDC', () => {
    expect(formaterConflit(conflit())).toBe(
      'Conflit détecté : Jour : lundi / Horaire : 09h00-10h00 / Intervenant : C. Smith / ' +
        "Bénéficiaires : M. Jack et Mme Dupont / Type : chevauchement d'interventions pour un même intervenant",
    );
  });

  it('formate une indisponibilité externe avec son libellé', () => {
    const texte = formaterConflit(conflit({ type: 'indisponibilite', beneficiaires: ['M. Jack'], libelleExterne: 'Cabinet libéral' }));
    expect(texte).toContain('/ Bénéficiaire : M. Jack /');
    expect(texte).toContain('Type : intervention pendant une indisponibilité externe (Cabinet libéral)');
  });

  it('ne répète pas un bénéficiaire présent deux fois (deux fichiers homonymes)', () => {
    expect(formaterConflit(conflit({ beneficiaires: ['M. Jack', 'M. Jack'] }))).toContain('Bénéficiaire : M. Jack /');
  });

  it('formaterRapport annonce le nombre de conflits, ou leur absence', () => {
    expect(formaterRapport([], 22)).toBe('Aucun conflit détecté pour la semaine 22.');
    expect(formaterRapport([conflit()], 22).split('\n')[0]).toBe('1 conflit détecté pour la semaine 22 :');
    const rapport = formaterRapport([conflit(), conflit({ jour: 1 })], 22).split('\n');
    expect(rapport[0]).toBe('2 conflits détectés pour la semaine 22 :');
    expect(rapport.length).toBe(4);
    expect(rapport[3]).toContain('Jour : mardi');
  });

  it('rapportJson donne un JSON exploitable', () => {
    expect(JSON.parse(rapportJson([conflit()], 22))).toEqual({
      semaine: 22,
      nombre: 1,
      conflits: [
        {
          type: 'chevauchement',
          jour: 'lundi',
          horaire: '09h00-10h00',
          debut: 18,
          fin: 20,
          intervenant: 'C. Smith',
          beneficiaires: ['M. Jack', 'Mme Dupont'],
          fichiers: ['22_Dom_Jack.pla', '22_Dom_Dupont.pla'],
          libelleExterne: null,
        },
      ],
    });
    expect(JSON.parse(rapportJson([], 22))).toEqual({ semaine: 22, nombre: 0, conflits: [] });
  });
});
