import { UUID } from '../typesBasiques.js';
import { Tag } from './tagsMesure.js';

export type TagDetaille = {
  tag: Tag;
  idServices: UUID[];
  nombreMesures: number;
};
