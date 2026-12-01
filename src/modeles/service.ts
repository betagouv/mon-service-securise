import MoteurRegles from '../moteurRegles/v1/moteurRegles.js';
import { creeReferentielVide } from '../referentiel.js';
import DescriptionService from './descriptionService.js';
import Dossiers from './dossiers.js';
import Mesures from './mesures.js';
import ObjetPersistanceService from './objetsPersistance/objetPersistanceService.js';
import Risques from './risques.js';
import RolesResponsabilites from './rolesResponsabilites.js';
import ObjetPDFAnnexeDescription, {
  ServiceV1,
} from './objetsPDF/objetPDFAnnexeDescription.js';
import ObjetPDFAnnexeMesures from './objetsPDF/objetPDFAnnexeMesures.js';
import ObjetPDFAnnexeRisques from './objetsPDF/objetPDFAnnexeRisques.js';
import { Autorisation } from './autorisations/autorisation.js';
import SuggestionAction from './suggestionAction.js';
import { dateEnIso } from '../utilitaires/date.js';
import { Contributeur } from './contributeur.js';
import {
  DescriptionServiceV2,
  DonneesDescriptionServiceV2,
} from './descriptionServiceV2.js';
import Entite from './entite.js';
import { VersionService } from './versionService.js';
import { MoteurReglesV2 } from '../moteurRegles/v2/moteurReglesV2.js';
import { creeReferentielV2 } from '../referentielV2.js';
import {
  ObjetPDFAnnexeDescriptionV2,
  ServiceV2,
} from './objetsPDF/objetPDFAnnexeDescriptionV2.js';
import {
  ActionRecommandee,
  ToutesActionsRecommandees,
} from './actionsRecommandees.js';
import MesuresGenerales from './mesuresGenerales.js';
import { MoteurRisquesV2 } from '../moteurRisques/v2/moteurRisques.js';
import { RisquesV2 } from '../moteurRisques/v2/risquesV2.js';
import {
  DonneesRisqueSpecifiqueV2,
  RisqueSpecifiqueV2,
} from '../moteurRisques/v2/risqueSpecifiqueV2.js';
import { ObjetPDFAnnexeRisquesV2 } from './objetsPDF/objetPDFAnnexeRisquesV2.js';
import {
  Referentiel,
  ReferentielV2,
  TousReferentiels,
} from '../referentiel.interface.js';
import { DonneesDescriptionService } from './descriptionService.types.js';
import { UUID } from '../typesBasiques.js';
import { DonneesMesureGenerale } from './mesureGenerale.type.js';
import MesureGenerale from './mesureGenerale.js';
import MesureSpecifique from './mesureSpecifique.js';
import RisqueSpecifique from './risqueSpecifique.js';
import Utilisateur from './utilisateur.js';
import {
  DonneesConstructionService,
  DonneesService,
  IdMesure,
  MoteurDeRegles,
  NomInformationsService,
  VersionPdfRisques,
} from './service.types.js';

const estV2 = (donnees: Partial<DonneesService>) =>
  donnees.versionService === VersionService.v2;

const fabriqueReferentiel = (
  donnees: Partial<DonneesService>
): TousReferentiels =>
  estV2(donnees) ? creeReferentielV2() : creeReferentielVide();

const fabriqueMoteurDeRegles = (
  donnees: Partial<DonneesService>,
  referentiel: TousReferentiels
): MoteurDeRegles => {
  if (estV2(donnees)) {
    const referentielV2 = referentiel as ReferentielV2;
    return new MoteurReglesV2(referentielV2, referentielV2.reglesMoteurV2());
  }
  return new MoteurRegles(referentiel as Referentiel);
};

class Service {
  static NIVEAU_SECURITE_BON = 'bon';
  static NIVEAU_SECURITE_SATISFAISANT = 'satisfaisant';
  static NIVEAU_SECURITE_A_RENFORCER = 'aRenforcer';
  static NIVEAU_SECURITE_INSUFFISANT = 'insuffisant';
  static ACTIONS_RECOMMANDEES = ToutesActionsRecommandees;

