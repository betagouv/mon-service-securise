import {
  AdaptateurStatistiques,
  StatistiquesPubliques,
} from './adaptateurStatistiques.interface.js';

export const adaptateurStatistiquesAvecCache = (
  adaptateur: AdaptateurStatistiques,
  dureeDuCacheEnMs: number
): AdaptateurStatistiques => {
  let statistiquesEnCache: Promise<StatistiquesPubliques> | undefined;
  let dateExpiration = 0;

  const oublieEnCasDErreur = (statistiques: Promise<StatistiquesPubliques>) =>
    statistiques.catch(() => {
      if (statistiquesEnCache === statistiques) statistiquesEnCache = undefined;
    });

  const recupereStatistiques = () => {
    const cacheExpire = Date.now() >= dateExpiration;
    if (!statistiquesEnCache || cacheExpire) {
      statistiquesEnCache = adaptateur.recupereStatistiques();
      dateExpiration = Date.now() + dureeDuCacheEnMs;
      oublieEnCasDErreur(statistiquesEnCache);
    }
    return statistiquesEnCache;
  };

  return { recupereStatistiques };
};
