<script lang="ts">
  interface Props {
    tags: string[];
  }

  let { tags }: Props = $props();
</script>

{#if tags.length > 0}
  <div class="tags-mesure">
    {#each tags as tag (tag)}
      <dsfr-tag label={tag} size="sm" hasIcon icon="hashtag"></dsfr-tag>
    {/each}
  </div>
{/if}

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
