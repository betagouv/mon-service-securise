<script lang="ts">
  import type { ReferentielGravites } from './risques.d';
  import TiroirLegende from './TiroirLegende.svelte';

  interface Props {
    ouvert: boolean;
    referentielGravites: ReferentielGravites;
  }

  let { ouvert = $bindable(), referentielGravites }: Props = $props();
</script>

<TiroirLegende
  bind:ouvert
  titre="Comprendre les 5 niveaux de gravité"
  sousTitre="Découvrez les 5 niveaux définis par l'ANSSI."
>
  {#each Array(5) as _, index (index)}
    {const [id, niveauGravite] = $derived(
      Object.entries(referentielGravites).filter(
        ([_, niveau]) => niveau.position === 4 - index
      )[0]
    )}
    <div>
      <h4>
        <span class={`badge-niveau niveau-gravite ${id}`}>
          {niveauGravite.position}
        </span>
        {niveauGravite.description}
      </h4>
      <span>
        {niveauGravite.descriptionLongue}
      </span>
    </div>
  {/each}
</TiroirLegende>

<style>
  .badge-niveau {
    margin-right: 8px;
    display: inline-block;
    border-radius: 4px;
    width: 24px;
    height: 24px;
    text-align: center;
    font-size: 0.875rem;
    line-height: 1.5rem;
  }

  .niveau-gravite.nonConcerne {
    background: var(--background-action-low-green-emeraude);
    color: var(--text-action-high-green-emeraude);
  }

  .niveau-gravite.minime {
    background: var(--background-action-low-green-menthe);
    color: var(--text-action-high-green-menthe);
  }

  .niveau-gravite.significatif {
    background: var(--background-action-low-blue-cumulus);
    color: var(--text-action-high-blue-cumulus);
  }

  .niveau-gravite.grave {
    background: var(--background-action-low-brown-caramel);
    color: var(--text-action-high-brown-caramel);
  }

  .niveau-gravite.critique {
    background: var(--background-action-low-pink-tuile);
    color: var(--text-action-high-pink-tuile);
  }

  h4 {
    margin: 0 0 8px;
  }
</style>
