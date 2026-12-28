import { DepotDonnees } from '../depotDonnees.interface.js';
import { AdaptateurHorloge } from '../adaptateurs/adaptateurHorloge.js';
import Service from '../modeles/service.js';
import { debutsDePeriodeDuService } from './debutsDePeriode.js';
import { evolutionIndiceCyber } from './evolutionIndiceCyber.js';
import { evolutionStatutsDesMesures } from './evolutionStatutsDesMesures.js';
import { EvolutionService } from './serviceEvolutionService.types.js';

export class ServiceEvolutionService {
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

  async evolution(service: Service): Promise<EvolutionService> {
    const maintenant = this.adaptateurHorloge.maintenant();
    const historique = await this.depotDonnees.lisEvolutionsIndiceCyber(
      service.id
    );
    const debutsDePeriode = debutsDePeriodeDuService(
      service,
      historique,
      maintenant
    );

    return {
      debutsDePeriode,
      statutsDesMesures: evolutionStatutsDesMesures(
        service,
        historique,
        debutsDePeriode,
        maintenant
      ),
      indiceCyber: evolutionIndiceCyber(service, historique, maintenant),
    };
  }
}
