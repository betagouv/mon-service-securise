<script lang="ts">
  import { singulierPluriel } from '../../outils/string';
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import TiroirTagsModelesMesure from './TiroirTagsModelesMesure.svelte';

  interface Props {
    idsModelesSelectionnes: string[];
  }

  let { idsModelesSelectionnes }: Props = $props();

  let nombreMesuresSelectionnees = $derived(idsModelesSelectionnes.length);

  const ouvreTiroirTags = () => {
    tiroirStore.afficheContenu(TiroirTagsModelesMesure, {
      idsModelesSelectionnes,
    });
  };
</script>

<div class="outil-taguer-mesures">
  <span class="nombre-selection">
    {#if nombreMesuresSelectionnees > 0}
      {nombreMesuresSelectionnees}
      {singulierPluriel(
        'mesure sélectionnée',
        'mesures sélectionnées',
        nombreMesuresSelectionnees
      )}
    {/if}
  </span>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    label="Taguer les mesures"
    kind="tertiary-no-outline"
    size="md"
    has-icon
    icon="hashtag"
    icon-place="left"
    disabled={nombreMesuresSelectionnees === 0}
    onclick={ouvreTiroirTags}
  ></dsfr-button>
</div>

<style lang="scss">
  .outil-taguer-mesures {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 16px;

    .nombre-selection {
      margin-right: auto;
      font-size: 0.875rem;
      line-height: 1.5rem;
      color: #666666;
      white-space: nowrap;
    }
  }
</style>
