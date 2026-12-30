import { EvenementJournal } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import { VersionService } from '../modeles/versionService.js';
import { auteurDe } from './auteurDuJournal.js';
import {
  ActiviteDeDescription,
  CaracteristiqueSuivie,
} from './serviceFilActivite.types.js';
import { parDateAsc } from './triParDate.js';

type DonneesDeLaDescription = Partial<
  Record<CaracteristiqueSuivie, unknown>
> & { versionService?: VersionService };

const CARACTERISTIQUES_COMMUNES: CaracteristiqueSuivie[] = [
  'niveauSecurite',
  'pointsAcces',
  'statutDeploiement',
  'typeService',
];

const CARACTERISTIQUES: Record<VersionService, CaracteristiqueSuivie[]> = {
  v1: [
    ...CARACTERISTIQUES_COMMUNES,
    'delaiAvantImpactCritique',
    'donneesCaracterePersonnel',
    'donneesSensiblesSpecifiques',
    'fonctionnalites',
    'fonctionnalitesSpecifiques',
    'localisationDonnees',
    'nombreOrganisationsUtilisatrices',
    'provenanceService',
  ],
  v2: [
    ...CARACTERISTIQUES_COMMUNES,
    'activitesExternalisees',
    'audienceCible',
    'categoriesDonneesTraitees',
    'categoriesDonneesTraiteesSupplementaires',
    'dureeDysfonctionnementAcceptable',
    'localisationDonneesTraitees',
    'ouvertureSysteme',
    'specificitesProjet',
    'typeHebergement',
    'volumetrieDonneesTraitees',
  ],
};

const estRenseignee = (valeur: unknown) =>
  valeur !== undefined && valeur !== null;

const sansOrdreNiDoublon = (valeur: unknown) =>
  Array.isArray(valeur) ? [...new Set(valeur)].sort() : valeur;

const sontDifferentes = (avant: unknown, apres: unknown) =>
  JSON.stringify(sansOrdreNiDoublon(avant)) !==
  JSON.stringify(sansOrdreNiDoublon(apres));

const versionDe = ({ versionService }: DonneesDeLaDescription) =>
  versionService ?? VersionService.v1;

const caracteristiquesModifiees = (
  avant: DonneesDeLaDescription,
  apres: DonneesDeLaDescription
) => {
  const version = versionDe(apres);
  if (versionDe(avant) !== version) return [];

  // Le journal s'est enrichi au fil du temps : une caractéristique absente
  // d'un des deux états est inconnue, pas modifiée.
  return CARACTERISTIQUES[version].filter(
    (caracteristique) =>
      estRenseignee(avant[caracteristique]) &&
      estRenseignee(apres[caracteristique]) &&
      sontDifferentes(avant[caracteristique], apres[caracteristique])
  );
};

export const activitesDeLaDescription = (
  evenements: EvenementJournal[],
  nomsParIdHache: Map<string, string>
): ActiviteDeDescription[] => {
  const chronologiques = parDateAsc(evenements);

  return chronologiques.slice(1).flatMap((evenement, index) => {
    const caracteristiques = caracteristiquesModifiees(
      chronologiques[index].donnees,
      evenement.donnees
    );
    if (caracteristiques.length === 0) return [];

    return {
      categorie: 'description',
      date: evenement.date.toISOString(),
      auteur: auteurDe(evenement, nomsParIdHache),
      caracteristiques,
    };
  });
};
