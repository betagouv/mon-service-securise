import type { EvolutionService } from './evolution.types';
import type { Activite } from './filActivite.types';

export const lisEvolution = async (idService: string) =>
  (await axios.get<EvolutionService>(`/api/service/${idService}/evolution`))
    .data;

export const lisActivites = async (idService: string) =>
  (await axios.get<Activite[]>(`/api/service/${idService}/evolution/activites`))
    .data;
