import type { UUID } from '../../typesBasiquesSvelte';

export type TagDetaille = {
  tag: string;
  idServices: UUID[];
  nombreMesures: number;
};

export const lisTagsDetailles = async (): Promise<TagDetaille[]> => {
  const reponse = await axios.get<TagDetaille[]>(
    '/api/utilisateur/tags-mesures/details'
  );
  return reponse.data;
};
