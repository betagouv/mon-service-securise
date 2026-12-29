import { auteurDe } from '../../src/evolutionService/auteurDuJournal.ts';

describe("L'auteur d'un évènement du journal", () => {
  const nomsParIdHache = new Map([['camille-haché', 'Camille Martin']]);

  const unEvenement = (donnees: Record<string, unknown>) => ({
    type: 'UN_TYPE',
    date: new Date('2026-01-01'),
    donnees,
  });

  it('est retrouvé par son identifiant haché', () => {
    const evenement = unEvenement({ idUtilisateur: 'camille-haché' });

    expect(auteurDe(evenement, nomsParIdHache)).toBe('Camille Martin');
  });

  it.each([
    { cas: "le journal n'en connaît pas", donnees: {} },
    {
      cas: "la personne n'est plus contributrice du service",
      donnees: { idUtilisateur: 'partie-haché' },
    },
  ])('est inconnu si $cas', ({ donnees }) => {
    expect(auteurDe(unEvenement(donnees), nomsParIdHache)).toBeUndefined();
  });
});
