/* eslint-disable max-classes-per-file */
import { UUID } from './typesBasiques.js';
import { type Droits } from './modeles/autorisations/gestionDroits.js';

class EchecAutorisation extends Error {}
class EchecEnvoiMessage extends Error {}
class ErreurApiBrevo extends Error {}
class ErreurApiTwenty extends Error {
  constructor(corpsRequete: unknown, messages: string[], cause: Error) {
    super(
      `Twenty a refusé la requête (400) : ${messages?.join(' / ')}\nCorps envoyé : ${corpsRequete}`,
      { cause }
    );
  }
}
class ErreurDroitsIncoherents extends Error {}
class ErreurDroitsInsuffisantsPourModelesDeMesureSpecifique extends Error {
  constructor(idUtilisateur: UUID, idServices: UUID[], droitsRequis: Droits) {
    const u = idUtilisateur;
    const s = idServices?.join(',');
    const d = JSON.stringify(droitsRequis);
    super(
      `L'utilisateur ${u} n'a pas les droits suffisants sur ${s}. Droits requis pour modifier un modèle : ${d}`
    );
  }
}
class ErreurDroitsInsuffisantsPourModifierLesTags extends Error {}
class ErreurChainageMiddleware extends Error {}
class ErreurBusEvenements extends Error {
  constructor(typeEvenement: string, erreurDeAbonne: Error) {
    const details = { cause: erreurDeAbonne };
    super(`Erreur dans un abonné à [${typeEvenement}]`, details);
  }
}
class ErreurHashDeSelInvalide extends Error {}
class ErreurSelManquant extends Error {}
class ErreurJWTInvalide extends Error {}
class ErreurJWTManquant extends Error {}
class ErreurValeurSelIncoherente extends Error {}
class ErreurVersionSelInvalide extends Error {}
class ErreurTechniqueProConnect extends Error {}

class ErreurModele extends Error {}
class ErreurAutorisationExisteDeja extends ErreurModele {}
class ErreurAutorisationInexistante extends ErreurModele {}
class ErreurAvisInvalide extends ErreurModele {}
class ErreurCategorieInconnue extends ErreurModele {}
class ErreurGroupeServicesDejaExistant extends ErreurModele {}
class ErreurGroupeServicesInexistant extends ErreurModele {}
class ErreurGroupeEntitesDejaExistant extends ErreurModele {}
class ErreurGroupeEntitesInexistant extends ErreurModele {}
class ErreurCleApiInexistante extends ErreurModele {}
class ErreurLibelleGroupeServicesInvalide extends ErreurModele {}
class ErreurLibelleGroupeEntitesInvalide extends ErreurModele {}
class ErreurDateHomologationInvalide extends ErreurModele {}
class ErreurDecisionInvalide extends ErreurModele {}
class ErreurDonneesObligatoiresManquantes extends ErreurModele {}
class ErreurDonneesNiveauSecuriteInsuffisant extends ErreurModele {}
class ErreurDonneesReferentielIncorrectes extends Error {}
class ErreurDossierCourantInexistant extends ErreurModele {}
class ErreurDossierDejaFinalise extends ErreurModele {}
class ErreurDossierEtapeInconnue extends ErreurModele {
  constructor(readonly etapeInconnue: string) {
    super(`L'étape ${etapeInconnue} n'est pas une propriété du dossier.`);
  }
}
class ErreurDossierNonFinalisable extends ErreurModele {
  constructor(
    message: string,
    readonly etapesIncompletes: string | string[]
  ) {
    super(message);
  }
}
class ErreurDossierNonFinalise extends ErreurModele {}
class ErreurDossiersInvalides extends ErreurModele {}
class ErreurDureeValiditeInvalide extends ErreurModele {}
class ErreurEmailManquant extends ErreurModele {}
class ErreurServiceInexistant extends ErreurModele {}
class ErreurLocalisationDonneesInvalide extends ErreurModele {}
class ErreurMesureInconnue extends ErreurModele {}
class ErreurModeleDeMesureSpecifiqueIntrouvable extends ErreurModele {
  constructor(identifiantInconnu: string) {
    super(
      `Le modèle de mesure spécifique '${identifiantInconnu}' est introuvable.`
    );
  }
}
class ErreurModeleDeMesureSpecifiqueDejaAssociee extends ErreurModele {
  constructor(idModele: UUID, idMesureDejaAssociee: UUID) {
    super(
      `Le modèle de mesure spécifique ${idModele} est déjà associé à la mesure ${idMesureDejaAssociee}`
    );
  }
}
class ErreurDetachementModeleMesureSpecifiqueImpossible extends ErreurModele {}
class ErreurNiveauGraviteInconnu extends ErreurModele {}
class ErreurNiveauVraisemblanceInconnu extends ErreurModele {}
class ErreurNomServiceDejaExistant extends ErreurModele {}
class ErreurRisqueInconnu extends ErreurModele {}
class ErreurStatutDeploiementInvalide extends ErreurModele {}
class ErreurPrioriteMesureInvalide extends ErreurModele {}
class ErreurEcheanceMesureInvalide extends ErreurModele {}
class ErreurStatutMesureInvalide extends ErreurModele {}
class ErreurStatutMesureManquant extends ErreurModele {}
class ErreurSuppressionImpossible extends Error {}
class ErreurUtilisateurInexistant extends ErreurModele {}
class ErreurTypeInconnu extends ErreurModele {}
class ErreurIdentifiantNouveauteInconnu extends ErreurModele {}
class ErreurIdentifiantTacheInconnu extends ErreurModele {}
class ErreurIdentifiantNotificationTransactionnelleInconnu extends ErreurModele {}
class ErreurIntituleRisqueManquant extends ErreurModele {}
class ErreurCategoriesRisqueManquantes extends ErreurModele {}
class ErreurCategorieRisqueInconnue extends ErreurModele {}
class ErreurNombreLimiteModelesMesureSpecifiqueAtteint extends ErreurModele {}

