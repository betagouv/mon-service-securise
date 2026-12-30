<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import ContenuTiroir from '../../ui/tiroirs/ContenuTiroir.svelte';
  import ActionsTiroir from '../../ui/tiroirs/ActionsTiroir.svelte';
  import CreerTag from './CreerTag.svelte';
  import {
    appliqueTagsDesServices,
    lisTagsUtilisateur,
  } from '../listeMesures.api';
  import { toasterStore } from '../../ui/stores/toaster.store';
  import { modificationsDeLaSelection } from './modificationsDeLaSelection';
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import { singulierPluriel } from '../../outils/string';
  import { servicesAvecMesuresAssociees } from '../servicesAssocies/servicesAvecMesuresAssociees.store';
  import {
    etatDuTagPourLaSelection,
    legendeDuTagPourLaSelection,
  } from './etatDuTagPourLaSelection';

  interface Props {
    idsModelesSelectionnes: string[];
    onTermine?: () => void;
  }

  let { idsModelesSelectionnes, onTermine = tiroirStore.ferme }: Props =
    $props();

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

  let tagsCochesParUtilisateur: Record<string, boolean> = $state({});
  let enregistrementEnCours = $state(false);

  const etatAffiche = (tag: string) => {
    if (tag in tagsCochesParUtilisateur)
      return tagsCochesParUtilisateur[tag] ? 'coche' : 'decoche';
    return etatDuTagPourLaSelection(
      $servicesAvecMesuresAssociees,
      idsModelesSelectionnes,
      tag
    );
  };

  const ajouteTagCree = (tag: string) => {
    if (!tagsUtilisateur.includes(tag)) tagsUtilisateur.push(tag);
    tagsCochesParUtilisateur[tag] = true;
  };

  const tagsSelonChoix = (estCoche: boolean) =>
    Object.keys(tagsCochesParUtilisateur).filter(
      (tag) => tagsCochesParUtilisateur[tag] === estCoche
    );

  const appliqueLesTags = async () => {
    enregistrementEnCours = true;
    try {
      const modifications = modificationsDeLaSelection(
        $servicesAvecMesuresAssociees,
        idsModelesSelectionnes,
        { ajoutes: tagsSelonChoix(true), retires: tagsSelonChoix(false) }
      );
      if (modifications.length > 0)
        await appliqueTagsDesServices(modifications);
      await servicesAvecMesuresAssociees.rafraichis();
      toasterStore.succes(
        'Les modifications des tags ont bien été prises en compte.',
        ''
      );
      onTermine();
    } catch {
      toasterStore.erreur(
        'Une erreur est survenue',
        "Veuillez réessayer. Si l'erreur persiste, merci de contacter le support."
      );
    } finally {
      enregistrementEnCours = false;
    }
  };
</script>

<ContenuTiroir>
  <h4>Tags</h4>
  <div class="conteneur-tags">
    {#each tagsUtilisateur as tag (tag)}
      {const etat = $derived(etatAffiche(tag))}
      {const estModifie = $derived(tag in tagsCochesParUtilisateur)}
      <dsfr-checkbox
        id="tag-{tag}"
        name="tag-{tag}"
        label={tag}
        size="md"
        hint={estModifie
          ? undefined
          : legendeDuTagPourLaSelection(
              $servicesAvecMesuresAssociees,
              idsModelesSelectionnes,
              tag
            )}
        checked={etat === 'coche'}
        indeterminate={etat === 'partiel'}
        onvaluechanged={(e: CustomEvent<boolean>) =>
          (tagsCochesParUtilisateur[tag] = e.detail)}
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
    onclick={() => onTermine()}
  ></dsfr-button>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    label="Appliquer les tags"
    kind="primary"
    disabled={enregistrementEnCours ||
      Object.keys(tagsCochesParUtilisateur).length === 0}
    onclick={appliqueLesTags}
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
