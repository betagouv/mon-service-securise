import { describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { Pagination } from '../../lib/tableauDeBord/pagination.svelte';

describe('La pagination du tableau de bord', () => {
  const lignesDe = (nombre: number) =>
    Array.from({ length: nombre }, (_, index) => `L${index + 1}`);

  it('affiche les lignes de la première page par défaut', () => {
    const pagination = new Pagination(() => lignesDe(5), 2);

    expect(pagination.pageCourante).toBe(1);
    expect(pagination.lignesDeLaPage).toStrictEqual(['L1', 'L2']);
    expect(pagination.indexPremiereLigneDeLaPage).toBe(0);
  });

  it('affiche les lignes de la page courante', () => {
    const pagination = new Pagination(() => lignesDe(5), 2);

    pagination.pageCourante = 3;

    expect(pagination.lignesDeLaPage).toStrictEqual(['L5']);
    expect(pagination.indexPremiereLigneDeLaPage).toBe(4);
  });

  it("n'a qu'une page tant que les lignes tiennent dans une page", () => {
    expect(new Pagination(() => lignesDe(2), 2).aPlusieursPages).toBe(false);
    expect(new Pagination(() => lignesDe(3), 2).aPlusieursPages).toBe(true);
  });

  it('revient à la première page quand les lignes changent', () => {
    const nettoie = $effect.root(() => {
      let lignes = $state(lignesDe(5));
      const pagination = new Pagination(() => lignes, 2);
      $effect(() => {
        void pagination.pageCourante;
      });
      flushSync();
      pagination.pageCourante = 3;
      flushSync();

      lignes = lignesDe(4);
      flushSync();

      expect(pagination.pageCourante).toBe(1);
      expect(pagination.lignesDeLaPage).toStrictEqual(['L1', 'L2']);
    });
    nettoie();
  });
});