  readonly id: UUID;
  versionService: VersionService;
  prochainIdNumeriqueDeRisqueSpecifique: number;
  prochainIdNumeriqueDeRisqueSpecifiqueV2: number;
  readonly contributeurs: Contributeur[];
  descriptionService: DescriptionService | DescriptionServiceV2;
  readonly dossiers: Dossiers;
  readonly mesures: Mesures;
  readonly rolesResponsabilites: RolesResponsabilites;
  readonly risques: Risques;
  readonly suggestionsActions: SuggestionAction[];
  readonly aUneSimulationMigrationReferentiel: boolean;
  referentiel: TousReferentiels;
  readonly risquesV2?: RisquesV2;

  constructor(
    donnees: DonneesConstructionService,
    referentiel: TousReferentiels = fabriqueReferentiel(donnees),
    moteurRegles: MoteurDeRegles = fabriqueMoteurDeRegles(donnees, referentiel)
  ) {
    const {
      id = '' as UUID,
      versionService,
      contributeurs = [],
      descriptionService = {},
      dossiers = [],
      mesuresGenerales = [],
      mesuresSpecifiques = [],
      risquesGeneraux = [],
      risquesSpecifiques = [],
      rolesResponsabilites = {},
      suggestionsActions = [],
      prochainIdNumeriqueDeRisqueSpecifique = 1,
      prochainIdNumeriqueDeRisqueSpecifiqueV2 = 1,
      modelesDisponiblesDeMesureSpecifique = {},
      aUneSimulationMigrationReferentiel = false,
      risquesV2 = {},
    } = donnees;

    this.id = id;
    this.versionService = versionService;
    this.prochainIdNumeriqueDeRisqueSpecifique =
      prochainIdNumeriqueDeRisqueSpecifique;
    this.prochainIdNumeriqueDeRisqueSpecifiqueV2 =
      prochainIdNumeriqueDeRisqueSpecifiqueV2;
    this.contributeurs = contributeurs.map((c) => new Contributeur(c));
    this.descriptionService = estV2(donnees)
      ? new DescriptionServiceV2(
          descriptionService as DonneesDescriptionServiceV2,
          referentiel as ReferentielV2
        )
      : new DescriptionService(
          descriptionService as Partial<DonneesDescriptionService>,
          referentiel as Referentiel
        );
    this.dossiers = new Dossiers({ dossiers }, referentiel);

    const mesuresPersonnalisees = moteurRegles.mesures(this.descriptionService);
    const mesuresGeneralesAvecIndispensabilite = mesuresGenerales.map(
      (mesure) => ({
        ...mesure,
        rendueIndispensable:
          !!mesure.id && !!mesuresPersonnalisees[mesure.id]?.indispensable,
      })
    );
    this.mesures = new Mesures(
      {
        mesuresGenerales: mesuresGeneralesAvecIndispensabilite,
        mesuresSpecifiques,
      },
      referentiel,
      mesuresPersonnalisees,
      modelesDisponiblesDeMesureSpecifique
    );

    this.rolesResponsabilites = new RolesResponsabilites(
      rolesResponsabilites,
      referentiel
    );
    this.risques = new Risques(
      { risquesGeneraux, risquesSpecifiques },
      referentiel as Referentiel
    );
    this.suggestionsActions = suggestionsActions.map(
      (s) => new SuggestionAction(s, referentiel)
    );
    this.aUneSimulationMigrationReferentiel =
      aUneSimulationMigrationReferentiel;

    this.referentiel = referentiel;

    if (this.descriptionService instanceof DescriptionServiceV2) {
      const moteurRisques = new MoteurRisquesV2(
        this.descriptionService,
        this.mesures.personnaliseesAvecStatutSeul(),
        risquesV2.risquesGeneraux || {}
      );
      this.risquesV2 = new RisquesV2({
        risques: moteurRisques.risques(),
        risquesBruts: moteurRisques.risquesBruts(),
        risquesCibles: moteurRisques.risquesCibles(),
        risquesSpecifiques:
          risquesV2.risquesSpecifiques?.map((r) => new RisqueSpecifiqueV2(r)) ||
          [],
      });
    }
  }

