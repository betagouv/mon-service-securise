import { derived } from 'svelte/store';
import { servicesAvecMesuresAssociees } from '../servicesAssocies/servicesAvecMesuresAssociees.store';
import { couvertureParModele } from './couvertureTags';

export const couvertureDesTags = derived(
  servicesAvecMesuresAssociees,
  couvertureParModele
);
