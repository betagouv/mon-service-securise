<script lang="ts">
  import ChangementsDeMesure from './ChangementsDeMesure.svelte';
  import TransitionActivite from './TransitionActivite.svelte';
  import { formateDateCourte } from '../../../ui/formatDate';
  import type {
    ActivitesGroupees,
    ReferentielsActivite,
  } from './filActivite.types';
  import {
    presenteActivite,
    LIBELLES_CATEGORIES,
  } from './presentationActivites';

  interface Props {
    evenement: ActivitesGroupees;
    idService: string;
    referentiels: ReferentielsActivite;
  }

  let { evenement, idService, referentiels }: Props = $props();

  const activite = $derived(evenement[0]);
  const changementsDeMesure = $derived(
    evenement.filter((a) => a.categorie === 'mesures')
  );
  const { titre, precision, transition } = $derived(
    presenteActivite(activite, referentiels)
  );
</script>

<li>
  <time datetime={activite.date}>{formateDateCourte(activite.date)}</time>
  <div class="contenu">
    <p class="titre">{titre}</p>
    {#if changementsDeMesure.length > 1}
      <ChangementsDeMesure
        changements={changementsDeMesure}
        {idService}
        {referentiels}
      />
    {:else}
      {#if precision}
        <p>{precision}</p>
      {/if}
      {#if transition}
        <TransitionActivite {...transition} />
      {/if}
      {#if activite.auteur}
        <p class="auteur">Par {activite.auteur}</p>
      {/if}
    {/if}
  </div>
  <dsfr-tag label={LIBELLES_CATEGORIES[activite.categorie]} size="sm"
  ></dsfr-tag>
</li>

<style lang="scss">
  li {
    display: flex;
    align-items: flex-start;
    gap: 24px;
    padding: 14px 0;
    border-bottom: 1px solid var(--border-default-grey);
  }

  time {
    flex: 0 0 84px;
  }

  time,
  .auteur {
    color: var(--text-mention-grey);
    font-size: 0.75rem;
    line-height: 1.25rem;
  }

  .contenu {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    font-size: 0.875rem;
    line-height: 1.5rem;
  }

  p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .titre {
    color: var(--text-title-grey);
    font-weight: bold;
  }

  @media print {
    li {
      break-inside: avoid;
    }
  }
</style>
