import { readable } from 'svelte/store';

export type FeatureFlags = {
  avecTagsMesures: boolean;
};

const featureFlagsParDefaut: FeatureFlags = {
  avecTagsMesures: false,
};

const lisFeatureFlagsDeLaPage = (): FeatureFlags => {
  const element = document.getElementById('feature-flags');
  if (!element?.textContent) return featureFlagsParDefaut;
  return { ...featureFlagsParDefaut, ...JSON.parse(element.textContent) };
};

export const featureFlags = readable<FeatureFlags>(lisFeatureFlagsDeLaPage());
