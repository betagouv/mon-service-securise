<script lang="ts">
  import type { Transition } from './filActivite.types';

  let { avant, apres }: Transition = $props();
</script>

<div>
  <dsfr-badge label={avant.label} type="accent" accent={avant.accent} size="sm"
  ></dsfr-badge>
  <span>→</span>
  <dsfr-badge label={apres.label} type="accent" accent={apres.accent} size="sm"
  ></dsfr-badge>
</div>

<style lang="scss">
  div {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
</style>
