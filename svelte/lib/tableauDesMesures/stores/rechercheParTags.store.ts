import { writable } from 'svelte/store';
import type { MesureGenerale, MesureSpecifique } from '../tableauDesMesures.d';

export const rechercheParTags = writable<string[]>([]);

export const appliqueFiltreParTags = (
  mesure: MesureSpecifique | MesureGenerale,
  selection: string[]
): boolean => (mesure.tags ?? []).some((tag) => selection.includes(tag));
