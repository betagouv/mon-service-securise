import type { EvolutionService } from './evolution.types';

export const lisEvolution = async (idService: string) =>
  (await axios.get<EvolutionService>(`/api/service/${idService}/evolution`))
    .data;
