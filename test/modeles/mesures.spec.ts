import InformationsService from '../../src/modeles/informationsService.js';
import Mesures from '../../src/modeles/mesures.js';
import { creeReferentielV2 } from '../../src/referentielV2.js';
import { creeReferentiel, creeReferentielVide } from '../../src/referentiel.js';
import {
  donneesReferentielDeTest,
  donneesReferentielV2DeTest,
} from '../constructeurs/referentielDeTest.ts';
import {
  mesuresPersonnaliseesDeTest,
  mesuresSpecifiquesDeTest,
} from '../constructeurs/mesuresDeTest.ts';
import { Referentiel } from '../../src/referentiel.interface.js';
import MesuresSpecifiques from '../../src/modeles/mesuresSpecifiques.js';
import { DonneesTagsMesure } from '../../src/modeles/tagsMesure.ts';
import { unUUID } from '../constructeurs/UUID.ts';

const { A_COMPLETER, COMPLETES } = InformationsService;

type MesuresSpecifiquesParStatut = ReturnType<
  MesuresSpecifiques['parStatutEtCategorie']
>;

describe('Les mesures liées à un service', () => {
  it('comptent les mesures personnalisees', () => {
    const mesuresPersonnalisees = mesuresPersonnaliseesDeTest({
      uneMesure: {},
    });
    const mesures = new Mesures(
      {},
      creeReferentielVide(),
      mesuresPersonnalisees
    );

    expect(mesures.nombreMesuresPersonnalisees()).toEqual(1);
  });

  it('agrègent des mesures spécifiques', () => {
    const mesures = new Mesures({
      mesuresSpecifiques: mesuresSpecifiquesDeTest([
        { description: 'Une mesure spécifique' },
      ]),
    });

    expect(mesures.mesuresSpecifiques).toBeInstanceOf(MesuresSpecifiques);
  });

  it('ont comme statut `A_COMPLETER` si les mesures spécifiques ont ce statut', () => {
    const mesures = new Mesures({
      mesuresGenerales: [],
      mesuresSpecifiques: mesuresSpecifiquesDeTest([
        { description: 'Une mesure spécifique' },
      ]),
    });

    expect(mesures.statutSaisie()).toEqual(A_COMPLETER);
  });

  it('ont comme statut `COMPLETES` lorsque toutes les mesures personnalisées sont renseignées et sans mesures spécifiques', () => {
    const referentiel = creeReferentiel(
      donneesReferentielDeTest({
        mesures: { mesure1: {} },
      })
    );
    const mesures = new Mesures(
      {
        mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }],
        mesuresSpecifiques: [],
      },
      referentiel,
      mesuresPersonnaliseesDeTest({ mesure1: {} })
    );

    expect(mesures.statutSaisie()).toEqual(COMPLETES);
  });

  it('ont comme statut `COMPLETES` lorsque toutes les mesures personnalisées sont renseignées et avec mesures spécifiques', () => {
    const referentiel = creeReferentiel(
      donneesReferentielDeTest({
        mesures: { mesure1: {} },
        categoriesMesures: { gouvernance: 'Gouvernance' },
      })
    );
    const mesures = new Mesures(
      {
        mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }],
        mesuresSpecifiques: mesuresSpecifiquesDeTest([
          {
            id: '1',
            description: 'Faire une étude',
            categorie: 'gouvernance',
            statut: 'fait',
          },
        ]),
      },
      referentiel,
      mesuresPersonnaliseesDeTest({ mesure1: {} })
    );

    expect(mesures.statutSaisie()).toEqual(COMPLETES);
  });

  it('ont comme statut `A_COMPLETER` lorsque certaines mesures sont renseignées, mais pas toutes', () => {
    const referentiel = creeReferentiel(
      donneesReferentielDeTest({
        mesures: { mesure1: {}, mesure2: {} },
      })
    );
    const sansMesure2 = new Mesures(
      {
        mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }],
        mesuresSpecifiques: [],
      },
      referentiel,
      mesuresPersonnaliseesDeTest({ mesure1: {}, mesure2: {} })
    );

    expect(sansMesure2.statutSaisie()).toEqual(A_COMPLETER);
  });

  it('ont comme statut `COMPLETES` même s’il y a des mesures qui ne sont plus d’actualité', () => {
    const referentiel = creeReferentiel(
      donneesReferentielDeTest({
        mesures: { mesure1: {}, mesure2: {} },
      })
    );
    const avecMesure2EnTrop = new Mesures(
      {
        mesuresGenerales: [
          { id: 'mesure1', statut: 'fait' },
          { id: 'mesure2', statut: 'fait' },
        ],
        mesuresSpecifiques: [],
      },
      referentiel,
      mesuresPersonnaliseesDeTest({ mesure1: {} })
    );

    expect(avecMesure2EnTrop.statutSaisie()).toEqual(COMPLETES);
  });

  it('connaissent le nombre total de mesures générales', () => {
    const referentiel = creeReferentielVide();

    const mesures = new Mesures(
      { mesuresGenerales: [], mesuresSpecifiques: [] },
      referentiel,
      mesuresPersonnaliseesDeTest({ m1: {}, m2: {} })
    );

    expect(mesures.nombreTotalMesuresGenerales()).toEqual(2);
  });

  it('connaissent le nombre de mesures spécifiques', () => {
    const mesures = new Mesures({
      mesuresSpecifiques: mesuresSpecifiquesDeTest([
        { description: 'Une mesure spécifique', modalites: 'Des modalités' },
      ]),
    });

    expect(mesures.nombreMesuresSpecifiques()).toEqual(1);
  });

  it('savent fournir les mesures personnalisées avec seulement leur statut (utile au moteur de risques v2)', () => {
    const referentiel = creeReferentiel(
      donneesReferentielDeTest({
        mesures: { mesure1: {}, mesure2: {}, mesure33: {} },
        categoriesMesures: { categorie1: 'Catégorie 1' },
      })
    );

    const mesures = new Mesures(
      {
        mesuresGenerales: [
          { id: 'mesure1', statut: 'fait' },
          { id: 'mesure33', statut: 'enCours' }, // La 33 ne fait plus partie des personnalisées
        ],
        mesuresSpecifiques: [],
      },
      referentiel,
      mesuresPersonnaliseesDeTest({
        mesure1: { categorie: 'categorie1' },
        mesure2: { categorie: 'categorie1' },
      })
    );

    expect(mesures.personnaliseesAvecStatutSeul()).toEqual({
      mesure1: { statut: 'fait' },
      mesure2: { statut: undefined },
    });
  });

  describe('sur une demande des mesures par statut', () => {
    let referentiel: Referentiel;
    let statutVide: Record<string, object>;

    beforeEach(() => {
      referentiel = creeReferentiel(
        donneesReferentielDeTest({
          mesures: {
            mesure1: {
              description: 'Mesure une',
              categorie: 'categorie1',
              indispensable: true,
            },
          },
        })
      );
      referentiel.identifiantsCategoriesMesures = () => ['categorie1'];
      statutVide = { enCours: {}, nonFait: {}, aLancer: {} };
    });

    it('récupère les mesures générales groupées', () => {
      const mesures = new Mesures(
        { mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }] },
        referentiel,
        mesuresPersonnaliseesDeTest({ mesure1: {} })
      );

      expect(mesures.parStatutEtCategorie()).toEqual({
        ...statutVide,
        fait: {
          categorie1: [
            {
              description: 'Mesure une',
              modalites: undefined,
              indispensable: true,
            },
          ],
        },
      });
    });

    it('filtrent les mesures générales en fonction du moteur de règle', () => {
      const mesures = new Mesures(
        { mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }] },
        referentiel,
        {}
      );

      expect(mesures.parStatutEtCategorie()).toEqual({
        ...statutVide,
        fait: {},
      });
    });

    it('ajoutent les mesures spécifiques', () => {
      const mesures = new Mesures(
        {
          mesuresSpecifiques: mesuresSpecifiquesDeTest([
            {
              description: 'Mesure Spécifique 1',
              statut: 'fait',
              categorie: 'categorie1',
            },
          ]),
        },
        referentiel,
        mesuresPersonnaliseesDeTest({ mesure1: {} })
      );
      mesures.mesuresSpecifiques.parStatutEtCategorie = () =>
        ({
          fait: { categorie1: [{ description: 'Mesure Spécifique 1' }] },
        }) as unknown as MesuresSpecifiquesParStatut;

      expect(mesures.parStatutEtCategorie()).toEqual({
        fait: { categorie1: [{ description: 'Mesure Spécifique 1' }] },
      });
    });

    it('fusionnent les mesures générales et spécifiques', () => {
      const mesures = new Mesures(
        {
          mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }],
          mesuresSpecifiques: mesuresSpecifiquesDeTest([
            {
              description: 'Mesure Spécifique 1',
              statut: 'fait',
              categorie: 'categorie1',
            },
          ]),
        },
        referentiel,
        mesuresPersonnaliseesDeTest({ mesure1: {} })
      );

      mesures.mesuresSpecifiques.parStatutEtCategorie = (mesuresParStatut) => {
        expect(mesuresParStatut).toEqual({
          ...statutVide,
          fait: {
            categorie1: [
              {
                description: 'Mesure une',
                modalites: undefined,
                indispensable: true,
              },
            ],
          },
        });
        return {
          fait: {
            categorie1: [
              { description: 'mesure1', indispensable: true },
              { description: 'Mesure Spécifique 1' },
            ],
          },
        } as unknown as MesuresSpecifiquesParStatut;
      };

      expect(mesures.parStatutEtCategorie().fait.categorie1.length).toEqual(2);
      expect(mesures.parStatutEtCategorie().fait.categorie1).toEqual([
        { description: 'mesure1', indispensable: true },
        { description: 'Mesure Spécifique 1' },
      ]);
    });
  });

  describe("sur demande des mesures du plan d'action", () => {
    it('fournissent les générales applicables, même non saisies, et les spécifiques', () => {
      const idSpecifique = unUUID('S');
      const referentiel = creeReferentiel(
        donneesReferentielDeTest({
          mesures: { mesure1: {}, mesure2: {} },
          categoriesMesures: { categorie1: 'Catégorie 1' },
          prioritesMesures: { p1: {} },
        })
      );
      const mesures = new Mesures(
        {
          mesuresGenerales: [
            {
              id: 'mesure1',
              statut: 'enCours',
              priorite: 'p1',
              echeance: '2026-03-14',
            },
          ],
          mesuresSpecifiques: mesuresSpecifiquesDeTest([
            { id: idSpecifique, statut: 'fait', categorie: 'categorie1' },
          ]),
        },
        referentiel,
        mesuresPersonnaliseesDeTest({ mesure1: {}, mesure2: {} })
      );

      expect(mesures.duPlanAction()).toEqual([
        {
          idMesure: 'mesure1',
          statut: 'enCours',
          priorite: 'p1',
          echeance: new Date('2026-03-14'),
        },
        { idMesure: 'mesure2' },
        { idMesure: idSpecifique, statut: 'fait' },
      ]);
    });
  });

  describe('sur demande des mesures enrichies', () => {
    let referentiel: Referentiel;

    beforeEach(() => {
      referentiel = creeReferentiel(
        donneesReferentielDeTest({
          mesures: { mesure1: {} },
          categoriesMesures: { categorie1: 'Catégorie 1' },
        })
      );
    });

    it('savent fournir les mesures générales enrichies avec les données des mesures personnalisées (catégorie, description, …)', () => {
      const mesure1Personnalisee = {
        description: 'Mesure une',
        categorie: 'categorie1',
        indispensable: true,
      };

      const mesures = new Mesures(
        {
          mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }],
          mesuresSpecifiques: [],
        },
        referentiel,
        mesuresPersonnaliseesDeTest({ mesure1: mesure1Personnalisee })
      );

      expect(mesures.enrichiesAvecDonneesPersonnalisees()).toEqual({
        mesuresGenerales: {
          mesure1: {
            statut: 'fait',
            description: 'Mesure une',
            categorie: 'categorie1',
            indispensable: true,
            responsables: [],
            tags: [],
          },
        },
        mesuresSpecifiques: [],
      });
    });

    it("ne suppriment pas l'ID des mesures générales dans les objets `MesureGenerale`", () => {
      const mesures = new Mesures(
        {
          mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }],
          mesuresSpecifiques: [],
        },
        referentiel,
        mesuresPersonnaliseesDeTest({ mesure1: { description: 'Mesure une' } })
      );

      mesures.enrichiesAvecDonneesPersonnalisees(); // Appel pour déclencher le code
      expect(mesures.mesuresGenerales.toutes()[0].id).toBe('mesure1'); // Vérifie l'absence d'effet de bord
    });

    it('incluent les mesures spécifiques', () => {
      const mesures = new Mesures(
        {
          mesuresGenerales: [],
          mesuresSpecifiques: mesuresSpecifiquesDeTest([
            { statut: 'fait', categorie: 'categorie1' },
          ]),
        },
        referentiel,
        {}
      );

      expect(mesures.enrichiesAvecDonneesPersonnalisees()).toEqual({
        mesuresGenerales: {},
        mesuresSpecifiques: mesuresSpecifiquesDeTest([
          {
            statut: 'fait',
            categorie: 'categorie1',
            responsables: [],
            tags: [],
          },
        ]),
      });
    });

    describe('concernant les porteurs singuliers', () => {
      it('ajoutent les porteurs singuliers des mesures v2', () => {
        const referentielV2 = creeReferentielV2(
          donneesReferentielV2DeTest({
            mesures: { mesure1: {} },
            donneesComplementairesMesures: {
              mesure1: { porteursSinguliers: ['RSSI'] },
            },
            donneesReferentielsExternesMesures: {
              ReCyf: { mesures: {}, liens: {} },
            },
          })
        );

        const mesures = new Mesures(
          { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
          referentielV2,
          mesuresPersonnaliseesDeTest({ mesure1: {} })
        );

        const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

        const { mesure1 } = enrichies.mesuresGenerales;
        expect(mesure1.porteursSinguliers).toEqual(['RSSI']);
      });

      it("n'ajoutent aucun porteur sur les mesures v1 (car la notion n'existe pas)", () => {
        const mesures = new Mesures(
          { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
          referentiel,
          mesuresPersonnaliseesDeTest({ mesure1: {} })
        );

        const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

        const { mesure1 } = enrichies.mesuresGenerales;
        expect(mesure1.porteursSinguliers).toBe(undefined);
      });
    });

    describe('concernant les thématiques', () => {
      it('ajoutent les thématiques des mesures v2', () => {
        const referentielV2 = creeReferentielV2(
          donneesReferentielV2DeTest({
            mesures: { mesure1: {} },
            donneesComplementairesMesures: {
              mesure1: { thematique: "Gestion de l'écosystème" },
            },
            donneesReferentielsExternesMesures: {
              ReCyf: { mesures: {}, liens: {} },
            },
          })
        );

        const mesures = new Mesures(
          { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
          referentielV2,
          mesuresPersonnaliseesDeTest({ mesure1: {} })
        );

        const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

        const { mesure1 } = enrichies.mesuresGenerales;
        expect(mesure1.thematique).toEqual("Gestion de l'écosystème");
      });

      it("n'ajoutent aucune thématique sur les mesures v1 (car la notion n'existe pas)", () => {
        const mesures = new Mesures(
          { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
          referentiel,
          mesuresPersonnaliseesDeTest({ mesure1: {} })
        );

        const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

        const { mesure1 } = enrichies.mesuresGenerales;
        expect(mesure1.thematique).toBe(undefined);
      });
    });

    describe('concernant les mesures de référentiels externes', () => {
      describe('pour le référentiel ReCyf NIS2', () => {
        it('ajoute les données des mesures correspondantes', () => {
          const referentielV2 = creeReferentielV2(
            donneesReferentielV2DeTest({
              mesures: { mesure1: {} },
              donneesComplementairesMesures: {
                mesure1: { thematique: "Gestion de l'écosystème" },
              },
              donneesReferentielsExternesMesures: {
                ReCyf: {
                  mesures: {
                    ID_MESURE_RECYF_1: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                  },
                  liens: {
                    mesure1: ['ID_MESURE_RECYF_1'],
                  },
                },
                ISO2700X: {
                  mesures: {},
                  liens: {},
                },
                AE2690: {
                  mesures: {},
                  liens: {},
                },
                CyFun23: {
                  mesures: {},
                  liens: {},
                },
              },
            })
          );

          const mesures = new Mesures(
            { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
            referentielV2,
            mesuresPersonnaliseesDeTest({ mesure1: {} })
          );

          const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

          const { mesure1 } = enrichies.mesuresGenerales;
          expect(mesure1.mesuresReferentielsExternes?.ReCyf).toEqual([
            {
              id: 'ID_MESURE_RECYF_1',
              objectif: 'Un objectif',
              thematique: 'Une thématique',
              description: 'Une description',
              entitesConcernees: ['EE'],
            },
          ]);
        });
      });

      describe('pour le référentiel ISO2700X', () => {
        it('ajoute les données des mesures ISO2700X correspondantes aux mesures ReCyf correspondantes', () => {
          const referentielV2 = creeReferentielV2(
            donneesReferentielV2DeTest({
              mesures: { mesure1: {} },
              donneesComplementairesMesures: {
                mesure1: { thematique: "Gestion de l'écosystème" },
              },
              donneesReferentielsExternesMesures: {
                ReCyf: {
                  mesures: {
                    ID_MESURE_RECYF_1: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                  },
                  liens: { mesure1: ['ID_MESURE_RECYF_1'] },
                },
                ISO2700X: {
                  mesures: {
                    ID_MESURE_ISO_1: { description: 'Une description ISO1' },
                    ID_MESURE_ISO_2: { description: 'Une description ISO2' },
                  },
                  liens: {
                    ID_MESURE_RECYF_1: ['ID_MESURE_ISO_1', 'ID_MESURE_ISO_2'],
                  },
                },
                AE2690: { mesures: {}, liens: {} },
                CyFun23: { mesures: {}, liens: {} },
              },
            })
          );

          const mesures = new Mesures(
            { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
            referentielV2,
            mesuresPersonnaliseesDeTest({ mesure1: {} })
          );

          const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

          const { mesure1 } = enrichies.mesuresGenerales;
          expect(mesure1.mesuresReferentielsExternes?.ISO2700X).toEqual([
            { id: 'ID_MESURE_ISO_1', description: 'Une description ISO1' },
            { id: 'ID_MESURE_ISO_2', description: 'Une description ISO2' },
          ]);
        });

        it('dédoublonne les mesures ISO2700X', () => {
          const referentielV2 = creeReferentielV2(
            donneesReferentielV2DeTest({
              mesures: { mesure1: {} },
              donneesComplementairesMesures: {
                mesure1: { thematique: "Gestion de l'écosystème" },
              },
              donneesReferentielsExternesMesures: {
                ReCyf: {
                  mesures: {
                    ID_MESURE_RECYF_1: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                    ID_MESURE_RECYF_2: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                  },
                  liens: {
                    mesure1: ['ID_MESURE_RECYF_1', 'ID_MESURE_RECYF_2'],
                  },
                },
                ISO2700X: {
                  mesures: {
                    ID_MESURE_ISO_1: {
                      description: 'Une description ISO1',
                    },
                  },
                  liens: {
                    ID_MESURE_RECYF_1: ['ID_MESURE_ISO_1'],
                    ID_MESURE_RECYF_2: ['ID_MESURE_ISO_1'],
                  },
                },
                AE2690: {
                  mesures: {},
                  liens: {},
                },
                CyFun23: {
                  mesures: {},
                  liens: {},
                },
              },
            })
          );

          const mesures = new Mesures(
            { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
            referentielV2,
            mesuresPersonnaliseesDeTest({ mesure1: {} })
          );

          const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

          const { mesure1 } = enrichies.mesuresGenerales;
          expect(mesure1.mesuresReferentielsExternes?.ISO2700X.length).toBe(1);
        });
      });

      describe('pour le référentiel AE2690', () => {
        it('ajoute les données des mesures AE2690 correspondantes aux mesures ReCyf correspondantes', () => {
          const referentielV2 = creeReferentielV2(
            donneesReferentielV2DeTest({
              mesures: { mesure1: {} },
              donneesComplementairesMesures: {
                mesure1: { thematique: "Gestion de l'écosystème" },
              },
              donneesReferentielsExternesMesures: {
                ReCyf: {
                  mesures: {
                    ID_MESURE_RECYF_1: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                  },
                  liens: {
                    mesure1: ['ID_MESURE_RECYF_1'],
                  },
                },
                ISO2700X: {
                  mesures: {},
                  liens: {},
                },
                AE2690: {
                  mesures: {
                    ID_MESURE_AE_1: {
                      description: 'Une description AE1',
                    },
                    ID_MESURE_AE_2: {
                      description: 'Une description AE2',
                    },
                  },
                  liens: {
                    ID_MESURE_RECYF_1: ['ID_MESURE_AE_1', 'ID_MESURE_AE_2'],
                  },
                },
                CyFun23: {
                  mesures: {},
                  liens: {},
                },
              },
            })
          );

          const mesures = new Mesures(
            { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
            referentielV2,
            mesuresPersonnaliseesDeTest({ mesure1: {} })
          );

          const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

          const { mesure1 } = enrichies.mesuresGenerales;
          expect(mesure1.mesuresReferentielsExternes?.AE2690).toEqual([
            {
              id: 'ID_MESURE_AE_1',
              description: 'Une description AE1',
            },
            {
              id: 'ID_MESURE_AE_2',
              description: 'Une description AE2',
            },
          ]);
        });

        it('dédoublonne les mesures AE2690', () => {
          const referentielV2 = creeReferentielV2(
            donneesReferentielV2DeTest({
              mesures: { mesure1: {} },
              donneesComplementairesMesures: {
                mesure1: { thematique: "Gestion de l'écosystème" },
              },
              donneesReferentielsExternesMesures: {
                ReCyf: {
                  mesures: {
                    ID_MESURE_RECYF_1: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                    ID_MESURE_RECYF_2: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                  },
                  liens: {
                    mesure1: ['ID_MESURE_RECYF_1', 'ID_MESURE_RECYF_2'],
                  },
                },
                ISO2700X: {
                  mesures: {},
                  liens: {},
                },
                AE2690: {
                  mesures: {
                    ID_MESURE_AE_1: {
                      description: 'Une description AE1',
                    },
                  },
                  liens: {
                    ID_MESURE_RECYF_1: ['ID_MESURE_AE_1'],
                    ID_MESURE_RECYF_2: ['ID_MESURE_AE_1'],
                  },
                },
                CyFun23: {
                  mesures: {},
                  liens: {},
                },
              },
            })
          );

          const mesures = new Mesures(
            { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
            referentielV2,
            mesuresPersonnaliseesDeTest({ mesure1: {} })
          );

          const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

          const { mesure1 } = enrichies.mesuresGenerales;
          expect(mesure1.mesuresReferentielsExternes?.AE2690.length).toBe(1);
        });
      });

      describe('pour le référentiel CyFun23', () => {
        it('ajoute les données des mesures CyFun23 correspondantes aux mesures ReCyf correspondantes', () => {
          const referentielV2 = creeReferentielV2(
            donneesReferentielV2DeTest({
              mesures: { mesure1: {} },
              donneesComplementairesMesures: {
                mesure1: { thematique: "Gestion de l'écosystème" },
              },
              donneesReferentielsExternesMesures: {
                ReCyf: {
                  mesures: {
                    ID_MESURE_RECYF_1: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                  },
                  liens: {
                    mesure1: ['ID_MESURE_RECYF_1'],
                  },
                },
                ISO2700X: { mesures: {}, liens: {} },
                AE2690: { mesures: {}, liens: {} },
                CyFun23: {
                  mesures: {
                    ID_MESURE_CYFUN_1: {
                      description: 'Une description CyFun1',
                    },
                    ID_MESURE_CYFUN_2: {
                      description: 'Une description CyFun2',
                    },
                  },
                  liens: {
                    ID_MESURE_RECYF_1: [
                      'ID_MESURE_CYFUN_1',
                      'ID_MESURE_CYFUN_2',
                    ],
                  },
                },
              },
            })
          );

          const mesures = new Mesures(
            { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
            referentielV2,
            mesuresPersonnaliseesDeTest({ mesure1: {} })
          );

          const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

          const { mesure1 } = enrichies.mesuresGenerales;
          expect(mesure1.mesuresReferentielsExternes?.CyFun23).toEqual([
            { id: 'ID_MESURE_CYFUN_1', description: 'Une description CyFun1' },
            { id: 'ID_MESURE_CYFUN_2', description: 'Une description CyFun2' },
          ]);
        });

        it('dédoublonne les mesures CyFun23', () => {
          const referentielV2 = creeReferentielV2(
            donneesReferentielV2DeTest({
              mesures: { mesure1: {} },
              donneesComplementairesMesures: {
                mesure1: { thematique: "Gestion de l'écosystème" },
              },
              donneesReferentielsExternesMesures: {
                ReCyf: {
                  mesures: {
                    ID_MESURE_RECYF_1: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                    ID_MESURE_RECYF_2: {
                      objectif: 'Un objectif',
                      thematique: 'Une thématique',
                      description: 'Une description',
                      entitesConcernees: ['EE'],
                    },
                  },
                  liens: {
                    mesure1: ['ID_MESURE_RECYF_1', 'ID_MESURE_RECYF_2'],
                  },
                },
                ISO2700X: { mesures: {}, liens: {} },
                AE2690: { mesures: {}, liens: {} },
                CyFun23: {
                  mesures: {
                    ID_MESURE_CYFUN_1: {
                      description: 'Une description CyFun1',
                    },
                  },
                  liens: {
                    ID_MESURE_RECYF_1: ['ID_MESURE_CYFUN_1'],
                    ID_MESURE_RECYF_2: ['ID_MESURE_CYFUN_1'],
                  },
                },
              },
            })
          );

          const mesures = new Mesures(
            { mesuresGenerales: [{ id: 'mesure1' }], mesuresSpecifiques: [] },
            referentielV2,
            mesuresPersonnaliseesDeTest({ mesure1: {} })
          );

          const enrichies = mesures.enrichiesAvecDonneesPersonnalisees();

          const { mesure1 } = enrichies.mesuresGenerales;
          expect(mesure1.mesuresReferentielsExternes?.CyFun23.length).toBe(1);
        });
      });
    });

    describe('concernant les tags', () => {
      it('incluent les tags (générales et spécifiques) quand il y en a', () => {
        const tagsMesure1 = { idMesure: 'mesure1', tags: ['backend'] };
        const idMesureSpe = unUUID('MS-1');
        const tagsMesureSpe = { idMesure: idMesureSpe, tags: ['spécifique'] };

        const mesures = new Mesures(
          {
            mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }],
            mesuresSpecifiques: mesuresSpecifiquesDeTest([
              { id: idMesureSpe, categorie: 'categorie1' },
            ]),
          },
          referentiel,
          mesuresPersonnaliseesDeTest({
            mesure1: { description: 'Mesure une', categorie: 'categorie1' },
          }),
          {},
          [tagsMesure1, tagsMesureSpe]
        );

        const resultat = mesures.enrichiesAvecDonneesPersonnalisees();

        expect(resultat.mesuresGenerales.mesure1.tags).toEqual(['backend']);
        expect(
          // @ts-expect-error On sait que l'id est présent
          resultat.mesuresSpecifiques.find((ms) => ms.id === idMesureSpe)!.tags
        ).toEqual(['spécifique']);
      });

      it("reste robuste en l'absence de tags", () => {
        const sansTags: DonneesTagsMesure[] = [];
        const idMesureSpe = unUUID('MS-1');

        const mesures = new Mesures(
          {
            mesuresGenerales: [{ id: 'mesure1', statut: 'fait' }],
            mesuresSpecifiques: mesuresSpecifiquesDeTest([
              { id: idMesureSpe, categorie: 'categorie1' },
            ]),
          },
          referentiel,
          mesuresPersonnaliseesDeTest({
            mesure1: { description: 'Mesure une', categorie: 'categorie1' },
          }),
          {},
          sansTags
        );

        const resultat = mesures.enrichiesAvecDonneesPersonnalisees();
        expect(resultat.mesuresGenerales.mesure1.tags).toEqual([]);
        expect(
          // @ts-expect-error On sait que l'ID est là
          resultat.mesuresSpecifiques.find((ms) => ms.id === idMesureSpe)!.tags
        ).toHaveLength(0);
      });

      it('tag aussi les mesures spécifiques', () => {});
    });
  });

  it('connait le nombre total de mesures "nonFait"', () => {
    const referentiel = creeReferentiel(
      donneesReferentielDeTest({
        categoriesMesures: { C1: 'C1', C2: 'C2' },
        statutsMesures: { fait: 'Faite', nonFait: 'Non prise en compte' },
        mesures: { M1: {}, M2: {}, M3: {} },
      })
    );

    const mesures = new Mesures(
      {
        mesuresGenerales: [
          { id: 'M1', statut: 'nonFait' },
          { id: 'M2', statut: 'nonFait' },
          { id: 'M3', statut: 'fait' },
        ],
        mesuresSpecifiques: mesuresSpecifiquesDeTest([
          { statut: 'nonFait', categorie: 'C1' },
          { statut: 'fait', categorie: 'C2' },
        ]),
      },
      referentiel,
      mesuresPersonnaliseesDeTest({
        M1: { categorie: 'C1' },
        M2: { categorie: 'C2' },
        M3: { categorie: 'C2' },
      })
    );

    expect(mesures.nombreTotalNonFait()).toBe(3);
  });
});
