<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import ContenuTiroir from '../../ui/tiroirs/ContenuTiroir.svelte';
  import ActionsTiroir from '../../ui/tiroirs/ActionsTiroir.svelte';
  import CreerTag from './CreerTag.svelte';
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import { toasterStore } from '../../ui/stores/toaster.store';
  import * as api from '../tableauDesMesures.api';
  import type { IdService } from '../tableauDesMesures.d';
  import { singulierPluriel } from '../../outils/string';

  interface Props {
    idService: IdService;
    tagsActuels: { idMesure: string; tags: string[] }[];
    onTagsAppliques?: (tags: string[]) => void;
    onTermine?: () => void;
  }

  let {
    idService,
    tagsActuels,
    onTagsAppliques,
    onTermine = tiroirStore.ferme,
  }: Props = $props();

  let tagsUtilisateur: string[] = $state([]);

  export const titre = untrack(
    () =>
      `Taguer ${singulierPluriel('une mesure', `${tagsActuels.length} mesures`, tagsActuels.length)}`
  );
  export const sousTitre =
    'Cochez les tags à appliquer, décochez ceux à retirer. Vos tags sont partagés entre tous vos services.';

  onMount(async () => {
    tagsUtilisateur = await api.recupereTagsUtilisateur();
  });

  const tagsCoches = new SvelteSet<string>(
    untrack(() => tagsActuels.flatMap(({ tags }) => tags))
  );

  const basculeTag = (tag: string, estCoche: boolean) => {
    if (estCoche) tagsCoches.add(tag);
    else tagsCoches.delete(tag);
  };

  const ajouteTagCree = (tag: string) => {
    if (!tagsUtilisateur.includes(tag)) tagsUtilisateur.push(tag);
    tagsCoches.add(tag);
  };

  let enregistrementEnCours = false;

  const appliqueLesTags = async () => {
    if (enregistrementEnCours) return;

    enregistrementEnCours = true;
    const tags = [...tagsCoches];
    try {
      await api.appliqueTagsMesures(
        idService,
        tagsActuels.map(({ idMesure }) => ({ idMesure, tags }))
      );
    } finally {
      enregistrementEnCours = false;
    }
    onTagsAppliques?.(tags);
    onTermine();
    toasterStore.succes(
      'Les modifications des tags ont bien été prises en compte.',
      ''
    );
    document.body.dispatchEvent(new CustomEvent('mesure-modifiee'));
  };
</script>

<ContenuTiroir>
  <h4>Tags</h4>
  <div class="conteneur-tags">
    {#each tagsUtilisateur as tag (tag)}
      <dsfr-checkbox
        id="tag-{tag}"
        name="tag-{tag}"
        label={tag}
        size="md"
        checked={tagsCoches.has(tag)}
        onvaluechanged={(e: CustomEvent<boolean>) => basculeTag(tag, e.detail)}
      ></dsfr-checkbox>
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
