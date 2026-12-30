import type {
  ActiviteDeDescription,
  ActivitePresentee,
  Caracteristique,
} from './filActivite.types';

const CARACTERISTIQUES: Record<Caracteristique, string> = {
  activitesExternalisees: 'activités externalisées',
  audienceCible: 'audience cible',
  categoriesDonneesTraitees: 'données traitées',
  categoriesDonneesTraiteesSupplementaires: 'autres données traitées',
  delaiAvantImpactCritique: 'durée maximale de dysfonctionnement',
  donneesCaracterePersonnel: 'données à caractère personnel',
  donneesSensiblesSpecifiques: 'données sensibles',
  dureeDysfonctionnementAcceptable: 'durée maximale de dysfonctionnement',
  fonctionnalites: 'fonctionnalités offertes',
  fonctionnalitesSpecifiques: 'fonctionnalités spécifiques',
  localisationDonnees: 'localisation des données',
  localisationDonneesTraitees: 'localisation des données',
  niveauSecurite: 'niveau de sécurité',
  nombreOrganisationsUtilisatrices: "nombre d'organisations utilisatrices",
  ouvertureSysteme: 'ouverture du système',
  pointsAcces: "points d'accès",
  provenanceService: 'provenance du service',
  specificitesProjet: 'spécificités du projet',
  statutDeploiement: 'statut de déploiement',
  typeHebergement: 'hébergement',
  typeService: 'type de service',
  volumetrieDonneesTraitees: 'volume de données traitées',
};

export const presenteDescription = ({
  caracteristiques,
}: ActiviteDeDescription): ActivitePresentee => ({
  titre: `Caractéristiques du service modifiées : ${caracteristiques
    .map((caracteristique) => CARACTERISTIQUES[caracteristique])
    .join(', ')}`,
});
