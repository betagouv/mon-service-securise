import { derived } from 'svelte/store';
import { rechercheParCategorie } from './rechercheParCategorie.store';
import { rechercheParThematique } from './rechercheParThematique.store';
import { rechercheParReferentiel } from './rechercheParReferentiel.store';
import { rechercheParReferentielExterne } from './rechercheParReferentielExterne.store';
import { rechercheParPriorite } from './rechercheParPriorite.store';
import { rechercheEcheanceDepassee } from './rechercheParEcheance.store';
import { rechercheMesMesures } from './rechercheMesMesures.store';
import { rechercheParPartieResponsable } from './rechercheParPartieResponsable.store';
import { rechercheParTags } from './rechercheParTags.store';

type NombreDeFiltresSelectionnes = {
  tags: number;
  categories: number;
  thematiques: number;
  referentiels: number;
  referentielsExternes: number;
  priorites: number;
  echeance: number;
  attribution: number;
  total: number;
};

export const nombreDeFiltresSelectionnes = derived(
  [
    rechercheParCategorie,
    rechercheParThematique,
    rechercheParReferentiel,
    rechercheParReferentielExterne,
    rechercheParPriorite,
    rechercheEcheanceDepassee,
    rechercheMesMesures,
    rechercheParPartieResponsable,
    rechercheParTags,
  ],
  ([
    $categories,
    $thematiques,
    $referentiels,
    $referentielsExternes,
    $priorites,
    $echeanceDepassee,
    $mesMesures,
    $partiesResponsables,
    $tags,
  ]): NombreDeFiltresSelectionnes => {
    const parGroupe = {
      tags: $tags.length,
      categories: $categories.length,
      thematiques: $thematiques.length,
      referentiels: $referentiels.length,
      referentielsExternes: $referentielsExternes.length,
      priorites: $priorites.length,
      echeance: Number($echeanceDepassee),
      attribution: Number($mesMesures) + $partiesResponsables.length,
    };
    const total = Object.values(parGroupe).reduce((a, b) => a + b, 0);
    return { ...parGroupe, total };
  }
);
