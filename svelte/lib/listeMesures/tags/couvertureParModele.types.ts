export type CouvertureTag = {
  tag: string;
  nombreServices: number;
  nombreServicesPossibles: number;
};

export type MesureDansUnService = {
  idService: string;
  idModele: string;
  idMesure: string;
  tags: string[];
};
