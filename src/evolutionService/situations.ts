import Service from '../modeles/service.js';
import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { enJour } from '../utilitaires/date.js';
import {
  JalonsDuService,
  Situation,
  Situations,
} from './serviceEvolutionService.types.js';

const enSituation = ({
  date,
  indiceCyber,
  indiceCyberPersonnalise,
  mesuresParStatut,
}: PointEvolutionIndiceCyber): Situation => ({
  date: enJour(date),
  indiceCyber: indiceCyber.total,
  indiceCyberPersonnalise: indiceCyberPersonnalise.total,
  statuts: mesuresParStatut,
});

const situationActuelle = (service: Service, maintenant: Date): Situation =>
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
  { derniereHomologation }: JalonsDuService,
  maintenant: Date
): Situations => {
  const actuelle = situationActuelle(service, maintenant);
  const situationsConnues = historique.map(enSituation);
  const premiereConnue = situationsConnues[0] ?? actuelle;

  const situationLe = (jour: string): Situation => {
    const derniereConnue = situationsConnues.findLast(
      ({ date }) => date <= jour
    );
    return derniereConnue ? { ...derniereConnue, date: jour } : premiereConnue;
  };

  return {
    actuelle,
    parJalon: {
      creation: premiereConnue,
      ...(derniereHomologation && {
        derniereHomologation: situationLe(derniereHomologation),
      }),
    },
  };
};