  version() {
    return this.versionService;
  }

  autoriteHomologation() {
    return this.rolesResponsabilites.autoriteHomologation;
  }

  indiceCyber() {
    return this.mesures.indiceCyber();
  }

  indiceCyberPersonnalise() {
    return this.mesures.indiceCyberPersonnalise();
  }

  referentielsDesMesuresGenerales() {
    const { mesuresGenerales } =
      this.mesures.enrichiesAvecDonneesPersonnalisees();
    const referentiels = Object.values(mesuresGenerales).map(
      (mesure) => mesure.referentiel
    );
    return this.referentiel.formatteListeDeReferentiels(referentiels);
  }

  completudeMesures() {
    const completude = this.mesures.completude();
    const { nombreTotalMesures, nombreMesuresCompletes } = completude;

    const { mesuresGenerales } =
      this.mesures.enrichiesAvecDonneesPersonnalisees();

    const detailMesures = Object.entries(mesuresGenerales)
      .filter(([, mesure]) => !!mesure.statut)
      .map(([id, { statut, priorite, echeance, responsables }]) => ({
        idMesure: id,
        statut,
        ...(priorite && { priorite }),
        ...(echeance && { echeance: dateEnIso(echeance) }),
        nbResponsables: responsables?.length ?? 0,
      }));

    return {
      nombreTotalMesures,
      nombreMesuresCompletes,
      detailMesures,
      indiceCyber: this.indiceCyber(),
    };
  }

  tauxCompletudeMesures() {
    return this.mesures.tauxCompletudeMesures();
  }

  contributeurParId(idUtilisateur: UUID) {
    return this.contributeurs.find((c) => c.idUtilisateur === idUtilisateur);
  }

  delegueProtectionDonnees() {
    return this.rolesResponsabilites.delegueProtectionDonnees;
  }

  descriptionLocalisationDonnees() {
    return this.descriptionService.descriptionLocalisationDonnees();
  }

  descriptionTypeService() {
    return this.descriptionService.descriptionTypeService();
  }

  descriptionStatutDeploiement() {
    return this.descriptionService.descriptionStatutDeploiement();
  }

  documentsDisponibles(autorisation: Autorisation) {
    const droitAuxAnnexes = autorisation.aLesPermissions(
      Autorisation.DROITS_ANNEXES_PDF
    );
    const droitALaSyntheseSecurite = autorisation.aLesPermissions(
      Autorisation.DROIT_SYNTHESE_SECURITE_PDF
    );
    const droitAuDossierDecision = autorisation.aLesPermissions(
      Autorisation.DROITS_DOSSIER_DECISION_PDF
    );
    const dossierCourant = this.dossierCourant();
    const dossierDecisionDisponible =
      dossierCourant &&
      this.referentiel.etapeSuffisantePourDossierDecision(
        dossierCourant.etapeCourante()
      ) &&
      droitAuDossierDecision;
    const supportHomologationDisponible =
      dossierDecisionDisponible && this.version() === VersionService.v2;

    return [
      ...(droitAuxAnnexes ? ['annexes'] : []),
      ...(droitALaSyntheseSecurite ? ['syntheseSecurite'] : []),
      ...(dossierDecisionDisponible ? ['dossierDecision'] : []),
      ...(supportHomologationDisponible ? ['supportHomologation'] : []),
    ];
  }

  migreVersV2(
    descriptionServiceV2: DescriptionServiceV2,
    donneesMesuresGenerales: Array<Partial<DonneesMesureGenerale<IdMesure>>>,
    referentiel: ReferentielV2
  ) {
    this.referentiel = referentiel;
    DescriptionServiceV2.valideDonneesCreation(
      descriptionServiceV2.donneesSerialisees()
    );
    this.versionService = VersionService.v2;
    this.descriptionService = descriptionServiceV2;
    this.mesures.mesuresGenerales = new MesuresGenerales(
      { mesuresGenerales: donneesMesuresGenerales },
      referentiel
    );
  }

