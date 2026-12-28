import ActiviteMesure, {
  TypeActiviteMesure,
} from '../modeles/activiteMesure.js';
import { MesureDuPlanAction } from '../modeles/mesures.js';
import Service from '../modeles/service.js';
import { enJour } from '../utilitaires/date.js';
import { DecompteMesuresPlanAction } from './serviceEvolutionService.types.js';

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

const annule = (
  mesure: MesureDuPlanAction,
  { type, details }: ActiviteMesure
): MesureDuPlanAction => {
  const propriete = PROPRIETE_MODIFIEE[type];
  return propriete
    ? { ...mesure, [propriete]: details.ancienneValeur }
    : mesure;
};

const resteAFaire = ({ statut }: MesureDuPlanAction) =>
  statut !== 'fait' && statut !== 'nonFait';

const estEnAction = ({ statut }: MesureDuPlanAction) =>
  statut === 'aLancer' || statut === 'enCours';

export const decompteDesMesuresPlanAction = (
  service: Service,
  activites: ActiviteMesure[]
) => {
  const mesures = service.mesures.duPlanAction();
  const parDateDesc = activites.toSorted((a, b) => +b.date - +a.date);
  const activitesParMesure = Map.groupBy(
    parDateDesc,
    ({ idMesure }): string => idMesure
  );

  return (jour: string): DecompteMesuresPlanAction => {
    const mesuresDuJour = mesures.map((mesure) =>
      (activitesParMesure.get(mesure.idMesure) ?? [])
        .filter(({ date }) => enJour(date) > jour)
        .reduce(annule, mesure)
    );
    const echeanceEstDepassee = ({ echeance }: MesureDuPlanAction) =>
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
