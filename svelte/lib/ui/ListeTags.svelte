<script lang="ts" module>
  export type TagAffiche = { tag: string; complement?: string };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    tags: TagAffiche[];
    children?: Snippet;
  }

  let { tags, children }: Props = $props();

  let tagsTries = $derived(
    [...tags].sort((a, b) => a.tag.localeCompare(b.tag, 'fr'))
  );
</script>

<div class="liste-tags">
  {#each tagsTries as { tag, complement } (tag)}
    <dsfr-tag
      label={complement ? `${tag} · ${complement}` : tag}
      size="sm"
      has-icon
      icon={complement ? 'contrast-line' : 'hashtag'}
    ></dsfr-tag>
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
