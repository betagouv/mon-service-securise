<script lang="ts">
  import TagsDuModele from '../../tags/TagsDuModele.svelte';
  import { couvertureDesTags } from '../../tags/couvertureDesTags.store';
  import { featureFlags } from '../../../ui/stores/featureFlags.store';

  interface Props {
    idModele: string;
  }

  let { idModele }: Props = $props();

  let aDesTags = $derived(
    $featureFlags.avecTagsMesures &&
      ($couvertureDesTags[idModele]?.length ?? 0) > 0
  );
</script>

{#if aDesTags}
  <div class="entete-mesure">
    <TagsDuModele {idModele} />
  </div>
{/if}

<style lang="scss">
  .entete-mesure {
    margin-top: 1em;
  }
</style>
