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
import Mesures from '../../src/modeles/mesures.ts';
import { creeReferentiel } from '../../src/referentiel.ts';
import { UUID } from '../../src/typesBasiques.ts';
import { unDossier } from '../constructeurs/constructeurDossier.ts';
import { unService } from '../constructeurs/constructeurService.js';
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

  let depotDonnees: DepotDonnees;
  let activitesMesure: ActiviteMesure[];
  let evenementsDuJournal: EvenementJournal[];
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

  const leFil = async () => {
    const service = unService(referentiel)
      .avecId(idService)
      .avecDossiers(dossiers)
      .avecMesures(new Mesures({ mesuresSpecifiques }, referentiel))
      .ajouteUnContributeur(
        unUtilisateur().avecId(idCamille).quiSAppelle('Camille Martin').donnees
      )
      .ajouteUnContributeur(
        unUtilisateur().avecId(idSacha).quiSAppelle('Sacha Bernard').donnees
      )
      .construis();

    return new ServiceFilActivite({
      depotDonnees,
      adaptateurChiffrement,
      adaptateurJournal: {
        evenementsDuService: async (idServiceHache, types) =>
          idServiceHache === adaptateurChiffrement.hacheSha256(idService)
            ? evenementsDuJournal.filter(({ type }) => types.includes(type))
            : [],
      } as AdaptateurJournalMSS,
      adaptateurHorloge: { maintenant: () => new Date('2026-03-15') },
    }).activites(service);
  };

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
