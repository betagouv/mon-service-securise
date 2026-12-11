import {
  ConfigDepotDonnees,
  creeDepot as creeDepotComplet,
} from '../../src/depotDonnees.js';
import { unePersistanceMemoire } from '../constructeurs/constructeurAdaptateurPersistanceMemoire.js';
import { unUUID, unUUIDRandom } from '../constructeurs/UUID.ts';
import { unServiceV2 } from '../constructeurs/constructeurService.js';
import { ServiceAdministrationOrganisations } from '../../src/supervision/serviceAdministrationOrganisations.js';
import { fabriqueAdaptateurUUID } from '../../src/adaptateurs/adaptateurUUID.ts';
import { fabriqueBusPourLesTests } from '../bus/aides/busPourLesTests.js';
import { uneAutorisation } from '../constructeurs/constructeurAutorisation.js';
import { AdaptateurPersistance } from '../../src/adaptateurs/adaptateurPersistance.interface.ts';
import fauxAdaptateurChiffrement from '../mocks/adaptateurChiffrement.js';
import fauxAdaptateurRechercheEntreprise from '../mocks/adaptateurRechercheEntreprise.js';
import { fabriqueAdaptateurMailMemoire } from '../../src/adaptateurs/adaptateurMailMemoire.js';
import { unUtilisateur } from '../constructeurs/constructeurUtilisateur.js';
import { unePersistanceMemoireTS } from '../constructeurs/constructeurAdaptateurPersistanceMemoireTS.ts';
import { DepotDonnees } from '../../src/depotDonnees.interface.ts';
import BusEvenements from '../../src/bus/busEvenements.js';
import { creeReferentielV2 } from '../../src/referentielV2.ts';
import { PersistanceTS } from '../../src/adaptateurs/persistanceTS.interface.ts';
import Superviseur from '../../src/modeles/superviseur.ts';
import { AdminOrganisations } from '../../src/modeles/gestionOrganisations/adminOrganisations.ts';
import {
  EchecAutorisation,
  ErreurEntiteNonAdministre,
  ErreurServiceNonAdministre,
  ErreurSuppressionImpossible,
  ErreurUtilisateurNonAdministre,
} from '../../src/erreurs.ts';
import { Autorisation } from '../../src/modeles/autorisations/autorisation.ts';
import {
  Permissions,
  tousDroitsEnEcriture,
} from '../../src/modeles/autorisations/gestionDroits.ts';
import { EvenementRoleUtilisateurAdministreAttribue } from '../../src/bus/evenementRoleUtilisateurAdministreAttribue.js';
import { EvenementAccesUtilisateurAdministreRetires } from '../../src/bus/evenementAccesUtilisateurAdministreRetires.js';
import { EvenementAdminNommeSurOrganisation } from '../../src/bus/evenementAdminNommeSurOrganisation.ts';
import { EvenementAdminRetireDeOrganisation } from '../../src/bus/evenementAdminRetireDeOrganisation.ts';
import { AdaptateurEnvironnement } from '../../src/adaptateurs/adaptateurEnvironnement.interface.ts';
import ServiceSupervision from '../../src/supervision/serviceSupervision.ts';
import { AdaptateurSupervision } from '../../src/adaptateurs/adaptateurSupervision.interface.ts';
import { AdaptateurRechercheEntreprise } from '../../src/adaptateurs/adaptateurRechercheEntreprise.interface.ts';

const { LECTURE } = Permissions;

type Surcharge = Partial<
  ConstructorParameters<typeof ServiceAdministrationOrganisations>[0]
>;