  donneesAPersister() {
    return new ObjetPersistanceService({
      id: this.id,
      descriptionService: this.descriptionService.donneesSerialisees(),
      dossiers: this.dossiers.donneesSerialisees(),
      mesuresGenerales: this.mesuresGenerales().donneesSerialisees(),
      mesuresSpecifiques: this.mesuresSpecifiques().donneesSerialisees(),
      risquesGeneraux: this.risquesGeneraux().donneesSerialisees(),
      risquesSpecifiques: this.risquesSpecifiques().donneesSerialisees(),
      rolesResponsabilites: this.rolesResponsabilites.donneesSerialisees(),
      prochainIdNumeriqueDeRisqueSpecifique:
        this.prochainIdNumeriqueDeRisqueSpecifique,
      prochainIdNumeriqueDeRisqueSpecifiqueV2:
        this.prochainIdNumeriqueDeRisqueSpecifiqueV2,
      versionService: this.versionService,
      ...(this.version() === VersionService.v2 &&
        this.risquesV2 && {
          risquesV2: this.risquesV2.donneesSerialisees(),
        }),
    });
  }

  dossierCourant() {
    return this.dossiers.dossierCourant();
  }

  expertCybersecurite() {
    return this.rolesResponsabilites.expertCybersecurite;
  }

  finaliseDossierCourant() {
    this.dossiers.finaliseDossierCourant(
      this.indiceCyber().total,
      this.indiceCyberPersonnalise().total
    );
  }

  fonctionAutoriteHomologation() {
    return this.rolesResponsabilites.fonctionAutoriteHomologation;
  }

  hebergeur() {
    return this.rolesResponsabilites.descriptionHebergeur();
  }

  localisationDonnees() {
    return this.descriptionService.identifiantLocalisationDonnees();
  }

  mesuresParStatutEtCategorie() {
    return this.mesures.parStatutEtCategorie();
  }

  mesuresGenerales() {
    return this.mesures.mesuresGenerales;
  }

  mesuresSpecifiques() {
    return this.mesures.mesuresSpecifiques;
  }

  associeMesureSpecifiqueAuModele(idModele: UUID, idNouvelleMesure: UUID) {
    this.mesures.mesuresSpecifiques.associeAuModele(idModele, idNouvelleMesure);
  }

  detacheMesureSpecfiqueDuModele(idModele: UUID) {
    this.mesures.mesuresSpecifiques.detacheMesureDuModele(idModele);
  }

  supprimeMesureSpecifiqueAssocieeAuModele(idModele: UUID) {
    this.mesures.mesuresSpecifiques.supprimeMesureAssocieeAuModele(idModele);
  }

  private filtreResponsablesContributeurs(responsables: UUID[]) {
    const idContributeurs = this.contributeurs.map((c) => c.idUtilisateur);
    return responsables.filter((r) => idContributeurs.includes(r));
  }

  metsAJourMesureGenerale(mesure: MesureGenerale<IdMesure>) {
    // eslint-disable-next-line no-param-reassign
    mesure.responsables = this.filtreResponsablesContributeurs(
      mesure.responsables
    );
    this.mesures.mesuresGenerales.metsAJourMesure(mesure);
  }

  supprimeResponsableMesures(idUtilisateur: UUID) {
    this.mesures.supprimeResponsable(idUtilisateur);
  }

  nombreDossiers() {
    return this.dossiers.nombre();
  }

  nombreMesuresSpecifiques() {
    return this.mesures.nombreMesuresSpecifiques();
  }

  nombreTotalMesuresGenerales() {
    return this.mesures.nombreTotalMesuresGenerales();
  }

  nombreTotalMesuresNonFait() {
    return this.mesures.nombreTotalNonFait();
  }

  nombreTotalMesuresARemplirToutesCategories() {
    return this.statistiquesMesuresGenerales().toutesCategories.sansStatut;
  }

  nomService() {
    return this.descriptionService.nomService;
  }

  piloteProjet() {
    return this.rolesResponsabilites.piloteProjet;
  }

