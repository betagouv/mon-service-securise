<script lang="ts">
  import type { Snippet } from 'svelte';
  import Loader from '../Loader.svelte';
  import { infobulleSansStyleEnLigne } from './infobulleSansStyleEnLigne';

  interface Props {
    children: Snippet;
  }

  let { children }: Props = $props();

  const chargementDsfrChart = import('./dsfrChart');
</script>

<div class="conteneur-graphique-dsfr" {@attach infobulleSansStyleEnLigne}>
  {#await chargementDsfrChart}
    <Loader />
  {:then}
    {@render children()}
  {/await}
</div>

<style lang="scss">
  /* Les graphiques DSFR Chart se mettent en page en supposant le reset et les classes
     utilitaires du DSFR, que MonServiceSécurisé ne charge pas. On les redéfinit ici, limités au
     conteneur, plutôt que d'importer dsfr.min.css dont le reset s'appliquerait à tout le site. */
  .conteneur-graphique-dsfr {
    box-sizing: border-box;

    :global {
      *,
      ::before,
      ::after {
        box-sizing: inherit;
      }

      p {
        margin: var(--text-spacing, 0 0 24px);
      }

      .fr-grid-row {
        display: flex;
        flex-wrap: wrap;
        margin: 0;
        padding: 0;
      }

      .fr-col-12 {
        flex: 0 0 100%;
        max-width: 100%;
        width: 100%;
      }

      .fr-col-sm {
        @media (min-width: 36em) {
          flex: 1;
        }
      }

      .fr-col-lg-3 {
        @media (min-width: 62em) {
          flex: 0 0 25%;
          max-width: 25%;
        }
      }

      .fr-col-lg-9 {
        @media (min-width: 62em) {
          flex: 0 0 75%;
          max-width: 75%;
        }
      }

      .map_sub_container {
        justify-content: center;
        column-gap: 8px;
      }

      .fr-btn {
        padding: 4px 12px;
        border: none;
        background: none;
        color: var(--text-action-high-blue-france);
        font-family: inherit;
        font-size: 0.875rem;
        line-height: 1.5rem;
        font-weight: 500;
        cursor: pointer;
      }

      .fr-mb-0 {
        margin-bottom: 0;
      }

      .fr-mb-1v {
        margin-bottom: 4px;
      }

      .fr-ml-1w {
        margin-left: 8px;
      }

      .fr-mt-3v {
        margin-top: 12px;
      }

      .fr-mt-4v {
        margin-top: 16px;
      }

      .fr-mb-1w {
        margin-bottom: 8px;
      }

      .fr-mb-2w {
        margin-bottom: 16px;
      }

      .fr-mt-auto {
        margin-top: auto;
      }

      .fr-my-0 {
        margin-top: 0;
        margin-bottom: 0;
      }

      .fr-my-1w {
        margin-top: 8px;
        margin-bottom: 8px;
      }

      .fr-my-2w {
        margin-top: 16px;
        margin-bottom: 16px;
      }

      .fr-text--bold {
        font-weight: 700;
      }

      .fr-text--xs {
        font-size: 0.75rem;
        line-height: 1.25rem;
      }

      .fr-text--md {
        font-size: 1rem;
        line-height: 1.5rem;
      }

      .fr-text--sm {
        font-size: 0.875rem;
        line-height: 1.5rem;
      }
    }
  }
</style>
