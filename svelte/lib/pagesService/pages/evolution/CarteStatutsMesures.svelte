<script lang="ts">
  import CarteDonnees from '../../../ui/graphiques/CarteDonnees.svelte';
  import GraphiqueCirculaire from '../../../ui/graphiques/GraphiqueCirculaire.svelte';
  import { formateDateCourte } from '../../../ui/formatDate';
  import type { StatutMesure } from '../../../modeles/modeleMesure';
  import BadgeTendance from './BadgeTendance.svelte';
  import type { StatutsDates } from './evolution.types';
  import { presenteStatuts, STATUTS } from './presentationStatuts';

  interface Props {
    libellesStatuts: Record<StatutMesure, string>;
    debut: StatutsDates;
    actuels: StatutsDates['statuts'];
  }

  let { libellesStatuts, debut, actuels }: Props = $props();

  const libelles = $derived({
    ...libellesStatuts,
    sansStatut: 'Statut à définir',
  });
  const presentation = $derived(presenteStatuts(libelles, debut, actuels));
</script>

{#snippet badgeTendance()}
  {#if presentation.tendance}
    <BadgeTendance tendance={presentation.tendance} />
  {/if}
{/snippet}

<CarteDonnees
  id="statuts-mesures"
  titre="Répartition des statuts des mesures"
  niveauTitre={2}
  description={presentation.description}
  source="Source : MonServiceSécurisé"
  date={formateDateCourte(new Date())}
  tableau={presentation.tableau}
  reglages={presentation.tendance && badgeTendance}
>
  <div class="anneaux">
    {#each presentation.anneaux as { titre, valeurs } (titre)}
      <figure>
        <figcaption>{titre}</figcaption>
        <GraphiqueCirculaire
          categories={STATUTS.map((id) => libelles[id])}
          {valeurs}
          ratio={1.72}
        />
      </figure>
    {/each}
  </div>
</CarteDonnees>

<style lang="scss">
  .anneaux {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 24px;
  }

  figure {
    width: 383px;
    max-width: 100%;
    margin: 0;
  }

  figcaption {
    margin-bottom: 12px;
    color: var(--text-default-grey);
    font-size: 0.875rem;
    line-height: 1.5rem;
    font-weight: bold;
    text-align: center;
  }
</style>
