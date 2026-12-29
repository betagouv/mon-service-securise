import { DepotDonnees } from '../depotDonnees.interface.js';
import { AdaptateurHorloge } from '../adaptateurs/adaptateurHorloge.js';
import Service from '../modeles/service.js';
import { jalonsDuService } from './jalonsDuService.js';
import { homologationARenouveler } from './homologationARenouveler.js';
import { evolutionIndiceCyber } from './evolutionIndiceCyber.js';
import { situationsDuService } from './situations.js';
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
    const [historique, activites] = await Promise.all([
      this.depotDonnees.lisEvolutionsIndiceCyber(service.id),
      this.depotDonnees.lisActivitesDuService(service.id),
    ]);
    const jalons = jalonsDuService(service, historique, maintenant);

    return {
      jalons,
      homologationARenouveler: homologationARenouveler(service),
      situations: situationsDuService(
        service,
        historique,
        activites,
        jalons,
        maintenant
      ),
      indiceCyber: evolutionIndiceCyber(service, historique, maintenant),
    };
  }
}
