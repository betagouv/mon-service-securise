import { parDateAsc } from '../../src/evolutionService/triParDate.ts';

describe('Le tri par date croissante', () => {
  const le = (jour: string) => ({ date: new Date(jour) });

  it('range les éléments du plus ancien au plus récent', () => {
    const tries = parDateAsc([
      le('2026-03-01'),
      le('2026-01-01'),
      le('2026-02-01'),
    ]);

    expect(tries).toEqual([
      le('2026-01-01'),
      le('2026-02-01'),
      le('2026-03-01'),
    ]);
  });

  it("laisse intacte la liste d'origine", () => {
    const elements = [le('2026-03-01'), le('2026-01-01')];

    parDateAsc(elements);

    expect(elements).toEqual([le('2026-03-01'), le('2026-01-01')]);
  });
});
