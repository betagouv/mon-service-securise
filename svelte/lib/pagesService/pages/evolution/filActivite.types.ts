import type { Role } from '../../../adminUtilisateurs/adminUtilisateurs.types';
import type { StatutMesure } from '../../../modeles/modeleMesure';
import type {
  ReferentielGravites,
  ReferentielVraisemblances,
} from '../../../risques/risques.d';
import type { Niveau } from '../../../risquesV2/risquesV2.d';
import type { ReferentielPriorite } from '../../../ui/types';

type AvecDateEtAuteur = { date: string; auteur?: string };

export type ActiviteDeMesure = AvecDateEtAuteur & {
  categorie: 'mesures';
  idMesure: string;
  intitule?: string;
  propriete: 'statut' | 'priorite' | 'echeance' | 'responsable' | 'commentaire';
  avant?: string;
  apres?: string;
};

export type ActiviteHomologation = AvecDateEtAuteur & {
  categorie: 'homologation';
  refusee: boolean;
};

export type ActiviteDeContributeur = AvecDateEtAuteur & {
  categorie: 'contributeurs';
  contributeur?: string;
  avant?: Role;
  apres?: Role;
};

export type NiveauV1OuV2 = string | Niveau;

export type ActiviteDeRisque = AvecDateEtAuteur & {
  categorie: 'risques';
  intitule?: string;
} & (
    | { changement: 'ajout' | 'suppression' | 'desactivation' | 'reactivation' }
    | {
        changement: 'gravite' | 'vraisemblance';
        avant?: NiveauV1OuV2;
        apres?: NiveauV1OuV2;
      }
  );

export type Caracteristique =
  | 'activitesExternalisees'
  | 'audienceCible'
  | 'categoriesDonneesTraitees'
  | 'categoriesDonneesTraiteesSupplementaires'
  | 'delaiAvantImpactCritique'
  | 'donneesCaracterePersonnel'
  | 'donneesSensiblesSpecifiques'
  | 'dureeDysfonctionnementAcceptable'
  | 'fonctionnalites'
  | 'fonctionnalitesSpecifiques'
  | 'localisationDonnees'
  | 'localisationDonneesTraitees'
  | 'niveauSecurite'
  | 'nombreOrganisationsUtilisatrices'
  | 'ouvertureSysteme'
  | 'pointsAcces'
  | 'provenanceService'
  | 'specificitesProjet'
  | 'statutDeploiement'
  | 'typeHebergement'
  | 'typeService'
  | 'volumetrieDonneesTraitees';

export type ActiviteDeDescription = AvecDateEtAuteur & {
  categorie: 'description';
  caracteristiques: Caracteristique[];
};

export type Activite =
  | ActiviteDeMesure
  | ActiviteHomologation
  | ActiviteDeContributeur
  | ActiviteDeRisque
  | ActiviteDeDescription;

export type CategorieActivite = Activite['categorie'];

export type ActivitesGroupees = Activite[];

export type EvenementsDuMois = {
  mois: string;
  evenements: ActivitesGroupees[];
};

export type ReferentielsActivite = {
  statuts: Record<StatutMesure, string>;
  priorites: ReferentielPriorite;
  gravites: ReferentielGravites;
  vraisemblances: ReferentielVraisemblances;
};

export type Badge = { label: string; accent: string };

export type Transition = { avant: Badge; apres: Badge };

export type ActivitePresentee = {
  titre: string;
  precision?: string;
  transition?: Transition;
};
