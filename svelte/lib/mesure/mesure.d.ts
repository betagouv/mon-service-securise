import type { PrioriteMesure, Referentiel } from '../ui/types.d';
import type { StatutMesure } from '../modeles/modeleMesure';

type IdUtilisateur = string;
type PlanAction = {
  priorite?: PrioriteMesure;
  echeance?: string;
  responsables?: IdUtilisateur[];
};

export type MesureGenerale = PlanAction & {
  statut?: StatutMesure;
  modalites?: string;
  id: string;
};

type MesureReCyf = {
  id: string;
  objectif: string;
  thematique: string;
  description: string;
  entitesConcernees: Array<'EE' | 'EI'>;
};

type MesureISO2700X = {
  id: string;
  description: string;
};

type MesureAE2690 = {
  id: string;
  description: string;
};

type MesureCyFun23 = {
  id: string;
  description: string;
};

export type MesuresReferentielsExternes = {
  ReCyf: Array<MesureReCyf>;
  ISO2700X: Array<MesureISO2700X>;
  AE2690: Array<MesureAE2690>;
  CyFun23: Array<MesureCyFun23>;
};

export type MesureGeneraleEnrichie = MesureGenerale & {
  description: string;
  descriptionLongue: string;
  categorie: string;
  indispensable?: boolean;
  referentiel: Referentiel;
  identifiantNumerique: string;
  lienBlog?: string;
  porteursSinguliers?: string[];
  thematique?: string;
  mesuresReferentielsExternes?: MesuresReferentielsExternes;
  tags?: string[];
};

export type MesureSpecifique = PlanAction & {
  id: string;
  idModele?: string;
  statut?: StatutMesure;
  modalites?: string;
  categorie: string;
  description: string;
  descriptionLongue?: string;
  identifiantNumerique: string;
  porteursSinguliers?: undefined;
  thematique?: undefined;
  tags?: string[];
};

export type MesureEditee = {
  mesure: MesureSpecifique | MesureGeneraleEnrichie;
  metadonnees: {
    typeMesure: 'GENERALE' | 'SPECIFIQUE';
    idMesure: string | number;
  };
};

type TypeActiviteMesure =
  | 'ajoutStatut'
  | 'miseAJourStatut'
  | 'ajoutPriorite'
  | 'miseAJourPriorite'
  | 'ajoutResponsable'
  | 'suppressionResponsable'
  | 'ajoutEcheance'
  | 'suppressionEcheance'
  | 'miseAJourEcheance'
  | 'ajoutCommentaire';

type DetailsActiviteMesure =
  | DetailsAjoutPropriete
  | DetailsSuppressionPropriete
  | DetailsMiseAJourPropriete
  | DetailsModificationResponsable
  | DetailsAjoutCommentaire;

export type ActiviteMesure = {
  idActeur: IdUtilisateur;
  date: Date;
  type: TypeActiviteMesure;
  details: DetailsActiviteMesure;
  identifiantNumeriqueMesure: string;
};

type ValeurPropriete = StatutMesure | Date | PrioriteMesure;

export type DetailsAjoutPropriete = {
  nouvelleValeur: ValeurPropriete;
};

export type DetailsSuppressionPropriete = {
  ancienneValeur: ValeurPropriete;
};

export type DetailsMiseAJourPropriete = {
  nouvelleValeur: ValeurPropriete;
  ancienneValeur: ValeurPropriete;
};

export type DetailsModificationResponsable = {
  valeur: string;
};

export type DetailsAjoutCommentaire = {
  contenu: string;
};
