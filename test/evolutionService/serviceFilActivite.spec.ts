import { ServiceFilActivite } from '../../src/evolutionService/serviceFilActivite.ts';
import {
  AdaptateurJournalMSS,
  EvenementJournal,
} from '../../src/adaptateurs/adaptateurJournalMSS.interface.ts';
import { DepotDonnees } from '../../src/depotDonnees.interface.ts';
import ActiviteMesure, {
  IdMesure,
  TypeActiviteMesure,
} from '../../src/modeles/activiteMesure.ts';
import { DonneesDossier } from '../../src/modeles/dossier.ts';
import { DonneesMesureSpecifique } from '../../src/modeles/mesureSpecifique.ts';
import Service from '../../src/modeles/service.ts';
import Mesures from '../../src/modeles/mesures.ts';
import Risques from '../../src/modeles/risques.ts';
import { creeReferentiel } from '../../src/referentiel.ts';
import { creeReferentielV2 } from '../../src/referentielV2.ts';
import { UUID } from '../../src/typesBasiques.ts';
import { unDossier } from '../constructeurs/constructeurDossier.ts';
import {
  unService,
  unServiceV2,
} from '../constructeurs/constructeurService.js';
import { unUtilisateur } from '../constructeurs/constructeurUtilisateur.js';
import { unUUID } from '../constructeurs/UUID.ts';
import { depotVide } from '../depots/depotVide.js';
import fauxAdaptateurChiffrement from '../mocks/adaptateurChiffrement.js';

