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

export const supprimeTag = async ({ tag, idServices }: TagDetaille) => {
  await axios.delete('/api/utilisateur/tags-mesures', {
    data: { tag, idServices },
  });
};

export const renommeTag = async (
  { tag, idServices }: TagDetaille,
  nouveauNom: string
) => {
  await axios.patch('/api/utilisateur/tags-mesures', {
    avant: tag,
    apres: nouveauNom,
    idServices,
  });
};
