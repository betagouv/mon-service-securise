import { RisquesV2 } from '../../../src/moteurRisques/v2/risquesV2.ts';
import { RisqueV2 } from '../../../src/moteurRisques/v2/risqueV2.ts';
import { RisqueSpecifiqueV2 } from '../../../src/moteurRisques/v2/risqueSpecifiqueV2.ts';
import { unUUID } from '../../constructeurs/UUID.ts';

describe('Les risques V2', () => {
  let risquesV2: RisquesV2;

  beforeEach(() => {
    const risquesBruts = [new RisqueV2('V3', { OV1: 3 }, 4, [], {})];
    const risques = [
      new RisqueV2('V3', { OV1: 3 }, 3, [], { commentaire: 'commentaire' }),
    ];
    const risquesCibles = [new RisqueV2('V3', { OV1: 3 }, 1, [], {})];
    const risquesSpecifiques = [
      new RisqueSpecifiqueV2({
        id: unUUID('a'),
        categories: ['confidentialite'],
        gravite: 2,
        vraisemblance: 1,
        intitule: 'un risque',
        identifiantNumerique: 'RS1',
        risqueBrut: { vraisemblance: 1, gravite: 1 },
      }),
    ];

    risquesV2 = new RisquesV2({
      risques,
      risquesBruts,
      risquesCibles,
      risquesSpecifiques,
    });
  });

  it('peuvent se sérialiser en JSON', () => {
    const tousLesRisques = risquesV2.toJSON();

    expect(tousLesRisques.risquesBruts[0].id).toBe('R3');
    expect(tousLesRisques.risquesBruts[0].vraisemblance).toBe(4);

    expect(tousLesRisques.risques[0].id).toBe('R3');
    expect(tousLesRisques.risques[0].vraisemblance).toBe(3);

    expect(tousLesRisques.risquesCibles[0].id).toBe('R3');
    expect(tousLesRisques.risquesCibles[0].vraisemblance).toBe(1);

    expect(tousLesRisques.risquesSpecifiques[0].intitule).toBe('un risque');
    expect(tousLesRisques.risquesSpecifiques[0].vraisemblance).toBe(1);
  });

  it('connait ses données sérialisées', () => {
    const risquesSerialises = risquesV2.donneesSerialisees();

    expect(risquesSerialises.risquesGeneraux.R3.commentaire).toBe(
      'commentaire'
    );
    expect(risquesSerialises.risquesSpecifiques[0].intitule).toBe('un risque');
  });

  it('connait les intitulés de ses risques, en distinguant les généraux des spécifiques', () => {
    const { generaux, specifiques } = risquesV2.intitulesParId();

    expect(generaux.get('R3')).toBe(risquesV2.toJSON().risques[0].intitule);
    expect(specifiques.get(unUUID('a'))).toBe('un risque');
  });

  it("peut mettre à jour les données d'un risque", () => {
    const tousLesRisques = new RisquesV2({
      risques: [new RisqueV2('V3', { OV1: 3 }, 4, [], {})],
      risquesBruts: [],
      risquesCibles: [],
      risquesSpecifiques: [],
    });

    tousLesRisques.metsAJour('R3', {
      commentaire: 'un commentaire',
      desactive: true,
    });

    expect(tousLesRisques.toJSON().risques[0].commentaire).toBe(
      'un commentaire'
    );
    expect(tousLesRisques.toJSON().risques[0].desactive).toBe(true);
  });

  it('peut ajouter un nouveau risque spécifique', () => {
    const tousLesRisques = new RisquesV2({
      risques: [],
      risquesBruts: [],
      risquesCibles: [],
      risquesSpecifiques: [],
    });

    tousLesRisques.ajouteRisqueSpecifique({
      id: unUUID('a'),
      categories: ['confidentialite'],
      gravite: 2,
      vraisemblance: 1,
      intitule: 'un risque',
      identifiantNumerique: 'RS1',
      risqueBrut: { vraisemblance: 1, gravite: 1 },
    });

    expect(tousLesRisques.toJSON().risquesSpecifiques[0].intitule).toEqual(
      'un risque'
    );
  });

  it('peut mettre à jour un risque spécifique', () => {
    const tousLesRisques = new RisquesV2({
      risques: [],
      risquesBruts: [],
      risquesCibles: [],
      risquesSpecifiques: [
        new RisqueSpecifiqueV2({
          id: unUUID('a'),
          categories: ['confidentialite'],
          gravite: 2,
          vraisemblance: 1,
          intitule: 'un risque',
          identifiantNumerique: 'RS1',
          risqueBrut: { vraisemblance: 1, gravite: 1 },
        }),
      ],
    });

    tousLesRisques.metsAJourRisqueSpecifique(unUUID('a'), {
      categories: ['confidentialite', 'integrite'],
      gravite: 3,
      vraisemblance: 2,
      intitule: 'un risque',
      risqueBrut: { vraisemblance: 1, gravite: 1 },
    });

    expect(tousLesRisques.toJSON().risquesSpecifiques.length).toEqual(1);
    expect(tousLesRisques.toJSON().risquesSpecifiques[0].id).toEqual(
      unUUID('a')
    );
    expect(tousLesRisques.toJSON().risquesSpecifiques[0].gravite).toEqual(3);
    expect(tousLesRisques.toJSON().risquesSpecifiques[0].vraisemblance).toEqual(
      2
    );
    expect(tousLesRisques.toJSON().risquesSpecifiques[0].categories).toEqual([
      'confidentialite',
      'integrite',
    ]);
  });

  it('peut supprimer un risque spécifique', () => {
    const tousLesRisques = new RisquesV2({
      risques: [],
      risquesBruts: [],
      risquesCibles: [],
      risquesSpecifiques: [
        new RisqueSpecifiqueV2({
          id: unUUID('a'),
          categories: ['confidentialite'],
          gravite: 2,
          vraisemblance: 1,
          intitule: 'un risque',
          identifiantNumerique: 'RS1',
          risqueBrut: { vraisemblance: 1, gravite: 1 },
        }),
      ],
    });

    tousLesRisques.supprimeRisqueSpecifique(unUUID('a'));

    expect(tousLesRisques.toJSON().risquesSpecifiques.length).toEqual(0);
  });
});
