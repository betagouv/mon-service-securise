import {
  type EcheanceMesure,
  type PrioriteMesure,
  Referentiel,
  type ReferentielPriorite,
} from '../ui/types.d';
import type { StatutMesure } from '../modeles/modeleMesure';
import type { VersionService } from '../../../src/modeles/versionService';
import type { EtapeService } from '../menuNavigationService/menuNavigationService.d';

declare global {
  interface HTMLElementEventMap {
    'svelte-recharge-tableau-mesures': CustomEvent;
  }
}

export type IdService = string;
export type IdCategorie = string;

export type TableauDesMesuresProps = {
  idService: IdService;
  categories: Record<IdCategorie, string>;
  statuts: Record<StatutMesure, string>;
  priorites: ReferentielPriorite;
  retoursUtilisateur: Record<string, string>;
  nonce: string;
  estLectureSeule: boolean;
  modeVisiteGuidee: boolean;
  versionService: VersionService;
  afficheExplicationRisquesV2: boolean;
  visible: Record<EtapeService, boolean>;
};

export type PartieResponsable = 'Projet' | 'Presta' | 'Mixte';

export type MesureGenerale = {
  description: string;
  categorie: string;
  indispensable: boolean;
  descriptionLongue: string;
  statut?: StatutMesure;
  modalites?: string;
  referentiel: Referentiel;
  identifiantNumerique: string;
  priorite?: PrioriteMesure;
  echeance?: EcheanceMesure;
  responsables?: IdUtilisateur[];
  thematique?: IdThematique;
  partieResponsable?: PartieResponsable;
  mesuresReferentielsExternes?: {
    ReCyf: Array<{ id: string }>;
    ISO2700X: Array<{ id: string }>;
    AE2690: Array<{ id: string }>;
    CyFun23: Array<{ id: string }>;
  };
  tags?: string[];
};

export type MesureSpecifique = {
  id: string;
  idModele?: string;
  categorie: string;
  description: string;
  descriptionLongue?: string;
  statut: StatutMesure;
  modalites: string;
  identifiantNumerique: string;
  priorite?: PrioriteMesure;
  echeance?: EcheanceMesure;
  responsables?: IdUtilisateur[];
  thematique?: IdThematique;
  partieResponsable?: undefined;
  tags?: string[];
};

export type MesureAEditer = {
  mesure: MesureSpecifique | MesureGenerale;
  metadonnees: {
    typeMesure: 'GENERALE' | 'SPECIFIQUE';
    idMesure: string | number;
  };
};

export type IdUtilisateur = string;

export type IdMesureGenerale = string;
export type Mesures = {
  mesuresGenerales: Record<IdMesureGenerale, MesureGenerale>;
  mesuresSpecifiques: MesureSpecifique[];
};

export enum EtatEnregistrement {
  Jamais,
  EnCours,
  Fait,
}

export type Contributeur = {
  estUtilisateurCourant: boolean;
  id: string;
  initiales: string;
  poste: string;
  prenomNom: string;
};
