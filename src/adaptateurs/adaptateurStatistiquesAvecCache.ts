import {
  AdaptateurStatistiques,
  StatistiquesPubliques,
} from './adaptateurStatistiques.interface.js';

export class AdaptateurStatistiquesAvecCache implements AdaptateurStatistiques {
  private readonly decore: AdaptateurStatistiques;
  private readonly dureeDuCacheEnMs: number;
  private statistiquesEnCache: Promise<StatistiquesPubliques> | undefined;
  private dateExpiration = 0;

  constructor(decore: AdaptateurStatistiques, dureeDuCacheEnMs: number) {
    this.decore = decore;
    this.dureeDuCacheEnMs = dureeDuCacheEnMs;
  }

  private oublieEnCasDErreur(statistiques: Promise<StatistiquesPubliques>) {
    statistiques.catch(() => {
      if (this.statistiquesEnCache === statistiques)
        this.statistiquesEnCache = undefined;
    });
  }

  recupereStatistiques() {
    const cacheExpire = Date.now() >= this.dateExpiration;

    if (!this.statistiquesEnCache || cacheExpire) {
      this.statistiquesEnCache = this.decore.recupereStatistiques();
      this.dateExpiration = Date.now() + this.dureeDuCacheEnMs;
      this.oublieEnCasDErreur(this.statistiquesEnCache);
    }

    return this.statistiquesEnCache;
  }
}
