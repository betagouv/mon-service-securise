import ActiviteMesure from '../modeles/activiteMesure.js';
import Service from '../modeles/service.js';
import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { enJour } from '../utilitaires/date.js';
import { decompteDesMesuresPlanAction } from './mesuresPlanAction.js';
import {
  JalonsDuService,
  Situation,
  SituationHistorisee,
  Situations,
} from './serviceEvolutionService.types.js';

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

const situationActuelle = (
  service: Service,
  maintenant: Date
): SituationHistorisee =>
  enSituation({
    date: maintenant,
    indiceCyber: service.indiceCyber(),
    indiceCyberPersonnalise: service.indiceCyberPersonnalise(),
    mesuresParStatut: service
      .statistiquesMesuresGeneralesEtSpecifiques(false)
      .totauxParCategorie(),
  });

export const situationsDuService = (
  service: Service,
  historique: PointEvolutionIndiceCyber[],
  activites: ActiviteMesure[],
  { derniereHomologation }: JalonsDuService,
  maintenant: Date
): Situations => {
  const actuelle = situationActuelle(service, maintenant);
  const situationsConnues = historique.map(enSituation);
  const premiereConnue = situationsConnues[0] ?? actuelle;

  const situationLe = (jour: string): SituationHistorisee => {
    const derniereConnue = situationsConnues.findLast(
      ({ date }) => date <= jour
    );
    return derniereConnue ? { ...derniereConnue, date: jour } : premiereConnue;
  };

  const decompteLe = decompteDesMesuresPlanAction(service, activites);
  const avecDecompte = (situation: SituationHistorisee): Situation => ({
    ...situation,
    ...decompteLe(situation.date),
  });

  return {
    actuelle: avecDecompte(actuelle),
    parJalon: {
      creation: avecDecompte(premiereConnue),
      ...(derniereHomologation && {
        derniereHomologation: avecDecompte(situationLe(derniereHomologation)),
      }),
    },
  };
};
