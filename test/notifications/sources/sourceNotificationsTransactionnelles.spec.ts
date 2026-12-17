import { DepotDonnees } from '../../../src/depotDonnees.interface.ts';
import { creeDepot } from '../../../src/depotDonnees.ts';
import * as adaptateurEnvironnement from '../../../src/adaptateurs/adaptateurEnvironnement.js';
import { creeReferentielV2 } from '../../../src/referentielV2.ts';
import fauxAdaptateurRechercheEntreprise from '../../mocks/adaptateurRechercheEntreprise.js';
import { fabriqueBusPourLesTests } from '../../bus/aides/busPourLesTests.js';
import BusEvenements from '../../../src/bus/busEvenements.js';
import { unUUID } from '../../constructeurs/UUID.ts';
import { SourceNotificationsTransactionnelles } from '../../../src/notifications/sources/sourceNotificationsTransactionnelles.ts';
import { NotificationTransactionnelle } from '../../../src/modeles/notificationsTransactionnelles/notificationTransactionnelle.ts';
import { unServiceV2 } from '../../constructeurs/constructeurService.js';
import { unUtilisateur } from '../../constructeurs/constructeurUtilisateur.js';
import Mesures from '../../../src/modeles/mesures.js';
import { AdaptateurHorloge } from '../../../src/adaptateurs/adaptateurHorloge.ts';
import { AdaptateurRechercheEntreprise } from '../../../src/adaptateurs/adaptateurRechercheEntreprise.interface.ts';
import {
  mesuresPersonnaliseesDeTest,
  mesuresSpecifiquesDeTest,
} from '../../constructeurs/mesuresDeTest.ts';

