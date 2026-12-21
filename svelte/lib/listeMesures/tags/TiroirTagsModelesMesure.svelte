<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import ContenuTiroir from '../../ui/tiroirs/ContenuTiroir.svelte';
  import ActionsTiroir from '../../ui/tiroirs/ActionsTiroir.svelte';
  import CreerTag from './CreerTag.svelte';
  import { lisTagsUtilisateur } from '../listeMesures.api';
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import { singulierPluriel } from '../../outils/string';
  import { servicesAvecMesuresAssociees } from '../servicesAssocies/servicesAvecMesuresAssociees.store';
  import {
    etatDuTagPourLaSelection,
    legendeDuTagPourLaSelection,
  } from './etatDuTagPourLaSelection';

  interface Props {
    idsModelesSelectionnes: string[];
  }

  let { idsModelesSelectionnes }: Props = $props();

  let tagsUtilisateur: string[] = $state([]);

  export const titre = untrack(
    () =>
      `Taguer ${singulierPluriel('une mesure', `${idsModelesSelectionnes.length} mesures`, idsModelesSelectionnes.length)}`
  );
  export const sousTitre =
    "Cochez les tags à ajouter, décochez ceux à retirer. Ils s'appliquent à ces mesures dans tous vos services qui les ont.";

  onMount(async () => {
    tagsUtilisateur = await lisTagsUtilisateur();
  });

  const ajouteTagCree = (tag: string) => {
    if (!tagsUtilisateur.includes(tag)) tagsUtilisateur.push(tag);
  };
</script>

<ContenuTiroir>
  <h4>Tags</h4>
  <div class="conteneur-tags">
    {#each tagsUtilisateur as tag (tag)}
      {@const etat = etatDuTagPourLaSelection(
        $servicesAvecMesuresAssociees,
        idsModelesSelectionnes,
        tag
      )}
      <dsfr-checkbox
        id="tag-{tag}"
        name="tag-{tag}"
        label={tag}
        size="md"
        hint={legendeDuTagPourLaSelection(
          $servicesAvecMesuresAssociees,
          idsModelesSelectionnes,
          tag
        )}
        checked={etat === 'coche'}
        indeterminate={etat === 'indetermine'}
      >
      </dsfr-checkbox>
    {/each}
  </div>
  <CreerTag onSubmit={ajouteTagCree} />
</ContenuTiroir>
<ActionsTiroir>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    label="Annuler"
    kind="tertiary-no-outline"
    onclick={() => tiroirStore.ferme()}
  ></dsfr-button>
</ActionsTiroir>

<style lang="scss">
  h4 {
    color: #161616;
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 2rem;
    margin: 0;
  }

  .conteneur-tags {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
</style>
