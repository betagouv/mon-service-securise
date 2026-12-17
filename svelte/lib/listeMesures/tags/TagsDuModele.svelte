<script lang="ts">
  import ListeTags from '../../ui/ListeTags.svelte';
  import { featureFlags } from '../../ui/stores/featureFlags.store';
  import { couvertureDesTags } from './couvertureDesTags.store';

  interface Props {
    idModele: string;
  }

  let { idModele }: Props = $props();

  let tags = $derived(
    ($couvertureDesTags[idModele] ?? []).map((couverture) => {
      const { nombreServices, nombreServicesPossibles } = couverture;

      return {
        tag: couverture.tag,
        complement:
          nombreServices < nombreServicesPossibles
            ? `${nombreServices}/${nombreServicesPossibles} services`
            : undefined,
      };
    })
  );
</script>

{#if $featureFlags.avecTagsMesures && tags.length > 0}
  <ListeTags {tags} />
{/if}
