<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    tags: string[];
    children?: Snippet;
  }

  let { tags, children }: Props = $props();
</script>

<div class="liste-tags">
  {#each tags as tag (tag)}
    <dsfr-tag label={tag} size="sm" has-icon icon="hashtag"></dsfr-tag>
  {/each}
  {@render children?.()}
</div>

<style lang="scss">
  .liste-tags {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;

    :global(dsfr-tag) {
      white-space: nowrap;
    }
  }
</style>
