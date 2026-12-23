import { UUID } from '../typesBasiques.js';
import { DonneesIndiceCyber } from './indiceCyber.type.js';
import { StatistiquesDUneCategorie } from './statistiquesMesures.js';

export type DonneesEvolutionIndiceCyber = {
  idService: UUID;
  indiceCyber: DonneesIndiceCyber;
  indiceCyberPersonnalise: DonneesIndiceCyber;
  mesuresParStatut: StatistiquesDUneCategorie;
};

export type PointEvolutionIndiceCyber = Pick<
  DonneesEvolutionIndiceCyber,
  'indiceCyber' | 'indiceCyberPersonnalise'
> & { date: Date };
