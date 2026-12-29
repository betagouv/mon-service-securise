import { EvenementJournal } from '../../src/adaptateurs/adaptateurJournalMSS.interface.ts';
import { activitesDesContributeurs } from '../../src/evolutionService/activitesDesContributeurs.ts';

describe('Le calcul des activités des contributeurs', () => {
  const nomsParIdHache = new Map([
    ['camille-haché', 'Camille Martin'],
    ['sacha-haché', 'Sacha Bernard'],
  ]);

  let evenementsDuJournal: EvenementJournal[];

  const activites = () =>
    activitesDesContributeurs(evenementsDuJournal, nomsParIdHache);

  const lesDroits = (
    date: string,
    droits: Record<string, string>,
    idAuteur?: string
  ): EvenementJournal => ({
    type: 'COLLABORATIF_SERVICE_MODIFIE',
    date: new Date(date),
    donnees: {
      idUtilisateur: idAuteur,
      autorisations: Object.entries(droits).map(([id, droit]) => ({
        idUtilisateur: id,
        droit,
      })),
    },
  });

  it("n'affiche rien pour le premier état connu", () => {
    evenementsDuJournal = [
      lesDroits('2026-01-01', { 'camille-haché': 'PROPRIETAIRE' }),
    ];

    expect(activites()).toEqual([]);
  });

  it("signale l'ajout d'un contributeur", () => {
    evenementsDuJournal = [
      lesDroits('2026-01-01', { 'camille-haché': 'PROPRIETAIRE' }),
      lesDroits('2026-01-02', {
        'camille-haché': 'PROPRIETAIRE',
        'sacha-haché': 'LECTURE',
      }),
    ];

    expect(activites()).toEqual([
      {
        categorie: 'contributeurs',
        date: '2026-01-02T00:00:00.000Z',
        contributeur: 'Sacha Bernard',
        apres: 'LECTURE',
      },
    ]);
  });

  it('signale un changement de droit', () => {
    evenementsDuJournal = [
      lesDroits('2026-01-01', { 'sacha-haché': 'LECTURE' }),
      lesDroits('2026-01-02', { 'sacha-haché': 'ECRITURE' }),
    ];

    expect(activites()).toEqual([
      {
        categorie: 'contributeurs',
        date: '2026-01-02T00:00:00.000Z',
        contributeur: 'Sacha Bernard',
        avant: 'LECTURE',
        apres: 'ECRITURE',
      },
    ]);
  });

  it("signale le retrait d'un contributeur, sans son nom puisqu'il est parti", () => {
    evenementsDuJournal = [
      lesDroits('2026-01-01', {
        'camille-haché': 'PROPRIETAIRE',
        'partie-haché': 'LECTURE',
      }),
      lesDroits('2026-01-02', { 'camille-haché': 'PROPRIETAIRE' }),
    ];

    expect(activites()).toEqual([
      {
        categorie: 'contributeurs',
        date: '2026-01-02T00:00:00.000Z',
        avant: 'LECTURE',
      },
    ]);
  });

  it("signale l'ajout d'un admin d'organisation comme celui de tout contributeur", () => {
    evenementsDuJournal = [
      lesDroits('2026-01-01', { 'camille-haché': 'PROPRIETAIRE' }),
      lesDroits('2026-01-02', {
        'camille-haché': 'PROPRIETAIRE',
        'sacha-haché': 'ADMIN',
      }),
    ];

    expect(activites()).toMatchObject([
      { contributeur: 'Sacha Bernard', apres: 'ADMIN' },
    ]);
  });

  it("fournit l'auteur du changement", () => {
    evenementsDuJournal = [
      lesDroits('2026-01-01', { 'sacha-haché': 'LECTURE' }),
      lesDroits('2026-01-02', { 'sacha-haché': 'ECRITURE' }, 'camille-haché'),
    ];

    expect(activites()).toMatchObject([
      { contributeur: 'Sacha Bernard', auteur: 'Camille Martin' },
    ]);
  });

  it('ignore un état identique au précédent', () => {
    evenementsDuJournal = [
      lesDroits('2026-01-01', { 'sacha-haché': 'LECTURE' }),
      lesDroits('2026-01-02', { 'sacha-haché': 'LECTURE' }),
    ];

    expect(activites()).toEqual([]);
  });

  it("compare les états dans l'ordre chronologique, quel que soit leur ordre de lecture", () => {
    evenementsDuJournal = [
      lesDroits('2026-01-03', { 'sacha-haché': 'PROPRIETAIRE' }),
      lesDroits('2026-01-01', { 'sacha-haché': 'LECTURE' }),
      lesDroits('2026-01-02', { 'sacha-haché': 'ECRITURE' }),
    ];

    expect(activites()).toMatchObject([
      { avant: 'LECTURE', apres: 'ECRITURE' },
      { avant: 'ECRITURE', apres: 'PROPRIETAIRE' },
    ]);
  });
});
