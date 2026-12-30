<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import ContenuTiroir from '../../ui/tiroirs/ContenuTiroir.svelte';
  import ActionsTiroir from '../../ui/tiroirs/ActionsTiroir.svelte';
  import CreerTag from './CreerTag.svelte';
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import { toasterStore } from '../../ui/stores/toaster.store';
  import * as api from '../tableauDesMesures.api';
  import type { IdService } from '../tableauDesMesures.d';
  import { singulierPluriel } from '../../outils/string';

  export type MesureTaguee = { idMesure: string; tags: string[] };

  interface Props {
    idService: IdService;
    mesuresTaguees: MesureTaguee[];
    onMesuresTaguees?: (mesuresTaguees: MesureTaguee[]) => void;
    onTermine?: () => void;
  }

  let {
    idService,
    mesuresTaguees,
    onMesuresTaguees,
    onTermine = tiroirStore.ferme,
  }: Props = $props();

  let tagsUtilisateur: string[] = $state([]);

  export const titre = untrack(
    () =>
      `Taguer ${singulierPluriel('une mesure', `${mesuresTaguees.length} mesures`, mesuresTaguees.length)}`
  );
  export const sousTitre =
    'Cochez les tags à appliquer, décochez ceux à retirer. Vos tags sont partagés entre tous vos services.';

  onMount(async () => {
    tagsUtilisateur = await api.recupereTagsUtilisateur();
  });

  const tagsCoches = $state(untrack(() => mesuresTaguees));

  const nombreMesuresConcerneesParTags: Record<string, number> = $derived(
    Object.fromEntries(
      tagsUtilisateur.map((tag) => {
        const nombreMesures = tagsCoches.filter(({ tags }) =>
          tags.includes(tag)
        ).length;
        return [tag, nombreMesures];
      })
    )
  );

  const basculeTag = (tag: string, estCoche: boolean) => {
    if (estCoche) {
      tagsCoches.forEach(({ tags }) => {
        if (!tags.includes(tag)) tags.push(tag);
      });
    } else {
      tagsCoches.forEach(({ tags }) => {
        if (tags.includes(tag)) tags.splice(tags.indexOf(tag), 1);
      });
    }
  };

  const ajouteTagCree = (tag: string) => {
    if (!tagsUtilisateur.includes(tag)) tagsUtilisateur.push(tag);
    tagsCoches.forEach(({ tags }) => {
      if (!tags.includes(tag)) tags.push(tag);
    });
  };

  let enregistrementEnCours = false;

  const appliqueLesTags = async () => {
    if (enregistrementEnCours) return;

    enregistrementEnCours = true;
    try {
      await api.appliqueTagsMesures(idService, tagsCoches);
    } finally {
      enregistrementEnCours = false;
    }
    onMesuresTaguees?.(tagsCoches);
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
      {const nombreMesuresConcernees = $derived(
        nombreMesuresConcerneesParTags[tag]
      )}
      {const estIndetermine = $derived(
        nombreMesuresConcernees < mesuresTaguees.length &&
          nombreMesuresConcernees > 0
      )}
      <dsfr-checkbox
        id="tag-{tag}"
        name="tag-{tag}"
        label={tag}
        size="md"
        hint={estIndetermine
          ? `Déjà sur ${nombreMesuresConcernees} ${singulierPluriel('mesure', 'mesures', nombreMesuresConcernees)} sur ${mesuresTaguees.length}`
          : undefined}
        checked={nombreMesuresConcernees === mesuresTaguees.length}
        indeterminate={estIndetermine}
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