describe('Les notifications transactionnelles', () => {
  let depotDonnees: DepotDonnees;
  const idUtilisateur = unUUID('U1');
  const dateNotif = new Date();
  const idService = unUUID('S1');
  const idActeur = unUUID('A');
  let adaptateurHorloge: AdaptateurHorloge;

  beforeEach(() => {
    depotDonnees = creeDepot({
      adaptateurEnvironnement,
      referentielV2: creeReferentielV2(),
      serviceCgu: { versionActuelle: () => '1' },
      adaptateurRechercheEntite:
        fauxAdaptateurRechercheEntreprise() as AdaptateurRechercheEntreprise,
      busEvenements: fabriqueBusPourLesTests() as unknown as BusEvenements,
    });
    adaptateurHorloge = {
      maintenant: () => new Date(),
    };

    depotDonnees.servicesParmi = async () => [
      unServiceV2()
        .avecNomService('Mairie de Bordeaux')
        .avecId(idService)
        .ajouteUnContributeur(
          unUtilisateur().avecId(idActeur).quiSAppelle('Jean Acteur').donnees
        )
        .avecMesures(
          new Mesures(
            {
              mesuresGenerales: [
                { id: 'RECENSEMENT.1', statut: 'fait', echeance: '2026-01-01' },
              ],
              mesuresSpecifiques: mesuresSpecifiquesDeTest([
                {
                  id: unUUID('M'),
                  statut: 'fait',
                  description: 'Spécifique',
                  echeance: '2026-02-02',
                },
              ]),
            },
            creeReferentielV2(),
            mesuresPersonnaliseesDeTest({
              'RECENSEMENT.1': { categorie: 'gouvernance' },
            })
          )
        )
        .construis(),
    ];
  });

  const laSource = () =>
    new SourceNotificationsTransactionnelles(depotDonnees, adaptateurHorloge);

  const notificationMesureGenerale = (
    type:
      | 'mentionDansMesure'
      | 'responsableMesure'
      | 'echeanceMesureBientotExpiree'
      | 'echeanceMesureExpiree',
    date = dateNotif
  ) =>
    NotificationTransactionnelle.nouveau({
      idActeur,
      idDestinataire: idUtilisateur,
      type,
      date,
      metadonnees: {
        idService,
        idMesure: 'RECENSEMENT.1',
        typeMesure: 'generale',
      },
    });

  const notificationMesureSpecifique = (
    type:
      | 'mentionDansMesure'
      | 'responsableMesure'
      | 'echeanceMesureBientotExpiree'
      | 'echeanceMesureExpiree',
    date = dateNotif
  ) =>
    NotificationTransactionnelle.nouveau({
      idActeur,
      idDestinataire: idUtilisateur,
      type,
      date,
      metadonnees: {
        idService,
        idMesure: unUUID('M'),
        typeMesure: 'specifique',
      },
    });

  const notificationExpirationHomologation = (
    type: 'homologationExpiree' | 'homologationBientotExpiree',
    date = dateNotif,
    dateExpirationHomologation = dateNotif
  ) =>
    NotificationTransactionnelle.nouveau({
      idActeur: idUtilisateur,
      idDestinataire: idUtilisateur,
      type,
      date,
      metadonnees: {
        idService,
        dateExpirationHomologation,
      },
    });

  const notificationInvitationService = () =>
    NotificationTransactionnelle.nouveau({
      idActeur: idUtilisateur,
      idDestinataire: idUtilisateur,
      type: 'invitationService',
      date: dateNotif,
      metadonnees: {
        idService,
      },
    });

  describe("concernant les notifications 'mentionDansMesure'", () => {
    describe('pour une notification dans une mesure générale', async () => {
      beforeEach(async () => {
        await depotDonnees.sauvegardeNotificationTransactionnelle(
          notificationMesureGenerale('mentionDansMesure')
        );
      });

      it("mets en forme la notification 'mentionDansMesure'", async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(1);
        expect(notifications[0]).toEqual({
          id: expect.any(String),
          type: 'mention',
          titre: 'Mention',
          sousTitre: expect.any(String),
          titreCta: 'Voir le commentaire',
          lien: expect.any(String),
          canalDiffusion: 'centreNotifications',
          statutLecture: 'nonLue',
          doitNotifierLecture: true,
          supprimable: true,
          horodatage: dateNotif,
          date: expect.any(Function),
        });
      });

      it('met en forme le lien', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].lien).toBe(
          `/service/${idService}/mesures?idMesure=RECENSEMENT.1&onglet=activite`
        );
      });

      it('met en forme le sous-titre', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          "Jean Acteur vous a mentionné sur la mesure « Etablir la liste de l'ensemble des services et données à protéger » de [Mairie de Bordeaux]"
        );
      });

      it("désigne l'acteur comme « Un ancien contributeur » s'il ne contribue plus au service", async () => {
        depotDonnees.servicesParmi = async () => [
          unServiceV2()
            .avecNomService('Mairie de Bordeaux')
            .avecId(idService)
            .construis(),
        ];

        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          "Un ancien contributeur vous a mentionné sur la mesure « Etablir la liste de l'ensemble des services et données à protéger » de [Mairie de Bordeaux]"
        );
      });

      it("n'inclue pas une notif si je n'ai plus accès au service", async () => {
        depotDonnees.servicesParmi = async () => [];

        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(0);
      });
    });

    describe('pour une notification dans une mesure spécifique', async () => {
      beforeEach(async () => {
        await depotDonnees.sauvegardeNotificationTransactionnelle(
          notificationMesureSpecifique('mentionDansMesure')
        );
      });

      it('met en forme le sous-titre', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          'Jean Acteur vous a mentionné sur la mesure « Spécifique » de [Mairie de Bordeaux]'
        );
      });
    });
  });

  describe("concernant les notifications 'responsableMesure'", () => {
    describe('pour une notification dans une mesure générale', async () => {
      beforeEach(async () => {
        await depotDonnees.sauvegardeNotificationTransactionnelle(
          notificationMesureGenerale('responsableMesure')
        );
      });

      it('mets en forme la notification', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(1);
        expect(notifications[0]).toEqual({
          id: expect.any(String),
          type: 'assignation',
          titre: 'Nouvelle responsabilitié',
          sousTitre: expect.any(String),
          titreCta: 'Voir la mesure',
          lien: expect.any(String),
          canalDiffusion: 'centreNotifications',
          statutLecture: 'nonLue',
          doitNotifierLecture: true,
          supprimable: true,
          horodatage: dateNotif,
          date: expect.any(Function),
        });
      });

      it('met en forme le lien', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].lien).toBe(
          `/service/${idService}/mesures?idMesure=RECENSEMENT.1`
        );
      });

      it('met en forme le sous-titre', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          "Vous êtes responsable de « Etablir la liste de l'ensemble des services et données à protéger » sur [Mairie de Bordeaux]"
        );
      });

      it("n'inclue pas une notif si je n'ai plus accès au service", async () => {
        depotDonnees.servicesParmi = async () => [];

        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(0);
      });
    });

    describe('pour une notification de mention dans une mesure spécifique', async () => {
      beforeEach(async () => {
        await depotDonnees.sauvegardeNotificationTransactionnelle(
          notificationMesureSpecifique('responsableMesure')
        );
      });

      it('met en forme le sous-titre', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          'Vous êtes responsable de « Spécifique » sur [Mairie de Bordeaux]'
        );
      });
    });
  });

  describe("concernant les notifications 'echeanceMesureBientotExpiree'", () => {
    describe('pour une notification dans une mesure générale', async () => {
      beforeEach(async () => {
        await depotDonnees.sauvegardeNotificationTransactionnelle(
          notificationMesureGenerale(
            'echeanceMesureBientotExpiree',
            new Date('2025-12-20')
          )
        );
      });

      it('mets en forme la notification', async () => {
        adaptateurHorloge.maintenant = () => new Date('2025-12-29');

        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(1);
        expect(notifications[0]).toEqual({
          id: expect.any(String),
          type: 'echeanceProche',
          titre: 'Échéance dans 3 jours',
          sousTitre: expect.any(String),
          titreCta: 'Mettre à jour',
          lien: expect.any(String),
          canalDiffusion: 'centreNotifications',
          statutLecture: 'nonLue',
          doitNotifierLecture: true,
          supprimable: true,
          horodatage: new Date('2025-12-20'),
          date: expect.any(Function),
        });
      });

      it('mets en forme la notification dans 1 jour', async () => {
        adaptateurHorloge.maintenant = () => new Date('2025-12-31');

        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(1);
        expect(notifications[0]).toEqual({
          id: expect.any(String),
          type: 'echeanceProche',
          titre: 'Échéance dans 1 jour',
          sousTitre: expect.any(String),
          titreCta: 'Mettre à jour',
          lien: expect.any(String),
          canalDiffusion: 'centreNotifications',
          statutLecture: 'nonLue',
          doitNotifierLecture: true,
          supprimable: true,
          horodatage: new Date('2025-12-20'),
          date: expect.any(Function),
        });
      });

      it('met en forme le lien', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].lien).toBe(
          `/service/${idService}/mesures?idMesure=RECENSEMENT.1`
        );
      });

      it('met en forme le sous-titre', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          "« Etablir la liste de l'ensemble des services et données à protéger » arrive à échéance le 01/01/2026 sur [Mairie de Bordeaux]"
        );
      });

      it("n'inclue pas une notif si je n'ai plus accès au service", async () => {
        depotDonnees.servicesParmi = async () => [];

        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(0);
      });
    });

    describe('pour une notification de mention dans une mesure spécifique', async () => {
      beforeEach(async () => {
        await depotDonnees.sauvegardeNotificationTransactionnelle(
          notificationMesureSpecifique('echeanceMesureBientotExpiree')
        );
      });

      it('met en forme le sous-titre', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          '« Spécifique » arrive à échéance le 02/02/2026 sur [Mairie de Bordeaux]'
        );
      });
    });
  });

  describe("concernant les notifications 'echeanceMesureExpiree'", () => {
    describe('pour une notification dans une mesure générale', async () => {
      beforeEach(async () => {
        await depotDonnees.sauvegardeNotificationTransactionnelle(
          notificationMesureGenerale('echeanceMesureExpiree')
        );
      });

      it('mets en forme la notification', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(1);
        expect(notifications[0]).toEqual({
          id: expect.any(String),
          type: 'echeanceAtteinte',
          titre: 'Échéance dépassée',
          sousTitre: expect.any(String),
          titreCta: 'Mettre à jour',
          lien: expect.any(String),
          canalDiffusion: 'centreNotifications',
          statutLecture: 'nonLue',
          doitNotifierLecture: true,
          supprimable: true,
          horodatage: dateNotif,
          date: expect.any(Function),
        });
      });

      it('met en forme le lien', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].lien).toBe(
          `/service/${idService}/mesures?idMesure=RECENSEMENT.1`
        );
      });

      it('met en forme le sous-titre', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          "« Etablir la liste de l'ensemble des services et données à protéger » arrive à échéance (01/01/2026) sur [Mairie de Bordeaux]"
        );
      });

      it("n'inclue pas une notif si je n'ai plus accès au service", async () => {
        depotDonnees.servicesParmi = async () => [];

        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications).toHaveLength(0);
      });
    });

    describe('pour une notification de mention dans une mesure spécifique', async () => {
      beforeEach(async () => {
        await depotDonnees.sauvegardeNotificationTransactionnelle(
          notificationMesureSpecifique('echeanceMesureExpiree')
        );
      });

      it('met en forme le sous-titre', async () => {
        const notifications = await laSource().notificationsPour(idUtilisateur);

        expect(notifications[0].sousTitre).toBe(
          '« Spécifique » arrive à échéance (02/02/2026) sur [Mairie de Bordeaux]'
        );
      });
    });
  });

  describe("concernant les notifications 'homologationExpiree'", async () => {
    beforeEach(async () => {
      await depotDonnees.sauvegardeNotificationTransactionnelle(
        notificationExpirationHomologation(
          'homologationExpiree',
          new Date('2025-12-31'),
          new Date('2025-12-31')
        )
      );
      adaptateurHorloge.maintenant = () => new Date('2026-02-02');
    });

    it('mets en forme la notification dans 1 jour', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications).toHaveLength(1);
      expect(notifications[0]).toEqual({
        id: expect.any(String),
        type: 'echeanceAtteinte',
        titre: 'Homologation expirée',
        sousTitre: expect.any(String),
        titreCta: 'Renouveler',
        lien: expect.any(String),
        canalDiffusion: 'centreNotifications',
        statutLecture: 'nonLue',
        doitNotifierLecture: true,
        supprimable: true,
        horodatage: new Date('2025-12-31'),
        date: expect.any(Function),
      });
    });

    it('met en forme le lien', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications[0].lien).toBe(
        `/service/${idService}/dossiers?tab=actif`
      );
    });

    it('met en forme le sous-titre', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications[0].sousTitre).toBe(
        "L'homologation de [Mairie de Bordeaux] a expiré le 31/12/2025"
      );
    });

    it("n'inclue pas une notif si je n'ai plus accès au service", async () => {
      depotDonnees.servicesParmi = async () => [];

      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications).toHaveLength(0);
    });
  });

  describe("concernant les notifications 'homologationBientotExpiree'", async () => {
    beforeEach(async () => {
      await depotDonnees.sauvegardeNotificationTransactionnelle(
        notificationExpirationHomologation(
          'homologationBientotExpiree',
          new Date('2025-12-31'),
          new Date('2026-06-01')
        )
      );
      adaptateurHorloge.maintenant = () => new Date('2026-01-01');
    });

    it('mets en forme la notification dans 6 mois', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications).toHaveLength(1);
      expect(notifications[0]).toEqual({
        id: expect.any(String),
        type: 'echeanceProche',
        titre: 'Expiration dans 5 mois',
        sousTitre: expect.any(String),
        titreCta: 'Renouveler',
        lien: expect.any(String),
        canalDiffusion: 'centreNotifications',
        statutLecture: 'nonLue',
        doitNotifierLecture: true,
        supprimable: true,
        horodatage: new Date('2025-12-31'),
        date: expect.any(Function),
      });
    });

    it('met en forme le lien', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications[0].lien).toBe(
        `/service/${idService}/dossiers?tab=actif`
      );
    });

    it('met en forme le sous-titre', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications[0].sousTitre).toBe(
        "L'homologation de [Mairie de Bordeaux] arrive à échéance le 01/06/2026"
      );
    });

    it("n'inclue pas une notif si je n'ai plus accès au service", async () => {
      depotDonnees.servicesParmi = async () => [];

      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications).toHaveLength(0);
    });
  });

  describe("concernant les notifications 'invitationService'", async () => {
    beforeEach(async () => {
      await depotDonnees.sauvegardeNotificationTransactionnelle(
        notificationInvitationService()
      );
    });

    it('mets en forme la notification', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications[0]).toEqual({
        id: expect.any(String),
        type: 'invitation',
        titre: 'Invitation sur un service',
        sousTitre: expect.any(String),
        titreCta: 'Découvrir le service',
        lien: expect.any(String),
        canalDiffusion: 'centreNotifications',
        statutLecture: 'nonLue',
        doitNotifierLecture: true,
        supprimable: true,
        horodatage: expect.any(Date),
        date: expect.any(Function),
      });
    });

    it('met en forme le lien', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications[0].lien).toBe(`/service/${idService}`);
    });

    it('met en forme le sous-titre', async () => {
      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications[0].sousTitre).toBe(
        'Vous avez été invité à contribuer sur le service [Mairie de Bordeaux]'
      );
    });

    it("n'inclue pas une notif si je n'ai plus accès au service", async () => {
      depotDonnees.servicesParmi = async () => [];

      const notifications = await laSource().notificationsPour(idUtilisateur);

      expect(notifications).toHaveLength(0);
    });
  });

  it('filtre les notifications du futur', async () => {
    const notification = NotificationTransactionnelle.nouveau({
      ...notificationMesureGenerale('mentionDansMesure').donnees(),
      date: new Date('3600-01-01'),
    });
    await depotDonnees.sauvegardeNotificationTransactionnelle(notification);

    const notifications = await laSource().notificationsPour(idUtilisateur);

    expect(notifications).toHaveLength(0);
  });

  it('filtre les notifications expirées', async () => {
    const notification = NotificationTransactionnelle.nouveau({
      ...notificationMesureGenerale('echeanceMesureBientotExpiree').donnees(),
      dateExpiration: new Date('2025-01-01'),
    });
    await depotDonnees.sauvegardeNotificationTransactionnelle(notification);

    const notifications = await laSource().notificationsPour(idUtilisateur);

    expect(notifications).toHaveLength(0);
  });

  it("filtre les notifications d'une mesure générale absente du référentiel du service", async () => {
    const notificationMesureV1 = NotificationTransactionnelle.nouveau({
      idActeur,
      idDestinataire: idUtilisateur,
      type: 'responsableMesure',
      date: dateNotif,
      metadonnees: {
        idService,
        idMesure: 'identificationDonneesSensibles',
        typeMesure: 'generale',
      },
    });
    await depotDonnees.sauvegardeNotificationTransactionnelle(
      notificationMesureV1
    );
    await depotDonnees.sauvegardeNotificationTransactionnelle(
      notificationMesureGenerale('mentionDansMesure')
    );

    const notifications = await laSource().notificationsPour(idUtilisateur);

    expect(notifications).toHaveLength(1);
    expect(notifications[0].type).toBe('mention');
  });

  it('ne lit, une seule fois chacun, que les services des notifications à afficher', async () => {
    await depotDonnees.sauvegardeNotificationTransactionnelle(
      notificationInvitationService()
    );
    await depotDonnees.sauvegardeNotificationTransactionnelle(
      notificationMesureGenerale('mentionDansMesure')
    );
    await depotDonnees.sauvegardeNotificationTransactionnelle(
      NotificationTransactionnelle.nouveau({
        idActeur: idUtilisateur,
        idDestinataire: idUtilisateur,
        type: 'invitationService',
        date: dateNotif,
        metadonnees: { idService: unUUID('S2') },
        dateExpiration: new Date('2025-01-01'),
      })
    );
    let servicesLus: { idUtilisateur: string; idsServices: string[] };
    depotDonnees.servicesParmi = async (idUtilisateurLu, idsServicesLus) => {
      servicesLus = {
        idUtilisateur: idUtilisateurLu,
        idsServices: idsServicesLus,
      };
      return [];
    };

    await laSource().notificationsPour(idUtilisateur);

    expect(servicesLus!).toEqual({ idUtilisateur, idsServices: [idService] });
  });
});
