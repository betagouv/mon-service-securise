import type { UUID } from '../../typesBasiquesSvelte';

export type TagDetaille = {
  tag: string;
  idServices: UUID[];
  nombreMesures: number;
};

const idEnDur = 'df5c1899-5458-44b6-9844-f089d9fcee31';
export const lisTagsDetailles = async (): Promise<TagDetaille[]> => [
  { tag: 'API', idServices: [idEnDur, idEnDur], nombreMesures: 13 },
  { tag: 'Hébergement', idServices: [idEnDur], nombreMesures: 13 },
  { tag: 'Données personnelles', idServices: [idEnDur], nombreMesures: 13 },
];
