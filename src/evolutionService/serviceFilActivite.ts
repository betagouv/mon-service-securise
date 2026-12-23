import { AdaptateurHorloge } from '../adaptateurs/adaptateurHorloge.js';
import { DepotDonnees } from '../depotDonnees.interface.js';
import Service from '../modeles/service.js';
import { activitesDesMesures } from './activitesDesMesures.js';
import {
  ActiviteDuService,
  ActiviteHomologation,
} from './serviceFilActivite.types.js';

export class ServiceFilActivite {
  private readonly depotDonnees: DepotDonnees;
  private readonly adaptateurHorloge: AdaptateurHorloge;

  constructor({
    depotDonnees,
    adaptateurHorloge,
  }: {
    depotDonnees: DepotDonnees;
    adaptateurHorloge: AdaptateurHorloge;
  }) {
    this.depotDonnees = depotDonnees;
    this.adaptateurHorloge = adaptateurHorloge;
  }

  async activites(service: Service): Promise<ActiviteDuService[]> {
    const activitesMesure = await this.depotDonnees.lisActivitesDuService(
      service.id
    );

    return [
      ...activitesDesMesures(service, activitesMesure),
      ...this.homologations(service),
    ].sort((a, b) => b.date.localeCompare(a.date));
  }

  private homologations(service: Service): ActiviteHomologation[] {
    const maintenant = this.adaptateurHorloge.maintenant().toISOString();

    return service.dossiers
      .finalises()
      .map(({ decision }) => ({
        categorie: 'homologation' as const,
        date: new Date(decision.dateHomologation).toISOString(),
        refusee: !!decision.refusee,
      }))
      .filter(({ date }) => date <= maintenant);
  }
}
