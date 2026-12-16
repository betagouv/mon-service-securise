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

const urlDuTag = (tag: string) =>
  `/api/utilisateur/tags-mesures/${encodeURIComponent(tag)}`;

export const supprimeTag = async ({ tag }: TagDetaille) => {
  await axios.delete(urlDuTag(tag));
};

export const renommeTag = async ({ tag }: TagDetaille, nouveauNom: string) => {
  await axios.patch(urlDuTag(tag), { apres: nouveauNom });
};
