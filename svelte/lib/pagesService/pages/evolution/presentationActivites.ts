import { labelsRole } from '../../../adminUtilisateurs/adminUtilisateurs.types';
import type { StatutMesure } from '../../../modeles/modeleMesure';
import {
  mappingNiveauGravite,
  mappingNiveauVraisemblance,
} from '../../../risquesV2/kit/kit';
import { formateDateCourte } from '../../../ui/formatDate';
import type { PrioriteMesure } from '../../../ui/types';
import type {
  Activite,
  ActiviteDeContributeur,
  ActiviteDeDescription,
  ActiviteDeMesure,
  ActiviteDeRisque,
  ActiviteHomologation,
  ActivitePresentee,
  Badge,
  Caracteristique,
  CategorieActivite,
  NiveauV1OuV2,
  ReferentielsActivite,
} from './filActivite.types';

export const THEMATIQUES: Record<CategorieActivite, string> = {
  mesures: 'Mesures',
  risques: 'Risques',
  homologation: 'Homologation',
  contributeurs: 'Contributeurs',
  description: 'Service',
};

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

const ACCENTS_STATUTS: Record<StatutMesure, string> = {
  fait: 'green-emeraude',
  enCours: 'green-archipel',
  aLancer: 'blue-ecume',
  nonFait: 'purple-glycine',
};

const neutre = (label: string): Badge => ({
  label,
  accent: 'beige-gris-galet',
});

const transitionEntre = <T>(
  avant: T | undefined,
  apres: T | undefined,
  enBadge: (valeur?: T) => Badge
) => ({ avant: enBadge(avant), apres: enBadge(apres) });

const precisionResponsable = (retire?: string, ajoute?: string) => {
  if (ajoute) return `Responsable ajouté : ${ajoute}`;
  if (retire) return `Responsable retiré : ${retire}`;
  return 'Responsables modifiés';
};

const presenteMesure = (
  { propriete, intitule, avant, apres }: ActiviteDeMesure,
  { statuts, priorites }: ReferentielsActivite
): ActivitePresentee => {
  const titre = intitule ?? 'Mesure supprimée depuis';

  switch (propriete) {
    case 'statut':
      return {
        titre,
        transition: transitionEntre(avant, apres, (statut) =>
          statut
            ? {
                label: statuts[statut as StatutMesure],
                accent: ACCENTS_STATUTS[statut as StatutMesure],
              }
            : neutre('À définir')
        ),
      };
    case 'priorite':
      return {
        titre,
        transition: transitionEntre(avant, apres, (priorite) =>
          neutre(
            priorite
              ? `Priorité ${priorites[priorite as PrioriteMesure].libelleCourt}`
              : 'Sans priorité'
          )
        ),
      };
    case 'echeance':
      return {
        titre,
        transition: transitionEntre(avant, apres, (echeance) =>
          neutre(
            echeance
              ? `Échéance ${formateDateCourte(echeance)}`
              : 'Sans échéance'
          )
        ),
      };
    case 'responsable':
      return { titre, precision: precisionResponsable(avant, apres) };
    case 'commentaire':
      return { titre, precision: 'Commentaire ajouté' };
  }
};

const presenteHomologation = ({
  refusee,
}: ActiviteHomologation): ActivitePresentee => ({
  titre: refusee ? 'Homologation refusée' : 'Service homologué',
});

const presenteContributeur = ({
  contributeur,
  avant,
  apres,
}: ActiviteDeContributeur): ActivitePresentee => {
  const sujet = contributeur ?? 'Un contributeur';

  if (!avant)
    return {
      titre: contributeur
        ? `${contributeur} a été ajouté comme contributeur`
        : 'Un contributeur a été ajouté',
    };
  if (!apres) return { titre: `${sujet} a été retiré du service` };

  return {
    titre: contributeur
      ? `Droits de ${contributeur} modifiés`
      : "Droits d'un contributeur modifiés",
    transition: {
      avant: neutre(labelsRole[avant]),
      apres: neutre(labelsRole[apres]),
    },
  };
};

const presenteRisque = (
  activite: ActiviteDeRisque,
  { gravites, vraisemblances }: ReferentielsActivite
): ActivitePresentee => {
  const risque = activite.intitule
    ? `Risque « ${activite.intitule} »`
    : 'Risque';

  const reevaluation = (
    critere: 'Gravité' | 'Vraisemblance',
    { avant, apres }: { avant?: NiveauV1OuV2; apres?: NiveauV1OuV2 },
    libelleDe: (niveau: NiveauV1OuV2) => string | undefined
  ): ActivitePresentee => ({
    titre: `${risque} ${avant === undefined ? 'évalué' : 'réévalué'}`,
    transition: transitionEntre(avant, apres, (niveau) => ({
      label: `${critere} : ${(niveau && libelleDe(niveau)) ?? 'à définir'}`,
      accent: 'purple-glycine',
    })),
  });

  switch (activite.changement) {
    case 'ajout':
      return { titre: `${risque} ajouté` };
    case 'suppression':
      return { titre: `${risque} supprimé` };
    case 'desactivation':
      return { titre: `${risque} désactivé` };
    case 'reactivation':
      return { titre: `${risque} réactivé` };
    case 'gravite':
      return reevaluation('Gravité', activite, (niveau) =>
        typeof niveau === 'number'
          ? mappingNiveauGravite[niveau]
          : gravites[niveau]?.description
      );
    case 'vraisemblance':
      return reevaluation('Vraisemblance', activite, (niveau) =>
        typeof niveau === 'number'
          ? mappingNiveauVraisemblance[niveau]
          : vraisemblances[niveau]?.libelle
      );
  }
};

const presenteDescription = ({
  caracteristiques,
}: ActiviteDeDescription): ActivitePresentee => ({
  titre: `Caractéristiques du service modifiées : ${caracteristiques
    .map((caracteristique) => CARACTERISTIQUES[caracteristique])
    .join(', ')}`,
});

export const presenteActivite = (
  activite: Activite,
  referentiels: ReferentielsActivite
): ActivitePresentee => {
  switch (activite.categorie) {
    case 'mesures':
      return presenteMesure(activite, referentiels);
    case 'homologation':
      return presenteHomologation(activite);
    case 'contributeurs':
      return presenteContributeur(activite);
    case 'risques':
      return presenteRisque(activite, referentiels);
    case 'description':
      return presenteDescription(activite);
  }
};

export const resumeChangements = (changements: Activite[]) => {
  const mois = new Date(changements[0].date).toLocaleDateString('fr-FR', {
    month: 'long',
  });
  const resume = `${changements.length} changements en ${mois}`;

  const auteurs = changements.map(({ auteur }) => auteur);
  if (auteurs.includes(undefined)) return resume;

  const nombreAuteurs = new Set(auteurs).size;
  return `${resume} · ${nombreAuteurs} ${nombreAuteurs > 1 ? 'contributeurs' : 'contributeur'}`;
};
