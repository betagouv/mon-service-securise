export type NombrePourStatistiquesPubliques = {
  nombre: number;
};

export type StatistiquesPubliques = {
  utilisateurs: NombrePourStatistiquesPubliques;
  services: NombrePourStatistiquesPubliques;
  vulnerabilites: NombrePourStatistiquesPubliques;
};

export interface AdaptateurStatistiques {
  recupereStatistiques: () => Promise<StatistiquesPubliques>;
}
