import { EvenementJournal } from '../../src/adaptateurs/adaptateurJournalMSS.interface.ts';
import { activitesDesHomologations } from '../../src/evolutionService/activitesDesHomologations.ts';
import { DonneesDossier } from '../../src/modeles/dossier.ts';
import { creeReferentiel } from '../../src/referentiel.ts';
import { unDossier } from '../constructeurs/constructeurDossier.ts';
import { unService } from '../constructeurs/constructeurService.js';

describe('Le calcul des activités des homologations', () => {
  const referentiel = creeReferentiel();
  const nomsParIdHache = new Map([
    ['camille-haché', 'Camille Martin'],
    ['sacha-haché', 'Sacha Bernard'],
  ]);

  let dossiers: Partial<DonneesDossier>[];
  let evenementsDuJournal: EvenementJournal[];

  const activites = () =>
    activitesDesHomologations(
      unService(referentiel).avecDossiers(dossiers).construis(),
      evenementsDuJournal,
      nomsParIdHache,
      new Date('2026-03-15')
    );

  beforeEach(() => {
    dossiers = [];
    evenementsDuJournal = [];
  });

  const unDossierHomologueLe = (date: string) =>
    unDossier(referentiel).quiEstComplet().avecDecision(date, 'unAn');

  it("fournit une activité par dossier finalisé, à la date d'homologation", () => {
    dossiers = [unDossierHomologueLe('2026-02-10').donnees];

    expect(activites()).toEqual([
      {
        categorie: 'homologation',
        date: '2026-02-10T00:00:00.000Z',
        refusee: false,
      },
    ]);
  });

  it("signale un refus d'homologation", () => {
    const { donnees } = unDossierHomologueLe('2026-02-10');
    donnees.decision = { dateHomologation: '2026-02-10', refusee: true };
    donnees.archive = true;
    dossiers = [donnees];

    expect(activites()).toMatchObject([{ refusee: true }]);
  });

  it('ignore les dossiers non finalisés', () => {
    dossiers = [unDossierHomologueLe('2026-02-10').quiEstNonFinalise().donnees];

    expect(activites()).toEqual([]);
  });

  it('ignore une homologation dans le futur', () => {
    dossiers = [unDossierHomologueLe('2026-04-01').donnees];

    expect(activites()).toEqual([]);
  });

  const uneHomologation = (
    donnees: { dateHomologation: string; refusee?: boolean },
    idAuteur?: string
  ): EvenementJournal => ({
    type: 'NOUVELLE_HOMOLOGATION_CREEE',
    date: new Date('2026-02-12'),
    donnees: {
      idUtilisateur: idAuteur,
      ...donnees,
    },
  });

  it("fournit l'auteur, retrouvé dans le journal par la date d'homologation", () => {
    dossiers = [
      { ...unDossierHomologueLe('2026-01-10').donnees, archive: true },
      unDossierHomologueLe('2026-02-10').donnees,
    ];
    evenementsDuJournal = [
      uneHomologation({ dateHomologation: '2026-01-10' }, 'sacha-haché'),
      uneHomologation({ dateHomologation: '2026-02-10' }, 'camille-haché'),
    ];

    expect(activites()).toMatchObject([
      { date: '2026-01-10T00:00:00.000Z', auteur: 'Sacha Bernard' },
      { date: '2026-02-10T00:00:00.000Z', auteur: 'Camille Martin' },
    ]);
  });

  it('distingue un refus et une homologation du même jour', () => {
    const { donnees: refus } = unDossierHomologueLe('2026-02-10');
    refus.decision = { dateHomologation: '2026-02-10', refusee: true };
    refus.archive = true;
    dossiers = [refus, unDossierHomologueLe('2026-02-10').donnees];
    evenementsDuJournal = [
      uneHomologation(
        { dateHomologation: '2026-02-10', refusee: true },
        'sacha-haché'
      ),
      uneHomologation({ dateHomologation: '2026-02-10' }, 'camille-haché'),
    ];

    const fil = activites();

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
      auteurs: ['partie-haché'],
    },
    {
      cas: 'plusieurs personnes correspondent',
      auteurs: ['camille-haché', 'sacha-haché'],
    },
  ])("n'a pas d'auteur si $cas", ({ auteurs }) => {
    dossiers = [unDossierHomologueLe('2026-02-10').donnees];
    evenementsDuJournal = auteurs.map((idAuteur) =>
      uneHomologation({ dateHomologation: '2026-02-10' }, idAuteur)
    );

    const [activite] = activites();

    expect(activite).toHaveProperty('auteur', undefined);
  });
});
