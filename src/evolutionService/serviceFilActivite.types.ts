import { IdMesure } from '../modeles/activiteMesure.js';
import { Role } from '../modeles/autorisations/autorisation.js';
import { completudeV1 } from '../modeles/journalMSS/evenementCompletudeServiceModifiee.serviceV1.js';
import { completudeV2 } from '../modeles/journalMSS/evenementCompletudeServiceModifiee.serviceV2.js';
import { Gravite } from '../moteurRisques/v2/graviteObjectifsVises.js';
import { Vraisemblance } from '../moteurRisques/v2/vraisemblance/vraisemblance.types.js';
import {
  IdNiveauGravite,
  IdVraisemblanceRisque,
} from '../referentiel.types.js';

export type ProprieteMesureSuivie =
  'statut' | 'priorite' | 'echeance' | 'responsable' | 'commentaire';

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
  auteur?: string;
  refusee: boolean;
};

export type ActiviteDeContributeur = {
  categorie: 'contributeurs';
  date: string;
  auteur?: string;
  contributeur?: string;
  avant?: Role;
  apres?: Role;
};

export type ChangementDeRisque =
  | { changement: 'ajout' | 'suppression' | 'desactivation' | 'reactivation' }
  | { changement: 'gravite'; avant: Gravite; apres: Gravite }
  | {
      changement: 'vraisemblance';
      avant: Vraisemblance;
      apres: Vraisemblance;
    }
  | {
      changement: 'gravite';
      avant?: IdNiveauGravite;
      apres?: IdNiveauGravite;
    }
  | {
      changement: 'vraisemblance';
      avant?: IdVraisemblanceRisque;
      apres?: IdVraisemblanceRisque;
    };

export type ActiviteDeRisque = ChangementDeRisque & {
  categorie: 'risques';
  date: string;
  auteur?: string;
  intitule?: string;
};

export type CaracteristiqueSuivie =
  | keyof ReturnType<typeof completudeV1>
  | keyof ReturnType<typeof completudeV2>
  | 'niveauSecurite'
  | 'pointsAcces'
  | 'statutDeploiement'
  | 'typeService';

export type ActiviteDeDescription = {
  categorie: 'description';
  date: string;
  auteur?: string;
  caracteristiques: CaracteristiqueSuivie[];
};

export type ActiviteDuService =
  | ActiviteDeMesure
  | ActiviteHomologation
  | ActiviteDeContributeur
  | ActiviteDeRisque
  | ActiviteDeDescription;
