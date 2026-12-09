import { DepotDonnees } from '../../depotDonnees.interface.js';
import Service from '../../modeles/service.js';

export const supprimeNotificationsMesuresGeneralesServiceMigre =
  ({ depotDonnees }: { depotDonnees: DepotDonnees }) =>
  async ({ service }: { service: Service }) => {
    await depotDonnees.supprimeNotificationsMesuresGeneralesDuService(
      service.id
    );
  };
