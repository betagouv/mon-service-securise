<script lang="ts">
  import type { ReferentielVraisemblances } from './risques.d';
  import TiroirLegende from './TiroirLegende.svelte';

  interface Props {
    ouvert: boolean;
    referentielVraisemblances: ReferentielVraisemblances;
  }

  let { ouvert = $bindable(), referentielVraisemblances }: Props = $props();
</script>

<TiroirLegende
  bind:ouvert
  titre="Comprendre les 5 niveaux de vraisemblance"
  sousTitre="Découvrez les 5 niveaux définis par EBIOS Risk manager."
>
  {#each Array(5) as _, index (index)}
    {@const [id, niveauVraisemblance] = Object.entries(
      referentielVraisemblances
    ).filter(([_, niveau]) => niveau.position === 4 - index)[0]}
    <div>
      <h4>
        <span class={`badge-niveau niveau-vraisemblance ${id}`}>
          {niveauVraisemblance.position}
        </span>
        {niveauVraisemblance.libelle}
      </h4>
      <span>
        {niveauVraisemblance.description}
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

  .niveau-vraisemblance.invraisemblable {
    background: var(--background-contrast-green-emeraude);
    color: var(--text-label-green-emeraude);
  }

  .niveau-vraisemblance.peuVraisemblable {
    background: var(--background-contrast-green-menthe);
    color: var(--text-label-green-menthe);
  }

  .niveau-vraisemblance.vraisemblable {
    background: var(--background-contrast-blue-cumulus);
    color: var(--text-label-blue-cumulus);
  }

  .niveau-vraisemblance.tresVraisemblable {
    background: var(--background-contrast-brown-caramel);
    color: var(--text-label-brown-caramel);
  }

  .niveau-vraisemblance.quasiCertain {
    background: var(--background-contrast-pink-tuile);
    color: var(--text-label-pink-tuile);
  }

  h4 {
    margin: 0 0 8px;
  }
</style>
