import expect from 'expect.js';
import Knex from 'knex';
import ClientPgLite from 'knex-pglite';
import 'tsx/esm'; // Pour que `knex.migrate.latest()` s'exécute dans un écosytème où il comprend typescript. Car dans les tests, `tsc` ne s'exécute jamais.
import { nouvelAdaptateur } from '../../src/adaptateurs/adaptateurPostgres.js';
import { genereUUID } from '../../src/adaptateurs/adaptateurUUID.js';
import { Autorisation } from '../../src/modeles/autorisations/autorisation.js';
import { AdaptateurPostgresTS } from '../../src/adaptateurs/adaptateurPostgresTS.js';
import fauxAdaptateurChiffrement from '../mocks/adaptateurChiffrement.js';
import { ErreurAutorisationExisteDeja } from '../../src/erreurs.js';

describe("L'adaptateur persistance Postgres", () => {
  let knex;
  let persistance;
  let persistanceTS;
  const chiffrement = fauxAdaptateurChiffrement();
  const ID_UTILISATEUR_1 = genereUUID();
  const ID_UTILISATEUR_2 = genereUUID();
  const ID_SERVICE_1 = genereUUID();

  beforeAll(async () => {
    knex = Knex({ client: ClientPgLite, dialect: 'postgres', connection: {} });
    await knex.migrate.latest();
    persistance = nouvelAdaptateur({ knexSurcharge: knex });
    persistanceTS = new AdaptateurPostgresTS({ knex, chiffrement });
  });

  afterEach(async () => {
    const tables = [
      'tags_mesures',
      'services',
      'suggestions_actions',
      'utilisateurs',
      'autorisations',
      'modeles_mesure_specifique',
      'modeles_mesure_specifique_association_aux_services',
      'admins_organisations',
    ];
    await knex.raw(`TRUNCATE ${tables.map(() => '??').join(', ')}`, tables);
  });

  afterAll(async () => {
    await knex.destroy();
  });

  async function insereAdmin(idUtilisateur, siret) {
    await knex('admins_organisations').insert({
      id_utilisateur: idUtilisateur,
      siret_hash: chiffrement.hacheSha256(siret),
      donnees: {},
    });
  }

  async function insereModeleMesureSpecifique(donnees) {
    const id = genereUUID();
    await knex('modeles_mesure_specifique').insert({
      ...donnees,
      id,
    });
    return id;
  }

  async function insereAssociationModeleMesureSpecifique(idModele, idService) {
    await knex('modeles_mesure_specifique_association_aux_services').insert({
      id_modele: idModele,
      id_service: idService,
    });
  }

  async function insereService(siretHash) {
    const idService = genereUUID();
    await persistance.sauvegardeService(idService, {}, 'service-1', siretHash);
    return idService;
  }

  async function insereUtilisateur() {
    const idUtilisateur = genereUUID();
    await persistance.ajouteUtilisateur(
      idUtilisateur,
      { email: 'unEmail' },
      'email'
    );
    return idUtilisateur;
  }

  async function ajouteEntiteAuPerimetreSuperviseur(idSuperviseur, siret) {
    await knex('superviseurs').insert({
      id_superviseur: idSuperviseur,
      siret_hash: chiffrement.hacheSha256(siret),
      donnees: await chiffrement.chiffre({ siret }),
    });
  }

  async function ajouteAdminAvecEntite(idUtilisateur, ...sirets) {
    await persistanceTS.sauvegardeAdminOrganisations({
      idUtilisateur,
      entitesAdministrees: sirets.map((s) => ({ siret: s })),
    });
  }

  async function insereAutorisation(idUtilisateur, idService) {
    const idAutorisation = genereUUID();
    const autorisation = Autorisation.NouvelleAutorisationProprietaire({
      idUtilisateur,
      idService,
    });
    await persistance.ajouteAutorisation(
      idAutorisation,
      autorisation.donneesAPersister()
    );
    return idAutorisation;
  }

  async function insereAutorisationContributeur(idUtilisateur, idService) {
    const idAutorisation = genereUUID();
    const autorisation = Autorisation.NouvelleAutorisationContributeur({
      idUtilisateur,
      idService,
    });
    await persistance.ajouteAutorisation(
      idAutorisation,
      autorisation.donneesAPersister()
    );
    return idAutorisation;
  }

  async function insereAutorisationAdmin(idUtilisateur, idService) {
    const idAutorisation = genereUUID();
    const autorisation = Autorisation.NouvelleAutorisationAdmin({
      idUtilisateur,
      idService,
    });
    await persistance.ajouteAutorisation(
      idAutorisation,
      autorisation.donneesAPersister()
    );
    return idAutorisation;
  }

  async function insereAutorisationSuperviseur(idUtilisateur, idService) {
    const idAutorisation = genereUUID();
    const autorisation = Autorisation.NouvelleAutorisationSuperviseur({
      idUtilisateur,
      idService,
    });
    await persistance.ajouteAutorisation(
      idAutorisation,
      autorisation.donneesAPersister()
    );
    return idAutorisation;
  }

  describe('concernant la lecture complète de service', () => {
    it("sait lire les suggestions d'action d'un service", async () => {
      const idService = await insereService('siret-1');
      await persistance.ajouteSuggestionAction({
        idService,
        nature: 'une nature',
      });

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].suggestions).to.eql(['une nature']);
    });

    it("sait lire les contributeurs d'un service", async () => {
      const idService = await insereService('siret-1');
      const idUtilisateur = await insereUtilisateur();
      await insereAutorisation(idUtilisateur, idService);

      const services = await persistance.servicesComplets({ idService });

      const proprietaire = services[0].utilisateurs[0];
      expect(proprietaire.id).to.be(idUtilisateur);
      expect(proprietaire.email_hash).to.be('email');
      expect(proprietaire.estAdmin).to.be(false);
      expect(proprietaire.estProprietaire).to.be(true);
    });

    it("sait dire qu'un contributeur est admin", async () => {
      const idService = await insereService('siret-1');
      const idUtilisateur = await insereUtilisateur();
      await insereAutorisationAdmin(idUtilisateur, idService);

      const services = await persistance.servicesComplets({ idService });

      const proprietaire = services[0].utilisateurs[0];
      expect(proprietaire.id).to.be(idUtilisateur);
      expect(proprietaire.estAdmin).to.be(true);
    });

    it("considère qu'un contributeur n'est pas superviseur si son autorisation ne le précise pas", async () => {
      const idService = await insereService('siret-1');
      const idUtilisateur = await insereUtilisateur();
      await persistance.ajouteAutorisation(genereUUID(), {
        idUtilisateur,
        idService,
        estProprietaire: true,
        droits: {},
      });

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].utilisateurs[0].estSuperviseur).to.be(false);
    });

    it("sait dire qu'un contributeur est superviseur", async () => {
      const idService = await insereService('siret-1');
      const idUtilisateur = await insereUtilisateur();
      await insereAutorisationSuperviseur(idUtilisateur, idService);

      const services = await persistance.servicesComplets({ idService });

      const proprietaire = services[0].utilisateurs[0];
      expect(proprietaire.id).to.be(idUtilisateur);
      expect(proprietaire.estSuperviseur).to.be(true);
    });

    it('sait lire les modèles de mesure spécifique disponible pour un service', async () => {
      const idService = await insereService('siret-1');
      const idUtilisateur = await insereUtilisateur();
      await insereAutorisation(idUtilisateur, idService);

      const idModele = genereUUID();
      await persistance.ajouteModeleMesureSpecifique(idModele, idUtilisateur, {
        description: 'Une description',
      });

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].modelesDisponiblesDeMesureSpecifique).to.eql([
        {
          id: idModele,
          donnees: { description: 'Une description' },
          idUtilisateur,
        },
      ]);
    });

    it("sait lire les tags des mesures d'un service", async () => {
      const idService = await insereService('siret-1');
      const autreService = await insereService('siret-2');
      await persistanceTS.sauvegardeTagsMesures(idService, [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'API'] },
      ]);
      await persistanceTS.sauvegardeTagsMesures(autreService, [
        { idMesure: 'RECENSEMENT.1', tags: ['Autre'] },
      ]);

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].tagsMesures).to.eql([
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'API'] },
      ]);
    });

    it("renvoie une liste vide de tags si aucune mesure du service n'est taguée", async () => {
      const idService = await insereService('siret-1');

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].tagsMesures).to.eql([]);
    });

    it('sait lire la version du service', async () => {
      const idService = await insereService('siret-1');
      const idUtilisateur = await insereUtilisateur();
      await insereAutorisation(idUtilisateur, idService);

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].versionService).to.be('v1');
    });

    it('sait indiquer si une simulation est en cours pour un service', async () => {
      const idService = await insereService('siret-1');
      await persistance.sauvegardeSimulationMigrationReferentiel(idService, {});

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].aUneSimulationMigrationReferentiel).to.be(true);
    });

    it("sait indiquer si une simulation n'est pas en cours pour un service", async () => {
      const idService = await insereService('siret-1');

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].aUneSimulationMigrationReferentiel).to.be(false);
    });

    it('sait lire en une fois les services de plusieurs SIRET', async () => {
      const idService1 = await insereService('siret-1');
      const idService2 = await insereService('siret-2');
      await insereService('siret-3');

      const services = await persistance.servicesComplets({
        hashSirets: ['siret-1', 'siret-2'],
      });

      expect(services.length).to.be(2);
      expect(services.map((s) => s.id).sort()).to.eql(
        [idService1, idService2].sort()
      );
    });

    it('donne le hash du SIRET de chaque service lu, pour pouvoir les regrouper', async () => {
      await insereService('siret-1');

      const services = await persistance.servicesComplets({
        hashSirets: ['siret-1'],
      });

      expect(services[0].siretHash).to.be('siret-1');
    });

    it('ne lit aucun service si la liste de SIRET est vide', async () => {
      await insereService('siret-1');

      const services = await persistance.servicesComplets({ hashSirets: [] });

      expect(services.length).to.be(0);
    });

    it('sait lire uniquement les services auxquels un utilisateur a accès', async () => {
      const idUtilisateur = await insereUtilisateur();
      const idAutreUtilisateur = await insereUtilisateur();
      const idService1 = await insereService('siret-1');
      const idService2 = await insereService('siret-2');
      const idServiceInaccessible = await insereService('siret-3');
      await insereAutorisation(idUtilisateur, idService1);
      await insereAutorisationContributeur(idUtilisateur, idService2);
      await insereAutorisation(idAutreUtilisateur, idServiceInaccessible);

      const services = await persistance.servicesComplets({ idUtilisateur });

      expect(services.map((s) => s.id).sort()).to.eql(
        [idService1, idService2].sort()
      );
    });

    it("sait lire, parmi les services demandés, uniquement ceux auxquels l'utilisateur a accès", async () => {
      const idUtilisateur = await insereUtilisateur();
      const idAutreUtilisateur = await insereUtilisateur();
      const idServiceDemande = await insereService('siret-1');
      const idServiceNonDemande = await insereService('siret-2');
      const idServiceInaccessible = await insereService('siret-3');
      await insereAutorisation(idUtilisateur, idServiceDemande);
      await insereAutorisation(idUtilisateur, idServiceNonDemande);
      await insereAutorisation(idAutreUtilisateur, idServiceInaccessible);

      const services = await persistance.servicesComplets({
        idUtilisateur,
        idsServices: [idServiceDemande, idServiceInaccessible],
      });

      expect(services.map((s) => s.id)).to.eql([idServiceDemande]);
    });

    it("ne lit aucun service de l'utilisateur si la liste de services demandés est vide", async () => {
      const idUtilisateur = await insereUtilisateur();
      const idService = await insereService('siret-1');
      await insereAutorisation(idUtilisateur, idService);

      const services = await persistance.servicesComplets({
        idUtilisateur,
        idsServices: [],
      });

      expect(services.length).to.be(0);
    });

    it("sait lire tous les contributeurs des services d'un utilisateur, sans ceux des autres services", async () => {
      const idUtilisateur = await insereUtilisateur();
      const idContributeur = await insereUtilisateur();
      const idEtranger = await insereUtilisateur();
      const idService = await insereService('siret-1');
      const idAutreService = await insereService('siret-2');
      await insereAutorisation(idUtilisateur, idService);
      await insereAutorisationContributeur(idContributeur, idService);
      await insereAutorisation(idEtranger, idAutreService);

      const services = await persistance.servicesComplets({ idUtilisateur });

      expect(services.length).to.be(1);
      expect(services[0].utilisateurs.map((u) => u.id).sort()).to.eql(
        [idUtilisateur, idContributeur].sort()
      );
    });

    it("ne mélange pas les suggestions et les modèles de mesure spécifique d'un service à l'autre", async () => {
      const idUtilisateur = await insereUtilisateur();
      const idEtranger = await insereUtilisateur();
      const idService = await insereService('siret-1');
      const idAutreService = await insereService('siret-2');
      await insereAutorisation(idUtilisateur, idService);
      await insereAutorisation(idEtranger, idAutreService);
      const idModele = genereUUID();
      await persistance.ajouteModeleMesureSpecifique(idModele, idUtilisateur, {
        description: 'Le mien',
      });
      await persistance.ajouteModeleMesureSpecifique(genereUUID(), idEtranger, {
        description: 'Celui d’un autre',
      });
      await persistance.ajouteSuggestionAction({
        idService,
        nature: 'la mienne',
      });
      await persistance.ajouteSuggestionAction({
        idService: idAutreService,
        nature: 'celle d’un autre',
      });

      const services = await persistance.servicesComplets({ idUtilisateur });

      expect(services.length).to.be(1);
      expect(services[0].suggestions).to.eql(['la mienne']);
      expect(
        services[0].modelesDisponiblesDeMesureSpecifique.map((m) => m.id)
      ).to.eql([idModele]);
    });

    it('ne lit pas les suggestions déjà acquittées', async () => {
      const idService = await insereService('siret-1');
      await persistance.ajouteSuggestionAction({
        idService,
        nature: 'une nature',
      });
      await knex('suggestions_actions')
        .where({ id_service: idService })
        .update({ date_acquittement: new Date() });

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].suggestions).to.eql([]);
    });

    it('donne des listes vides pour un service sans contributeur, ni suggestion, ni modèle', async () => {
      const idService = await insereService('siret-1');

      const services = await persistance.servicesComplets({ idService });

      expect(services[0].utilisateurs).to.eql([]);
      expect(services[0].suggestions).to.eql([]);
      expect(services[0].modelesDisponiblesDeMesureSpecifique).to.eql([]);
    });

    it('sait lire tous les services avec leurs contributeurs', async () => {
      const idUtilisateur1 = await insereUtilisateur();
      const idUtilisateur2 = await insereUtilisateur();
      const idService1 = await insereService('siret-1');
      const idService2 = await insereService('siret-2');
      await insereAutorisation(idUtilisateur1, idService1);
      await insereAutorisation(idUtilisateur2, idService2);

      const services = await persistance.servicesComplets({ tous: true });

      const contributeursParService = Object.fromEntries(
        services.map((s) => [s.id, s.utilisateurs.map((u) => u.id)])
      );
      expect(contributeursParService).to.eql({
        [idService1]: [idUtilisateur1],
        [idService2]: [idUtilisateur2],
      });
    });

    it('refuse une configuration de lecture vide', async () => {
      let erreur;
      try {
        await persistance.servicesComplets({});
      } catch (e) {
        erreur = e;
      }

      expect(erreur.message).to.contain(
        'La configuration passée pour la lecture de service est invalide'
      );
    });
  });

  describe('concernant le dénombrement des services et utilisateurs par SIRET', () => {
    it('compte les services de chaque SIRET demandé', async () => {
      await insereService('siret-1');
      await insereService('siret-1');
      await insereService('siret-2');

      const denombrements =
        await persistance.denombreServicesEtUtilisateursParSiret([
          'siret-1',
          'siret-2',
        ]);

      const nombreServicesParSiret = Object.fromEntries(
        denombrements.map((d) => [d.siretHash, d.nombreServices])
      );
      expect(nombreServicesParSiret).to.eql({ 'siret-1': 2, 'siret-2': 1 });
    });

    it('compte une seule fois un utilisateur ayant accès à plusieurs services du SIRET', async () => {
      const idService1 = await insereService('siret-1');
      const idService2 = await insereService('siret-1');
      const idProprietaire = await insereUtilisateur();
      const idContributeur = await insereUtilisateur();
      await insereAutorisation(idProprietaire, idService1);
      await insereAutorisation(idProprietaire, idService2);
      await insereAutorisationContributeur(idContributeur, idService2);

      const [denombrement] =
        await persistance.denombreServicesEtUtilisateursParSiret(['siret-1']);

      expect(denombrement.nombreUtilisateurs).to.be(2);
    });

    it('compte une seule fois un service partagé entre plusieurs utilisateurs', async () => {
      const idService = await insereService('siret-1');
      await insereAutorisation(await insereUtilisateur(), idService);
      await insereAutorisationContributeur(
        await insereUtilisateur(),
        idService
      );

      const [denombrement] =
        await persistance.denombreServicesEtUtilisateursParSiret(['siret-1']);

      expect(denombrement.nombreServices).to.be(1);
    });

    it('ignore les services des SIRET non demandés', async () => {
      await insereService('siret-1');
      await insereService('siret-2');

      const denombrements =
        await persistance.denombreServicesEtUtilisateursParSiret(['siret-1']);

      expect(denombrements.map((d) => d.siretHash)).to.eql(['siret-1']);
    });
  });

  describe('concernant la lecture de plusieurs utilisateurs', () => {
    it('sait lire en une fois les utilisateurs demandés', async () => {
      const idUtilisateur1 = await insereUtilisateur();
      const idUtilisateur2 = await insereUtilisateur();
      await insereUtilisateur();

      const utilisateurs = await persistance.utilisateursAvecIds([
        idUtilisateur1,
        idUtilisateur2,
      ]);

      expect(utilisateurs.length).to.be(2);
      expect(utilisateurs.map((u) => u.id).sort()).to.eql(
        [idUtilisateur1, idUtilisateur2].sort()
      );
    });

    it('laisse les données chiffrées, comme la lecture unitaire', async () => {
      const idUtilisateur = await insereUtilisateur();

      const [utilisateur] = await persistance.utilisateursAvecIds([
        idUtilisateur,
      ]);

      expect(utilisateur.donnees).to.eql({ email: 'unEmail' });
      expect(utilisateur.emailHash).to.be('email');
    });

    it("ne lit aucun utilisateur si la liste d'identifiants est vide", async () => {
      await insereUtilisateur();

      const utilisateurs = await persistance.utilisateursAvecIds([]);

      expect(utilisateurs.length).to.be(0);
    });

    it('ignore les identifiants qui ne correspondent à aucun utilisateur', async () => {
      const idUtilisateur = await insereUtilisateur();

      const utilisateurs = await persistance.utilisateursAvecIds([
        idUtilisateur,
        genereUUID(),
      ]);

      expect(utilisateurs.length).to.be(1);
      expect(utilisateurs[0].id).to.be(idUtilisateur);
    });
  });

  describe('concernant la lecture des modèles de mesure spécifique', () => {
    it("sait lire les modèles de mesure spécifique d'un utilisateur", async () => {
      const idModele1 = await insereModeleMesureSpecifique({
        id_utilisateur: ID_UTILISATEUR_1,
        donnees: {},
      });
      await insereModeleMesureSpecifique({
        id_utilisateur: ID_UTILISATEUR_2,
        donnees: {},
      });

      const modeles =
        await persistance.lisModelesMesureSpecifiquePourUtilisateur(
          ID_UTILISATEUR_1
        );

      expect(modeles).to.eql([
        {
          id: idModele1,
          id_utilisateur: ID_UTILISATEUR_1,
          donnees: {},
          ids_services_associes: [],
        },
      ]);
    });

    it('sait lire les services associés', async () => {
      const idModele = await insereModeleMesureSpecifique({
        id_utilisateur: ID_UTILISATEUR_1,
        donnees: {},
      });

      const idService = genereUUID();
      await insereAssociationModeleMesureSpecifique(idModele, idService);

      const modeles =
        await persistance.lisModelesMesureSpecifiquePourUtilisateur(
          ID_UTILISATEUR_1
        );

      expect(modeles[0].ids_services_associes).to.eql([idService]);
    });
  });

  describe("concernant la suppression d'un modèle de mesure spécifique", () => {
    it('supprime le modèle', async () => {
      const idModele = await insereModeleMesureSpecifique({
        id_utilisateur: ID_UTILISATEUR_1,
        donnees: {},
      });

      await persistance.supprimeModeleMesureSpecifique(idModele);

      const modeles =
        await persistance.lisModelesMesureSpecifiquePourUtilisateur(
          ID_UTILISATEUR_1
        );
      expect(modeles).to.eql([]);
    });

    it('supprime ses associations à des services', async () => {
      const idModele = await insereModeleMesureSpecifique({
        id_utilisateur: ID_UTILISATEUR_1,
        donnees: {},
      });
      const idService = genereUUID();
      await insereAssociationModeleMesureSpecifique(idModele, idService);

      await persistance.supprimeModeleMesureSpecifique(idModele);

      const associations = await knex(
        'modeles_mesure_specifique_association_aux_services'
      ).select();
      expect(associations).to.eql([]);
    });
  });

  describe("concernant la suppression d'association entre des modèles de mesure spécifique appartenant à un utilisateur et un service", () => {
    it('supprime les associations', async () => {
      const idModele = await insereModeleMesureSpecifique({
        id_utilisateur: ID_UTILISATEUR_1,
        donnees: {},
      });
      await insereAssociationModeleMesureSpecifique(idModele, ID_SERVICE_1);

      await persistance.supprimeAssociationModelesMesureSpecifiquePourUtilisateurSurService(
        ID_UTILISATEUR_1,
        ID_SERVICE_1
      );

      const associations = await knex(
        'modeles_mesure_specifique_association_aux_services'
      ).select();
      expect(associations).to.eql([]);
    });
  });

  describe("concernant l'ajout multiple de modèles de mesure specifique", () => {
    it('ajoute les modèles', async () => {
      const idMod1 = genereUUID();
      const idMod2 = genereUUID();
      const modelesAAjouter = {
        [idMod1]: { description: 'mod1' },
        [idMod2]: { description: 'mod2' },
      };

      await persistance.ajoutePlusieursModelesMesureSpecifique(
        ID_UTILISATEUR_1,
        modelesAAjouter
      );

      const modeles =
        await persistance.lisModelesMesureSpecifiquePourUtilisateur(
          ID_UTILISATEUR_1
        );
      const idModelesSauvegardes = modeles.map((m) => m.id);
      expect(modeles.length).to.be(2);
      expect(idModelesSauvegardes.includes(idMod1)).to.be(true);
      expect(idModelesSauvegardes.includes(idMod2)).to.be(true);
    });
  });

  describe("concernant l'ajout multiple d'activités de mesure", () => {
    it("reste robuste en cas de demande d'ajout vide", async () => {
      try {
        await persistance.ajouteActivitesMesure([]);
      } catch {
        assert.fail("L'appel n'aurait pas dû lever d'exception");
      }
    });
  });

  describe("concernant la recherche des contributeurs des services d'un propriétaire", () => {
    it('retourne les contributeurs de tous les services', async () => {
      const idService = await insereService('siret-1');
      const idServicePasProprietaire = await insereService('siret-1');
      const proprietaire = await insereUtilisateur();
      const autreContributeur = await insereUtilisateur();
      await insereAutorisation(proprietaire, idService);
      await insereAutorisation(autreContributeur, idService);
      await insereAutorisationContributeur(
        proprietaire,
        idServicePasProprietaire
      );

      const lesContributeurs =
        await persistance.contributeursDesServicesDe(proprietaire);

      expect(lesContributeurs.length).to.be(1);
      expect(lesContributeurs[0].id).to.be(autreContributeur);
    });

    it('exclue les autorisations admin dans un souci de confidentialité', async () => {
      const idService = await insereService('siret-1');
      const proprietaire = await insereUtilisateur();
      await insereAutorisation(proprietaire, idService);
      const admin = await insereUtilisateur();
      await insereAutorisationAdmin(admin, idService);

      const lesContributeurs =
        await persistance.contributeursDesServicesDe(proprietaire);

      expect(lesContributeurs.length).to.be(0);
    });

    it('exclue les autorisations superviseur dans un souci de confidentialité', async () => {
      const idService = await insereService('siret-1');
      const proprietaire = await insereUtilisateur();
      await insereAutorisation(proprietaire, idService);
      const superviseur = await insereUtilisateur();
      await insereAutorisationSuperviseur(superviseur, idService);

      const lesContributeurs =
        await persistance.contributeursDesServicesDe(proprietaire);

      expect(lesContributeurs.length).to.be(0);
    });
  });

  describe('concernant la lecture des utilisateurs administrés par un utilisateur', () => {
    let u1;
    let u2;
    let admin;
    let autreAdmin;
    let idService1;
    let idService2;
    let idAutorisationU2;

    beforeEach(async () => {
      idService1 = await insereService(chiffrement.hacheSha256('siret-1'));
      idService2 = await insereService(chiffrement.hacheSha256('siret-1'));
      u1 = await insereUtilisateur();
      u2 = await insereUtilisateur();
      admin = await insereUtilisateur();
      autreAdmin = await insereUtilisateur();
      await insereAutorisation(u1, idService1);
      idAutorisationU2 = await insereAutorisation(u2, idService2);
      await insereAutorisation(u1, idService2);
      await insereAutorisationAdmin(admin, idService1);
      await insereAutorisationAdmin(admin, idService2);
    });

    it("retourne les contributeurs des services sur lesquels l'utilisateur est admin", async () => {
      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.map((u) => u.id)).to.contain(u1);
      expect(utilisateurs.map((u) => u.id)).to.contain(u2);
    });

    it("ne retourne pas l'utilisateur admin lui-même", async () => {
      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.map((u) => u.id)).not.to.contain(admin);
    });

    it("ne retourne pas un utilisateur qui n'est que superviseur des services administrés", async () => {
      const superviseur = await insereUtilisateur();
      await insereAutorisationSuperviseur(superviseur, idService1);

      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.map((u) => u.id)).not.to.contain(superviseur);
    });

    it("ne précise pas les autorisations de superviseur d'un utilisateur aussi contributeur", async () => {
      const superviseur = await insereUtilisateur();
      await insereAutorisationSuperviseur(superviseur, idService1);
      await insereAutorisationContributeur(superviseur, idService2);

      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      const { autorisations } = utilisateurs.find((u) => u.id === superviseur);
      expect(autorisations.map((a) => a.idService)).to.eql([idService2]);
    });

    it('retourne les contributeurs sans doublon', async () => {
      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.length).to.be(2);
    });

    it("retourne les admin même si aucun service n'existe sur le siret administré", async () => {
      await insereAdmin(autreAdmin, 'siret-2');
      await insereAdmin(autreAdmin, 'siret-3');
      await insereAdmin(admin, 'siret-1');
      await insereAdmin(admin, 'siret-2');

      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.length).to.be(3);
      expect(utilisateurs.find((u) => u.id === autreAdmin).nombreEntites).to.be(
        1
      );
    });

    it("précise si le contributeur est admin sur une entité du périmètre de l'admin appelant", async () => {
      await insereAdmin(admin, 'siret-1');
      await insereAdmin(u1, 'siret-1');
      await insereAdmin(u2, 'siret-pas-géré-par-admin');

      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.find((u) => u.id === u1).estAdmin).to.be(true);
      expect(utilisateurs.find((u) => u.id === u2).estAdmin).to.be(false);
    });

    it("précise le nombre d'entités distinctes du périmètre de l'admin appelant sur lesquelles l'utilisateur a un service", async () => {
      await insereAdmin(admin, 'siret-1');
      const idServicePasAdministre = await insereService('autre-siret');
      await insereAutorisation(u1, idServicePasAdministre);

      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.find((u) => u.id === u1).nombreEntites).to.be(1);
    });

    it("précise le nombre d'entités distinctes du périmètre de l'admin appelant sur lesquelles l'utilisateur a un service ou est admin", async () => {
      await insereAdmin(autreAdmin, 'siret-1');
      await insereAdmin(autreAdmin, 'siret-2');
      await insereAdmin(autreAdmin, 'siret-3');
      await insereAdmin(admin, 'siret-1');
      await insereAdmin(admin, 'siret-2');
      const idServicePasAdministre = await insereService('autre-siret');
      await insereAutorisation(autreAdmin, idServicePasAdministre);
      await insereAutorisationAdmin(autreAdmin, idService1);
      await insereAutorisationAdmin(autreAdmin, idService2);

      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.find((u) => u.id === autreAdmin).nombreEntites).to.be(
        2
      );
    });

    it("précise les autorisations de service du périmètre de l'admin appelant sur lesquels l'utilisateur est contributeur", async () => {
      await insereAdmin(admin, 'siret-1');
      const idServicePasAdministre = await insereService('autre-siret');
      await insereAutorisation(u1, idServicePasAdministre);

      const utilisateurs = await persistance.utilisateursAdministresPar(admin);

      expect(utilisateurs.find((u) => u.id === u1).autorisations.length).to.be(
        2
      );
      const autorisationsU2 = utilisateurs.find(
        (u) => u.id === u2
      ).autorisations;
      expect(autorisationsU2.length).to.be(1);
      expect(autorisationsU2[0]).to.eql({
        estAdmin: false,
        estSuperviseur: false,
        estProprietaire: true,
        id: idAutorisationU2,
        idService: idService2,
        idUtilisateur: u2,
        droits: {
          CONTACTS: 2,
          DECRIRE: 2,
          HOMOLOGUER: 2,
          RISQUES: 2,
          SECURISER: 2,
        },
      });
    });
  });

  describe('concernant la lecture des utilisateurs supervisés par un utilisateur', () => {
    let superviseur;
    let admin1;
    let admin2;

    beforeEach(async () => {
      superviseur = await insereUtilisateur();
      admin1 = await insereUtilisateur();
      admin2 = await insereUtilisateur();
      await ajouteEntiteAuPerimetreSuperviseur(superviseur, 'siret-1');
      await ajouteAdminAvecEntite(admin1, 'siret-1');
      await ajouteAdminAvecEntite(admin2, 'siret-1');
    });

    it('retourne les administrateurs sur le périmètre du superviseur', async () => {
      const admins = await persistance.utilisateursSupervisesPar(superviseur);

      expect(admins.map((u) => u.id)).to.contain(admin1);
      expect(admins.map((u) => u.id)).to.contain(admin2);
    });

    it("ne retourne pas l'utilisateur superviseur lui-même, même s'il est admin", async () => {
      // C'est un cas rare, mais certains superviseurs seront aussi admin
      await ajouteAdminAvecEntite(superviseur, 'siret-1');

      const admins = await persistance.utilisateursSupervisesPar(superviseur);

      expect(admins.map((u) => u.id)).not.to.contain(superviseur);
    });

    it('retourne les admins sans doublon', async () => {
      // superviseur supervise déjà siret-1
      await ajouteEntiteAuPerimetreSuperviseur(superviseur, 'siret-2');
      await ajouteAdminAvecEntite(admin1, 'siret-1', 'siret-2');
      await ajouteAdminAvecEntite(admin2, 'siret-1');

      const admins = await persistance.utilisateursSupervisesPar(superviseur);

      expect(admins.length).to.be(2);
    });

    it("précise le nombre d'entités distinctes du périmètre du superviseur sur lesquelles l'utilisateur est administrateur", async () => {
      const admins = await persistance.utilisateursSupervisesPar(superviseur);

      expect(admins.find((u) => u.id === admin1).nombreEntites).to.be(1);
      expect(admins.find((u) => u.id === admin2).nombreEntites).to.be(1);
    });

    it("précise les donnees de l'utilisateur correspondant", async () => {
      const admins = await persistance.utilisateursSupervisesPar(superviseur);

      expect(admins.find((u) => u.id === admin1).donnees).to.eql({
        email: 'unEmail',
      });
    });

    it("précise les autorisations de service du périmètre du superviseur sur lesquels l'utilisateur est contributeur", async () => {
      const idServiceAdministre = await insereService(
        chiffrement.hacheSha256('siret-1')
      );
      const idServicePasAdministre = await insereService(
        chiffrement.hacheSha256('autre-siret')
      );
      await insereAutorisationAdmin(admin1, idServicePasAdministre);
      const idAutorisation = await insereAutorisationAdmin(
        admin1,
        idServiceAdministre
      );

      const admins = await persistance.utilisateursSupervisesPar(superviseur);

      expect(admins.find((u) => u.id === admin2).autorisations.length).to.be(0);
      expect(admins.find((u) => u.id === admin1).autorisations.length).to.be(1);
      const autorisationsAdmin = admins.find(
        (u) => u.id === admin1
      ).autorisations;
      expect(autorisationsAdmin.length).to.be(1);
      expect(autorisationsAdmin[0]).to.eql({
        estAdmin: true,
        estSuperviseur: false,
        estProprietaire: true,
        id: idAutorisation,
        idService: idServiceAdministre,
        idUtilisateur: admin1,
        droits: {
          CONTACTS: 2,
          DECRIRE: 2,
          HOMOLOGUER: 2,
          RISQUES: 2,
          SECURISER: 2,
        },
      });
    });
  });

  describe('concernant la lecture des notifications de nouveauté', () => {
    it('indique si une nouveauté est lue', async () => {
      const idUtilisateur = genereUUID();
      await knex('notifications_nouveaute').insert({
        id_utilisateur: idUtilisateur,
        id_nouveaute: 'N1',
        date_lecture: new Date(),
      });
      await knex('notifications_nouveaute').insert({
        id_utilisateur: idUtilisateur,
        id_nouveaute: 'N2',
        date_lecture: null,
      });

      const nouveautes =
        await persistance.nouveautesPourUtilisateur(idUtilisateur);

      expect(nouveautes.find((n) => n.id === 'N1').lue).to.be(true);
      expect(nouveautes.find((n) => n.id === 'N2').lue).to.be(false);
    });

    it('indique si une nouveauté est supprimée', async () => {
      const idUtilisateur = genereUUID();
      await knex('notifications_nouveaute').insert({
        id_utilisateur: idUtilisateur,
        id_nouveaute: 'N1',
        date_suppression: new Date(),
      });
      await knex('notifications_nouveaute').insert({
        id_utilisateur: idUtilisateur,
        id_nouveaute: 'N2',
        date_suppression: null,
      });

      const nouveautes =
        await persistance.nouveautesPourUtilisateur(idUtilisateur);

      expect(nouveautes.find((n) => n.id === 'N1').supprimee).to.be(true);
      expect(nouveautes.find((n) => n.id === 'N2').supprimee).to.be(false);
    });

    it('conserve une ligne existante en ajoutant la date de lecture', async () => {
      const idUtilisateur = genereUUID();
      await knex('notifications_nouveaute').insert({
        id_utilisateur: idUtilisateur,
        id_nouveaute: 'N1',
        date_suppression: new Date(),
      });

      await persistance.marqueNouveauteLue(idUtilisateur, 'N1');

      const nouveautes =
        await persistance.nouveautesPourUtilisateur(idUtilisateur);
      expect(nouveautes[0].supprimee).to.be(true);
      expect(nouveautes[0].lue).to.be(true);
    });
  });

  describe('concernant la suppression des notifications de nouveauté', () => {
    it('enregistre la date de suppression', async () => {
      const idUtilisateur = genereUUID();

      await persistance.marqueNouveauteSupprimee(idUtilisateur, 'N1');

      const nouveautes =
        await persistance.nouveautesPourUtilisateur(idUtilisateur);
      expect(nouveautes[0].supprimee).to.be(true);
    });

    it('conserve une ligne existante en ajoutant la date de suppression', async () => {
      const idUtilisateur = genereUUID();
      await knex('notifications_nouveaute').insert({
        id_utilisateur: idUtilisateur,
        id_nouveaute: 'N1',
        date_lecture: new Date(),
      });

      await persistance.marqueNouveauteSupprimee(idUtilisateur, 'N1');

      const nouveautes =
        await persistance.nouveautesPourUtilisateur(idUtilisateur);
      expect(nouveautes[0].supprimee).to.be(true);
      expect(nouveautes[0].lue).to.be(true);
    });
  });

  describe('concernant les versions de service utilisées par un utilisateur', () => {
    async function insereServiceEnVersion(versionService) {
      const idService = genereUUID();
      await persistance.sauvegardeService(
        idService,
        {},
        'service-1',
        'siret-1',
        versionService
      );
      return idService;
    }

    it('donne sans doublon les versions des services auxquels il a accès', async () => {
      const idUtilisateur = await insereUtilisateur();
      const idServiceV1 = await insereServiceEnVersion('v1');
      const idAutreServiceV1 = await insereServiceEnVersion('v1');
      const idServiceV2 = await insereServiceEnVersion('v2');
      await insereAutorisation(idUtilisateur, idServiceV1);
      await insereAutorisation(idUtilisateur, idAutreServiceV1);
      await insereAutorisationContributeur(idUtilisateur, idServiceV2);

      const versions =
        await persistance.versionsServiceUtiliseesParUtilisateur(idUtilisateur);

      expect(versions.sort()).to.eql(['v1', 'v2']);
    });

    it('ignore les services des autres utilisateurs', async () => {
      const idUtilisateur = await insereUtilisateur();
      const idAutreUtilisateur = await insereUtilisateur();
      const idServiceV1 = await insereServiceEnVersion('v1');
      const idServiceV2 = await insereServiceEnVersion('v2');
      await insereAutorisation(idUtilisateur, idServiceV1);
      await insereAutorisation(idAutreUtilisateur, idServiceV2);

      const versions =
        await persistance.versionsServiceUtiliseesParUtilisateur(idUtilisateur);

      expect(versions).to.eql(['v1']);
    });

    it('ne donne aucune version à un utilisateur sans service', async () => {
      const idUtilisateur = await insereUtilisateur();

      const versions =
        await persistance.versionsServiceUtiliseesParUtilisateur(idUtilisateur);

      expect(versions).to.eql([]);
    });
  });

  describe("concernant la lecture des autorisations d'un utilisateur", () => {
    it('donne toutes ses autorisations, avec leurs données et leur identifiant', async () => {
      const idUtilisateur = await insereUtilisateur();
      const idService1 = await insereService('siret-1');
      const idService2 = await insereService('siret-2');
      const idAutorisation1 = await insereAutorisation(
        idUtilisateur,
        idService1
      );
      const idAutorisation2 = await insereAutorisationContributeur(
        idUtilisateur,
        idService2
      );

      const autorisations = await persistance.autorisations(idUtilisateur);

      const parId = Object.fromEntries(autorisations.map((a) => [a.id, a]));
      expect(Object.keys(parId).sort()).to.eql(
        [idAutorisation1, idAutorisation2].sort()
      );
      expect(parId[idAutorisation1].idService).to.be(idService1);
      expect(parId[idAutorisation1].estProprietaire).to.be(true);
      expect(parId[idAutorisation2].idService).to.be(idService2);
      expect(parId[idAutorisation2].estProprietaire).to.be(false);
    });

    it('ignore les autorisations des autres utilisateurs', async () => {
      const idUtilisateur = await insereUtilisateur();
      const idAutreUtilisateur = await insereUtilisateur();
      const idService = await insereService('siret-1');
      const idAutorisation = await insereAutorisation(idUtilisateur, idService);
      await insereAutorisationContributeur(idAutreUtilisateur, idService);

      const autorisations = await persistance.autorisations(idUtilisateur);

      expect(autorisations.map((a) => a.id)).to.eql([idAutorisation]);
    });

    it("ne donne aucune autorisation à un utilisateur qui n'en a pas", async () => {
      const idUtilisateur = await insereUtilisateur();

      const autorisations = await persistance.autorisations(idUtilisateur);

      expect(autorisations).to.eql([]);
    });
  });

  describe("concernant l'unicité des autorisations", () => {
    it("refuse une seconde autorisation pour le même utilisateur sur le même service, en signalant qu'elle existe déjà", async () => {
      const idUtilisateur = await insereUtilisateur();
      const idService = await insereService('siret-1');
      await insereAutorisationAdmin(idUtilisateur, idService);

      let erreur;
      try {
        await insereAutorisationAdmin(idUtilisateur, idService);
      } catch (e) {
        erreur = e;
      }

      expect(erreur).to.be.an(ErreurAutorisationExisteDeja);
      expect(erreur.message).to.equal("L'autorisation existe déjà");
      expect(await persistance.autorisations(idUtilisateur)).to.have.length(1);
    });

    it('accepte des autorisations du même utilisateur sur des services différents', async () => {
      const idUtilisateur = await insereUtilisateur();
      const idService1 = await insereService('siret-1');
      const idService2 = await insereService('siret-2');

      await insereAutorisationAdmin(idUtilisateur, idService1);
      await insereAutorisationAdmin(idUtilisateur, idService2);

      expect(await persistance.autorisations(idUtilisateur)).to.have.length(2);
    });
  });
});
