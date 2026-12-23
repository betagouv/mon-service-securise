import type { Tendance } from './evolution.types';

export const sensDe = (ecart: number): Tendance['sens'] => {
  if (ecart > 0) return 'hausse';
  if (ecart < 0) return 'baisse';
  return 'stable';
};
