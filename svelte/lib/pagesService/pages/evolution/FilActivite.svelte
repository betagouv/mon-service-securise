<script lang="ts">
  import { formateDateCourte } from '../../../ui/formatDate';
  import EvenementsDunMois from './EvenementsDunMois.svelte';
  import FiltreActivites from './FiltreActivites.svelte';
  import type {
    Activite,
    CategorieActivite,
    ReferentielsActivite,
  } from './filActivite.types';
  import {
    debutDuMois,
    nombreEvenements,
    regroupeParMois,
    separeSelonPeriode,
  } from './regroupementActivites';

  interface Props {
    activites: Activite[];
    debut: Date;
    creation: Date;
    idService: string;
    toutDeplier: boolean;
    referentiels: ReferentielsActivite;
  }

  let {
    activites,
    debut,
    creation,
    idService,
    toutDeplier,
    referentiels,
  }: Props = $props();

  let categorie: CategorieActivite | undefined = $state();
  let debutAffiche = $derived(debut);

  const evenementsDeLaPeriode = $derived(
    regroupeParMois(separeSelonPeriode(activites, debut).deLaPeriode).flatMap(
      ({ evenements }) => evenements
    )
  );
  const activitesFiltrees = $derived(
    categorie
      ? activites.filter((activite) => activite.categorie === categorie)
      : activites
  );
  const { deLaPeriode: affichees, anterieures } = $derived(
    separeSelonPeriode(activitesFiltrees, debutAffiche)
  );
</script>

<section aria-labelledby="titre-fil-activite">
  <header>
    <h2 id="titre-fil-activite">Évolution du plan d'action et activité</h2>
    <p>
      {nombreEvenements(evenementsDeLaPeriode.length)} depuis le {formateDateCourte(
        debut
      )}
    </p>
  </header>
  <FiltreActivites
    evenements={evenementsDeLaPeriode}
    {categorie}
    onCategorieChoisie={(choix) => (categorie = choix)}
  />
  {#each regroupeParMois(affichees) as groupe (groupe.mois)}
    <EvenementsDunMois {...groupe} {toutDeplier} {idService} {referentiels} />
  {/each}
  {#if anterieures.length === 0}
    <p>
      Début de l'historique du service (création le {formateDateCourte(
        creation
      )})
    </p>
  {:else}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      class="invisible-print"
      label="Afficher les mois précédents"
      kind="tertiary-no-outline"
      size="sm"
      onclick={() =>
        (debutAffiche = debutDuMois(new Date(anterieures[0].date)))}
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
