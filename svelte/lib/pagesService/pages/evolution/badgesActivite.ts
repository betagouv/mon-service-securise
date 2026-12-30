import type { Badge } from './filActivite.types';

export const neutre = (label: string): Badge => ({
  label,
  accent: 'beige-gris-galet',
});

export const transitionEntre = <T>(
  avant: T | undefined,
  apres: T | undefined,
  enBadge: (valeur?: T) => Badge
) => ({ avant: enBadge(avant), apres: enBadge(apres) });