  presentation() {
    return this.descriptionService.presentation;
  }

  risquesGeneraux() {
    return this.risques.risquesGeneraux;
  }

  risquesPrincipaux() {
    return this.risques.principaux();
  }

  risquesSpecifiques() {
    return this.risques.risquesSpecifiques;
  }

  siretDeOrganisation() {
    return this.descriptionService.organisationResponsable.siret;
  }

  statistiquesMesuresGeneralesEtSpecifiques(
    exclueMesuresNonPrisesEnCompte: boolean
  ) {
    return this.mesures.statistiquesMesuresGeneralesEtSpecifiques(
      exclueMesuresNonPrisesEnCompte
    );
  }

  statistiquesMesuresGenerales() {
    return this.mesures.statistiquesMesuresGenerales();
  }

  statistiquesMesuresIndispensables() {
    return this.statistiquesMesuresGenerales().indispensables();
  }

  statistiquesMesuresRecommandees() {
    return this.statistiquesMesuresGenerales().recommandees();
  }

  statutSaisie(nomInformationsService: NomInformationsService) {
    return this[nomInformationsService].statutSaisie();
  }

  structureDeveloppement() {
    return this.rolesResponsabilites.descriptionStructureDeveloppement();
  }

  supprimeDossierCourant() {
    this.dossiers.supprimeDossierCourant();
  }

  donneesADupliquer(nomService: string, siret: string) {
    const donnees = this.donneesAPersister().sauf('dossiers', 'id');
    donnees.descriptionService.nomService = nomService;
    donnees.descriptionService.organisationResponsable.siret = siret;
    return donnees;
  }

  vueAnnexePDFDescription() {
    return this.version() === VersionService.v1
      ? new ObjetPDFAnnexeDescription(
          this as unknown as ServiceV1,
          this.referentiel as Referentiel
        )
      : new ObjetPDFAnnexeDescriptionV2(this as unknown as ServiceV2);
  }

  vueAnnexePDFMesures() {
    return new ObjetPDFAnnexeMesures(this, this.referentiel as Referentiel);
  }

  vueAnnexePDFRisques(versionPdfRisque: VersionPdfRisques) {
    return versionPdfRisque === 'v1'
      ? new ObjetPDFAnnexeRisques(this, this.referentiel as Referentiel)
      : new ObjetPDFAnnexeRisquesV2(this);
  }

  actionRecommandee(): ActionRecommandee | undefined {
    if (
      this.aUneSimulationMigrationReferentiel &&
      this.version() === VersionService.v1
    )
      return Service.ACTIONS_RECOMMANDEES.CONTINUER_SIMULATION_REFERENTIEL_V2;

    if (this.version() === VersionService.v1)
      return Service.ACTIONS_RECOMMANDEES.SIMULER_REFERENTIEL_V2;

    if (this.aUneSuggestionDAction())
      return Service.ACTIONS_RECOMMANDEES.METTRE_A_JOUR;

    const indiceCyber = this.indiceCyber().total;
    if (this.dossierCourant() && indiceCyber >= 4)
      return Service.ACTIONS_RECOMMANDEES.CONTINUER_HOMOLOGATION;

    if (this.dossierCourant() && indiceCyber < 4)
      return Service.ACTIONS_RECOMMANDEES.AUGMENTER_INDICE_CYBER;

    if (
      this.dossiers.aUnDossierEnCoursDeValidite() &&
      !this.dossiers.dossierActif()?.importe
    )
      return Service.ACTIONS_RECOMMANDEES.TELECHARGER_ENCART_HOMOLOGATION;

    if (this.dossiers.dossierActif()?.statutHomologation() === 'expiree')
      return Service.ACTIONS_RECOMMANDEES.HOMOLOGUER_A_NOUVEAU;

    if (!this.dossiers.dossierActif() && this.dossiers.refuses().length > 0)
      return Service.ACTIONS_RECOMMANDEES.HOMOLOGUER_SERVICE;

    const completude = this.completudeMesures();
    const pourcentageCompletude =
      completude.nombreMesuresCompletes / completude.nombreTotalMesures || 0;
    const nbContributeurs = this.contributeurs.length;
    if (nbContributeurs === 1 && pourcentageCompletude < 0.8 && indiceCyber < 4)
      return Service.ACTIONS_RECOMMANDEES.INVITER_CONTRIBUTEUR;

    if (nbContributeurs > 1 && pourcentageCompletude < 0.8 && indiceCyber < 4)
      return Service.ACTIONS_RECOMMANDEES.AUGMENTER_INDICE_CYBER;

    if (pourcentageCompletude >= 0.8 && indiceCyber >= 4)
      return Service.ACTIONS_RECOMMANDEES.HOMOLOGUER_SERVICE;

    return undefined;
  }

