<script lang="ts">
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import TiroirTagsMesures from '../tags/TiroirTagsMesures.svelte';
  import type { IdService } from '../tableauDesMesures.d';

  interface Props {
    idService: IdService;
    idMesure: string;
    tags: string[];
    estLectureSeule?: boolean;
  }

  let { idService, idMesure, tags, estLectureSeule = false }: Props = $props();

  const ouvreTiroirTags = (evenement: MouseEvent) => {
    evenement.stopPropagation();
    evenement.preventDefault();
    tiroirStore.afficheContenu(TiroirTagsMesures, {
      idService,
      idMesure,
      tagsActuels: tags,
    });
  };
</script>

<div class="tags-mesure">
  {#each tags as tag (tag)}
    <dsfr-tag label={tag} size="sm" has-icon icon="hashtag"></dsfr-tag>
  {/each}
  {#if !estLectureSeule}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-tag
      label="Ajouter des tags"
      type="clickable"
      href="#"
      size="sm"
      has-icon
      icon="add-line"
      onclick={ouvreTiroirTags}
    ></dsfr-tag>
  {/if}
</div>

<style lang="scss">
  .tags-mesure {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;

    dsfr-tag {
      white-space: nowrap;
    }
  }
</style>
