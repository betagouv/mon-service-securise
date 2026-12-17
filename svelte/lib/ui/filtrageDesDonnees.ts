import type { ObjetDeDonnees } from './types';
import type { OptionsListeDeroulanteRiche } from './ui.types';

export type CriteresDeFiltrage = {
  recherche?: string;
  champsRecherche?: string[];
  filtrage?: Record<string, string[]>;
  predicats?: OptionsListeDeroulanteRiche<string>['predicats'];
};

const correspondALaRecherche =
  (recherche: string, champsRecherche: string[]) => (donnee: ObjetDeDonnees) =>
    champsRecherche.some((champ) =>
      donnee[champ]?.toLowerCase().includes(recherche.toLowerCase())
    );

const correspondAuFiltre =
  (
    cle: string,
    valeurs: string[],
    predicats: CriteresDeFiltrage['predicats']
  ) =>
  (donnee: ObjetDeDonnees) => {
    const valeur = donnee[cle];
    const predicat = predicats?.[cle];
    if (predicat) return predicat(valeurs, valeur);
    if (Array.isArray(valeur)) return valeur.some((v) => valeurs.includes(v));
    return valeurs.includes(valeur);
  };

export const filtreDonnees = <T extends ObjetDeDonnees>(
  donnees: T[],
  {
    recherche = '',
    champsRecherche = [],
    filtrage = {},
    predicats,
  }: CriteresDeFiltrage
): T[] => {
  let filtrees = donnees;

  if (recherche)
    filtrees = filtrees.filter(
      correspondALaRecherche(recherche, champsRecherche)
    );

  Object.entries(filtrage)
    .filter(([, valeurs]) => valeurs?.length)
    .forEach(([cle, valeurs]) => {
      filtrees = filtrees.filter(correspondAuFiltre(cle, valeurs, predicats));
    });

  return filtrees;
};
