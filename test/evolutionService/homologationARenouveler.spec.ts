import { homologationARenouveler } from '../../src/evolutionService/homologationARenouveler.ts';
import { creeReferentiel } from '../../src/referentiel.ts';
import { unDossier } from '../constructeurs/constructeurDossier.ts';
import { unService } from '../constructeurs/constructeurService.js';

describe("L'homologation à renouveler d'un service", () => {
  const referentiel = creeReferentiel();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-17T12:00') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const homologueLe = (date: string, duree = 'troisAns') =>
    unDossier(referentiel).quiEstComplet().avecDecision(date, duree);

  const aRenouveler = (...dossiers: ReturnType<typeof unDossier>[]) =>
    homologationARenouveler(
      unService(referentiel)
        .avecDossiers(dossiers.map(({ donnees }) => donnees))
        .construis()
    );

  it('est fournie quand le dossier actif expire bientôt', () => {
    expect(aRenouveler(homologueLe('2024-01-12'))).toEqual({
      statut: 'bientotExpiree',
      dateHomologation: '2024-01-12',
      dateExpiration: '2027-01-12',
      dureeValidite: '3 ans',
      estUnRenouvellement: false,
    });
  });

  it('est fournie quand le dossier actif a expiré', () => {
    expect(aRenouveler(homologueLe('2025-07-12', 'sixMois'))).toEqual({
      statut: 'expiree',
      dateHomologation: '2025-07-12',
      dateExpiration: '2026-01-12',
      dureeValidite: '6 mois',
      estUnRenouvellement: false,
    });
  });

  it('précise si le service avait déjà été homologué auparavant', () => {
    const homologation = aRenouveler(
      homologueLe('2022-01-12', 'deuxAns').quiEstArchive(),
      homologueLe('2024-01-12')
    );

    expect(homologation?.estUnRenouvellement).toBe(true);
  });

  it('ne considère pas une homologation refusée comme une homologation précédente', () => {
    const homologation = aRenouveler(
      unDossier(referentiel)
        .quiEstComplet()
        .quiEstRefuse('2023-12-01')
        .quiEstArchive(),
      homologueLe('2024-01-12')
    );

    expect(homologation?.estUnRenouvellement).toBe(false);
  });

  it("n'est pas fournie quand l'homologation est encore valable longtemps", () => {
    expect(aRenouveler(homologueLe('2026-02-01'))).toBeUndefined();
  });

  it("n'est pas fournie quand le service n'a pas de dossier actif", () => {
    expect(aRenouveler()).toBeUndefined();
    expect(
      aRenouveler(homologueLe('2024-01-12').quiEstNonFinalise())
    ).toBeUndefined();
  });
});
