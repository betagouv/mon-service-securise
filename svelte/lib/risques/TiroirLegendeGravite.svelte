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
    {@const [id, niveauGravite] = Object.entries(referentielGravites).filter(
      ([_, niveau]) => niveau.position === 4 - index
    )[0]}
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
    background: var(--background-contrast-green-emeraude);
    color: var(--text-label-green-emeraude);
  }

  .niveau-gravite.minime {
    background: var(--background-contrast-green-menthe);
    color: var(--text-label-green-menthe);
  }

  .niveau-gravite.significatif {
    background: var(--background-contrast-blue-cumulus);
    color: var(--text-label-blue-cumulus);
  }

  .niveau-gravite.grave {
    background: var(--background-contrast-brown-caramel);
    color: var(--text-label-brown-caramel);
  }

  .niveau-gravite.critique {
    background: var(--background-contrast-pink-tuile);
    color: var(--text-label-pink-tuile);
  }

  h4 {
    margin: 0 0 8px;
  }
</style>
