import expect from 'expect.js';
import { ajoutContributeurSurServices } from '../../../src/modeles/autorisations/ajoutContributeurSurServices.js';
import { depotVide } from '../../depots/depotVide.js';
import { fabriqueAdaptateurMailMemoire } from '../../../src/adaptateurs/adaptateurMailMemoire.js';
import { fabriqueAdaptateurTrackingMemoire } from '../../../src/adaptateurs/adaptateurTrackingMemoire.js';
import { EchecAutorisation, EchecEnvoiMessage } from '../../../src/erreurs.js';
import { unUtilisateur } from '../../constructeurs/constructeurUtilisateur.js';
import { unService } from '../../constructeurs/constructeurService.js';
import { tousDroitsEnEcriture } from '../../../src/modeles/autorisations/gestionDroits.js';
import { uneAutorisation } from '../../constructeurs/constructeurAutorisation.js';
import { fabriqueBusPourLesTests } from '../../bus/aides/busPourLesTests.js';
import EvenementInvitationUtilisateurEnvoyee from '../../../src/bus/evenementInvitationUtilisateurEnvoyee.js';
import { EvenementContributeurAjoute } from '../../../src/bus/evenementContributeurAjoute.js';

describe("L'ajout d'un contributeur sur des services", () => {
  const unEmetteur = (idUtilisateur) =>
    unUtilisateur().avecId(idUtilisateur).construis();
  const leService = (id) =>
    unService().avecId(id).avecNomService('Nom Service').construis();

  const peutGererContributeurs = uneAutorisation().deProprietaire().construis();
  const utilisateur = {
    id: '999',
    genereToken: () => 'un token',
    accepteCGU: () => true,
  };

  let depotDonnees;
  let adaptateurMail;
  let adaptateurTracking;
  let busEvenements;

  beforeEach(async () => {
    busEvenements = fabriqueBusPourLesTests();
    depotDonnees = await depotVide();
    depotDonnees.autorisationExiste = async () => false;
    depotDonnees.autorisationPour = async () => peutGererContributeurs;
    depotDonnees.utilisateurAvecEmail = async () => utilisateur;
    depotDonnees.ajouteContributeurAuService = async () => {};

    const utilisateurCourant = { prenomNom: () => '' };
    depotDonnees.utilisateur = async () => utilisateurCourant;

    const service = { nomService: () => '' };
    depotDonnees.service = async () => service;

    adaptateurMail = fabriqueAdaptateurMailMemoire();
    adaptateurMail.envoieMessageInvitationContribution = async () => {};

    adaptateurTracking = fabriqueAdaptateurTrackingMemoire();
  });

  it("vérifie que l'utilisateur a le droit d'ajouter un contributeur à *tous* les services demandés", async () => {
    const autorisationsInterrogees = [];
    depotDonnees.autorisationPour = async (idUtilisateur, idService) => {
      autorisationsInterrogees.push({ idUtilisateur, idService });
      return peutGererContributeurs;
    };

    await ajoutContributeurSurServices({
      depotDonnees,
      adaptateurMail,
      adaptateurTracking,
      busEvenements,
    }).executer(
      'jean.dupont@mail.fr',
      [leService('123'), leService('888')],
      tousDroitsEnEcriture(),
      unEmetteur('456')
    );

    expect(autorisationsInterrogees).to.eql([
      { idUtilisateur: '456', idService: '123' },
      { idUtilisateur: '456', idService: '888' },
    ]);
  });

  it("lève une exception si l'utilisateur n'a pas le droit d'ajouter un contributeur", async () => {
    const sansGestionContributeur = uneAutorisation()
      .deContributeur()
      .construis();
    depotDonnees.autorisationPour = async () => sansGestionContributeur;

    try {
      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
      }).executer(
        'jean.dupont@mail.fr',
        [leService('123')],
        tousDroitsEnEcriture(),
        unEmetteur()
      );

      expect().to.fail("L'ajout aurait dû lever une exception");
    } catch (e) {
      expect(e).to.be.an(EchecAutorisation);
    }
  });

  describe('si le contributeur existe déjà', () => {
    beforeEach(() => {
      const contributeur = { id: 'D1', email: 'jean.dupont@mail.fr' };
      const utilisateurCourant = {
        id: 'A1',
        prenomNom: () => 'Utilisateur Courant',
      };
      const service = { id: '123', nomService: () => 'Nom Service' };

      depotDonnees.utilisateurAvecEmail = async () => contributeur;
      depotDonnees.utilisateur = async () => utilisateurCourant;
      depotDonnees.service = async () => service;
    });

    describe("si le contributeur n'a pas déjà été invité", () => {
      it('envoie un email de notification au contributeur', async () => {
        let emailEnvoye = false;
        adaptateurMail.envoieMessageInvitationContribution = async (
          destinataire,
          prenomNomEmetteur,
          nbServices
        ) => {
          emailEnvoye = { destinataire, prenomNomEmetteur, nbServices };
        };

        await ajoutContributeurSurServices({
          depotDonnees,
          adaptateurMail,
          adaptateurTracking,
          busEvenements,
        }).executer(
          'jean.dupont@mail.fr',
          [leService('123'), [leService('888')]],
          tousDroitsEnEcriture(),
          unEmetteur()
        );

        expect(emailEnvoye.destinataire).to.be('jean.dupont@mail.fr');
        expect(emailEnvoye.prenomNomEmetteur).to.be(
          'jean.dujardin@beta.gouv.com'
        );
        expect(emailEnvoye.nbServices).to.be(2);
      });
    });

    describe('si le contributeur a déjà été invité sur *tous* les services', () => {
      beforeEach(() => {
        depotDonnees.autorisationExiste = async () => true;
      });

      it("n'envoie aucun email au contributeur", async () => {
        const emailEnvoye = { inscription: false, contribution: false };

        adaptateurMail.envoieMessageInvitationContribution = async () => {
          emailEnvoye.contribution = true;
        };
        adaptateurMail.envoieMessageInvitationInscription = async () => {
          emailEnvoye.inscription = true;
        };

        await ajoutContributeurSurServices({
          depotDonnees,
          adaptateurMail,
          adaptateurTracking,
        }).executer(
          'jean.dupont@mail.fr',
          [leService('123')],
          tousDroitsEnEcriture(),
          unEmetteur()
        );

        expect(emailEnvoye.inscription).to.be(false);
        expect(emailEnvoye.contribution).to.be(false);
      });
    });

    it("publie un événement de 'Contributeur Ajouté Aux Services'", async () => {
      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        [leService('123')],
        tousDroitsEnEcriture(),
        unEmetteur('A1')
      );

      expect(busEvenements.aRecuUnEvenement(EvenementContributeurAjoute)).to.be(
        true
      );
      const evenement = busEvenements.recupereEvenement(
        EvenementContributeurAjoute
      );
      expect(evenement.acteur.id).to.be('A1');
      expect(evenement.destinataire.id).to.be('D1');
      expect(evenement.services.map((s) => s.id)).to.eql(['123']);
    });
  });

  describe('si le contributeur a déjà été invité sur *certains* services', () => {
    it('ajoute le contributeur seulement sur les services manquants', async () => {
      const existePour123MaisPas888 = async (_, idService) =>
        idService === '123';

      depotDonnees.autorisationExiste = existePour123MaisPas888;

      const autorisations = [];
      depotDonnees.ajouteContributeurAuService = async (
        nouvelleAutorisation
      ) => {
        autorisations.push(nouvelleAutorisation);
      };

      const deuxServices = [leService('123'), leService('888')];
      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        deuxServices,
        tousDroitsEnEcriture(),
        unEmetteur()
      );

      expect(autorisations.length).to.be(1);
      const [a] = autorisations;
      expect(a.idUtilisateur).to.be('999');
      expect(a.idService).to.be('888');
    });

    it('envoie un email ne mentionnant que les nouveaux services ciblés', async () => {
      const existePour123MaisPas888 = async (_, idService) =>
        idService === '123';
      depotDonnees.autorisationExiste = existePour123MaisPas888;

      let nbServicesMentionnes = 0;
      adaptateurMail.envoieMessageInvitationContribution = async (
        _,
        __,
        nbServices
      ) => {
        nbServicesMentionnes = nbServices;
      };

      const deuxServices = [leService('123'), leService('888')];
      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        deuxServices,
        tousDroitsEnEcriture(),
        unEmetteur()
      );

      expect(nbServicesMentionnes).to.be(1);
    });

    it("publie un événement de 'Contributeur Ajouté Aux Services' uniquement pour les nouveaux services ciblés", async () => {
      const existePour123MaisPas888 = async (_, idService) =>
        idService === '123';
      depotDonnees.autorisationExiste = existePour123MaisPas888;

      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        [leService('123'), leService('888')],
        tousDroitsEnEcriture(),
        unEmetteur()
      );

      expect(busEvenements.aRecuUnEvenement(EvenementContributeurAjoute)).to.be(
        true
      );
      const evenement = busEvenements.recupereEvenement(
        EvenementContributeurAjoute
      );
      expect(evenement.services.map((s) => s.id)).to.eql(['888']);
    });
  });

  describe("si le contributeur n'existe pas déjà", () => {
    let contributeurCree;

    beforeEach(() => {
      let utilisateurInexistant;
      depotDonnees.utilisateurAvecEmail = async () => utilisateurInexistant;
      contributeurCree = { id: '789', email: 'jean.dupont@mail.fr' };
      depotDonnees.nouvelUtilisateur = async () => contributeurCree;
    });

    it('demande au dépôt de le créer', async () => {
      let emailAjoute;

      depotDonnees.nouvelUtilisateur = async (donneesUtilisateur) => {
        emailAjoute = donneesUtilisateur.email;
        return { id: '789', email: 'jean.dupont@mail.fr' };
      };

      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        [leService('123')],
        tousDroitsEnEcriture(),
        unEmetteur('456')
      );

      expect(emailAjoute).to.be('jean.dupont@mail.fr');
    });

    it('crée un contact email (qui refuse les emails marketing pour le moment)', async () => {
      let contactCree;
      adaptateurMail.creeContact = async (
        destinataire,
        prenom,
        nom,
        numero,
        bloqueEmails,
        bloqueMarketing
      ) => {
        contactCree = {
          destinataire,
          prenom,
          nom,
          numero,
          bloqueEmails,
          bloqueMarketing,
        };
      };

      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        [leService('123')],
        tousDroitsEnEcriture(),
        unEmetteur('456')
      );

      expect(contactCree.destinataire).to.be('jean.dupont@mail.fr');
      expect(contactCree.prenom).to.be('');
      expect(contactCree.nom).to.be('');
      expect(contactCree.numero).to.be('');
      expect(contactCree.bloqueEmails).to.be(true);
      expect(contactCree.bloqueMarketing).to.be(true);
    });

    it("envoie un mail d'invitation au contributeur créé", async () => {
      let emailEnvoye;

      adaptateurMail.envoieMessageInvitationInscription = async (
        destinataire,
        prenomNomEmetteur,
        nbServices
      ) => {
        emailEnvoye = {
          destinataire,
          prenomNomEmetteur,
          nbServices,
        };
      };

      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        [leService('123'), leService('888')],
        tousDroitsEnEcriture(),
        unEmetteur('456')
      );

      expect(emailEnvoye.destinataire).to.be('jean.dupont@mail.fr');
      expect(emailEnvoye.prenomNomEmetteur).to.be(
        'jean.dujardin@beta.gouv.com'
      );
      expect(emailEnvoye.nbServices).to.be(2);
    });

    it("délègue au dépôt de données la suppression de l'utilisateur créé si l'envoi d'email d'invitation a échoué", async () => {
      let idUtilisateurSupprime;
      depotDonnees.supprimeUtilisateur = async (idUtilisateur) => {
        idUtilisateurSupprime = idUtilisateur;
      };
      adaptateurMail.envoieMessageInvitationInscription = async () => {
        throw new Error();
      };

      try {
        await ajoutContributeurSurServices({
          depotDonnees,
          adaptateurMail,
          adaptateurTracking,
        }).executer(
          'jean.dupont@mail.fr',
          [leService('123'), leService('888')],
          tousDroitsEnEcriture(),
          unEmetteur('456')
        );
        expect().fail('Aurait dû lever une exception');
      } catch (e) {
        expect(e).to.be.an(EchecEnvoiMessage);
        expect(idUtilisateurSupprime).to.be('789');
      }
    });

    it("publie un événement de 'Nouvelle invitation utilisateur'", async () => {
      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        [leService('123')],
        tousDroitsEnEcriture(),
        unEmetteur('456')
      );

      expect(
        busEvenements.aRecuUnEvenement(EvenementInvitationUtilisateurEnvoyee)
      ).to.be(true);
      const evenement = busEvenements.recupereEvenement(
        EvenementInvitationUtilisateurEnvoyee
      );
      expect(evenement.idUtilisateurDestinataire).to.be('789');
      expect(evenement.idUtilisateurEmetteur).to.be('456');
    });

    it("publie un événement de 'Contributeur Ajouté Aux Services'", async () => {
      await ajoutContributeurSurServices({
        depotDonnees,
        adaptateurMail,
        adaptateurTracking,
        busEvenements,
      }).executer(
        'jean.dupont@mail.fr',
        [leService('123'), leService('678')],
        tousDroitsEnEcriture(),
        unEmetteur('456')
      );

      expect(busEvenements.aRecuUnEvenement(EvenementContributeurAjoute)).to.be(
        true
      );
      const evenement = busEvenements.recupereEvenement(
        EvenementContributeurAjoute
      );
      expect(evenement.services.map((s) => s.id)).to.eql(['123', '678']);
    });
  });

  it("demande au dépôt de données d'ajouter les autorisations", async () => {
    const autorisations = [];
    const acteurs = [];
    depotDonnees.ajouteContributeurAuService = async (
      nouvelleAutorisation,
      idActeur
    ) => {
      autorisations.push(nouvelleAutorisation);
      acteurs.push(idActeur);
    };

    await ajoutContributeurSurServices({
      depotDonnees,
      adaptateurMail,
      adaptateurTracking,
      busEvenements,
    }).executer(
      'jean.dupont@mail.fr',
      [leService('123'), leService('888')],
      tousDroitsEnEcriture(),
      unEmetteur('456')
    );

    expect(autorisations.length).to.be(2);
    const [a1, a2] = autorisations;
    expect(a1.estProprietaire).to.be(false);
    expect(a1.idUtilisateur).to.be('999');
    expect(a1.idService).to.be('123');
    expect(a2.estProprietaire).to.be(false);
    expect(a2.idUtilisateur).to.be('999');
    expect(a2.idService).to.be('888');
    expect(acteurs).to.eql(['456', '456']);
  });

  it('sait ajouter un contributeur en tant que « Propriétaire »', async () => {
    const autorisations = [];
    depotDonnees.ajouteContributeurAuService = async (nouvelleAutorisation) => {
      autorisations.push(nouvelleAutorisation);
    };

    await ajoutContributeurSurServices({
      depotDonnees,
      adaptateurMail,
      adaptateurTracking,
      busEvenements,
    }).executer(
      'jean.dupont@mail.fr',
      [leService('123')],
      { estProprietaire: true },
      unEmetteur()
    );

    expect(autorisations.length).to.be(1);
    const [a1] = autorisations;
    expect(a1.estProprietaire).to.be(true);
    expect(a1.idUtilisateur).to.be('999');
    expect(a1.idService).to.be('123');
  });

  it("envoie un événement d'invitation contributeur via l'adaptateur de tracking", async () => {
    let idEmetteur;
    let donneesTracking;

    depotDonnees.services = async (idUtilisateur) => {
      idEmetteur = idUtilisateur;
      const serviceBouchon3Contributeurs = { contributeurs: ['a', 'b', 'c'] };
      return [serviceBouchon3Contributeurs];
    };

    adaptateurTracking.envoieTrackingInvitationContributeur = async (
      destinataire,
      donneesEvenement
    ) => {
      donneesTracking = { destinataire, donneesEvenement };
    };

    await ajoutContributeurSurServices({
      depotDonnees,
      adaptateurMail,
      adaptateurTracking,
      busEvenements,
    }).executer(
      'contributeur@mail.fr',
      [leService('123')],
      tousDroitsEnEcriture(),
      unEmetteur('888')
    );

    expect(idEmetteur).to.be('888');
    expect(donneesTracking).to.eql({
      destinataire: 'jean.dujardin@beta.gouv.com',
      donneesEvenement: { nombreMoyenContributeurs: 3 },
    });
  });
});
