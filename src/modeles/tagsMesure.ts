import { UUID } from '../typesBasiques.js';
import { IdMesure } from './service.types.js';

export type Tag = string;

export type DonneesTagsMesure = {
  idMesure: IdMesure | UUID;
  tags: Tag[];
};
