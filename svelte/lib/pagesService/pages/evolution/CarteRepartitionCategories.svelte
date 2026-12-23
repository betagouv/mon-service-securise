<script lang="ts">
  import CarteDonnees from '../../../ui/graphiques/CarteDonnees.svelte';
  import GraphiqueRadar from '../../../ui/graphiques/GraphiqueRadar.svelte';
  import { formateDateCourte } from '../../../ui/formatDate';
  import type { IdCategorie } from '../../../tableauDesMesures/tableauDesMesures.d';
  import type { DonneesIndiceCyber } from '../indiceCyber/indiceCyber.types';
  import {
    arrondis,
    formateIndice,
    LIBELLE_INDICE_ANSSI,
    LIBELLE_INDICE_PERSONNALISE,
  } from './presentationIndiceCyber';

  interface Props {
    categories: Record<IdCategorie, string>;
    indiceCyberAnssi: DonneesIndiceCyber;
    indiceCyberPersonnalise: DonneesIndiceCyber;
    noteMax: number;
  }

  let {
    categories,
    indiceCyberAnssi,
    indiceCyberPersonnalise,
    noteMax,
  }: Props = $props();

  const idsCategories = $derived(
    Object.keys(categories) as Array<keyof DonneesIndiceCyber>
  );
  const libelles = $derived(Object.values(categories));
  const parCategorie = (indice: DonneesIndiceCyber) =>
    idsCategories.map((id) => arrondis(indice[id]));
  const indicesPersonnalises = $derived(parCategorie(indiceCyberPersonnalise));
  const indicesAnssi = $derived(parCategorie(indiceCyberAnssi));

  const tableau = $derived({
    colonnes: ['Catégorie', 'Personnalisé', 'ANSSI'],
    lignes: libelles.map((libelle, index) => [
      libelle,
      formateIndice(indicesPersonnalises[index]),
      formateIndice(indicesAnssi[index]),
    ]),
  });
</script>

<CarteDonnees
  id="repartition-categories"
  titre="Répartition par catégorie"
  niveauTitre={2}
  description="Indice sur {noteMax} par catégorie de mesures"
  source="Source : MonServiceSécurisé"
  date={formateDateCourte(new Date())}
  {tableau}
>
  <div class="radar">
    <GraphiqueRadar
      axes={libelles}
      series={[
        { nom: LIBELLE_INDICE_PERSONNALISE, valeurs: indicesPersonnalises },
        { nom: LIBELLE_INDICE_ANSSI, valeurs: indicesAnssi },
      ]}
      min={0}
      max={noteMax}
      pasGraduation={1}
    />
  </div>
</CarteDonnees>

<style lang="scss">
  .radar {
    width: 100%;
    max-width: 400px;
    margin: 0 auto;
  }
</style>
