import type { AxiosResponse } from 'axios';
import type { ApiGroupes, GroupeAffichable } from '../groupes.d';

export const apiTagsMesures: ApiGroupes<GroupeAffichable> = {
  lisGroupes: async () => [],
  ajouteGroupe: async (libelle: string) =>
    ({
      data: { id: crypto.randomUUID(), libelle },
    }) as AxiosResponse<GroupeAffichable>,
  renommeGroupe: async () => {},
  supprimeGroupe: async () => {},
};
