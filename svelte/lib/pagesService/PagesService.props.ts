import type {
  PagesServiceProps,
  ServicePourPagesService,
} from './pagesService.d';
import type { DescriptionServiceV2API } from '../decrireV2/decrireV2.d';
import type { ContactsUtiles } from './pages/contactsUtiles/contactsUtiles.types';
import type { IndicesCyber } from './pages/indiceCyber/indiceCyber.types';
import type { DossiersHomologation } from './pages/homologuer/homologuer.types';
import type { PageServiceGeree } from './pagesServiceGerees';
import type { RisquesV1 } from '../risquesV2/risquesV2.d';

export const propsPourPage = (
  page: PageServiceGeree,
  props: PagesServiceProps,
  service: ServicePourPagesService | undefined,
  descriptionService: DescriptionServiceV2API | undefined,
  risquesV1: RisquesV1 | undefined,
  contactsUtiles: ContactsUtiles | undefined,
  indicesCyber: IndicesCyber | undefined,
  dossiers: DossiersHomologation | undefined
) => {
  switch (page) {
    case 'mesures':
      return {
        estLectureSeule: props.estLectureSeule.mesures,
        categories: props.referentiel.mesures.categories,
        statuts: props.referentiel.mesures.statuts,
        priorites: props.referentiel.mesures.priorites,
        retoursUtilisateur: props.referentiel.mesures.retoursUtilisateur,
        nonce: props.nonce,
        versionService: service?.version,
        afficheExplicationRisquesV2:
          props.preferencesUtilisateur.afficheExplicationRisquesV2,
      };
    case 'descriptionService':
      return {
        lectureSeule: props.estLectureSeule.descriptionService,
        descriptionService,
        doitFinaliserDescription:
          props.suggestionsService.finalisationDescriptionServiceImporte,
      };
    case 'risques':
      return {
        estLectureSeule: props.estLectureSeule.risques,
        categoriesRisque: props.referentiel.risques.categories,
        niveauxGravite: props.referentiel.risques.gravites,
        niveauxVraisemblance: props.referentiel.risques.vraisemblances,
        referentielRisques: props.referentiel.risques.descriptions,
        matriceNiveauxRisque: props.referentiel.risques.matrice,
        vecteursRisque: props.referentiel.risques.vecteurs,
        categoriesObjectifsVises:
          props.referentiel.risques.categoriesObjectifsVises,
        niveauxRisque: props.referentiel.risques.niveaux,
        risquesV1,
        statuts: props.referentiel.mesures.statuts,
        versionService: service?.version,
      };
    case 'rolesResponsabilites':
      return {
        contactsUtiles,
      };
    case 'indiceCyber':
      return {
        indiceCyber: indicesCyber?.indiceCyberAnssi,
        indiceCyberPersonnalise: indicesCyber?.indiceCyberPersonnalise,
        noteMax: props.referentiel.indiceCyber.noteMax,
        referentielsMesureConcernes: indicesCyber?.referentielsMesureConcernes,
        nombreMesuresSpecifiques: indicesCyber?.nombreMesuresSpecifiques,
        nombreMesuresNonFait: indicesCyber?.nombreMesuresNonFait,
        categories: props.referentiel.mesures.categories,
        tranches: indicesCyber?.tranches.indiceCyber,
        tranchesPersonnalisees: indicesCyber?.tranches.indiceCyberPersonnalise,
        versionService: service?.version,
      };
    case 'evolution':
      return {
        categories: props.referentiel.mesures.categories,
        indicesCyber,
        referentielsActivite: {
          statuts: props.referentiel.mesures.statuts,
          priorites: props.referentiel.mesures.priorites,
          gravites: props.referentiel.risques.gravites,
          vraisemblances: props.referentiel.risques.vraisemblances,
        },
        noteMax: props.referentiel.indiceCyber.noteMax,
      };
    case 'dossiers':
      return {
        dossiers,
        estLectureSeule: props.estLectureSeule.dossiers,
        statutsHomologation: props.referentiel.dossiers.statutsHomologation,
        indiceCyber: indicesCyber?.indiceCyberAnssi.total,
        indiceCyberPersonnalise: indicesCyber?.indiceCyberPersonnalise.total,
        documentsDisponibles: service?.documentsDisponibles,
        niveauSecurite: descriptionService?.niveauSecurite,
        versionService: service?.version,
      };
    case 'homologation':
      return {
        dossier: dossiers?.dossierCourant,
        etapesParcours: props.referentiel.dossiers.etapesParcoursHomologation,
        statutsAvisDossierHomologation:
          props.referentiel.dossiers.statutsAvisDossierHomologation,
        echeancesRenouvellement:
          props.referentiel.dossiers.echeancesRenouvellement,
        peutHomologuer: props.peutHomologuer,
        niveauSecurite: descriptionService?.niveauSecurite,
        estLectureSeule: props.estLectureSeule.homologation,
        versionService: service?.version,
      };
    default:
      return {};
  }
};
