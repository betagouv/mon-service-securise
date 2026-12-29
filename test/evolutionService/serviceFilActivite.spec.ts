import {
  AdaptateurJournalMSS,
  EvenementJournal,
} from '../../src/adaptateurs/adaptateurJournalMSS.interface.ts';
import { DepotDonnees } from '../../src/depotDonnees.interface.ts';
import { ServiceFilActivite } from '../../src/evolutionService/serviceFilActivite.ts';
import ActiviteMesure, { IdMesure } from '../../src/modeles/activiteMesure.ts';
import { DonneesDossier } from '../../src/modeles/dossier.ts';
import { creeReferentielV2 } from '../../src/referentielV2.ts';
import { UUID } from '../../src/typesBasiques.ts';
import { unDossier } from '../constructeurs/constructeurDossier.ts';
import { unServiceV2 } from '../constructeurs/constructeurService.js';
import { unUtilisateur } from '../constructeurs/constructeurUtilisateur.js';
import { unUUID } from '../constructeurs/UUID.ts';
import { depotVide } from '../depots/depotVide.js';
import fauxAdaptateurChiffrement from '../mocks/adaptateurChiffrement.js';

describe("Le service du fil d'activité d'un service", () => {
  const referentiel = creeReferentielV2();
  const { hacheSha256 } = fauxAdaptateurChiffrement();
  const idService = unUUID('1');
  const idCamille = unUUID('C');
  const idRisqueSpecifique = unUUID('R');

  let depotDonnees: DepotDonnees;
  let activitesMesure: ActiviteMesure[];
  let evenementsDuJournal: EvenementJournal[];
  let clesExcluesDeLaLecture: string[] | undefined;
  let dossiers: Partial<DonneesDossier>[];

  const leService = () =>
    unServiceV2(referentiel)
      .avecId(idService)
      .avecDossiers(dossiers)
      .avecRisquesV2({
        risquesSpecifiques: [
          {
            id: idRisqueSpecifique,
            identifiantNumerique: 'RS1',
            intitule: 'Un risque maison',
            categories: ['disponibilite'],
            risqueBrut: { gravite: 4, vraisemblance: 4 },
            gravite: 2,
            vraisemblance: 2,
          },
        ],
      })
      .ajouteUnContributeur(
        unUtilisateur().avecId(idCamille).quiSAppelle('Camille Martin').donnees
      )
      .construis();

  const leFil = () =>
    new ServiceFilActivite({
      depotDonnees,
      adaptateurChiffrement: fauxAdaptateurChiffrement(),
      adaptateurJournal: {
        evenementsDuService: async (idServiceHache, types, clesExclues) => {
          clesExcluesDeLaLecture = clesExclues;
          return idServiceHache === hacheSha256(idService)
            ? evenementsDuJournal.filter(({ type }) => types.includes(type))
            : [];
        },
      } as AdaptateurJournalMSS,
      adaptateurHorloge: { maintenant: () => new Date('2026-03-15') },
    }).activites(leService());

  const unChangementDeStatut = (date: string) =>
    new ActiviteMesure({
      idActeur: idCamille,
      idService,
      idMesure: 'RECENSEMENT.1' as IdMesure,
      type: 'ajoutStatut',
      typeMesure: 'generale',
      details: { nouvelleValeur: 'fait' },
      date: new Date(date),
    });

  const unDossierHomologueLe = (date: string) =>
    unDossier(referentiel).quiEstComplet().avecDecision(date, 'unAn').donnees;

  const unEvenement = (
    type: string,
    date: string,
    donnees: Record<string, unknown>
  ): EvenementJournal => ({
    type,
    date: new Date(date),
    donnees: { idUtilisateur: hacheSha256(idCamille), ...donnees },
  });

  beforeEach(async () => {
    activitesMesure = [];
    evenementsDuJournal = [];
    dossiers = [];
    depotDonnees = await depotVide();
    depotDonnees.lisActivitesDuService = async (id: UUID) =>
      id === idService ? activitesMesure : [];
  });

  it('agrège toutes les activités du service, avec leur auteur, de la plus récente à la plus ancienne', async () => {
    const [risqueV2] = leService().risquesV2!.toJSON().risques;
    activitesMesure = [unChangementDeStatut('2026-02-01')];
    dossiers = [unDossierHomologueLe('2026-02-02')];
    evenementsDuJournal = [
      unEvenement('NOUVELLE_HOMOLOGATION_CREEE', '2026-02-02', {
        dateHomologation: '2026-02-02',
      }),
      unEvenement('COLLABORATIF_SERVICE_MODIFIE', '2026-01-01', {
        autorisations: [],
      }),
      unEvenement('COLLABORATIF_SERVICE_MODIFIE', '2026-02-03', {
        autorisations: [
          { idUtilisateur: hacheSha256(idCamille), droit: 'PROPRIETAIRE' },
        ],
      }),
      unEvenement('COMPLETUDE_SERVICE_MODIFIEE', '2026-01-01', {
        versionService: 'v2',
        typeHebergement: 'cloud',
      }),
      unEvenement('COMPLETUDE_SERVICE_MODIFIEE', '2026-02-04', {
        versionService: 'v2',
        typeHebergement: 'saas',
      }),
      unEvenement('RISQUES_SERVICE_MODIFIES', '2026-02-05', {
        risquesGeneraux: [
          { id: 'indisponibiliteService', niveauGravite: 'minime' },
        ],
        risquesSpecifiques: [],
      }),
      unEvenement('RISQUES_V2_SERVICE_MODIFIES', '2026-02-06', {
        risquesGeneraux: [
          { id: risqueV2.id, desactive: true, valeurGraviteSurchargee: null },
        ],
        risquesSpecifiques: [],
      }),
    ];

    const auteur = 'Camille Martin';

    expect(await leFil()).toMatchObject([
      { categorie: 'risques', auteur, intitule: risqueV2.intitule },
      {
        categorie: 'risques',
        auteur,
        intitule: referentiel.descriptionRisque('indisponibiliteService'),
      },
      { categorie: 'description', auteur },
      { categorie: 'contributeurs', auteur },
      { categorie: 'homologation', auteur },
      { categorie: 'mesures', auteur },
    ]);
  });

  it("fournit l'intitulé d'un risque spécifique V2, dont l'identifiant est haché dans le journal", async () => {
    evenementsDuJournal = [
      unEvenement('RISQUES_V2_SERVICE_MODIFIES', '2026-02-01', {
        risquesGeneraux: [],
        risquesSpecifiques: [{ id: hacheSha256(idRisqueSpecifique) }],
      }),
    ];

    expect(await leFil()).toMatchObject([{ intitule: 'Un risque maison' }]);
  });

  it("s'arrête à la date du jour", async () => {
    dossiers = [unDossierHomologueLe('2026-03-16')];

    expect(await leFil()).toEqual([]);
  });

  it('ne lit pas le détail des mesures dans le journal, trop lourd et inutile ici', async () => {
    await leFil();

    expect(clesExcluesDeLaLecture).toEqual([
      'detailMesures',
      'detailIndiceCyber',
    ]);
  });
});
