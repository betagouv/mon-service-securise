import { DepotDonnees } from '../depotDonnees.interface.js';
import { AdaptateurHorloge } from '../adaptateurs/adaptateurHorloge.js';
import Service from '../modeles/service.js';
import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { debutDeMois, premierJourMoisSuivant } from '../utilitaires/date.js';

export type IndiceCyberMensuel = {
  mois: string;
  indiceCyber: number;
  indiceCyberPersonnalise: number;
};

export type EvolutionService = {
  indiceCyber: IndiceCyberMensuel[];
};

type IndicesCyber = Pick<
  PointEvolutionIndiceCyber,
  'indiceCyber' | 'indiceCyberPersonnalise'
>;

const enIndiceMensuel = (
  premierJourDuMois: string,
  { indiceCyber, indiceCyberPersonnalise }: IndicesCyber
): IndiceCyberMensuel => ({
  mois: premierJourDuMois.slice(0, 'AAAA-MM'.length),
  indiceCyber: indiceCyber.total,
  indiceCyberPersonnalise: indiceCyberPersonnalise.total,
});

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
    return { indiceCyber: await this.evolutionIndiceCyber(service) };
  }

  private async evolutionIndiceCyber(
    service: Service
  ): Promise<IndiceCyberMensuel[]> {
    const historique = await this.depotDonnees.lisEvolutionsIndiceCyber(
      service.id
    );
    const moisCourant = debutDeMois(this.adaptateurHorloge.maintenant());
    const indicesActuels = {
      indiceCyber: service.indiceCyber(),
      indiceCyberPersonnalise: service.indiceCyberPersonnalise(),
    };

    return [
      ...ServiceEvolutionService.indicesDesMoisPasses(historique, moisCourant),
      enIndiceMensuel(moisCourant, indicesActuels),
    ];
  }

  private static indicesDesMoisPasses(
    historique: PointEvolutionIndiceCyber[],
    moisCourant: string
  ): IndiceCyberMensuel[] {
    if (historique.length === 0) return [];

    const dernierPointParMois = new Map(
      historique.map((point) => [debutDeMois(point.date), point])
    );
    const indices: IndiceCyberMensuel[] = [];
    let dernierPointConnu = historique[0];

    for (
      let mois = debutDeMois(dernierPointConnu.date);
      mois < moisCourant;
      mois = premierJourMoisSuivant(mois)
    ) {
      dernierPointConnu = dernierPointParMois.get(mois) ?? dernierPointConnu;
      indices.push(enIndiceMensuel(mois, dernierPointConnu));
    }

    return indices;
  }
}