describe("Le service du fil d'activité d'un service", () => {
  const referentiel = creeReferentiel();
  const adaptateurChiffrement = fauxAdaptateurChiffrement();
  const idService = unUUID('1');
  const idCamille = unUUID('C');
  const idSacha = unUUID('S');
  const idSpecifique = unUUID('M');
  const camille = unUtilisateur()
    .avecId(idCamille)
    .quiSAppelle('Camille Martin').donnees;
  const sacha = unUtilisateur()
    .avecId(idSacha)
    .quiSAppelle('Sacha Bernard').donnees;

  let depotDonnees: DepotDonnees;
  let activitesMesure: ActiviteMesure[];
  let evenementsDuJournal: EvenementJournal[];
  let clesExcluesDeLaLecture: string[] | undefined;
  let dossiers: Partial<DonneesDossier>[];
  let mesuresSpecifiques: DonneesMesureSpecifique[];

  const uneActivite = (
    type: TypeActiviteMesure,
    details: Record<string, unknown>,
    surcharge: Partial<ActiviteMesure> = {}
  ) =>
    new ActiviteMesure({
      idActeur: idCamille,
      idService,
      idMesure: 'audit' as IdMesure,
      type,
      typeMesure: 'generale',
      details,
      date: new Date('2026-02-01T10:00:00Z'),
      ...surcharge,
    });

  const leServiceV1 = () =>
    unService(referentiel)
      .avecId(idService)
      .avecDossiers(dossiers)
      .avecMesures(new Mesures({ mesuresSpecifiques }, referentiel))
      .ajouteUnContributeur(camille)
      .ajouteUnContributeur(sacha)
      .construis();

  const leFil = async (service: Service = leServiceV1()) =>
    new ServiceFilActivite({
      depotDonnees,
      adaptateurChiffrement,
      adaptateurJournal: {
        evenementsDuService: async (idServiceHache, types, clesExclues) => {
          clesExcluesDeLaLecture = clesExclues;
          return idServiceHache === adaptateurChiffrement.hacheSha256(idService)
            ? evenementsDuJournal.filter(({ type }) => types.includes(type))
            : [];
        },
      } as AdaptateurJournalMSS,
      adaptateurHorloge: { maintenant: () => new Date('2026-03-15') },
    }).activites(service);

  beforeEach(async () => {
    activitesMesure = [];
    evenementsDuJournal = [];
    dossiers = [];
    mesuresSpecifiques = [];
    depotDonnees = await depotVide();
    depotDonnees.lisActivitesDuService = async (id: UUID) =>
      id === idService ? activitesMesure : [];
  });

  describe('concernant les mesures', () => {
    it("fournit la date, la mesure, l'auteur et le changement", async () => {
      activitesMesure = [
        uneActivite('miseAJourStatut', {
          ancienneValeur: 'aLancer',
          nouvelleValeur: 'fait',
        }),
      ];

      expect(await leFil()).toEqual([
        {
          categorie: 'mesures',
          date: '2026-02-01T10:00:00.000Z',
          idMesure: 'audit',
          intitule: referentiel.mesure('audit').description,
          auteur: 'Camille Martin',
          propriete: 'statut',
          avant: 'aLancer',
          apres: 'fait',
        },
      ]);
    });

    it.each<{
      type: TypeActiviteMesure;
      details: Record<string, unknown>;
      attendu: Record<string, unknown>;
    }>([
      {
        type: 'ajoutStatut',
        details: { nouvelleValeur: 'fait' },
        attendu: { propriete: 'statut', apres: 'fait' },
      },
      {
        type: 'ajoutPriorite',
        details: { nouvelleValeur: 'p1' },
        attendu: { propriete: 'priorite', apres: 'p1' },
      },
      {
        type: 'miseAJourPriorite',
        details: { ancienneValeur: 'p1', nouvelleValeur: 'p2' },
        attendu: { propriete: 'priorite', avant: 'p1', apres: 'p2' },
      },
      {
        type: 'ajoutEcheance',
        details: { nouvelleValeur: '2026-05-01' },
        attendu: { propriete: 'echeance', apres: '2026-05-01' },
      },
      {
        type: 'miseAJourEcheance',
        details: { ancienneValeur: '2026-05-01', nouvelleValeur: '2026-06-01' },
        attendu: {
          propriete: 'echeance',
          avant: '2026-05-01',
          apres: '2026-06-01',
        },
      },
      {
        type: 'suppressionEcheance',
        details: { ancienneValeur: '2026-05-01' },
        attendu: { propriete: 'echeance', avant: '2026-05-01' },
      },
      {
        type: 'ajoutResponsable',
        details: { valeur: idSacha },
        attendu: { propriete: 'responsable', apres: 'Sacha Bernard' },
      },
      {
        type: 'suppressionResponsable',
        details: { valeur: idSacha },
        attendu: { propriete: 'responsable', avant: 'Sacha Bernard' },
      },
    ])('décrit le changement « $type »', async ({ type, details, attendu }) => {
      activitesMesure = [uneActivite(type, details)];

      const [{ propriete, avant, apres }] = (await leFil()) as Array<
        Record<string, unknown>
      >;

      expect({ propriete, avant, apres }).toEqual(attendu);
    });

    it("signale l'ajout d'un commentaire, sans fournir son contenu", async () => {
      activitesMesure = [
        uneActivite('ajoutCommentaire', { contenu: 'Un échange' }),
      ];

      expect(await leFil()).toEqual([
        {
          categorie: 'mesures',
          date: '2026-02-01T10:00:00.000Z',
          idMesure: 'audit',
          intitule: referentiel.mesure('audit').description,
          auteur: 'Camille Martin',
          propriete: 'commentaire',
        },
      ]);
    });

    it("fournit l'intitulé d'une mesure spécifique", async () => {
      mesuresSpecifiques = [
        {
          id: idSpecifique,
          description: 'Ma mesure',
          categorie: 'gouvernance',
          statut: 'fait',
        },
      ];
      activitesMesure = [
        uneActivite(
          'ajoutStatut',
          { nouvelleValeur: 'fait' },
          { idMesure: idSpecifique }
        ),
      ];

      expect(await leFil()).toMatchObject([{ intitule: 'Ma mesure' }]);
    });

    it("n'a pas d'intitulé pour une mesure supprimée depuis", async () => {
      activitesMesure = [
        uneActivite(
          'ajoutStatut',
          { nouvelleValeur: 'fait' },
          { idMesure: idSpecifique }
        ),
      ];

      const [activite] = await leFil();

      expect(activite).toMatchObject({ idMesure: idSpecifique });
      expect(activite).toHaveProperty('intitule', undefined);
    });

    it("n'a pas d'auteur si la personne n'est plus contributrice du service", async () => {
      activitesMesure = [
        uneActivite(
          'ajoutStatut',
          { nouvelleValeur: 'fait' },
          { idActeur: unUUID('X') }
        ),
      ];

      const [activite] = await leFil();

      expect(activite).toHaveProperty('auteur', undefined);
    });
  });

  describe('concernant les homologations', () => {
    const unDossierHomologueLe = (date: string) =>
      unDossier(referentiel).quiEstComplet().avecDecision(date, 'unAn');

    it("fournit une activité par dossier finalisé, à la date d'homologation", async () => {
      dossiers = [unDossierHomologueLe('2026-02-10').donnees];

      expect(await leFil()).toEqual([
        {
          categorie: 'homologation',
          date: '2026-02-10T00:00:00.000Z',
          refusee: false,
        },
      ]);
    });

    it("signale un refus d'homologation", async () => {
      const { donnees } = unDossierHomologueLe('2026-02-10');
      donnees.decision = { dateHomologation: '2026-02-10', refusee: true };
      donnees.archive = true;
      dossiers = [donnees];

      expect(await leFil()).toMatchObject([{ refusee: true }]);
    });

    it('ignore les dossiers non finalisés', async () => {
      dossiers = [
        unDossierHomologueLe('2026-02-10').quiEstNonFinalise().donnees,
      ];

      expect(await leFil()).toEqual([]);
    });

    it('ignore une homologation dans le futur', async () => {
      dossiers = [unDossierHomologueLe('2026-04-01').donnees];

      expect(await leFil()).toEqual([]);
    });

    const uneHomologation = (
      donnees: { dateHomologation: string; refusee?: boolean },
      idAuteur?: UUID
    ): EvenementJournal => ({
      type: 'NOUVELLE_HOMOLOGATION_CREEE',
      date: new Date('2026-02-12'),
      donnees: {
        ...(idAuteur && {
          idUtilisateur: adaptateurChiffrement.hacheSha256(idAuteur),
        }),
        ...donnees,
      },
    });

    it("fournit l'auteur, retrouvé dans le journal par la date d'homologation", async () => {
      dossiers = [
        { ...unDossierHomologueLe('2026-01-10').donnees, archive: true },
        unDossierHomologueLe('2026-02-10').donnees,
      ];
      evenementsDuJournal = [
        uneHomologation({ dateHomologation: '2026-01-10' }, idSacha),
        uneHomologation({ dateHomologation: '2026-02-10' }, idCamille),
      ];

      expect(await leFil()).toMatchObject([
        { date: '2026-02-10T00:00:00.000Z', auteur: 'Camille Martin' },
        { date: '2026-01-10T00:00:00.000Z', auteur: 'Sacha Bernard' },
      ]);
    });

    it('distingue un refus et une homologation du même jour', async () => {
      const { donnees: refus } = unDossierHomologueLe('2026-02-10');
      refus.decision = { dateHomologation: '2026-02-10', refusee: true };
      refus.archive = true;
      dossiers = [refus, unDossierHomologueLe('2026-02-10').donnees];
      evenementsDuJournal = [
        uneHomologation(
          { dateHomologation: '2026-02-10', refusee: true },
          idSacha
        ),
        uneHomologation({ dateHomologation: '2026-02-10' }, idCamille),
      ];

      const fil = await leFil();

      expect(fil).toHaveLength(2);
      expect(fil).toContainEqual(
        expect.objectContaining({ refusee: true, auteur: 'Sacha Bernard' })
      );
      expect(fil).toContainEqual(
        expect.objectContaining({ refusee: false, auteur: 'Camille Martin' })
      );
    });

    it.each([
      {
        cas: "le journal n'en connaît pas",
        auteurs: [undefined],
      },
      {
        cas: "l'auteur n'est plus contributeur",
        auteurs: [unUUID('X')],
      },
      {
        cas: 'plusieurs personnes correspondent',
        auteurs: [idCamille, idSacha],
      },
    ])("n'a pas d'auteur si $cas", async ({ auteurs }) => {
      dossiers = [unDossierHomologueLe('2026-02-10').donnees];
      evenementsDuJournal = auteurs.map((idAuteur) =>
        uneHomologation({ dateHomologation: '2026-02-10' }, idAuteur)
      );

      const [activite] = await leFil();

      expect(activite).toHaveProperty('auteur', undefined);
    });
  });

  describe('concernant les contributeurs', () => {
    const lesDroits = (
      date: string,
      droits: Record<UUID, string>,
      idAuteur?: UUID
    ): EvenementJournal => ({
      type: 'COLLABORATIF_SERVICE_MODIFIE',
      date: new Date(date),
      donnees: {
        ...(idAuteur && {
          idUtilisateur: adaptateurChiffrement.hacheSha256(idAuteur),
        }),
        autorisations: Object.entries(droits).map(([id, droit]) => ({
          idUtilisateur: adaptateurChiffrement.hacheSha256(id),
          droit,
        })),
      },
    });

    it("n'affiche rien pour le premier état connu", async () => {
      evenementsDuJournal = [
        lesDroits('2026-01-01', { [idCamille]: 'PROPRIETAIRE' }),
      ];

      expect(await leFil()).toEqual([]);
    });

    it("signale l'ajout d'un contributeur", async () => {
      evenementsDuJournal = [
        lesDroits('2026-01-01', { [idCamille]: 'PROPRIETAIRE' }),
        lesDroits('2026-01-02', {
          [idCamille]: 'PROPRIETAIRE',
          [idSacha]: 'LECTURE',
        }),
      ];

      expect(await leFil()).toEqual([
        {
          categorie: 'contributeurs',
          date: '2026-01-02T00:00:00.000Z',
          contributeur: 'Sacha Bernard',
          apres: 'LECTURE',
        },
      ]);
    });

    it('signale un changement de droit', async () => {
      evenementsDuJournal = [
        lesDroits('2026-01-01', { [idSacha]: 'LECTURE' }),
        lesDroits('2026-01-02', { [idSacha]: 'ECRITURE' }),
      ];

      expect(await leFil()).toEqual([
        {
          categorie: 'contributeurs',
          date: '2026-01-02T00:00:00.000Z',
          contributeur: 'Sacha Bernard',
          avant: 'LECTURE',
          apres: 'ECRITURE',
        },
      ]);
    });

    it("signale le retrait d'un contributeur, sans son nom puisqu'il est parti", async () => {
      evenementsDuJournal = [
        lesDroits('2026-01-01', {
          [idCamille]: 'PROPRIETAIRE',
          [unUUID('X')]: 'LECTURE',
        }),
        lesDroits('2026-01-02', { [idCamille]: 'PROPRIETAIRE' }),
      ];

      expect(await leFil()).toEqual([
        {
          categorie: 'contributeurs',
          date: '2026-01-02T00:00:00.000Z',
          avant: 'LECTURE',
        },
      ]);
    });

    it("signale l'ajout d'un admin d'organisation comme celui de tout contributeur", async () => {
      evenementsDuJournal = [
        lesDroits('2026-01-01', { [idCamille]: 'PROPRIETAIRE' }),
        lesDroits('2026-01-02', {
          [idCamille]: 'PROPRIETAIRE',
          [idSacha]: 'ADMIN',
        }),
      ];

      expect(await leFil()).toMatchObject([
        { contributeur: 'Sacha Bernard', apres: 'ADMIN' },
      ]);
    });

    it("fournit l'auteur du changement", async () => {
      evenementsDuJournal = [
        lesDroits('2026-01-01', { [idSacha]: 'LECTURE' }),
        lesDroits('2026-01-02', { [idSacha]: 'ECRITURE' }, idCamille),
      ];

      expect(await leFil()).toMatchObject([
        { contributeur: 'Sacha Bernard', auteur: 'Camille Martin' },
      ]);
    });

    it.each([
      { cas: "le journal n'en connaît pas", idAuteur: undefined },
      { cas: "l'auteur n'est plus contributeur", idAuteur: unUUID('X') },
    ])("n'a pas d'auteur si $cas", async ({ idAuteur }) => {
      evenementsDuJournal = [
        lesDroits('2026-01-01', { [idSacha]: 'LECTURE' }),
        lesDroits('2026-01-02', { [idSacha]: 'ECRITURE' }, idAuteur),
      ];

      const [activite] = await leFil();

      expect(activite).toHaveProperty('auteur', undefined);
    });

    it('ignore un état identique au précédent', async () => {
      evenementsDuJournal = [
        lesDroits('2026-01-01', { [idSacha]: 'LECTURE' }),
        lesDroits('2026-01-02', { [idSacha]: 'LECTURE' }),
      ];

      expect(await leFil()).toEqual([]);
    });

    it("compare les états dans l'ordre chronologique, quel que soit leur ordre de lecture", async () => {
      evenementsDuJournal = [
        lesDroits('2026-01-03', { [idSacha]: 'PROPRIETAIRE' }),
        lesDroits('2026-01-01', { [idSacha]: 'LECTURE' }),
        lesDroits('2026-01-02', { [idSacha]: 'ECRITURE' }),
      ];

      expect(await leFil()).toMatchObject([
        { avant: 'ECRITURE', apres: 'PROPRIETAIRE' },
        { avant: 'LECTURE', apres: 'ECRITURE' },
      ]);
    });
  });

  describe('concernant les risques V1', () => {
    const idRisque = unUUID('R');
    const idAutreRisque = unUUID('Q');
    const idGeneral = 'indisponibiliteService';
    const intituleGeneral = referentiel.descriptionRisque(idGeneral);

    const general = (niveaux: Record<string, unknown> = {}) => ({
      id: idGeneral,
      niveauGravite: 'minime',
      niveauVraisemblance: 'vraisemblable',
      ...niveaux,
    });

    const specifique = (
      id: UUID = idRisque,
      niveaux: Record<string, unknown> = {}
    ) => ({ ...general(niveaux), id, categories: ['disponibilite'] });

    const leServiceAvecRisques = () => {
      const service = leServiceV1();
      return Object.assign(service, {
        risques: new Risques(
          {
            risquesSpecifiques: [
              {
                id: idRisque,
                intitule: 'Un risque maison',
                identifiantNumerique: 'RS1',
                categories: ['disponibilite'],
                niveauGravite: 'minime',
                niveauVraisemblance: 'vraisemblable',
              },
            ],
          },
          referentiel
        ),
      });
    };

    const lesRisques = (
      date: string,
      {
        risquesGeneraux = [],
        risquesSpecifiques = [],
      }: { risquesGeneraux?: unknown[]; risquesSpecifiques?: unknown[] },
      idAuteur?: UUID
    ): EvenementJournal => ({
      type: 'RISQUES_SERVICE_MODIFIES',
      date: new Date(date),
      donnees: {
        ...(idAuteur && {
          idUtilisateur: adaptateurChiffrement.hacheSha256(idAuteur),
        }),
        risquesGeneraux,
        risquesSpecifiques,
      },
    });

    it("fournit la date, l'auteur, le risque et le changement", async () => {
      evenementsDuJournal = [
        lesRisques('2026-01-01', {
          risquesGeneraux: [general()],
          risquesSpecifiques: [specifique()],
        }),
        lesRisques(
          '2026-01-02',
          {
            risquesGeneraux: [general({ niveauGravite: 'grave' })],
            risquesSpecifiques: [specifique()],
          },
          idCamille
        ),
      ];

      expect(await leFil(leServiceAvecRisques())).toEqual([
        {
          categorie: 'risques',
          date: '2026-01-02T00:00:00.000Z',
          auteur: 'Camille Martin',
          intitule: intituleGeneral,
          changement: 'gravite',
          avant: 'minime',
          apres: 'grave',
        },
      ]);
    });

    it.each([
      {
        cas: "la première gravité d'un risque général",
        avant: {},
        apres: { risquesGeneraux: [general({ niveauVraisemblance: '' })] },
        attendu: { changement: 'gravite', avant: undefined, apres: 'minime' },
      },
      {
        cas: 'une vraisemblance renseignée après la gravité',
        avant: { risquesGeneraux: [general({ niveauVraisemblance: '' })] },
        apres: { risquesGeneraux: [general()] },
        attendu: {
          changement: 'vraisemblance',
          avant: undefined,
          apres: 'vraisemblable',
        },
      },
      {
        cas: "l'ajout d'un risque spécifique",
        avant: {},
        apres: { risquesSpecifiques: [specifique()] },
        attendu: { changement: 'ajout', intitule: 'Un risque maison' },
      },
      {
        cas: "la suppression d'un risque spécifique, sans son intitulé",
        avant: { risquesSpecifiques: [specifique(idAutreRisque)] },
        apres: {},
        attendu: { changement: 'suppression', intitule: undefined },
      },
      {
        cas: "un changement de gravité d'un risque spécifique",
        avant: { risquesSpecifiques: [specifique()] },
        apres: {
          risquesSpecifiques: [
            specifique(idRisque, { niveauGravite: 'critique' }),
          ],
        },
        attendu: {
          changement: 'gravite',
          avant: 'minime',
          apres: 'critique',
          intitule: 'Un risque maison',
        },
      },
    ])('signale $cas', async ({ avant, apres, attendu }) => {
      evenementsDuJournal = [
        lesRisques('2026-01-01', avant),
        lesRisques('2026-01-02', apres),
      ];

      const activitesDuSecondEtat = (
        await leFil(leServiceAvecRisques())
      ).filter(({ date }) => date.startsWith('2026-01-02'));

      expect(activitesDuSecondEtat).toHaveLength(1);
      expect(activitesDuSecondEtat[0]).toMatchObject(attendu);
    });

    it('ignore un risque enregistré sans niveau, que le niveau soit vide ou absent', async () => {
      evenementsDuJournal = [
        lesRisques('2026-01-01', {}),
        lesRisques('2026-01-02', {
          risquesGeneraux: [
            general({ niveauGravite: '', niveauVraisemblance: '' }),
          ],
        }),
        lesRisques('2026-01-03', { risquesGeneraux: [{ id: idGeneral }] }),
      ];

      expect(await leFil(leServiceAvecRisques())).toEqual([]);
    });

    it("n'affiche rien pour un premier état qui cumule plusieurs risques, car leurs dates sont inconnues", async () => {
      evenementsDuJournal = [
        lesRisques('2026-01-01', {
          risquesGeneraux: [general()],
          risquesSpecifiques: [specifique()],
        }),
      ];

      expect(await leFil(leServiceAvecRisques())).toEqual([]);
    });

    it("garde l'historique V1 d'un service migré en V2", async () => {
      evenementsDuJournal = [
        lesRisques('2026-01-01', { risquesGeneraux: [general()] }),
        lesRisques('2026-01-02', {
          risquesGeneraux: [general({ niveauGravite: 'grave' })],
        }),
      ];
      const serviceMigre = unServiceV2(creeReferentielV2())
        .avecId(idService)
        .construis();

      const [activite] = await leFil(serviceMigre);

      expect(activite).toMatchObject({
        intitule: intituleGeneral,
        avant: 'minime',
        apres: 'grave',
      });
    });
  });

  describe('concernant les risques V2', () => {
    const idRisque = unUUID('R');
    const idAutreRisque = unUUID('Q');

    const leServiceV2 = () =>
      unServiceV2()
        .avecId(idService)
        .avecRisquesV2({
          risquesSpecifiques: [
            {
              id: idRisque,
              identifiantNumerique: 'RS1',
              intitule: 'Un risque maison',
              categories: ['disponibilite'],
              risqueBrut: { gravite: 4, vraisemblance: 4 },
              gravite: 2,
              vraisemblance: 2,
            },
          ],
        })
        .ajouteUnContributeur(camille)
        .construis();

    const [risqueGeneral] = leServiceV2().risquesV2!.toJSON().risques;

    const general = (surcharge: Record<string, unknown> = {}) => ({
      id: risqueGeneral.id,
      desactive: false,
      avecCommentaire: false,
      valeurGraviteCalculee: 3,
      valeurGraviteSurchargee: null,
      ...surcharge,
    });

    const specifique = (
      id: UUID = idRisque,
      surcharge: Record<string, unknown> = {}
    ) => ({
      id: adaptateurChiffrement.hacheSha256(id),
      valeurGravite: 2,
      valeurVraisemblance: 2,
      ...surcharge,
    });

    const lesRisques = (
      date: string,
      {
        risquesGeneraux = [general()],
        risquesSpecifiques = [],
      }: { risquesGeneraux?: unknown[]; risquesSpecifiques?: unknown[] },
      idAuteur?: UUID
    ): EvenementJournal => ({
      type: 'RISQUES_V2_SERVICE_MODIFIES',
      date: new Date(date),
      donnees: {
        ...(idAuteur && {
          idUtilisateur: adaptateurChiffrement.hacheSha256(idAuteur),
        }),
        risquesGeneraux,
        risquesSpecifiques,
      },
    });

    it("fournit la date, l'auteur, le risque et le changement", async () => {
      evenementsDuJournal = [
        lesRisques('2026-07-01', {}),
        lesRisques(
          '2026-07-02',
          { risquesGeneraux: [general({ valeurGraviteSurchargee: 1 })] },
          idCamille
        ),
      ];

      expect(await leFil(leServiceV2())).toEqual([
        {
          categorie: 'risques',
          date: '2026-07-02T00:00:00.000Z',
          auteur: 'Camille Martin',
          intitule: risqueGeneral.intitule,
          changement: 'gravite',
          avant: 3,
          apres: 1,
        },
      ]);
    });

    it.each([
      {
        cas: "la désactivation d'un risque général",
        avant: { risquesGeneraux: [general()] },
        apres: { risquesGeneraux: [general({ desactive: true })] },
        attendu: { changement: 'desactivation' },
      },
      {
        cas: "la réactivation d'un risque général",
        avant: { risquesGeneraux: [general({ desactive: true })] },
        apres: { risquesGeneraux: [general()] },
        attendu: { changement: 'reactivation' },
      },
      {
        cas: 'le retour à la gravité calculée',
        avant: { risquesGeneraux: [general({ valeurGraviteSurchargee: 1 })] },
        apres: { risquesGeneraux: [general()] },
        attendu: { changement: 'gravite', avant: 1, apres: 3 },
      },
      {
        cas: "l'ajout d'un risque spécifique",
        avant: { risquesSpecifiques: [] },
        apres: { risquesSpecifiques: [specifique()] },
        attendu: { changement: 'ajout', intitule: 'Un risque maison' },
      },
      {
        cas: "la suppression d'un risque spécifique, sans son intitulé",
        avant: { risquesSpecifiques: [specifique(idAutreRisque)] },
        apres: { risquesSpecifiques: [] },
        attendu: { changement: 'suppression', intitule: undefined },
      },
      {
        cas: "un changement de gravité d'un risque spécifique",
        avant: { risquesSpecifiques: [specifique()] },
        apres: {
          risquesSpecifiques: [specifique(idRisque, { valeurGravite: 4 })],
        },
        attendu: { changement: 'gravite', avant: 2, apres: 4 },
      },
      {
        cas: "un changement de vraisemblance d'un risque spécifique",
        avant: { risquesSpecifiques: [specifique()] },
        apres: {
          risquesSpecifiques: [
            specifique(idRisque, { valeurVraisemblance: 1 }),
          ],
        },
        attendu: { changement: 'vraisemblance', avant: 2, apres: 1 },
      },
    ])('signale $cas', async ({ avant, apres, attendu }) => {
      evenementsDuJournal = [
        lesRisques('2026-07-01', avant),
        lesRisques('2026-07-02', apres),
      ];

      const activitesDuSecondEtat = (await leFil(leServiceV2())).filter(
        ({ date }) => date.startsWith('2026-07-02')
      );

      expect(activitesDuSecondEtat).toHaveLength(1);
      expect(activitesDuSecondEtat[0]).toMatchObject(attendu);
    });

    it('ignore une gravité calculée qui change, car elle vient de la description du service', async () => {
      evenementsDuJournal = [
        lesRisques('2026-07-01', {
          risquesGeneraux: [general({ valeurGraviteCalculee: 3 })],
        }),
        lesRisques('2026-07-02', {
          risquesGeneraux: [general({ valeurGraviteCalculee: 4 })],
        }),
      ];

      expect(await leFil(leServiceV2())).toEqual([]);
    });

    it('signale le changement visible dès le premier état connu', async () => {
      evenementsDuJournal = [
        lesRisques('2026-07-01', {
          risquesGeneraux: [general({ desactive: true })],
        }),
      ];

      expect(await leFil(leServiceV2())).toMatchObject([
        { date: '2026-07-01T00:00:00.000Z', changement: 'desactivation' },
      ]);
    });

    it("n'affiche rien pour un premier état qui cumule plusieurs risques modifiés, car leurs dates sont inconnues", async () => {
      evenementsDuJournal = [
        lesRisques('2026-07-01', {
          risquesSpecifiques: [specifique(), specifique(idAutreRisque)],
        }),
      ];

      expect(await leFil(leServiceV2())).toEqual([]);
    });
  });

  describe('concernant la description du service', () => {
    const descriptionV1 = {
      versionService: 'v1',
      typeService: ['siteInternet'],
      statutDeploiement: 'enProjet',
      pointsAcces: 1,
      nombreOrganisationsUtilisatrices: { borneBasse: 1, borneHaute: 5 },
      niveauSecurite: 'niveau1',
      niveauSecuriteMinimal: 'niveau1',
      nombreMesuresCompletes: 0,
    };

    const laDescription = (
      date: string,
      surcharge: Record<string, unknown> = {},
      idAuteur?: UUID
    ): EvenementJournal => ({
      type: 'COMPLETUDE_SERVICE_MODIFIEE',
      date: new Date(date),
      donnees: {
        ...descriptionV1,
        ...(idAuteur && {
          idUtilisateur: adaptateurChiffrement.hacheSha256(idAuteur),
        }),
        ...surcharge,
      },
    });

    it("fournit la date, l'auteur et toutes les caractéristiques modifiées en une seule activité", async () => {
      evenementsDuJournal = [
        laDescription('2026-01-01'),
        laDescription(
          '2026-01-02',
          { statutDeploiement: 'enLigne', pointsAcces: 2 },
          idCamille
        ),
      ];

      expect(await leFil()).toEqual([
        {
          categorie: 'description',
          date: '2026-01-02T00:00:00.000Z',
          auteur: 'Camille Martin',
          caracteristiques: ['pointsAcces', 'statutDeploiement'],
        },
      ]);
    });

    it("n'affiche rien pour le premier état connu", async () => {
      evenementsDuJournal = [laDescription('2026-01-01')];

      expect(await leFil()).toEqual([]);
    });

    it.each([
      {
        cas: 'une modification de mesure, qui laisse la description intacte',
        avant: {},
        apres: { nombreMesuresCompletes: 3 },
      },
      {
        cas: 'le niveau de sécurité minimal, qui est calculé',
        avant: {},
        apres: { niveauSecuriteMinimal: 'niveau2' },
      },
      {
        cas: "l'ordre et les doublons d'une liste de choix",
        avant: { typeService: ['api', 'siteInternet'] },
        apres: { typeService: ['siteInternet', 'api', 'api'] },
      },
      {
        cas: "une caractéristique que l'état précédent n'enregistrait pas encore",
        avant: { niveauSecurite: undefined },
        apres: {},
      },
      {
        cas: 'la migration en V2, dont le questionnaire est différent',
        avant: { versionService: undefined },
        apres: { versionService: 'v2', typeService: ['serviceEnLigne'] },
      },
    ])('ignore $cas', async ({ avant, apres }) => {
      evenementsDuJournal = [
        laDescription('2026-01-01', avant),
        laDescription('2026-01-02', apres),
      ];

      expect(await leFil()).toEqual([]);
    });

    it("compare les états qui n'indiquent pas encore la version du service", async () => {
      evenementsDuJournal = [
        laDescription('2025-01-01', { versionService: undefined }),
        laDescription('2025-01-02', { niveauSecurite: 'niveau2' }),
      ];

      expect(await leFil()).toMatchObject([
        { caracteristiques: ['niveauSecurite'] },
      ]);
    });

    it("signale les caractéristiques propres à la V2, y compris la fin d'une liste", async () => {
      const v2 = {
        versionService: 'v2',
        typeHebergement: 'cloud',
        specificitesProjet: ['annuaire'],
      };
      evenementsDuJournal = [
        laDescription('2026-01-01', v2),
        laDescription('2026-01-02', {
          ...v2,
          typeHebergement: 'onPremise',
          specificitesProjet: [],
        }),
      ];

      expect(await leFil()).toMatchObject([
        { caracteristiques: ['specificitesProjet', 'typeHebergement'] },
      ]);
    });

    it('ne lit pas le détail des mesures, trop lourd et inutile ici', async () => {
      await leFil();

      expect(clesExcluesDeLaLecture).toEqual([
        'detailMesures',
        'detailIndiceCyber',
      ]);
    });
  });

  it('trie toutes les activités de la plus récente à la plus ancienne', async () => {
    dossiers = [
      unDossier(referentiel).quiEstComplet().avecDecision('2026-02-10', 'unAn')
        .donnees,
    ];
    activitesMesure = [
      uneActivite(
        'ajoutStatut',
        { nouvelleValeur: 'fait' },
        { date: new Date('2026-03-01') }
      ),
      uneActivite(
        'ajoutStatut',
        { nouvelleValeur: 'fait' },
        { date: new Date('2026-01-01') }
      ),
    ];

    const categories = (await leFil()).map(({ categorie }) => categorie);

    expect(categories).toEqual(['mesures', 'homologation', 'mesures']);
  });
});
