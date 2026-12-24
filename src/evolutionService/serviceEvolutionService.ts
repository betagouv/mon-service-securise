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

export type DebutsDePeriode = {
  creation: string;
  derniereHomologation?: string;
};

export type EvolutionService = {
  debutsDePeriode: DebutsDePeriode;
  indiceCyber: IndiceCyberMensuel[];
};

type IndicesCyber = Pick<
  PointEvolutionIndiceCyber,
  'indiceCyber' | 'indiceCyberPersonnalise'
>;

const enJour = (date: Date) => date.toISOString().slice(0, 'AAAA-MM-JJ'.length);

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
    const historique = await this.depotDonnees.lisEvolutionsIndiceCyber(
      service.id
    );

    return {
      debutsDePeriode: this.debutsDePeriode(service, historique),
      indiceCyber: this.evolutionIndiceCyber(service, historique),
    };
  }

  private debutsDePeriode(
    service: Service,
    historique: PointEvolutionIndiceCyber[]
  ): DebutsDePeriode {
    const maintenant = this.adaptateurHorloge.maintenant();
    const premierIndiceConnu = historique[0]?.date ?? maintenant;
    const dateHomologation =
      service.dossiers.dossierActif()?.decision.dateHomologation;
    const homologationEffective =
      dateHomologation && new Date(dateHomologation) <= maintenant;

    return {
      creation: enJour(premierIndiceConnu),
      ...(homologationEffective && {
        derniereHomologation: enJour(new Date(dateHomologation)),
      }),
    };
  }

  private evolutionIndiceCyber(
    service: Service,
    historique: PointEvolutionIndiceCyber[]
  ): IndiceCyberMensuel[] {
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
