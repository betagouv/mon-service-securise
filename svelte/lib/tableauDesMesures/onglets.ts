import type { Avancement } from './stores/rechercheParAvancement.store';

export const libellesOnglets: Record<Avancement, string> = {
  statutADefinir: 'Statut à définir',
  enAction: 'En action',
  traite: 'Traité',
  toutes: 'Toutes les mesures',
};

export const ongletsAffiches = (mesuresSansStatut: number): Avancement[] =>
  mesuresSansStatut > 0
    ? ['statutADefinir', 'enAction', 'traite', 'toutes']
    : ['enAction', 'traite', 'toutes'];
