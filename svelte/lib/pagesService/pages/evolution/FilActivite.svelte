<script lang="ts">
  import { formateDateCourte } from '../../../ui/formatDate';
  import EvenementsDunMois from './EvenementsDunMois.svelte';
  import type { Activite, ReferentielsActivite } from './filActivite.types';
  import {
    nombreEvenements,
    regroupeParMois,
    separeSelonPeriode,
  } from './regroupementActivites';

  interface Props {
    activites: Activite[];
    debut: Date;
    creation: string;
    idService: string;
    referentiels: ReferentielsActivite;
  }

  let { activites, debut, creation, idService, referentiels }: Props = $props();

  let nombreMoisPrecedents = $state(0);

  const { deLaPeriode, anterieures } = $derived(
    separeSelonPeriode(activites, debut)
  );
  const nombreDansLaPeriode = $derived(
    regroupeParMois(deLaPeriode).reduce(
      (somme, { evenements }) => somme + evenements.length,
      0
    )
  );
  const moisPrecedents = $derived(regroupeParMois(anterieures));
  const affichees = $derived([
    ...deLaPeriode,
    ...moisPrecedents
      .slice(0, nombreMoisPrecedents)
      .flatMap(({ evenements }) => evenements.flat()),
  ]);
  const historiqueComplet = $derived(
    nombreMoisPrecedents >= moisPrecedents.length
  );
</script>

<section aria-labelledby="titre-fil-activite">
  <header>
    <h2 id="titre-fil-activite">Évolution du plan d'action et activité</h2>
    <p>
      {nombreEvenements(nombreDansLaPeriode)} depuis le {formateDateCourte(
        debut
      )}
    </p>
  </header>
  {#each regroupeParMois(affichees) as groupe (groupe.mois)}
    <EvenementsDunMois {...groupe} {idService} {referentiels} />
  {/each}
  {#if historiqueComplet}
    <p>
      Début de l'historique du service (création le {formateDateCourte(
        creation
      )})
    </p>
  {:else}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      label="Afficher les mois précédents"
      kind="tertiary-no-outline"
      size="sm"
      onclick={() => (nombreMoisPrecedents += 1)}
    ></dsfr-button>
  {/if}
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
  p {
    margin: 0;
  }

  h2 {
    color: var(--text-title-grey);
    font-size: 1.25rem;
    line-height: 1.75rem;
    font-weight: bold;
  }

  p {
    color: var(--text-mention-grey);
    font-size: 0.875rem;
    line-height: 1.25rem;
  }
</style>
