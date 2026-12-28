import { writable } from 'svelte/store';
import type { MesureGenerale, MesureSpecifique } from '../tableauDesMesures.d';
import { avancementDeLaMesure } from './rechercheParAvancement.store';

export const rechercheEcheanceDepassee = writable<boolean>(false);

const enJour = (date: Date) => date.toISOString().slice(0, 'AAAA-MM-JJ'.length);

export const appliqueFiltreEcheanceDepassee = (
  mesure: MesureSpecifique | MesureGenerale
): boolean =>
  avancementDeLaMesure(mesure) === 'enAction' &&
  !!mesure.echeance &&
  enJour(new Date(mesure.echeance)) < enJour(new Date());
