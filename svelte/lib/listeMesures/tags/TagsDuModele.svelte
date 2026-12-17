<script lang="ts">
  import ListeTags from '../../ui/ListeTags.svelte';
  import { featureFlags } from '../../ui/stores/featureFlags.store';
  import { couvertureDesTags } from './couvertureDesTags.store';
  import { ratio } from './couvertureTags';

  interface Props {
    idModele: string;
  }

  let { idModele }: Props = $props();

  let tags = $derived(
    ($couvertureDesTags[idModele] ?? []).map((couverture) => ({
      tag: couverture.tag,
      complement: ratio(couverture),
    }))
  );
</script>

{#if $featureFlags.avecTagsMesures && tags.length > 0}
  <ListeTags {tags} />
{/if}
