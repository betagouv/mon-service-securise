import * as z from 'zod';
import {
  AudienceCible,
  CategorieDonneesTraitees,
  DureeDysfonctionnementAcceptable,
  OuvertureSysteme,
  questionsV2,
  VolumetrieDonneesTraitees,
} from '../../../donneesReferentielMesuresV2.js';
import { schemaService } from '../../http/schemas/service.schema.js';
import { saisieLibre } from '../../http/schemas/saisieLibre.schema.js';

const reglesValidationsCommunesABrouillonEtDescription = {
  nomService: schemaService.nomService(),
  statutDeploiement: z.enum(Object.keys(questionsV2.statutDeploiement)),
  presentation: saisieLibre().trim().optional(),
  typeService: z
    .array(z.enum(Object.keys(questionsV2.typeDeService)))
    .nonempty(),
  specificitesProjet: z.array(
    z.enum(Object.keys(questionsV2.specificiteProjet))
  ),
  typeHebergement: z.enum(Object.keys(questionsV2.typeHebergement)),
  activitesExternalisees: z.array(
    z.enum(Object.keys(questionsV2.activiteExternalisee))
  ),
  ouvertureSysteme: z.enum(
    Object.keys(questionsV2.ouvertureSysteme) as OuvertureSysteme[]
  ),
  audienceCible: z.enum(
    Object.keys(questionsV2.audienceCible) as AudienceCible[]
  ),
  dureeDysfonctionnementAcceptable: z.enum(
    Object.keys(
      questionsV2.dureeDysfonctionnementAcceptable
    ) as DureeDysfonctionnementAcceptable[]
  ),
  categoriesDonneesTraitees: z.array(
    z.enum(
      Object.keys(
        questionsV2.categorieDonneesTraitees
      ) as CategorieDonneesTraitees[]
    )
  ),
  categoriesDonneesTraiteesSupplementaires: z.array(
    z.string().trim().max(200).nonempty()
  ),
  volumetrieDonneesTraitees: z.enum(
    Object.keys(
      questionsV2.volumetrieDonneesTraitees
    ) as VolumetrieDonneesTraitees[]
  ),
  localisationDonneesTraitees: z.enum(
    Object.keys(questionsV2.localisationDonneesTraitees)
  ),
  niveauSecurite: z.enum(Object.keys(questionsV2.niveauSecurite)),
};

export const reglesValidationBrouillonServiceV2 = {
  ...reglesValidationsCommunesABrouillonEtDescription,
  siret: z.string().regex(/^\d{14}$/),
  pointsAcces: z.array(z.string().trim().max(200).nonempty()),
};

export const reglesValidationDescriptionServiceV2 = {
  ...reglesValidationsCommunesABrouillonEtDescription,
  organisationResponsable: z.object({
    siret: z.string().regex(/^\d{14}$/),
  }),
  pointsAcces: z.array(z.object({ description: z.string().trim().nonempty() })),
};
