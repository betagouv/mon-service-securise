import { readable } from 'svelte/store';

export type FeatureFlags = {
  avecTagsMesures: boolean;
  avecEvolutionService: boolean;
};

const featureFlagsParDefaut: FeatureFlags = {
  avecTagsMesures: false,
  avecEvolutionService: false,
};

const lisFeatureFlagsDeLaPage = (): FeatureFlags => {
  const element = document.getElementById('feature-flags');
  if (!element?.textContent) return featureFlagsParDefaut;
  return { ...featureFlagsParDefaut, ...JSON.parse(element.textContent) };
};

export const featureFlags = readable<FeatureFlags>(lisFeatureFlagsDeLaPage());