class ErreurUtilisateurExistant extends ErreurModele {
  constructor(
    message: string,
    readonly idUtilisateur: UUID
  ) {
    super(message);
  }
}

class ErreurTeleversementInexistant extends ErreurModele {}
class ErreurTeleversementInvalide extends ErreurModele {}

class ErreurBrouillonInexistant extends ErreurModele {}
class ErreurBrouillonIncompletPourNiveauSecurite extends ErreurModele {
  constructor(proprietesManquantes: string[]) {
    super(
      `Le niveau de sécurité ne peut pas être évalué sans les propriétés : ${proprietesManquantes.join(', ')}`
    );
  }
}

class ErreurMoteurDeReglesV2 extends ErreurModele {}
class ErreurVersionServiceIncompatible extends ErreurModele {}
class ErreurSimulationInexistante extends ErreurModele {}

class ErreurUtilisateurNonAdministre extends ErreurModele {}
class ErreurServiceNonAdministre extends ErreurModele {}
class ErreurEntiteNonAdministre extends ErreurModele {}
/* eslint-enable max-classes-per-file */

export {
  EchecAutorisation,
  EchecEnvoiMessage,
  ErreurApiBrevo,
  ErreurApiTwenty,
  ErreurAutorisationExisteDeja,
  ErreurAutorisationInexistante,
  ErreurAvisInvalide,
  ErreurBrouillonIncompletPourNiveauSecurite,
  ErreurBrouillonInexistant,
  ErreurBusEvenements,
  ErreurCategoriesRisqueManquantes,
  ErreurCategorieRisqueInconnue,
  ErreurCategorieInconnue,
  ErreurCleApiInexistante,
  ErreurChainageMiddleware,
  ErreurDateHomologationInvalide,
  ErreurDecisionInvalide,
  ErreurDetachementModeleMesureSpecifiqueImpossible,
  ErreurDonneesObligatoiresManquantes,
  ErreurDonneesReferentielIncorrectes,
  ErreurDossierCourantInexistant,
  ErreurDossierDejaFinalise,
  ErreurDossierEtapeInconnue,
  ErreurDossierNonFinalisable,
  ErreurDossierNonFinalise,
  ErreurDossiersInvalides,
  ErreurDroitsIncoherents,
  ErreurDroitsInsuffisantsPourModelesDeMesureSpecifique,
  ErreurDroitsInsuffisantsPourModifierLesTags,
  ErreurDureeValiditeInvalide,
  ErreurEcheanceMesureInvalide,
  ErreurEntiteNonAdministre,
  ErreurEmailManquant,
  ErreurGroupeEntitesDejaExistant,
  ErreurGroupeEntitesInexistant,
  ErreurGroupeServicesDejaExistant,
  ErreurGroupeServicesInexistant,
  ErreurHashDeSelInvalide,
  ErreurIdentifiantNotificationTransactionnelleInconnu,
  ErreurIdentifiantNouveauteInconnu,
  ErreurIntituleRisqueManquant,
  ErreurJWTInvalide,
  ErreurJWTManquant,
  ErreurLibelleGroupeEntitesInvalide,
  ErreurLibelleGroupeServicesInvalide,
  ErreurLocalisationDonneesInvalide,
  ErreurMesureInconnue,
  ErreurModeleDeMesureSpecifiqueDejaAssociee,
  ErreurModeleDeMesureSpecifiqueIntrouvable,
  ErreurModele,
  ErreurMoteurDeReglesV2,
  ErreurNiveauGraviteInconnu,
  ErreurNiveauVraisemblanceInconnu,
  ErreurNombreLimiteModelesMesureSpecifiqueAtteint,
  ErreurNomServiceDejaExistant,
  ErreurRisqueInconnu,
  ErreurSelManquant,
  ErreurServiceInexistant,
  ErreurSimulationInexistante,
  ErreurStatutDeploiementInvalide,
  ErreurStatutMesureInvalide,
  ErreurStatutMesureManquant,
  ErreurPrioriteMesureInvalide,
  ErreurSuppressionImpossible,
  ErreurTeleversementInexistant,
  ErreurTeleversementInvalide,
  ErreurTypeInconnu,
  ErreurUtilisateurExistant,
  ErreurUtilisateurInexistant,
  ErreurUtilisateurNonAdministre,
  ErreurValeurSelIncoherente,
  ErreurVersionSelInvalide,
  ErreurVersionServiceIncompatible,
  ErreurServiceNonAdministre,
  ErreurDonneesNiveauSecuriteInsuffisant,
  ErreurIdentifiantTacheInconnu,
  ErreurTechniqueProConnect,
};