  aUneSuggestionDAction() {
    return this.suggestionsActions.length > 0;
  }

  pourraitFaire(natureSuggestion: string) {
    return this.suggestionsActions.some((s) => s.nature === natureSuggestion);
  }

  routesDesSuggestionsActions() {
    return this.suggestionsActions
      .sort((s1, s2) => s1.priorite - s2.priorite)
      .map((s) => s.route());
  }

  ajouteRisqueSpecifique(risque: RisqueSpecifique) {
    // eslint-disable-next-line no-param-reassign
    risque.identifiantNumerique = `RS${this.prochainIdNumeriqueDeRisqueSpecifique}`;
    this.prochainIdNumeriqueDeRisqueSpecifique += 1;
    this.risques.risquesSpecifiques.ajouteRisque(risque);
  }

  ajouteRisqueSpecifiqueV2(risque: DonneesRisqueSpecifiqueV2) {
    // eslint-disable-next-line no-param-reassign
    risque.identifiantNumerique = `RS${this.prochainIdNumeriqueDeRisqueSpecifiqueV2}`;
    this.prochainIdNumeriqueDeRisqueSpecifiqueV2 += 1;
    this.risquesV2!.ajouteRisqueSpecifique(risque);
  }

  supprimeRisqueSpecifique(idRisque: string) {
    this.risques.risquesSpecifiques.supprimeRisque(idRisque);
  }

  metsAJourRisqueSpecifique(risque: RisqueSpecifique) {
    this.risques.risquesSpecifiques.metsAJourRisque(risque);
  }

  ajouteMesureSpecifique(mesure: MesureSpecifique) {
    this.mesures.mesuresSpecifiques.ajouteMesure(mesure);
  }

  supprimeMesureSpecifique(idMesure: UUID) {
    this.mesures.mesuresSpecifiques.supprimeMesure(idMesure);
  }

  metsAJourMesureSpecifique(mesure: MesureSpecifique) {
    // eslint-disable-next-line no-param-reassign
    mesure.responsables = this.filtreResponsablesContributeurs(
      mesure.responsables
    );
    this.mesures.mesuresSpecifiques.metsAJourMesure(mesure);
  }

  estimeNiveauDeSecurite() {
    return this.descriptionService.estimeNiveauDeSecurite();
  }

  niveauSecuriteDepasseRecommandation() {
    return this.descriptionService.niveauSecuriteDepasseRecommandation();
  }

  static creePourUnUtilisateur(utilisateur: Pick<Utilisateur, 'entite'>) {
    return new Service({
      versionService: VersionService.v1,
      descriptionService: {
        nombreOrganisationsUtilisatrices: { borneBasse: 0, borneHaute: 0 },
        organisationResponsable: utilisateur.entite,
      },
    });
  }

  static valideDonneesCreation(
    donneesDescription: DonneesDescriptionService | DonneesDescriptionServiceV2,
    versionService?: VersionService
  ) {
    if (versionService === VersionService.v2)
      DescriptionServiceV2.valideDonneesCreation(
        donneesDescription as DonneesDescriptionServiceV2
      );
    else
      DescriptionService.valideDonneesCreation(
        donneesDescription as DonneesDescriptionService
      );

    Entite.valideDonnees(donneesDescription.organisationResponsable);
  }
}

export default Service;