describe("Le service de gestion des admins d'organisation", () => {
  const idActeurConsoleAdmin = unUUIDRandom();
  const idService = unUUID('s');
  const idService2 = unUUID('s2');
  const idService3 = unUUID('s3');
  const idAdmin = unUUID('u1');
  const idAncienAdmin = unUUIDRandom();
  const entite = { siret: '1234', nom: 'Un nom', departement: '75' };
  const entite2 = { siret: '4567', nom: 'Un nom 2', departement: '75' };
  const droitsEnLecture = { DECRIRE: LECTURE };
  const unService = unServiceV2()
    .avecId(idService)
    .avecOrganisationResponsable(entite)
    .construis();
  let depotComplet: DepotDonnees;
  let adaptateurPersistance: AdaptateurPersistance;
  let adaptateurPersistanceTS: PersistanceTS;
  let busEvenements: ReturnType<typeof fabriqueBusPourLesTests>;
  let adaptateurEnvironnement: AdaptateurEnvironnement;

  const unDepotComplet = (surcharge?: Partial<ConfigDepotDonnees>) => {
    adaptateurPersistance = unePersistanceMemoire()
      .ajouteUnService(
        unServiceV2().avecId(idService).avecOrganisationResponsable(entite)
          .donnees
      )
      .ajouteUneAutorisation(
        uneAutorisation().dAdmin(idAncienAdmin, idService).donnees
      )
      .ajouteUnUtilisateur(unUtilisateur().avecId(idAncienAdmin).donnees)
      .construis() as AdaptateurPersistance;
    adaptateurPersistanceTS = unePersistanceMemoireTS()
      .ajouteAdminSurPerimetre(idAdmin, [entite])
      .construis();
    busEvenements = fabriqueBusPourLesTests();

    return creeDepotComplet({
      adaptateurPersistance,
      adaptateurPersistanceTS,
      busEvenements: busEvenements as unknown as BusEvenements,
      adaptateurEnvironnement,
      referentielV2: creeReferentielV2(),
      serviceCgu: { versionActuelle: () => '1' },
      adaptateurRechercheEntite:
        fauxAdaptateurRechercheEntreprise() as AdaptateurRechercheEntreprise,
      adaptateurChiffrement: fauxAdaptateurChiffrement(),
      ...surcharge,
    });
  };

  const unServiceDeSupervision = () =>
    new ServiceSupervision({
      depotDonnees: depotComplet,
      adaptateurSupervision: {
        revoqueSuperviseur: async () => {},
        relieSuperviseursAService: async () => {},
        delieServiceDesSuperviseurs: async () => {},
      } as unknown as AdaptateurSupervision,
      adaptateurRechercheEntite:
        fauxAdaptateurRechercheEntreprise() as AdaptateurRechercheEntreprise,
    });

  const leServiceDAdministrationDesOrgas = (surcharge: Surcharge = {}) =>
    new ServiceAdministrationOrganisations({
      adaptateurUUID: fabriqueAdaptateurUUID(),
      depotDonnees: depotComplet,
      adaptateurRechercheEntite:
        fauxAdaptateurRechercheEntreprise() as AdaptateurRechercheEntreprise,
      adaptateurMail: fabriqueAdaptateurMailMemoire(),
      busEvenements: busEvenements as unknown as BusEvenements,
      adaptateurEnvironnement,
      serviceSupervision: unServiceDeSupervision(),
      ...surcharge,
    });

  beforeEach(() => {
    depotComplet = unDepotComplet();
    adaptateurEnvironnement = {
      consoleAdmin: () => ({
        idConsoleAdmin: () => idActeurConsoleAdmin,
      }),
    } as AdaptateurEnvironnement;
  });

  describe("sur demande de rattachement d'un service à ses admins", () => {
    it('crée les autorisations admins correspondantes', async () => {
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesAdministrateursDe(unService);

      const autorisationsDuService =
        await depotComplet.autorisationsDuService(idService);
      const [admin] = autorisationsDuService;
      expect(admin.idUtilisateur).toBe(idAdmin);
    });

    it("élève les droits au rôle d'admin si l'admin est un contributeur existant", async () => {
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(idAdmin, idService).construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesAdministrateursDe(unService);

      const autorisationsDuService =
        await depotComplet.autorisationsDuService(idService);
      expect(autorisationsDuService).toHaveLength(1);
      expect(autorisationsDuService[0].estAdmin).toBe(true);
    });

    it("ne réécrit pas l'autorisation d'un admin déjà rattaché au service", async () => {
      const administrationOrganisations = leServiceDAdministrationDesOrgas();
      await administrationOrganisations.rattacheLesAdministrateursDe(unService);
      const autorisationsSauvegardees: Autorisation[] = [];
      const sauvegardeReelle = depotComplet.sauvegardeAutorisation;
      depotComplet.sauvegardeAutorisation = async (autorisation) => {
        autorisationsSauvegardees.push(autorisation);
        await sauvegardeReelle(autorisation);
      };

      await administrationOrganisations.rattacheLesAdministrateursDe(unService);

      expect(autorisationsSauvegardees).toEqual([]);
      const autorisation = await depotComplet.autorisationPour(
        idAdmin,
        idService
      );
      expect(autorisation.estUnAdmin()).toBe(true);
    });

    it('supprime les autorisations des anciens admins', async () => {
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesAdministrateursDe(unService);

      const autorisationSupprimee = await depotComplet.autorisationPour(
        idAncienAdmin,
        idService
      );
      expect(autorisationSupprimee).toBeUndefined();
    });

    it("mémorise les droits qu'avait un contributeur avant de devenir admin", async () => {
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idAdmin, idService)
          .avecDroits(droitsEnLecture)
          .construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesAdministrateursDe(unService);

      const autorisation = await depotComplet.autorisationPour(
        idAdmin,
        idService
      );
      expect(autorisation.estUnAdmin()).toBe(true);
      expect(autorisation.droitsAvantPerimetre).toEqual({
        estProprietaire: false,
        droits: droitsEnLecture,
      });
    });

    it("rend à un ancien admin les droits qu'il avait avant de devenir admin", async () => {
      const idAncienAdminContributeur = unUUIDRandom();
      const autorisationAdmin = uneAutorisation()
        .dAdmin(idAncienAdminContributeur, idService)
        .avecDroitsAvantPerimetre({
          estProprietaire: false,
          droits: droitsEnLecture,
        })
        .construis();
      await depotComplet.sauvegardeAutorisation(autorisationAdmin);
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesAdministrateursDe(unService);

      const autorisation = await depotComplet.autorisationPour(
        idAncienAdminContributeur,
        idService
      );
      expect(autorisation.id).toBe(autorisationAdmin.id);
      expect(autorisation.decouleDUnPerimetre()).toBe(false);
      expect(autorisation.estProprietaire).toBe(false);
      expect(autorisation.droits).toEqual(droitsEnLecture);
      expect(autorisation.droitsAvantPerimetre).toBeUndefined();
    });
  });

  describe("sur demande de rattachement d'un service à ses superviseurs", () => {
    const idSuperviseur = unUUID('5');

    beforeEach(async () => {
      await depotComplet.sauvegardeSuperviseur(
        Superviseur.hydrate({
          idUtilisateur: idSuperviseur,
          entitesSupervisees: [entite],
        })
      );
    });

    it('crée les autorisations superviseurs correspondantes', async () => {
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesSuperviseursDe(unService);

      const autorisation = await depotComplet.autorisationPour(
        idSuperviseur,
        idService
      );
      expect(autorisation.estUnSuperviseur()).toBe(true);
    });

    it('transforme en autorisation de superviseur une autorisation existante', async () => {
      const autorisationExistante = uneAutorisation()
        .deProprietaire(idSuperviseur, idService)
        .construis();
      await depotComplet.sauvegardeAutorisation(autorisationExistante);
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesSuperviseursDe(unService);

      const autorisationsDuSuperviseur = (
        await depotComplet.autorisationsDuService(idService)
      ).filter((a: Autorisation) => a.designeUtilisateur(idSuperviseur));
      expect(autorisationsDuSuperviseur).toHaveLength(1);
      expect(autorisationsDuSuperviseur[0].id).toBe(autorisationExistante.id);
      expect(autorisationsDuSuperviseur[0].estUnSuperviseur()).toBe(true);
    });

    it("conserve les droits d'origine d'un admin qui devient superviseur", async () => {
      const droitsAvantPerimetre = {
        estProprietaire: false,
        droits: droitsEnLecture,
      };
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .dAdmin(idSuperviseur, idService)
          .avecDroitsAvantPerimetre(droitsAvantPerimetre)
          .construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesSuperviseursDe(unService);

      const autorisation = await depotComplet.autorisationPour(
        idSuperviseur,
        idService
      );
      expect(autorisation.estUnSuperviseur()).toBe(true);
      expect(autorisation.droitsAvantPerimetre).toEqual(droitsAvantPerimetre);
    });

    it("rend à un ancien superviseur les droits qu'il avait avant de devenir superviseur", async () => {
      const idAncienSuperviseur = unUUIDRandom();
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deSuperviseur(idAncienSuperviseur, idService)
          .avecDroitsAvantPerimetre({
            estProprietaire: true,
            droits: tousDroitsEnEcriture(),
          })
          .construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesSuperviseursDe(unService);

      const autorisation = await depotComplet.autorisationPour(
        idAncienSuperviseur,
        idService
      );
      expect(autorisation.resumeNiveauDroit()).toBe('PROPRIETAIRE');
    });

    it('supprime les autorisations des anciens superviseurs', async () => {
      const idAncienSuperviseur = unUUIDRandom();
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deSuperviseur(idAncienSuperviseur, idService)
          .construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesSuperviseursDe(unService);

      const autorisationSupprimee = await depotComplet.autorisationPour(
        idAncienSuperviseur,
        idService
      );
      expect(autorisationSupprimee).toBeUndefined();
    });

    it("l'emporte sur le rattachement d'un admin qui est aussi superviseur de l'entité", async () => {
      await depotComplet.sauvegardeSuperviseur(
        Superviseur.hydrate({
          idUtilisateur: idAdmin,
          entitesSupervisees: [entite],
        })
      );
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(idAdmin, idService).construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesSuperviseursDe(unService);
      await administrationOrganisations.rattacheLesAdministrateursDe(unService);

      const autorisation = await depotComplet.autorisationPour(
        idAdmin,
        idService
      );
      expect(autorisation.estUnSuperviseur()).toBe(true);
      expect(autorisation.estUnAdmin()).toBe(false);
    });
  });

  describe("sur demande de rattachement d'un service à ses superviseurs et à ses admins", () => {
    it("rend son autorisation d'admin à un admin qui n'est plus superviseur de l'entité", async () => {
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation().deSuperviseur(idAdmin, idService).construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesSuperviseursEtLesAdministrateursDe(
        unService
      );

      const autorisation = await depotComplet.autorisationPour(
        idAdmin,
        idService
      );
      expect(autorisation.estUnAdmin()).toBe(true);
    });

    it("conserve les droits d'origine d'un admin qui n'est plus superviseur de l'entité", async () => {
      const droitsAvantPerimetre = {
        estProprietaire: true,
        droits: tousDroitsEnEcriture(),
      };
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deSuperviseur(idAdmin, idService)
          .avecDroitsAvantPerimetre(droitsAvantPerimetre)
          .construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.rattacheLesSuperviseursEtLesAdministrateursDe(
        unService
      );

      const autorisation = await depotComplet.autorisationPour(
        idAdmin,
        idService
      );
      expect(autorisation.estUnAdmin()).toBe(true);
      expect(autorisation.droitsAvantPerimetre).toEqual(droitsAvantPerimetre);
    });

    it("laisse propriétaire l'admin qui a créé un service puis l'a rattaché à une autre entité", async () => {
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(idAdmin, idService).construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();
      await administrationOrganisations.rattacheLesSuperviseursEtLesAdministrateursDe(
        unService
      );
      const serviceRattacheAUneAutreEntite = unServiceV2()
        .avecId(idService)
        .avecOrganisationResponsable(entite2)
        .construis();

      await administrationOrganisations.rattacheLesSuperviseursEtLesAdministrateursDe(
        serviceRattacheAUneAutreEntite
      );

      const autorisation = await depotComplet.autorisationPour(
        idAdmin,
        idService
      );
      expect(autorisation.decouleDUnPerimetre()).toBe(false);
      expect(autorisation.resumeNiveauDroit()).toBe('PROPRIETAIRE');
    });
  });

  describe("sur demande d'ajout d'entités à un superviseur", () => {
    const idSuperviseur = unUUID('5');

    it('rattache le superviseur aux services de ces entités', async () => {
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.ajouteEntitesAuSuperviseur(
        idSuperviseur,
        [entite.siret]
      );

      const autorisation = await depotComplet.autorisationPour(
        idSuperviseur,
        idService
      );
      expect(autorisation.estUnSuperviseur()).toBe(true);
    });
  });

  describe('sur demande des services supervisés par un superviseur', () => {
    const idSuperviseur = unUUID('5');

    it('retourne les services de ses entités', async () => {
      await depotComplet.sauvegardeSuperviseur(
        Superviseur.hydrate({
          idUtilisateur: idSuperviseur,
          entitesSupervisees: [entite],
        })
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      const services =
        await administrationOrganisations.servicesSupervisesPar(idSuperviseur);

      expect(services.map((s) => s.id)).toEqual([idService]);
    });

    it("retourne une liste vide si l'utilisateur n'est pas superviseur", async () => {
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      const services =
        await administrationOrganisations.servicesSupervisesPar(unUUIDRandom());

      expect(services).toEqual([]);
    });
  });

  describe("sur demande de révocation d'un superviseur", () => {
    const idSuperviseur = unUUID('5');

    it("jette une erreur, sans rien révoquer, si le superviseur est dernier 'propriétaire' d'un des services de ses entités", async () => {
      depotComplet = unDepotComplet({
        adaptateurPersistance: unePersistanceMemoire()
          .ajouteUnUtilisateur(unUtilisateur().avecId(idSuperviseur).donnees)
          .ajouteUnService(
            unServiceV2()
              .avecId(idService2)
              .avecOrganisationResponsable(entite2).donnees
          )
          .construis() as AdaptateurPersistance,
      });
      const administrationOrganisations = leServiceDAdministrationDesOrgas();
      await administrationOrganisations.ajouteEntitesAuSuperviseur(
        idSuperviseur,
        [entite2.siret]
      );

      await expect(
        administrationOrganisations.revoqueSuperviseur(idSuperviseur)
      ).rejects.toThrow(ErreurSuppressionImpossible);

      expect(await depotComplet.lisSuperviseur(idSuperviseur)).toBeDefined();
      const autorisation = await depotComplet.autorisationPour(
        idSuperviseur,
        idService2
      );
      expect(autorisation.estUnSuperviseur()).toBe(true);
    });

    it('supprime ses autorisations sur les services de ses anciennes entités', async () => {
      const administrationOrganisations = leServiceDAdministrationDesOrgas();
      await administrationOrganisations.ajouteEntitesAuSuperviseur(
        idSuperviseur,
        [entite.siret]
      );

      await administrationOrganisations.revoqueSuperviseur(idSuperviseur);

      const autorisation = await depotComplet.autorisationPour(
        idSuperviseur,
        idService
      );
      expect(autorisation).toBeUndefined();
    });

    it("rend son autorisation d'admin à un superviseur qui est aussi admin de l'entité", async () => {
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(unUUIDRandom(), idService).construis()
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();
      await administrationOrganisations.ajouteEntitesAuSuperviseur(idAdmin, [
        entite.siret,
      ]);

      await administrationOrganisations.revoqueSuperviseur(idAdmin);

      const autorisation = await depotComplet.autorisationPour(
        idAdmin,
        idService
      );
      expect(autorisation.estUnAdmin()).toBe(true);
    });
  });

  describe("sur demande de migration d'un superviseur en admin", () => {
    const idSuperviseur = unUUID('5');

    const unDepotOuLeSuperviseurEstSeulSurUnService = () =>
      unDepotComplet({
        adaptateurPersistance: unePersistanceMemoire()
          .ajouteUnUtilisateur(unUtilisateur().avecId(idSuperviseur).donnees)
          .ajouteUnService(
            unServiceV2()
              .avecId(idService2)
              .avecOrganisationResponsable(entite2).donnees
          )
          .construis() as AdaptateurPersistance,
      });

    it("le rend admin des services de ses entités, même s'il en était le dernier 'propriétaire'", async () => {
      depotComplet = unDepotOuLeSuperviseurEstSeulSurUnService();
      const administrationOrganisations = leServiceDAdministrationDesOrgas();
      await administrationOrganisations.ajouteEntitesAuSuperviseur(
        idSuperviseur,
        [entite2.siret]
      );

      await administrationOrganisations.migreSuperviseurVersAdmin(
        idActeurConsoleAdmin,
        idSuperviseur
      );

      expect(await depotComplet.lisSuperviseur(idSuperviseur)).toBeUndefined();
      const admin = await depotComplet.lisAdminOrganisations(idSuperviseur);
      expect(admin?.estAdminDuPerimetre([entite2.siret])).toBe(true);
      const autorisation = await depotComplet.autorisationPour(
        idSuperviseur,
        idService2
      );
      expect(autorisation.estUnAdmin()).toBe(true);
    });

    it("publie un évènement d'admin nommé uniquement pour les entités qu'il n'administrait pas déjà", async () => {
      depotComplet = unDepotComplet({
        adaptateurPersistance: unePersistanceMemoire()
          .ajouteUnUtilisateur(unUtilisateur().avecId(idAdmin).donnees)
          .construis() as AdaptateurPersistance,
      });
      const administrationOrganisations = leServiceDAdministrationDesOrgas();
      await administrationOrganisations.ajouteEntitesAuSuperviseur(idAdmin, [
        entite.siret,
        entite2.siret,
      ]);

      await administrationOrganisations.migreSuperviseurVersAdmin(
        idActeurConsoleAdmin,
        idAdmin
      );

      const evenements: EvenementAdminNommeSurOrganisation[] =
        busEvenements.recupereEvenements(EvenementAdminNommeSurOrganisation);
      expect(evenements.map((e) => e.siret)).toEqual([entite2.siret]);
    });

    it("conserve les droits qu'il avait sur un service avant de devenir superviseur", async () => {
      const droitsAvantPerimetre = {
        estProprietaire: true,
        droits: tousDroitsEnEcriture(),
      };
      depotComplet = unDepotComplet({
        adaptateurPersistance: unePersistanceMemoire()
          .ajouteUnUtilisateur(unUtilisateur().avecId(idSuperviseur).donnees)
          .ajouteUnService(
            unServiceV2().avecId(idService).avecOrganisationResponsable(entite)
              .donnees
          )
          .construis() as AdaptateurPersistance,
      });
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deSuperviseur(idSuperviseur, idService)
          .avecDroitsAvantPerimetre(droitsAvantPerimetre)
          .construis()
      );
      await depotComplet.sauvegardeSuperviseur(
        Superviseur.hydrate({
          idUtilisateur: idSuperviseur,
          entitesSupervisees: [entite],
        })
      );
      const administrationOrganisations = leServiceDAdministrationDesOrgas();

      await administrationOrganisations.migreSuperviseurVersAdmin(
        idActeurConsoleAdmin,
        idSuperviseur
      );

      const autorisation = await depotComplet.autorisationPour(
        idSuperviseur,
        idService
      );
      expect(autorisation.estUnAdmin()).toBe(true);
      expect(autorisation.droitsAvantPerimetre).toEqual(droitsAvantPerimetre);
    });
  });

  describe("sur demande de nommage d'un admin sur une entité", () => {
    let administrationOrganisations: ServiceAdministrationOrganisations;
    const idSuperviseur = unUUID('SU1');
    const siretSupervise = 'SIRET-567';
    const siretAvecUnProprietaire = '4567';

    beforeEach(() => {
      adaptateurPersistance = unePersistanceMemoire()
        .ajouteUnService(
          unServiceV2()
            .avecId(unUUID('s1'))
            .avecOrganisationResponsable({ siret: siretSupervise }).donnees
        )
        .ajouteUnService(
          unServiceV2()
            .avecId(unUUID('s2'))
            .avecOrganisationResponsable({ siret: siretSupervise }).donnees
        )
        .ajouteUnService(
          unServiceV2()
            .avecId(unUUID('s3'))
            .avecOrganisationResponsable({ siret: siretAvecUnProprietaire })
            .donnees
        )
        .ajouteUnUtilisateur(unUtilisateur().avecId(unUUID('P')).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idSuperviseur).donnees)
        .ajouteUnUtilisateur(
          unUtilisateur().avecId(unUUID('A')).avecEmail('nouvel-admin@mail.fr')
            .donnees
        )
        .ajouteUnUtilisateur(unUtilisateur().avecId(idAdmin).donnees)
        .ajouteUneAutorisation(
          uneAutorisation().deProprietaire(unUUID('P'), unUUID('s3')).donnees
        )
        .construis() as unknown as AdaptateurPersistance;
      adaptateurPersistanceTS = unePersistanceMemoireTS()
        .ajouteAdminSurPerimetre(idAdmin, [entite])
        .ajouteAdminSurPerimetre(idSuperviseur, [
          entite,
          { siret: siretSupervise },
          { siret: siretAvecUnProprietaire },
        ])
        .construis();
      depotComplet = unDepotComplet({
        adaptateurPersistance,
        adaptateurPersistanceTS,
        adaptateurChiffrement: fauxAdaptateurChiffrement(),
      });

      administrationOrganisations = leServiceDAdministrationDesOrgas();
    });

    it("jette une erreur si l'acteur n'est ni superviseur ni admin", async () => {
      const idActeur = unUUIDRandom();
      await expect(
        administrationOrganisations.nommeAdmins(idActeur, 'UN-SIRET', [
          unUUID('P'),
        ])
      ).rejects.toThrow(ErreurEntiteNonAdministre);
    });

    it("jette une erreur si l'acteur n'est pas superviseur de l'entité demandée", async () => {
      await expect(
        administrationOrganisations.nommeAdmins(
          idSuperviseur,
          'UN-SIRET-PAS-SUPERVISÉ',
          [unUUID('P')]
        )
      ).rejects.toThrow(ErreurEntiteNonAdministre);
    });

    it("jette une erreur si l'acteur n'est pas admin de l'entité demandée", async () => {
      await expect(
        administrationOrganisations.nommeAdmins(
          idAdmin,
          'UN-SIRET-PAS-SUPERVISÉ',
          [unUUID('P')]
        )
      ).rejects.toThrow(ErreurEntiteNonAdministre);
    });

    it('jette une erreur si le superviseur essaye de se nommer admin soi-même', async () => {
      await expect(
        administrationOrganisations.nommeAdmins(idSuperviseur, entite.siret, [
          idSuperviseur,
        ])
      ).rejects.toThrow(EchecAutorisation);
    });

    it('crée le nouvel admin', async () => {
      await administrationOrganisations.nommeAdmins(idAdmin, entite.siret, [
        unUUID('A'),
      ]);

      const admins = await depotComplet.lisAdminsPour(entite.siret);
      expect(admins.map((a) => a.donnees().idUtilisateur)).toContain(
        unUUID('A')
      );
    });

    it("ajoute l'entité administrée à l'admin existant", async () => {
      await administrationOrganisations.nommeAdmins(
        idSuperviseur,
        siretSupervise,
        [idAdmin]
      );

      const admins = await depotComplet.lisAdminsPour(siretSupervise);
      expect(admins.map((a) => a.donnees().idUtilisateur)).toContain(idAdmin);
    });

    it("complète les données de l'entité grâce à la recherche entreprise", async () => {
      await administrationOrganisations.nommeAdmins(
        idSuperviseur,
        siretSupervise,
        [idAdmin]
      );

      const admin = await depotComplet.lisAdminOrganisations(idAdmin);
      expect(admin?.donnees().entitesAdministrees[0].nom).toBeDefined();
      expect(admin?.donnees().entitesAdministrees[1].nom).toBeDefined();
    });

    it('ajoute les autorisations correspondantes', async () => {
      await administrationOrganisations.nommeAdmins(
        idSuperviseur,
        siretSupervise,
        [unUUID('A')]
      );

      const autorisationsAdmin = await depotComplet.autorisations(unUUID('A'));

      expect(autorisationsAdmin).toHaveLength(2);
      expect(autorisationsAdmin[0].idService).toBe(unUUID('s1'));
      expect(autorisationsAdmin[1].idService).toBe(unUUID('s2'));
    });

    it("élève les droits au rôle d'admin si l'admin est un contributeur existant", async () => {
      await administrationOrganisations.nommeAdmins(
        idSuperviseur,
        siretAvecUnProprietaire,
        [unUUID('P')]
      );

      const autorisationsAdmin = await depotComplet.autorisations(unUUID('P'));

      expect(autorisationsAdmin).toHaveLength(1);
      expect(autorisationsAdmin[0].idService).toBe(unUUID('s3'));
      expect(autorisationsAdmin[0].estAdmin).toBe(true);
    });

    it("ne crée qu'une autorisation par admin et par service lorsque plusieurs admins sont nommés en même temps", async () => {
      const idsAdmins = [unUUID('A'), unUUID('P'), idAdmin];

      await administrationOrganisations.nommeAdmins(
        idSuperviseur,
        siretSupervise,
        idsAdmins
      );

      const servicesDuSiret = [unUUID('s1'), unUUID('s2')];
      const autorisationsParAdmin = await Promise.all(
        idsAdmins.map((id) => depotComplet.autorisations(id))
      );
      autorisationsParAdmin.forEach((autorisations: Autorisation[]) => {
        const servicesAutorisesDuSiret = autorisations
          .map((a) => a.idService)
          .filter((id) => servicesDuSiret.includes(id))
          .sort();
        expect(servicesAutorisesDuSiret).toEqual(servicesDuSiret);
      });
    });

    it("notifie par email l'admin nommé", async () => {
      const adaptateurMail = fabriqueAdaptateurMailMemoire();
      const envoieMessageNominationAdmin = vi.fn();
      adaptateurMail.envoieMessageNominationAdmin =
        envoieMessageNominationAdmin;

      const service = leServiceDAdministrationDesOrgas({ adaptateurMail });

      await service.nommeAdmins(idSuperviseur, siretSupervise, [unUUID('A')]);

      expect(envoieMessageNominationAdmin).toHaveBeenCalledWith(
        'nouvel-admin@mail.fr'
      );
    });

    it("publie un évènement d'admin nommé sur le bus", async () => {
      await administrationOrganisations.nommeAdmins(
        idSuperviseur,
        siretSupervise,
        [idAdmin]
      );

      expect(
        busEvenements.aRecuUnEvenement(EvenementAdminNommeSurOrganisation)
      ).toBe(true);
      const evenement: EvenementAdminNommeSurOrganisation =
        busEvenements.recupereEvenement(EvenementAdminNommeSurOrganisation);
      expect(evenement.idActeur).toBe(idSuperviseur);
      expect(evenement.idCible).toBe(idAdmin);
      expect(evenement.siret).toBe(siretSupervise);
    });
  });

  describe("sur demande des entités dans le périmètre d'un utilisateur, qu'il soit admin ou superviseur", () => {
    let serviceAdministrationOrganisations: ServiceAdministrationOrganisations;

    beforeEach(async () => {
      const mairieDeX = { siret: 'SIRET-123', nom: 'Mon entité' };
      const superviseur = Superviseur.hydrate({
        idUtilisateur: unUUID('S'),
        entitesSupervisees: [mairieDeX],
      });
      const adminSurSiret123 = AdminOrganisations.hydrate({
        idUtilisateur: unUUID('A'),
        entitesAdministrees: [mairieDeX],
      });
      await adaptateurPersistanceTS.sauvegardeSuperviseur(
        superviseur.donnees()
      );
      await adaptateurPersistanceTS.sauvegardeAdminOrganisations(
        adminSurSiret123.donnees()
      );
      await adaptateurPersistance.ajouteUtilisateur(
        unUUID('A'),
        unUtilisateur().quiSAppelle('Jean Dujardin').avecPostes(['RSSI'])
          .donnees
      );
      await adaptateurPersistance.sauvegardeService(
        unUUID('S'),
        unServiceV2().donnees,
        '',
        'SIRET-123-haché256'
      );
      await adaptateurPersistance.ajouteAutorisation(
        unUUIDRandom(),
        uneAutorisation().deProprietaire(unUUID('P'), unUUID('S')).donnees
      );
      await adaptateurPersistance.ajouteUtilisateur(
        unUUID('P'),
        unUtilisateur().donnees
      );

      serviceAdministrationOrganisations = leServiceDAdministrationDesOrgas();
    });

    it("sait renvoyer les entités du point-de-vue d'un admin : l'admin est alors lui-même présent dans les admins renvoyés", async () => {
      const service = leServiceDAdministrationDesOrgas();

      const entitesDe = await service.entitesDe(unUUID('A'));

      expect(entitesDe).toHaveLength(1);
      expect(entitesDe[0].siret).toBe('SIRET-123');
      expect(entitesDe[0].nom).toBe('Mon entité');
      expect(entitesDe[0].nombreServices).toBe(1);
      expect(entitesDe[0].nombreUtilisateurs).toBe(1);
      expect(entitesDe[0].administrateurs).toEqual([
        {
          id: unUUID('A'),
          prenomNom: 'Jean Dujardin',
          initiales: 'JD',
          postes: 'RSSI',
        },
      ]);
    });

    it("sait renvoyer les entités du point-de-vue d'un superviseur (s'il n'est pas admin) : même structure que ci-dessus", async () => {
      const entitesDe = await serviceAdministrationOrganisations.entitesDe(
        unUUID('S')
      );

      expect(entitesDe).toHaveLength(1);
      expect(entitesDe[0].siret).toBe('SIRET-123');
      expect(entitesDe[0].nom).toBe('Mon entité');
      expect(entitesDe[0].nombreServices).toBe(1);
      expect(entitesDe[0].nombreUtilisateurs).toBe(1);
      expect(entitesDe[0].administrateurs).toEqual([
        {
          id: unUUID('A'),
          prenomNom: 'Jean Dujardin',
          initiales: 'JD',
          postes: 'RSSI',
        },
      ]);
    });

    it("ne compte qu'une fois chaque utilisateur", async () => {
      await adaptateurPersistance.sauvegardeService(
        unUUID('S2'),
        unServiceV2().donnees,
        '',
        'SIRET-123-haché256'
      );
      await adaptateurPersistance.ajouteAutorisation(
        unUUIDRandom(),
        uneAutorisation().deProprietaire(unUUID('P'), unUUID('S2')).donnees
      );

      const entitesDe = await serviceAdministrationOrganisations.entitesDe(
        unUUID('S')
      );

      expect(entitesDe[0].nombreServices).toBe(2);
      expect(entitesDe[0].nombreUtilisateurs).toBe(1);
    });

    const mairieDeY = { siret: 'SIRET-456', nom: 'Une autre entité' };

    const superviseLesDeuxEntites = async () => {
      await adaptateurPersistanceTS.sauvegardeSuperviseur({
        idUtilisateur: unUUID('S'),
        entitesSupervisees: [
          { siret: 'SIRET-123', nom: 'Mon entité' },
          mairieDeY,
        ],
      });
    };

    const ajouteUnServiceSur = async (
      idNouveauService: string,
      siretHache: string,
      idProprietaire: string
    ) => {
      await adaptateurPersistance.sauvegardeService(
        idNouveauService,
        unServiceV2().donnees,
        '',
        siretHache
      );
      await adaptateurPersistance.ajouteAutorisation(
        unUUIDRandom(),
        uneAutorisation().deProprietaire(idProprietaire, idNouveauService)
          .donnees
      );
      await adaptateurPersistance.ajouteUtilisateur(
        idProprietaire,
        unUtilisateur().donnees
      );
    };

    it('associe à chaque entité ses propres services', async () => {
      await superviseLesDeuxEntites();
      await ajouteUnServiceSur(
        unUUID('S3'),
        'SIRET-456-haché256',
        unUUID('P2')
      );
      await ajouteUnServiceSur(
        unUUID('S4'),
        'SIRET-456-haché256',
        unUUID('P3')
      );

      const entitesDe = await serviceAdministrationOrganisations.entitesDe(
        unUUID('S')
      );

      expect(entitesDe).toHaveLength(2);
      expect(entitesDe[0].siret).toBe('SIRET-123');
      expect(entitesDe[0].nombreServices).toBe(1);
      expect(entitesDe[0].nombreUtilisateurs).toBe(1);
      expect(entitesDe[1].siret).toBe('SIRET-456');
      expect(entitesDe[1].nombreServices).toBe(2);
      expect(entitesDe[1].nombreUtilisateurs).toBe(2);
    });

    it('associe à chaque entité ses propres admins', async () => {
      await superviseLesDeuxEntites();
      await adaptateurPersistanceTS.sauvegardeAdminOrganisations({
        idUtilisateur: unUUID('A2'),
        entitesAdministrees: [mairieDeY],
      });
      await adaptateurPersistance.ajouteUtilisateur(
        unUUID('A2'),
        unUtilisateur().quiSAppelle('Alice Martin').avecPostes(['DPO']).donnees
      );

      const entitesDe = await serviceAdministrationOrganisations.entitesDe(
        unUUID('S')
      );

      expect(entitesDe[0].administrateurs).toEqual([
        {
          id: unUUID('A'),
          prenomNom: 'Jean Dujardin',
          initiales: 'JD',
          postes: 'RSSI',
        },
      ]);
      expect(entitesDe[1].administrateurs).toEqual([
        {
          id: unUUID('A2'),
          prenomNom: 'Alice Martin',
          initiales: 'AM',
          postes: 'DPO',
        },
      ]);
    });

    it("fait apparaître un admin de plusieurs entités dans chacune d'elles", async () => {
      await superviseLesDeuxEntites();
      await adaptateurPersistanceTS.sauvegardeAdminOrganisations({
        idUtilisateur: unUUID('A'),
        entitesAdministrees: [
          { siret: 'SIRET-123', nom: 'Mon entité' },
          mairieDeY,
        ],
      });

      const entitesDe = await serviceAdministrationOrganisations.entitesDe(
        unUUID('S')
      );

      expect(entitesDe[0].administrateurs.map((a) => a.id)).toEqual([
        unUUID('A'),
      ]);
      expect(entitesDe[1].administrateurs.map((a) => a.id)).toEqual([
        unUUID('A'),
      ]);
    });

    it("renvoie une entité sans service ni admin plutôt que de l'omettre", async () => {
      await superviseLesDeuxEntites();

      const entitesDe = await serviceAdministrationOrganisations.entitesDe(
        unUUID('S')
      );

      expect(entitesDe[1].siret).toBe('SIRET-456');
      expect(entitesDe[1].nom).toBe('Une autre entité');
      expect(entitesDe[1].nombreServices).toBe(0);
      expect(entitesDe[1].nombreUtilisateurs).toBe(0);
      expect(entitesDe[1].administrateurs).toEqual([]);
    });

    it("conserve l'ordre des entités du périmètre", async () => {
      await adaptateurPersistanceTS.sauvegardeSuperviseur({
        idUtilisateur: unUUID('S'),
        entitesSupervisees: [
          mairieDeY,
          { siret: 'SIRET-123', nom: 'Mon entité' },
        ],
      });

      const entitesDe = await serviceAdministrationOrganisations.entitesDe(
        unUUID('S')
      );

      expect(entitesDe.map((e) => e.siret)).toEqual(['SIRET-456', 'SIRET-123']);
    });

    it("renvoie un tableau vide s'il n'est ni admin ni superviseur", async () => {
      const service = leServiceDAdministrationDesOrgas();

      const entitesDe = await service.entitesDe(unUUID('U'));

      expect(entitesDe).toHaveLength(0);
    });
  });

  describe("sur demande des utilisateurs dans le périmètre d'un utilisateur", () => {
    let service: ServiceAdministrationOrganisations;

    const idSuperviseur = unUUID('S');
    const idU1 = unUUID('U1');
    const idU2 = unUUID('U2');
    const idS1 = unUUID('S1');
    const idS2 = unUUID('S2');

    beforeEach(() => {
      adaptateurPersistance = unePersistanceMemoire()
        .ajouteAdminSurPerimetre(idAdmin, ['SIRET-1'])
        .ajouteSuperviseurSurPerimetre(idSuperviseur, ['SIRET-1'])
        .ajouteUnUtilisateur(unUtilisateur().avecId(idAdmin).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idSuperviseur).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idU1).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idU2).donnees)
        .ajouteUnService(
          unServiceV2()
            .avecId(idS1)
            .avecOrganisationResponsable({ siret: 'SIRET-1' }).donnees
        )
        .ajouteUnService(
          unServiceV2()
            .avecId(idS2)
            .avecOrganisationResponsable({ siret: 'SIRET-1' }).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deSuperviseur(idSuperviseur, idS1).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deSuperviseur(idSuperviseur, idS2).donnees
        )
        .ajouteUneAutorisation(uneAutorisation().dAdmin(idAdmin, idS1).donnees)
        .ajouteUneAutorisation(uneAutorisation().dAdmin(idAdmin, idS2).donnees)
        .ajouteUneAutorisation(
          uneAutorisation().deContributeur(idU1, idS1).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deContributeur(idU2, idS2).donnees
        )
        .construis() as unknown as AdaptateurPersistance;

      depotComplet = unDepotComplet({ adaptateurPersistance });

      service = leServiceDAdministrationDesOrgas();
    });

    it("retourne les contributeurs des services d'un admin", async () => {
      const utilisateurs = await service.utilisateursDansLePerimetreDe(idAdmin);

      expect(utilisateurs).toHaveLength(2);
      expect(utilisateurs[0].id).toBe(idU1);
      expect(utilisateurs[1].id).toBe(idU2);
    });

    it('ne retourne pas, à un admin, les superviseurs de ses services', async () => {
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation().deSuperviseur(idSuperviseur, idS1).construis()
      );

      const utilisateurs = await service.utilisateursDansLePerimetreDe(idAdmin);

      expect(utilisateurs.map((u) => u.id)).not.toContain(idSuperviseur);
    });

    it("retourne les administrateurs du périmètre d'un superviseur", async () => {
      const utilisateurs =
        await service.utilisateursDansLePerimetreDe(idSuperviseur);

      expect(utilisateurs).toHaveLength(1);
      expect(utilisateurs[0].id).toBe(idAdmin);
    });

    describe('dans le cas où un utilisateur est Admin ET Superviseur', () => {
      const idAdminEtSuperviseur = unUUID('AS');

      beforeEach(() => {
        adaptateurPersistance = unePersistanceMemoire()
          .ajouteAdminSurPerimetre(idAdminEtSuperviseur, ['SIRET-1'])
          .ajouteSuperviseurSurPerimetre(idAdminEtSuperviseur, ['SIRET-1'])
          .ajouteAdminSurPerimetre(idAdmin, ['SIRET-1'])
          .ajouteUnUtilisateur(unUtilisateur().avecId(idAdmin).donnees)
          .ajouteUnUtilisateur(
            unUtilisateur().avecId(idAdminEtSuperviseur).donnees
          )
          .ajouteUnUtilisateur(unUtilisateur().avecId(idU1).donnees)
          .ajouteUnService(
            unServiceV2()
              .avecId(idS1)
              .avecOrganisationResponsable({ siret: 'SIRET-1' }).donnees
          )
          .ajouteUneAutorisation({
            ...uneAutorisation().deSuperviseur(idAdminEtSuperviseur, idS1)
              .donnees,
            estAdmin: true,
          })
          .ajouteUneAutorisation(
            uneAutorisation().dAdmin(idAdmin, idS1).donnees
          )
          .ajouteUneAutorisation(
            uneAutorisation().deContributeur(idU1, idS1).donnees
          )
          .construis() as unknown as AdaptateurPersistance;
        adaptateurPersistanceTS = unePersistanceMemoireTS()
          .ajouteAdminSurPerimetre(idAdminEtSuperviseur, [entite])
          .ajouteSuperviseurSurPerimetre(idAdminEtSuperviseur, [entite])
          .ajouteAdminSurPerimetre(idAdmin, [entite])
          .construis();

        depotComplet = unDepotComplet({
          adaptateurPersistance,
          adaptateurPersistanceTS,
        });

        service = leServiceDAdministrationDesOrgas();
      });

      it('ne retourne que les utilisateurs administrés', async () => {
        const utilisateurs =
          await service.utilisateursDansLePerimetreDe(idAdminEtSuperviseur);

        expect(utilisateurs).toHaveLength(2);
      });
    });
  });

  describe("sur demande de retrait d'une entité administrée", () => {
    let service: ServiceAdministrationOrganisations;
    const siret = 'SIRET-1';
    const autreSiret = '12345';
    const siretSeulAdmin = 'SIRET-SEUL-ADMIN';
    const siretPasSupervise = 'UN-SIRET-PAS-SUPERVISÉ';
    const idContributeurS3 = unUUID('U3');
    const idSuperviseur = unUUID('SU1');
    const idAdminPasSupervise = unUUIDRandom();

    beforeEach(() => {
      adaptateurPersistance = unePersistanceMemoire()
        .ajouteAdminSurPerimetre(idAdmin, [siret, siretSeulAdmin])
        .ajouteUnUtilisateur(unUtilisateur().avecId(idAdmin).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idContributeurS3).donnees)
        .ajouteUnService(
          unServiceV2().avecId(idService).avecOrganisationResponsable({ siret })
            .donnees
        )
        .ajouteUnService(
          unServiceV2()
            .avecId(idService2)
            .avecOrganisationResponsable({ siret: autreSiret }).donnees
        )
        .ajouteUnService(
          unServiceV2()
            .avecId(idService3)
            .avecOrganisationResponsable({ siret: siretSeulAdmin }).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().dAdmin(idAdmin, idService).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deProprietaire(unUUIDRandom(), idService).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deProprietaire(idAdmin, idService2).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().dAdmin(idAdmin, idService3).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deContributeur(idContributeurS3, idService3).donnees
        )
        .construis() as unknown as AdaptateurPersistance;
      adaptateurPersistanceTS = unePersistanceMemoireTS()
        .ajouteAdminSurPerimetre(idAdminPasSupervise, [
          { siret: siretPasSupervise },
        ])
        .ajouteAdminSurPerimetre(idAdmin, [
          { siret },
          { siret: siretSeulAdmin },
        ])
        .ajouteSuperviseurSurPerimetre(idSuperviseur, [
          { siret },
          { siret: siretSeulAdmin },
        ])
        .construis();

      depotComplet = unDepotComplet({
        adaptateurPersistance,
        adaptateurPersistanceTS,
      });

      service = leServiceDAdministrationDesOrgas();
    });

    it("jette une erreur si l'acteur n'est ni superviseur ni admin", async () => {
      const idActeur = unUUIDRandom();
      await expect(
        service.retireAdmin(idActeur, siret, idAdmin)
      ).rejects.toThrow(ErreurEntiteNonAdministre);
    });

    it("jette une erreur si l'acteur n'est pas superviseur de l'entité demandée", async () => {
      await expect(
        service.retireAdmin(
          idSuperviseur,
          siretPasSupervise,
          idAdminPasSupervise
        )
      ).rejects.toThrow(ErreurEntiteNonAdministre);
    });

    it("jette une erreur si l'acteur n'est pas admin de l'entité demandée", async () => {
      await expect(
        service.retireAdmin(idAdmin, siretPasSupervise, idAdminPasSupervise)
      ).rejects.toThrow(ErreurEntiteNonAdministre);
    });

    it("jette une erreur si l'acteur essaye de se retirer lui même", async () => {
      await expect(
        service.retireAdmin(idAdmin, siret, idAdmin)
      ).rejects.toThrow(EchecAutorisation);
    });

    it("ne jette pas d'erreur si l'utilisateur n'est pas admin", async () => {
      await expect(
        service.retireAdmin(idAdmin, siret, unUUIDRandom())
      ).resolves.not.toThrow();
    });

    it("retire l'entité du périmètre de l'admin", async () => {
      await service.retireAdmin(idSuperviseur, siret, idAdmin);

      const adminAJour = await depotComplet.lisAdminOrganisations(idAdmin);
      expect(adminAJour?.estAdminDe(siret)).toBe(false);
    });

    it('supprime les autorisations admin sur les services de ce siret', async () => {
      await service.retireAdmin(idSuperviseur, siret, idAdmin);

      const autorisations = await depotComplet.autorisations(idAdmin);
      expect(autorisations).toHaveLength(2);
      expect(autorisations[0].idService).toBe(idService2);
    });

    it("publie un évènement d'admin retiré sur le bus", async () => {
      await service.retireAdmin(idSuperviseur, siret, idAdmin);

      expect(
        busEvenements.aRecuUnEvenement(EvenementAdminRetireDeOrganisation)
      ).toBe(true);
      const evenement: EvenementAdminRetireDeOrganisation =
        busEvenements.recupereEvenement(EvenementAdminRetireDeOrganisation);
      expect(evenement.idActeur).toBe(idSuperviseur);
      expect(evenement.idCible).toBe(idAdmin);
      expect(evenement.siret).toBe(siret);
    });

    it("jette une erreur si l'admin est dernier 'propriétaire' (ou admin) d'un des services administrés", async () => {
      await expect(
        service.retireAdmin(idSuperviseur, siretSeulAdmin, idAdmin)
      ).rejects.toThrow(ErreurSuppressionImpossible);
    });
  });

  describe("sur demande d'attribution d'un rôle à un utilisateur administré", () => {
    let service: ServiceAdministrationOrganisations;
    const idU1 = unUUID('U1');
    const idAutreAdmin = unUUID('A2');
    const idS1 = unUUID('S1');
    const idS2 = unUUID('S2');
    const idSuperviseurAussiContributeur = unUUID('SC');

    beforeEach(() => {
      adaptateurPersistance = unePersistanceMemoire()
        .ajouteAdminSurPerimetre(idAdmin, ['SIRET-1'])
        .ajouteAdminSurPerimetre(idAutreAdmin, ['SIRET-1'])
        .ajouteUnUtilisateur(
          unUtilisateur().avecId(idSuperviseurAussiContributeur).donnees
        )
        .ajouteUnUtilisateur(unUtilisateur().avecId(idAdmin).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idAutreAdmin).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idU1).donnees)
        .ajouteUnService(unServiceV2().avecId(idS1).donnees)
        .ajouteUnService(unServiceV2().avecId(idS2).donnees)
        .ajouteUneAutorisation(uneAutorisation().dAdmin(idAdmin, idS1).donnees)
        .ajouteUneAutorisation(uneAutorisation().dAdmin(idAdmin, idS2).donnees)
        .ajouteUneAutorisation(
          uneAutorisation().dAdmin(idAutreAdmin, idS1).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deContributeur(idU1, idS1).donnees
        )
        .construis() as unknown as AdaptateurPersistance;

      depotComplet = unDepotComplet({ adaptateurPersistance });

      service = leServiceDAdministrationDesOrgas();
    });

    it("jette une erreur si l'utilisateur n'est pas administré par l'admin courant", async () => {
      const unAutreUtilisateur = unUUIDRandom();

      await expect(
        service.attribueRoleAUtilisateurAdministre(
          idAdmin,
          unAutreUtilisateur,
          Autorisation.RESUME_NIVEAU_DROIT.PROPRIETAIRE,
          [idS1]
        )
      ).rejects.toThrow(ErreurUtilisateurNonAdministre);
    });

    it("jette une erreur si un des services n'est pas administré", async () => {
      await expect(
        service.attribueRoleAUtilisateurAdministre(
          idAdmin,
          idU1,
          Autorisation.RESUME_NIVEAU_DROIT.PROPRIETAIRE,
          [unUUIDRandom()]
        )
      ).rejects.toThrow(ErreurServiceNonAdministre);
    });

    it("jette une erreur si l'utilisateur cible est admin d'un des services ciblés", async () => {
      await expect(
        service.attribueRoleAUtilisateurAdministre(
          idAdmin,
          idAutreAdmin,
          Autorisation.RESUME_NIVEAU_DROIT.PROPRIETAIRE,
          [idS1]
        )
      ).rejects.toThrow(EchecAutorisation);
    });

    it("jette une erreur si l'utilisateur cible est superviseur d'un des services ciblés", async () => {
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deSuperviseur(idSuperviseurAussiContributeur, idS1)
          .construis()
      );
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idSuperviseurAussiContributeur, idS2)
          .construis()
      );

      await expect(
        service.attribueRoleAUtilisateurAdministre(
          idAdmin,
          idSuperviseurAussiContributeur,
          Autorisation.RESUME_NIVEAU_DROIT.PROPRIETAIRE,
          [idS1]
        )
      ).rejects.toThrow(EchecAutorisation);
    });

    it.each([
      {
        role: Autorisation.RESUME_NIVEAU_DROIT.PROPRIETAIRE,
        estProprietaireAttendu: true,
      },
      {
        role: Autorisation.RESUME_NIVEAU_DROIT.LECTURE,
        estProprietaireAttendu: false,
      },
      {
        role: Autorisation.RESUME_NIVEAU_DROIT.ECRITURE,
        estProprietaireAttendu: false,
      },
    ])(
      'attribue le rôle $role sur chaque service',
      async ({ role, estProprietaireAttendu }) => {
        await service.attribueRoleAUtilisateurAdministre(idAdmin, idU1, role, [
          idS1,
        ]);

        const autorisationAJour = await depotComplet.autorisationPour(
          idU1,
          idS1
        );
        expect(autorisationAJour.estProprietaire).toBe(estProprietaireAttendu);
        expect(autorisationAJour.resumeNiveauDroit()).toBe(role);
      }
    );

    it('publie un évènement de rôle utilisateur administré attribué sur le bus', async () => {
      await service.attribueRoleAUtilisateurAdministre(
        idAdmin,
        idU1,
        Autorisation.RESUME_NIVEAU_DROIT.PROPRIETAIRE,
        [idS1]
      );

      expect(
        busEvenements.aRecuUnEvenement(
          EvenementRoleUtilisateurAdministreAttribue
        )
      ).toBe(true);
      const evenement: EvenementRoleUtilisateurAdministreAttribue =
        busEvenements.recupereEvenement(
          EvenementRoleUtilisateurAdministreAttribue
        );
      expect(evenement.idAdmin).toBe(idAdmin);
      expect(evenement.idUtilisateurAdministre).toBe(idU1);
      expect(evenement.idsServices).toEqual([idS1]);
      expect(evenement.role).toBe(
        Autorisation.RESUME_NIVEAU_DROIT.PROPRIETAIRE
      );
    });

    it.each([
      {
        role: Autorisation.RESUME_NIVEAU_DROIT.PROPRIETAIRE,
        estProprietaireAttendu: true,
      },
      {
        role: Autorisation.RESUME_NIVEAU_DROIT.LECTURE,
        estProprietaireAttendu: false,
      },
      {
        role: Autorisation.RESUME_NIVEAU_DROIT.ECRITURE,
        estProprietaireAttendu: false,
      },
    ])(
      "peut attribuer le rôle $role sur un service sur lequel l'utilisateur administré n'est pas contributeur",
      async ({ role, estProprietaireAttendu }) => {
        await service.attribueRoleAUtilisateurAdministre(idAdmin, idU1, role, [
          idS2,
        ]);

        const autorisationAJour = await depotComplet.autorisationPour(
          idU1,
          idS2
        );
        expect(autorisationAJour.estProprietaire).toBe(estProprietaireAttendu);
        expect(autorisationAJour.resumeNiveauDroit()).toBe(role);
      }
    );
  });

  describe("sur demande de retrait des accès d'un utilisateur administré", () => {
    let service: ServiceAdministrationOrganisations;
    const idU1 = unUUID('U1');
    const idAutreAdmin = unUUID('A2');
    const idS1 = unUUID('S1');
    const idS2 = unUUID('S2');
    const idSuperviseurAussiContributeur = unUUID('SC');

    beforeEach(() => {
      adaptateurPersistance = unePersistanceMemoire()
        .ajouteAdminSurPerimetre(idAdmin, ['SIRET-1'])
        .ajouteAdminSurPerimetre(idAutreAdmin, ['SIRET-1'])
        .ajouteUnUtilisateur(unUtilisateur().avecId(idAdmin).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idAutreAdmin).donnees)
        .ajouteUnUtilisateur(unUtilisateur().avecId(idU1).donnees)
        .ajouteUnUtilisateur(
          unUtilisateur().avecId(idSuperviseurAussiContributeur).donnees
        )
        .ajouteUnService(unServiceV2().avecId(idS1).donnees)
        .ajouteUnService(unServiceV2().avecId(idS2).donnees)
        .ajouteUneAutorisation(uneAutorisation().dAdmin(idAdmin, idS1).donnees)
        .ajouteUneAutorisation(
          uneAutorisation().dAdmin(idAutreAdmin, idS1).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deContributeur(idU1, idS1).donnees
        )
        .construis() as unknown as AdaptateurPersistance;

      depotComplet = unDepotComplet({ adaptateurPersistance });

      service = leServiceDAdministrationDesOrgas();
    });

    it("jette une erreur si l'utilisateur n'est pas administré par l'admin courant", async () => {
      const unAutreUtilisateur = unUUIDRandom();

      await expect(
        service.retireAccesUtilisateurAdministre(idAdmin, unAutreUtilisateur, [
          idS1,
        ])
      ).rejects.toThrow(ErreurUtilisateurNonAdministre);
    });

    it("jette une erreur si un des services n'est pas administré", async () => {
      await expect(
        service.retireAccesUtilisateurAdministre(idAdmin, idU1, [
          unUUIDRandom(),
        ])
      ).rejects.toThrow(ErreurServiceNonAdministre);
    });

    it("jette une erreur si l'utilisateur cible est admin d'un des services ciblés", async () => {
      await expect(
        service.retireAccesUtilisateurAdministre(idAdmin, idAutreAdmin, [idS1])
      ).rejects.toThrow(EchecAutorisation);
    });

    it("jette une erreur si l'utilisateur cible est superviseur d'un des services ciblés", async () => {
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation().dAdmin(idAdmin, idS2).construis()
      );
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deSuperviseur(idSuperviseurAussiContributeur, idS1)
          .construis()
      );
      await depotComplet.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idSuperviseurAussiContributeur, idS2)
          .construis()
      );

      await expect(
        service.retireAccesUtilisateurAdministre(
          idAdmin,
          idSuperviseurAussiContributeur,
          [idS1]
        )
      ).rejects.toThrow(EchecAutorisation);
    });

    it("supprime l'autorisations sur chaque service", async () => {
      await service.retireAccesUtilisateurAdministre(idAdmin, idU1, [idS1]);

      const autorisationSupprimee = await depotComplet.autorisationPour(
        idU1,
        idS1
      );
      expect(autorisationSupprimee).toBeUndefined();
    });

    it("publie un évènement d'accès utilisateur administré retirés sur le bus", async () => {
      await service.retireAccesUtilisateurAdministre(idAdmin, idU1, [idS1]);

      expect(
        busEvenements.aRecuUnEvenement(
          EvenementAccesUtilisateurAdministreRetires
        )
      ).toBe(true);
      const evenement: EvenementAccesUtilisateurAdministreRetires =
        busEvenements.recupereEvenement(
          EvenementAccesUtilisateurAdministreRetires
        );
      expect(evenement.idAdmin).toBe(idAdmin);
      expect(evenement.idUtilisateurAdministre).toBe(idU1);
      expect(evenement.idsServices).toEqual([idS1]);
    });
  });

  describe("sur demande d'assignation d'un périmètre à un admin", () => {
    let service: ServiceAdministrationOrganisations;
    const idActeur = unUUID('A1');
    const idNouvelAdmin = unUUIDRandom();

    beforeEach(() => {
      adaptateurPersistance = unePersistanceMemoire()
        .ajouteUnUtilisateur(unUtilisateur().avecId(idAdmin).donnees)
        .ajouteUnUtilisateur(
          unUtilisateur()
            .avecId(idNouvelAdmin)
            .avecEmail('nouvel-admin@mail.fr').donnees
        )
        .ajouteUnService(
          unServiceV2().avecId(idService).avecOrganisationResponsable(entite)
            .donnees
        )
        .ajouteUnService(
          unServiceV2().avecId(idService2).avecOrganisationResponsable(entite2)
            .donnees
        )
        .ajouteUnService(
          unServiceV2().avecId(idService3).avecOrganisationResponsable(entite2)
            .donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().dAdmin(idNouvelAdmin, idService).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().deProprietaire(idNouvelAdmin, idService3).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().dAdmin(idActeur, idService).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().dAdmin(idActeur, idService2).donnees
        )
        .ajouteUneAutorisation(
          uneAutorisation().dAdmin(idActeur, idService3).donnees
        )
        .construis() as unknown as AdaptateurPersistance;

      adaptateurPersistanceTS = unePersistanceMemoireTS()
        .ajouteAdminSurPerimetre(idActeur, [
          { siret: 'SIRET-1' },
          { siret: 'SIRET-2' },
          entite,
          entite2,
        ])
        .ajouteAdminSurPerimetre(idAdmin, [{ siret: 'SIRET-2' }])
        .ajouteAdminSurPerimetre(idNouvelAdmin, [entite])
        .construis();

      depotComplet = unDepotComplet({
        adaptateurPersistance,
        adaptateurPersistanceTS,
      });

      service = leServiceDAdministrationDesOrgas();
    });

    it("jette une erreur s'il essaie de se nommer admin lui-même", async () => {
      await expect(() =>
        service.assignePerimetre(idActeur, idActeur, ['SIRET-1'], [])
      ).rejects.toThrow(EchecAutorisation);
    });

    it("jette une erreur si l'admin acteur n'administre pas le périmètre complet demandé", async () => {
      await expect(() =>
        service.assignePerimetre(idActeur, idAdmin, ['UN-AUTRE-SIRET'], [])
      ).rejects.toThrow(ErreurEntiteNonAdministre);
    });

    it("autorise l'id console admin à nommer sans vérification de périmètre", async () => {
      await expect(
        service.assignePerimetre(
          idActeurConsoleAdmin,
          idAdmin,
          ['UN-AUTRE-SIRET'],
          []
        )
      ).resolves.not.toThrow();
    });

    it("jette une erreur si l'acteur n'est pas admin", async () => {
      const idPasAdmin = unUUIDRandom();
      await expect(() =>
        service.assignePerimetre(idPasAdmin, idAdmin, ['UN-AUTRE-SIRET'], [])
      ).rejects.toThrow(ErreurEntiteNonAdministre);
    });

    it("crée l'administrateur s'il n'existe pas", async () => {
      await service.assignePerimetre(idActeur, idNouvelAdmin, ['SIRET-1'], []);

      const admin = await depotComplet.lisAdminOrganisations(idNouvelAdmin);
      expect(admin!.estAdminDe('SIRET-1')).toBeTruthy();
    });

    it('ajoute les nouvelles entités', async () => {
      await service.assignePerimetre(idActeur, idAdmin, ['SIRET-1'], []);

      const admin = await depotComplet.lisAdminOrganisations(idAdmin);
      expect(admin!.estAdminDe('SIRET-1')).toBeTruthy();
    });

    it('retire les entités qui ne sont plus adminisitrées', async () => {
      await service.assignePerimetre(idActeur, idAdmin, [], ['SIRET-2']);

      const admin = await depotComplet.lisAdminOrganisations(idAdmin);
      expect(admin!.estAdminDe('SIRET-2')).toBeFalsy();
    });

    it('conserve les entités encore administrées', async () => {
      await service.assignePerimetre(idActeur, idAdmin, [], ['SIRET-1']);

      const admin = await depotComplet.lisAdminOrganisations(idAdmin);
      expect(admin!.estAdminDe('SIRET-2')).toBeTruthy();
    });

    it('supprime les autorisations admin sur les services des sirets retirés', async () => {
      await service.assignePerimetre(
        idActeur,
        idNouvelAdmin,
        [],
        [entite.siret]
      );

      const autorisations = await depotComplet.autorisations(idAdmin);
      expect(autorisations).toHaveLength(0);
    });

    it("publie un évènement d'admin retiré sur le bus", async () => {
      await service.assignePerimetre(
        idActeur,
        idNouvelAdmin,
        [],
        [entite.siret]
      );

      expect(
        busEvenements.aRecuUnEvenement(EvenementAdminRetireDeOrganisation)
      ).toBe(true);
      const evenement: EvenementAdminRetireDeOrganisation =
        busEvenements.recupereEvenement(EvenementAdminRetireDeOrganisation);
      expect(evenement.idActeur).toBe(idActeur);
      expect(evenement.idCible).toBe(idNouvelAdmin);
      expect(evenement.siret).toBe(entite.siret);
    });

    it('ajoute les autorisations correspondantes', async () => {
      await service.assignePerimetre(
        idActeur,
        idNouvelAdmin,
        [entite2.siret],
        []
      );

      const autorisationsAdmin: Autorisation[] =
        await depotComplet.autorisations(idNouvelAdmin);

      expect(autorisationsAdmin).toHaveLength(3);
      expect(
        autorisationsAdmin.find((a) => a.idService === idService)
      ).toBeDefined();
      expect(
        autorisationsAdmin.find((a) => a.idService === idService2)
      ).toBeDefined();
      expect(
        autorisationsAdmin.find((a) => a.idService === idService3)
      ).toBeDefined();
    });

    it("élève les droits au rôle d'admin si l'admin est un contributeur existant", async () => {
      await service.assignePerimetre(
        idActeur,
        idNouvelAdmin,
        [entite2.siret],
        []
      );

      const autorisationsAdmin: Autorisation[] =
        await depotComplet.autorisations(idNouvelAdmin);
      expect(
        autorisationsAdmin
          .find((a) => a.idService === idService3)
          ?.resumeNiveauDroit()
      ).toBe('ADMIN');
    });

    it("notifie par email l'admin nommé", async () => {
      const adaptateurMail = fabriqueAdaptateurMailMemoire();
      const envoieMessageNominationAdmin = vi.fn();
      adaptateurMail.envoieMessageNominationAdmin =
        envoieMessageNominationAdmin;
      const leService = leServiceDAdministrationDesOrgas({ adaptateurMail });

      await leService.assignePerimetre(
        idActeur,
        idNouvelAdmin,
        [entite2.siret],
        []
      );

      expect(envoieMessageNominationAdmin).toHaveBeenCalledWith(
        'nouvel-admin@mail.fr'
      );
    });

    it("publie un évènement d'admin nommé sur le bus", async () => {
      await service.assignePerimetre(
        idActeur,
        idNouvelAdmin,
        [entite2.siret],
        []
      );

      expect(
        busEvenements.aRecuUnEvenement(EvenementAdminNommeSurOrganisation)
      ).toBe(true);
      const evenement: EvenementAdminNommeSurOrganisation =
        busEvenements.recupereEvenement(EvenementAdminNommeSurOrganisation);
      expect(evenement.idActeur).toBe(idActeur);
      expect(evenement.idCible).toBe(idNouvelAdmin);
      expect(evenement.siret).toBe(entite2.siret);
    });
  });
});
