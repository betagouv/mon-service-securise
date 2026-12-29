import { activitesDesRisques } from '../../src/evolutionService/activitesDesRisques.ts';
import { ChangementDeRisque } from '../../src/evolutionService/serviceFilActivite.types.ts';

type RisqueDeTest = { id: string; niveau: number };

describe('Le calcul des activités des risques, communes à la V1 et à la V2', () => {
  const nomsParIdHache = new Map([['camille-haché', 'Camille Martin']]);
  const intitulesParId = new Map([
    ['G1', 'Un risque général'],
    ['S1', 'Un risque spécifique'],
  ]);

  const reactiveSiNiveauDifferent = (
    apres: RisqueDeTest,
    avant?: RisqueDeTest
  ): ChangementDeRisque[] =>
    avant?.niveau === apres.niveau ? [] : [{ changement: 'reactivation' }];

  const lesRisques = (
    date: string,
    risques: {
      risquesGeneraux?: RisqueDeTest[];
      risquesSpecifiques?: RisqueDeTest[];
    },
    idUtilisateur?: string
  ) => ({
    type: 'RISQUES',
    date: new Date(date),
    donnees: {
      idUtilisateur,
      risquesGeneraux: [],
      risquesSpecifiques: [],
      ...risques,
    },
  });

  const activites = (...evenements: ReturnType<typeof lesRisques>[]) =>
    activitesDesRisques<RisqueDeTest, RisqueDeTest>(
      evenements,
      {
        general: reactiveSiNiveauDifferent,
        specifique: reactiveSiNiveauDifferent,
      },
      nomsParIdHache,
      intitulesParId
    );

  it("fournit la date, l'auteur, le risque et le changement", () => {
    const resultat = activites(
      lesRisques('2026-01-01', {}),
      lesRisques(
        '2026-01-02',
        { risquesGeneraux: [{ id: 'G1', niveau: 1 }] },
        'camille-haché'
      )
    );

    expect(resultat).toEqual([
      {
        categorie: 'risques',
        date: '2026-01-02T00:00:00.000Z',
        auteur: 'Camille Martin',
        intitule: 'Un risque général',
        changement: 'reactivation',
      },
    ]);
  });

  it("signale l'ajout d'un risque spécifique", () => {
    const resultat = activites(
      lesRisques('2026-01-01', {}),
      lesRisques('2026-01-02', {
        risquesSpecifiques: [{ id: 'S1', niveau: 1 }],
      })
    );

    expect(resultat).toMatchObject([
      { changement: 'ajout', intitule: 'Un risque spécifique' },
    ]);
  });

  it("signale la suppression d'un risque spécifique, sans son intitulé", () => {
    const resultat = activites(
      lesRisques('2026-01-01', {
        risquesSpecifiques: [
          { id: 'S1', niveau: 1 },
          { id: 'supprimé', niveau: 1 },
        ],
      }),
      lesRisques('2026-01-02', {
        risquesSpecifiques: [{ id: 'S1', niveau: 1 }],
      })
    );

    expect(resultat).toMatchObject([
      { changement: 'suppression', intitule: undefined },
    ]);
  });

  it("compare les états dans l'ordre chronologique, quel que soit leur ordre de lecture", () => {
    const resultat = activites(
      lesRisques('2026-01-02', {
        risquesSpecifiques: [{ id: 'S1', niveau: 2 }],
      }),
      lesRisques('2026-01-01', {
        risquesSpecifiques: [{ id: 'S1', niveau: 1 }],
      })
    );

    expect(resultat).toMatchObject([
      { date: '2026-01-01T00:00:00.000Z', changement: 'ajout' },
      { date: '2026-01-02T00:00:00.000Z', changement: 'reactivation' },
    ]);
  });

  it("n'affiche rien pour un premier état qui cumule plusieurs risques modifiés, car leurs dates sont inconnues", () => {
    const resultat = activites(
      lesRisques('2026-01-01', {
        risquesGeneraux: [{ id: 'G1', niveau: 1 }],
        risquesSpecifiques: [{ id: 'S1', niveau: 1 }],
      })
    );

    expect(resultat).toEqual([]);
  });
});
