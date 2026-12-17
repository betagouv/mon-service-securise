import { derived } from 'svelte/store';
import { servicesAvecMesuresAssociees } from '../servicesAssocies/servicesAvecMesuresAssociees.store';
import { couvertureParModele } from './couvertureParModele';

export const couvertureDesTags = derived(
  servicesAvecMesuresAssociees,
  couvertureParModele
);
