import { AdaptateurPersistanceMemoireTS } from '../../src/adaptateurs/adaptateurPersistanceMemoireTS.js';
import { DonneesAdminOrganisations } from '../../src/modeles/gestionOrganisations/adminOrganisations.js';
import { UUID } from '../../src/typesBasiques.js';
import { DonneesEntite } from '../../src/modeles/entite.js';
import { DonneesNotificationTransactionnelle } from '../../src/modeles/notificationsTransactionnelles/notificationTransactionnelle.ts';

class ConstructeurAdaptateurPersistanceMemoireTS {
  private readonly adminsOrganisations: DonneesAdminOrganisations[];
  private readonly notificationsTransactionnelles: DonneesNotificationTransactionnelle[];

  constructor() {
    this.adminsOrganisations = [];
    this.notificationsTransactionnelles = [];
  }

  ajouteAdminSurPerimetre(idAdmin: UUID, entitesDuPerimetre: DonneesEntite[]) {
    this.adminsOrganisations.push({
      idUtilisateur: idAdmin,
      entitesAdministrees: entitesDuPerimetre,
    });

    return this;
  }

  ajouteNotificationTransactionnelle(
    notification: DonneesNotificationTransactionnelle
  ) {
    this.notificationsTransactionnelles.push(notification);

    return this;
  }

  construis() {
    return new AdaptateurPersistanceMemoireTS({
      adminsOrganisations: this.adminsOrganisations,
      notificationsTransactionnelles: this.notificationsTransactionnelles,
    });
  }
}

export const unePersistanceMemoireTS = () =>
  new ConstructeurAdaptateurPersistanceMemoireTS();
