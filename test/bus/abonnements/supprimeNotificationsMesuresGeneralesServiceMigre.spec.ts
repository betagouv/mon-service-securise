import { DepotDonnees } from '../../../src/depotDonnees.interface.ts';
import { supprimeNotificationsMesuresGeneralesServiceMigre } from '../../../src/bus/abonnements/supprimeNotificationsMesuresGeneralesServiceMigre.ts';
import { unUUID } from '../../constructeurs/UUID.ts';
import Service from '../../../src/modeles/service.ts';
import { UUID } from '../../../src/typesBasiques.ts';

describe("L'abonnement qui supprime les notifications de mesures générales d'un service migré en V2", () => {
  it('demande au dépôt de supprimer les notifications de mesures générales du service', async () => {
    let idServiceRecu: UUID | undefined;
    const depotDonnees = {
      supprimeNotificationsMesuresGeneralesDuService: async (
        idService: UUID
      ) => {
        idServiceRecu = idService;
      },
    } as unknown as DepotDonnees;

    await supprimeNotificationsMesuresGeneralesServiceMigre({ depotDonnees })({
      service: { id: unUUID('S') } as Service,
    });

    expect(idServiceRecu).toBe(unUUID('S'));
  });
});
