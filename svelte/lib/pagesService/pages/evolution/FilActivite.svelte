<script lang="ts">
  import { formateDateCourte } from '../../../ui/formatDate';
  import EvenementActivite from './EvenementActivite.svelte';
  import type { Activite, ReferentielsActivite } from './filActivite.types';
  import { activitesDepuis, regroupeParMois } from './regroupementActivites';

  interface Props {
    activites: Activite[];
    debut: Date;
    referentiels: ReferentielsActivite;
  }

  let { activites, debut, referentiels }: Props = $props();

  const activitesDeLaPeriode = $derived(activitesDepuis(activites, debut));

  const nombreEvenements = (nombre: number) =>
    `${nombre || 'Aucun'} ${nombre > 1 ? 'évènements' : 'évènement'}`;
</script>

<section aria-labelledby="titre-fil-activite">
  <header>
    <h2 id="titre-fil-activite">Évolution du plan d'action et activité</h2>
    <p>
      {nombreEvenements(activitesDeLaPeriode.length)} depuis le {formateDateCourte(
        debut
      )}
    </p>
  </header>
  {#each regroupeParMois(activitesDeLaPeriode) as groupe (groupe.mois)}
    <div>
      <div class="entete-mois">
        <h3>{groupe.mois}</h3>
        <span>{nombreEvenements(groupe.activites.length)}</span>
      </div>
      <ul>
        {#each groupe.activites as activite, index (index)}
          <EvenementActivite {activite} {referentiels} />
        {/each}
      </ul>
    </div>
  {/each}
</section>

<style lang="scss">
  section {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 24px;
    border: 1px solid var(--border-default-grey);
    background: var(--background-default-grey);
  }

  h2,
  h3,
  p {
    margin: 0;
  }

  h2,
  h3 {
    color: var(--text-title-grey);
    font-weight: bold;
  }

  h2 {
    font-size: 1.25rem;
    line-height: 1.75rem;
  }

  h3 {
    font-size: 0.875rem;
    line-height: 1.5rem;
  }

  header p {
    color: var(--text-mention-grey);
    font-size: 0.875rem;
    line-height: 1.25rem;
  }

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

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
