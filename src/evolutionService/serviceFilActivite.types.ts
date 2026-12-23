import { IdMesure } from '../modeles/activiteMesure.js';

export type ProprieteMesureSuivie =
  'statut' | 'priorite' | 'echeance' | 'responsable';

export type ChangementDeMesure = {
  propriete: ProprieteMesureSuivie;
  avant?: string;
  apres?: string;
};

export type ActiviteDeMesure = ChangementDeMesure & {
  categorie: 'mesures';
  date: string;
  idMesure: IdMesure;
  intitule?: string;
  auteur?: string;
};

export type ActiviteHomologation = {
  categorie: 'homologation';
  date: string;
  refusee: boolean;
};

export type ActiviteDuService = ActiviteDeMesure | ActiviteHomologation;
