import { UUID } from '../typesBasiques.js';
import { DonneesTagsMesure, Tag } from './tagsMesure.js';

export type DonneesTagsMesureDuService = DonneesTagsMesure & {
  idService: UUID;
};

export type TagDetaille = {
  tag: Tag;
  idServices: UUID[];
  nombreMesures: number;
};
