<script lang="ts">
  import { singulierPluriel } from '../../outils/string';

  interface Props {
    clesMesuresSelectionnees: string[];
  }

  let { clesMesuresSelectionnees }: Props = $props();

  let nombreMesuresSelectionnees = $derived(clesMesuresSelectionnees.length);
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
  <dsfr-button
    label="Taguer les mesures"
    kind="tertiary-no-outline"
    size="md"
    has-icon
    icon="hashtag"
    icon-place="left"
    disabled={nombreMesuresSelectionnees === 0}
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
