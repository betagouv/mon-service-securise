import { EvenementJournal } from '../../src/adaptateurs/adaptateurJournalMSS.interface.ts';
import { activitesDeLaDescription } from '../../src/evolutionService/activitesDeLaDescription.ts';

describe('Le calcul des activités de la description', () => {
  const nomsParIdHache = new Map([
    ['camille-haché', 'Camille Martin'],
    ['sacha-haché', 'Sacha Bernard'],
  ]);

  let evenementsDuJournal: EvenementJournal[];

  const activites = () =>
    activitesDeLaDescription(evenementsDuJournal, nomsParIdHache);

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
    idAuteur?: string
  ): EvenementJournal => ({
    type: 'COMPLETUDE_SERVICE_MODIFIEE',
    date: new Date(date),
    donnees: {
      ...descriptionV1,
      idUtilisateur: idAuteur,
      ...surcharge,
    },
  });

  it("fournit la date, l'auteur et toutes les caractéristiques modifiées en une seule activité", () => {
    evenementsDuJournal = [
      laDescription('2026-01-01'),
      laDescription(
        '2026-01-02',
        { statutDeploiement: 'enLigne', pointsAcces: 2 },
        'camille-haché'
      ),
    ];

    expect(activites()).toEqual([
      {
        categorie: 'description',
        date: '2026-01-02T00:00:00.000Z',
        auteur: 'Camille Martin',
        caracteristiques: ['pointsAcces', 'statutDeploiement'],
      },
    ]);
  });

  it("n'affiche rien pour le premier état connu", () => {
    evenementsDuJournal = [laDescription('2026-01-01')];

    expect(activites()).toEqual([]);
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
  ])('ignore $cas', ({ avant, apres }) => {
    evenementsDuJournal = [
      laDescription('2026-01-01', avant),
      laDescription('2026-01-02', apres),
    ];

    expect(activites()).toEqual([]);
  });

  it("compare les états qui n'indiquent pas encore la version du service", () => {
    evenementsDuJournal = [
      laDescription('2025-01-01', { versionService: undefined }),
      laDescription('2025-01-02', { niveauSecurite: 'niveau2' }),
    ];

    expect(activites()).toMatchObject([
      { caracteristiques: ['niveauSecurite'] },
    ]);
  });

  it("signale les caractéristiques propres à la V2, y compris la fin d'une liste", () => {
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

    expect(activites()).toMatchObject([
      { caracteristiques: ['specificitesProjet', 'typeHebergement'] },
    ]);
  });
});
