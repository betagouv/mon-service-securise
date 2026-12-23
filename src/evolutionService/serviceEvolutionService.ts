import { DepotDonnees } from '../depotDonnees.interface.js';
import { AdaptateurHorloge } from '../adaptateurs/adaptateurHorloge.js';
import ActiviteMesure from '../modeles/activiteMesure.js';
import Service from '../modeles/service.js';
import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import {
  debutDeMois,
  enJour,
  premierJourMoisSuivant,
} from '../utilitaires/date.js';
import { decompteDesMesuresPlanAction } from './mesuresPlanAction.js';
import {
  DebutsDePeriode,
  EvolutionService,
  IndiceCyberMensuel,
  IndicesCyber,
  Situation,
  SituationHistorisee,
  Situations,
} from './serviceEvolutionService.types.js';

const enIndiceMensuel = (
  premierJourDuMois: string,
  { indiceCyber, indiceCyberPersonnalise }: IndicesCyber
): IndiceCyberMensuel => ({
  mois: premierJourDuMois.slice(0, 'AAAA-MM'.length),
  indiceCyber: indiceCyber.total,
  indiceCyberPersonnalise: indiceCyberPersonnalise.total,
});

const enSituation = ({
  date,
  indiceCyber,
  indiceCyberPersonnalise,
  mesuresParStatut,
}: PointEvolutionIndiceCyber): SituationHistorisee => ({
  date: enJour(date),
  indiceCyber: indiceCyber.total,
  indiceCyberPersonnalise: indiceCyberPersonnalise.total,
  statuts: mesuresParStatut,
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
    const [historique, activites] = await Promise.all([
      this.depotDonnees.lisEvolutionsIndiceCyber(service.id),
      this.depotDonnees.lisActivitesDuService(service.id),
    ]);

    const debutsDePeriode = this.debutsDePeriode(service, historique);

    return {
      debutsDePeriode,
      situations: this.situations(
        service,
        historique,
        activites,
        debutsDePeriode
      ),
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

  private situations(
    service: Service,
    historique: PointEvolutionIndiceCyber[],
    activites: ActiviteMesure[],
    { derniereHomologation }: DebutsDePeriode
  ): Situations {
    const actuelle = this.situationActuelle(service);
    const situationsConnues = historique.map(enSituation);
    const premiereConnue = situationsConnues[0] ?? actuelle;

    const situationLe = (jour: string): SituationHistorisee => {
      const derniereConnue = situationsConnues.findLast(
        ({ date }) => date <= jour
      );
      return derniereConnue
        ? { ...derniereConnue, date: jour }
        : premiereConnue;
    };

    const decompteLe = decompteDesMesuresPlanAction(service, activites);
    const avecDecompte = (situation: SituationHistorisee): Situation => ({
      ...situation,
      ...decompteLe(situation.date),
    });

    return {
      actuelle: avecDecompte(actuelle),
      enDebutDePeriode: {
        creation: avecDecompte(premiereConnue),
        ...(derniereHomologation && {
          derniereHomologation: avecDecompte(situationLe(derniereHomologation)),
        }),
      },
    };
  }

  private situationActuelle(service: Service): SituationHistorisee {
    return enSituation({
      date: this.adaptateurHorloge.maintenant(),
      indiceCyber: service.indiceCyber(),
      indiceCyberPersonnalise: service.indiceCyberPersonnalise(),
      mesuresParStatut: service
        .statistiquesMesuresGeneralesEtSpecifiques(false)
        .totauxParCategorie(),
    });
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
