import { unUUIDRandom } from '../../test/constructeurs/UUID.js';
import * as AdaptateurPersistanceMemoire from './adaptateurPersistanceMemoire.js';
import { VersionService } from '../modeles/versionService.js';
import { uneAutorisation } from '../../test/constructeurs/constructeurAutorisation.js';
import { adaptateurChiffrement } from './adaptateurChiffrement.js';
import * as adaptateurEnvironnement from './adaptateurEnvironnement.js';
import { AdaptateurEnvironnementPourChiffrement } from './adaptateurChiffrement.interface.js';
import { donneesTestsAccessibilite } from '../../test_accessibilite/donneesTestAccessibilite.js';
import { unServiceV2 } from '../../test/constructeurs/constructeurService.js';
import { unDossier } from '../../test/constructeurs/constructeurDossier.js';
import { creeReferentielV2 } from '../referentielV2.js';

export const nouvelAdaptateur = () => {
  const chiffrement = adaptateurChiffrement({
    adaptateurEnvironnement:
      adaptateurEnvironnement as AdaptateurEnvironnementPourChiffrement,
  });

  const {
    utilisateurLambda,
    entite,
    utilisateurAdmin,
    idServiceV1,
    idServiceV2,
    utilisateurFuturAdmin,
    utilisateurSuperviseur,
    idServiceAdministration,
    utilisateurAdministre,
    utilisateurAInviterCommeAdmin,
    utilisateurAvecCguObsoletes,
  } = donneesTestsAccessibilite;

  const siretHashEntite = chiffrement.hacheSha256(entite.siret);
  const persistance = AdaptateurPersistanceMemoire.nouvelAdaptateur({
    adminsOrganisations: [
      { idAdmin: utilisateurAdmin.id, siretHash: siretHashEntite },
    ],
    superviseurs: [
      { idSuperviseur: utilisateurSuperviseur.id, siretHash: siretHashEntite },
    ],
  });

  persistance.ajouteUtilisateur(
    utilisateurLambda.id,
    utilisateurLambda,
    chiffrement.hacheSha256(utilisateurLambda.email)
  );
  persistance.ajouteUtilisateur(
    utilisateurFuturAdmin.id,
    utilisateurFuturAdmin,
    chiffrement.hacheSha256(utilisateurFuturAdmin.email)
  );

  persistance.ajouteUtilisateur(
    utilisateurAdmin.id,
    utilisateurAdmin,
    chiffrement.hacheSha256(utilisateurAdmin.email)
  );

  persistance.ajouteUtilisateur(
    utilisateurSuperviseur.id,
    utilisateurSuperviseur,
    chiffrement.hacheSha256(utilisateurSuperviseur.email)
  );

  persistance.ajouteUtilisateur(
    utilisateurAdministre.id,
    utilisateurAdministre,
    chiffrement.hacheSha256(utilisateurAdministre.email)
  );

  persistance.ajouteUtilisateur(
    utilisateurAInviterCommeAdmin.id,
    utilisateurAInviterCommeAdmin,
    chiffrement.hacheSha256(utilisateurAInviterCommeAdmin.email)
  );

  persistance.ajouteUtilisateur(
    utilisateurAvecCguObsoletes.id,
    utilisateurAvecCguObsoletes,
    chiffrement.hacheSha256(utilisateurAvecCguObsoletes.email)
  );

  const serviceV2 = unServiceV2()
    .avecId(idServiceV2)
    .avecNomService(`Mon service test ${new Date().getTime()}`)
    .avecDossiers([
      unDossier(creeReferentielV2()).avecAutorite(
        'Autorité',
        'Fonction autorité'
      ).donnees,
    ])
    .avecOrganisationResponsable(entite.toJSON()).donnees;
  persistance.sauvegardeService(
    serviceV2.id,
    serviceV2,
    chiffrement.hacheSha256(serviceV2.descriptionService.nomService),
    chiffrement.hacheSha256(entite.siret),
    VersionService.v2
  );
  persistance.sauvegardeAutorisation(
    unUUIDRandom(),
    uneAutorisation().deProprietaire(utilisateurLambda.id, serviceV2.id).donnees
  );
  persistance.sauvegardeAutorisation(
    unUUIDRandom(),
    uneAutorisation().deContributeur(utilisateurFuturAdmin.id, serviceV2.id)
      .donnees
  );

  // Les tests d'administration modifient les droits des utilisateurs du périmètre de l'admin :
  // ce service leur est réservé pour ne pas toucher aux droits de utilisateurLambda,
  // utilisé en parallèle par les tests des pages de service.
  const serviceAdministration = unServiceV2()
    .avecId(idServiceAdministration)
    .avecNomService(`Service administration ${new Date().getTime()}`)
    .avecOrganisationResponsable(entite.toJSON()).donnees;
  persistance.sauvegardeService(
    serviceAdministration.id,
    serviceAdministration,
    chiffrement.hacheSha256(
      serviceAdministration.descriptionService.nomService
    ),
    chiffrement.hacheSha256(entite.siret),
    VersionService.v2
  );
  persistance.sauvegardeAutorisation(
    unUUIDRandom(),
    uneAutorisation().deProprietaire(
      utilisateurAdministre.id,
      serviceAdministration.id
    ).donnees
  );
  persistance.sauvegardeAutorisation(
    unUUIDRandom(),
    uneAutorisation().deContributeur(
      utilisateurFuturAdmin.id,
      serviceAdministration.id
    ).donnees
  );
  persistance.sauvegardeAutorisation(
    unUUIDRandom(),
    uneAutorisation().dAdmin(utilisateurAdmin.id, serviceAdministration.id)
      .donnees
  );

  const serviceV1 = {
    descriptionService: {
      delaiAvantImpactCritique: 'moinsUneHeure',
      localisationDonnees: 'france',
      nomService: `Mon service test V1 ${new Date().getTime()}`,
      provenanceService: 'developpement',
      statutDeploiement: 'enProjet',
      nombreOrganisationsUtilisatrices: { borneBasse: 1, borneHaute: 5 },
      niveauSecurite: 'niveau3',
      presentation: 'Une présentation',
      donneesCaracterePersonnel: [],
      fonctionnalites: [],
      typeService: ['siteInternet'],
      donneesSensiblesSpecifiques: [],
      fonctionnalitesSpecifiques: [],
      pointsAcces: [],
      organisationResponsable: {
        siret: '13000766900018',
        nom: 'ANSSI',
        departement: '75',
      },
    },
    dossiers: [],
    mesuresGenerales: [],
    mesuresSpecifiques: [],
    risquesGeneraux: [],
    risquesSpecifiques: [],
    rolesResponsabilites: { acteursHomologation: [], partiesPrenantes: [] },
    prochainIdNumeriqueDeRisqueSpecifique: 1,
    versionService: 'v1',
  };

  persistance.sauvegardeService(
    idServiceV1,
    serviceV1,
    chiffrement.hacheSha256(serviceV1.descriptionService.nomService),
    chiffrement.hacheSha256(entite.siret),
    VersionService.v1
  );
  persistance.sauvegardeAutorisation(
    unUUIDRandom(),
    uneAutorisation().deProprietaire(utilisateurLambda.id, idServiceV1).donnees
  );

  return persistance;
};
