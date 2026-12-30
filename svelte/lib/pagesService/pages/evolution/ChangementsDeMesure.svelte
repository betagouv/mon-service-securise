<script lang="ts">
  import { formateDateCourte } from '../../../ui/formatDate';
  import type {
    ActiviteDeMesure,
    ReferentielsActivite,
  } from './filActivite.types';
  import { presenteActivite, resumeChangements } from './presentationActivites';
  import TransitionActivite from './TransitionActivite.svelte';

  interface Props {
    changements: ActiviteDeMesure[];
    idService: string;
    referentiels: ReferentielsActivite;
  }

  let { changements, idService, referentiels }: Props = $props();

  const { idMesure, intitule } = $derived(changements[0]);
</script>

<p class="secondaire">{resumeChangements(changements)}</p>
<ul>
  {#each changements as changement, index (index)}
    {const { precision, transition } = $derived(
      presenteActivite(changement, referentiels)
    )}
    <li>
      <time class="secondaire" datetime={changement.date}>
        {formateDateCourte(changement.date)}
      </time>
      {#if precision}
        <span>{precision}</span>
      {/if}
      {#if transition}
        <TransitionActivite {...transition} />
      {/if}
      {#if changement.auteur}
        <span class="secondaire">par {changement.auteur}</span>
      {/if}
    </li>
  {/each}
</ul>
{#if intitule}
  <dsfr-link
    class="invisible-print"
    label="Voir tout l'historique de cette mesure"
    href="/service/{idService}/mesures?idMesure={idMesure}&onglet=activite"
    size="sm"
  ></dsfr-link>
{/if}

<style lang="scss">
  p {
    margin: 0;
  }

  .secondaire {
    color: var(--text-mention-grey);
    font-size: 0.75rem;
    line-height: 1.25rem;
  }

  ul {
    margin: 0;
    padding: 0 0 0 16px;
    border-left: 2px solid var(--border-default-grey);
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    padding: 4px 0;
    font-size: 0.875rem;
    line-height: 1.5rem;
  }

  time {
    flex: 0 0 72px;
  }
</style>
