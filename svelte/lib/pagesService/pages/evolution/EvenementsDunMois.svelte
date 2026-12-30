<script lang="ts">
  import EvenementActivite from './EvenementActivite.svelte';
  import type {
    ActivitesGroupees,
    ReferentielsActivite,
  } from './filActivite.types';
  import { nombreEvenements } from './regroupementActivites';

  interface Props {
    mois: string;
    evenements: ActivitesGroupees[];
    idService: string;
    toutDeplier: boolean;
    referentiels: ReferentielsActivite;
  }

  let { mois, evenements, idService, toutDeplier, referentiels }: Props =
    $props();

  const NOMBRE_VISIBLES = 3;

  let deplie = $state(false);

  const visibles = $derived(
    deplie || toutDeplier ? evenements : evenements.slice(0, NOMBRE_VISIBLES)
  );
  const nombreMasques = $derived(evenements.length - visibles.length);
</script>

<div>
  <div class="entete-mois">
    <h3>{mois}</h3>
    <span>{nombreEvenements(evenements.length)}</span>
  </div>
  <ul>
    {#each visibles as evenement, index (index)}
      <EvenementActivite {evenement} {idService} {referentiels} />
    {/each}
  </ul>
  {#if nombreMasques > 0}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      class="invisible-print"
      label={nombreMasques > 1
        ? `Voir les ${nombreMasques} autres évènements`
        : "Voir l'autre évènement"}
      kind="tertiary-no-outline"
      size="sm"
      onclick={() => (deplie = true)}
    ></dsfr-button>
  {/if}
</div>

<style lang="scss">
  .entete-mois {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 0;
    border-bottom: 1px solid var(--border-default-grey);

    span {
      color: var(--text-mention-grey);
      font-size: 0.75rem;
      line-height: 1.25rem;
    }
  }

  h3 {
    margin: 0;
    color: var(--text-title-grey);
    font-size: 0.875rem;
    line-height: 1.5rem;
    font-weight: bold;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  dsfr-button {
    display: block;
    margin-top: 8px;
  }

  @media print {
    .entete-mois {
      break-after: avoid;
    }
  }
</style>
