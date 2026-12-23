import type { EvolutionService } from './evolution.types';

export const evolutionAPI = {
  lis: async (idService: string) =>
    (await axios.get<EvolutionService>(`/api/service/${idService}/evolution`))
      .data,
};
