import ActiviteMesure, {
  TypeActiviteMesure,
} from '../modeles/activiteMesure.js';
import Service from '../modeles/service.js';
import { enJour } from '../utilitaires/date.js';
import { DecompteMesuresPlanAction } from './serviceEvolutionService.types.js';

type MesurePlanAction = {
  id: string;
  statut?: string;
  priorite?: string;
  echeance?: string | Date;
};

type ProprieteSuivie = 'statut' | 'priorite' | 'echeance';

const PROPRIETE_MODIFIEE: Partial<Record<TypeActiviteMesure, ProprieteSuivie>> =
  {
    ajoutStatut: 'statut',
    miseAJourStatut: 'statut',
    ajoutPriorite: 'priorite',
    miseAJourPriorite: 'priorite',
    ajoutEcheance: 'echeance',
    miseAJourEcheance: 'echeance',
    suppressionEcheance: 'echeance',
  };

const mesuresActuelles = (service: Service): MesurePlanAction[] => {
  const { mesuresGenerales } =
    service.mesures.enrichiesAvecDonneesPersonnalisees();

  return [
    ...Object.entries(mesuresGenerales).map(([id, mesure]) => ({
      ...mesure,
      id,
    })),
    ...service.mesuresSpecifiques().toutes(),
  ];
};

const annule = (
  mesure: MesurePlanAction,
  { type, details }: ActiviteMesure
): MesurePlanAction => {
  const propriete = PROPRIETE_MODIFIEE[type];
  return propriete
    ? { ...mesure, [propriete]: details.ancienneValeur }
    : mesure;
};

const resteAFaire = ({ statut }: MesurePlanAction) =>
  statut !== 'fait' && statut !== 'nonFait';

const estEnAction = ({ statut }: MesurePlanAction) =>
  statut === 'aLancer' || statut === 'enCours';

export const decompteDesMesuresPlanAction = (
  service: Service,
  activitesDeLaPlusRecente: ActiviteMesure[]
) => {
  const mesures = mesuresActuelles(service);
  const activitesParMesure = Map.groupBy(
    activitesDeLaPlusRecente,
    ({ idMesure }): string => idMesure
  );

  return (jour: string): DecompteMesuresPlanAction => {
    const mesuresDuJour = mesures.map((mesure) =>
      (activitesParMesure.get(mesure.id) ?? [])
        .filter(({ date }) => enJour(date) > jour)
        .reduce(annule, mesure)
    );
    const echeanceEstDepassee = ({ echeance }: MesurePlanAction) =>
      !!echeance && enJour(new Date(echeance)) < jour;

    return {
      mesuresP1NonFaites: mesuresDuJour.filter(
        (mesure) => mesure.priorite === 'p1' && resteAFaire(mesure)
      ).length,
      mesuresEcheanceDepassee: mesuresDuJour.filter(
        (mesure) => estEnAction(mesure) && echeanceEstDepassee(mesure)
      ).length,
    };
  };
};
