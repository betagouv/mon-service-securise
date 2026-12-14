<script lang="ts">
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import ListeTags from '../../ui/ListeTags.svelte';
  import TiroirTagsMesures from '../tags/TiroirTagsMesures.svelte';
  import type { IdService } from '../tableauDesMesures.d';

  interface Props {
    idService: IdService;
    idMesure: string;
    tags: string[];
    estLectureSeule?: boolean;
    onTagsAppliques?: (tags: string[]) => void;
    onTermine?: () => void;
    desactive?: boolean;
  }

  let {
    idService,
    idMesure,
    tags,
    estLectureSeule = false,
    desactive = false,
    onTagsAppliques,
    onTermine,
  }: Props = $props();

  const ouvreTiroirTags = (evenement: MouseEvent) => {
    evenement.stopPropagation();
    evenement.preventDefault();
    tiroirStore.afficheContenu(TiroirTagsMesures, {
      idService,
      mesuresTaguees: [{ idMesure, tags }],
      onTagsAppliques,
      onTermine,
    });
  };
</script>

<ListeTags {tags}>
  {#if !estLectureSeule}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-tag
      label="Ajouter des tags"
      type="clickable"
      href="#"
      size="sm"
      has-icon
      disabled={desactive}
      icon="add-line"
      onclick={ouvreTiroirTags}
    ></dsfr-tag>
  {/if}
</ListeTags>
