import { IdMesureV1 } from '../../donneesConversionReferentielMesures.js';
import { IdMesureV2 } from '../../donneesReferentielMesuresV2.js';
import { UUID } from '../typesBasiques.js';
import { VersionService } from './versionService.js';
import { DonneesContributeur } from './contributeur.js';
import { DonneesDescriptionService } from './descriptionService.types.js';
import DescriptionService from './descriptionService.js';
import {
  DescriptionServiceV2,
  DonneesDescriptionServiceV2,
} from './descriptionServiceV2.js';
import { DonneesDossier } from './dossier.js';
import { DonneesMesureGenerale } from './mesureGenerale.type.js';
import { DonneesMesureSpecifique } from './mesureSpecifique.js';
import { ModelesDisponiblesMesureSpecifique } from './mesuresSpecifiques.js';
import { MesuresPersonnalisees } from './mesures.js';
import { DonneesRisqueGeneral } from './risqueGeneral.js';
import { DonneesRisqueSpecifique } from './risqueSpecifique.js';
import { DonneesRolesResponsabilites } from './rolesResponsabilites.js';
import { DonneesSuggestionAction } from './suggestionAction.js';
import { DonneesRisquesV2 } from '../moteurRisques/v2/risquesV2.types.js';
import { DonneesRisqueSpecifiqueV2 } from '../moteurRisques/v2/risqueSpecifiqueV2.js';
import { DonneesTagsMesure } from './tagsMesure.js';

export type IdMesure = IdMesureV1 | IdMesureV2;

export type DonneesService = {
  id: UUID;
  versionService: VersionService;
  contributeurs: DonneesContributeur[];
  descriptionService:
    Partial<DonneesDescriptionService> | DonneesDescriptionServiceV2;
  dossiers: DonneesDossier[];
  mesuresGenerales: Array<Partial<DonneesMesureGenerale<IdMesure>>>;
  mesuresSpecifiques: DonneesMesureSpecifique[];
  risquesGeneraux: DonneesRisqueGeneral[];
  risquesSpecifiques: DonneesRisqueSpecifique[];
  rolesResponsabilites: Partial<DonneesRolesResponsabilites>;
  suggestionsActions: DonneesSuggestionAction[];
  prochainIdNumeriqueDeRisqueSpecifique: number;
  prochainIdNumeriqueDeRisqueSpecifiqueV2: number;
  modelesDisponiblesDeMesureSpecifique: ModelesDisponiblesMesureSpecifique;
  aUneSimulationMigrationReferentiel: boolean;
  tagsMesures: DonneesTagsMesure[];
  risquesV2: {
    risquesGeneraux?: DonneesRisquesV2;
    risquesSpecifiques?: DonneesRisqueSpecifiqueV2[];
  };
};

export type DonneesConstructionService = Partial<DonneesService> &
  Pick<DonneesService, 'versionService'>;

export type NomInformationsService =
  'descriptionService' | 'mesures' | 'risques' | 'rolesResponsabilites';

export type VersionPdfRisques = 'v1' | 'v2';

export interface MoteurDeRegles {
  mesures(
    descriptionService: DescriptionService | DescriptionServiceV2
  ): MesuresPersonnalisees;
}
