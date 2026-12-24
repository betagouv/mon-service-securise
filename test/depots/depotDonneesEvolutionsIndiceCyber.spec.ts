import { DepotDonneesEvolutionsIndiceCyber } from '../../src/depots/depotDonneesEvolutionsIndiceCyber.ts';
import { AdaptateurPersistanceMemoireTS } from '../../src/adaptateurs/adaptateurPersistanceMemoireTS.ts';
import { PersistanceTS } from '../../src/adaptateurs/persistanceTS.interface.ts';
import { DonneesEvolutionIndiceCyber } from '../../src/modeles/evolutionIndiceCyber.types.ts';
import { DonneesIndiceCyber } from '../../src/modeles/indiceCyber.type.ts';
import { unUUID } from '../constructeurs/UUID.ts';

describe("Le dépôt de données des évolutions d'indice cyber", () => {
  let persistance: PersistanceTS;
  let depot: DepotDonneesEvolutionsIndiceCyber;

  const unIndiceCyber = (total: number): DonneesIndiceCyber => ({
    total,
    gouvernance: total,
    protection: total,
    defense: total,
    resilience: total,
  });

  const uneEvolution = (
    idService = unUUID('1')
  ): DonneesEvolutionIndiceCyber => ({
    idService,
    indiceCyber: unIndiceCyber(1),
    indiceCyberPersonnalise: unIndiceCyber(2),
    mesuresParStatut: {
      fait: 2,
      enCours: 0,
      nonFait: 0,
      aLancer: 0,
      sansStatut: 0,
    },
  });

  beforeEach(() => {
    persistance = new AdaptateurPersistanceMemoireTS();
    depot = new DepotDonneesEvolutionsIndiceCyber({ persistance });
  });

  it("délègue à l'adaptateur persistance la lecture de la dernière activité d'indice cyber d'un service", async () => {
    await persistance.sauvegardeNouvelIndiceCyber(uneEvolution(unUUID('1')));
    await persistance.sauvegardeNouvelIndiceCyber(uneEvolution(unUUID('2')));

    const dernier = await depot.lisDernierIndiceCyber(unUUID('1'));

    expect(dernier).toEqual(uneEvolution(unUUID('1')));
  });

  it("délègue à l'adaptateur persistance la sauvegarde d'une activité d'indice cyber d'un service", async () => {
    await depot.sauvegardeNouvelIndiceCyber(uneEvolution());

    const dernier = await persistance.lisDernierIndiceCyber(unUUID('1'));
    expect(dernier).toEqual(uneEvolution());
  });

  it("délègue à l'adaptateur persistance la lecture de l'historique d'indice cyber d'un service", async () => {
    const evolutionLe = (date: string, idService = unUUID('1')) => ({
      ...uneEvolution(idService),
      date: new Date(date),
    });
    persistance = new AdaptateurPersistanceMemoireTS({
      evolutionsIndiceCyber: [
        evolutionLe('2026-03-01'),
        evolutionLe('2026-01-01'),
        evolutionLe('2026-02-01', unUUID('2')),
      ],
    });
    depot = new DepotDonneesEvolutionsIndiceCyber({ persistance });

    const evolutions = await depot.lisEvolutionsIndiceCyber(unUUID('1'));

    expect(evolutions).toEqual([
      {
        date: new Date('2026-01-01'),
        indiceCyber: unIndiceCyber(1),
        indiceCyberPersonnalise: unIndiceCyber(2),
        mesuresParStatut: uneEvolution().mesuresParStatut,
      },
      {
        date: new Date('2026-03-01'),
        indiceCyber: unIndiceCyber(1),
        indiceCyberPersonnalise: unIndiceCyber(2),
        mesuresParStatut: uneEvolution().mesuresParStatut,
      },
    ]);
  });
});
