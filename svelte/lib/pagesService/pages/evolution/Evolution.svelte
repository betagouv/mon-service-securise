<script lang="ts">
  import { onMount } from 'svelte';
  import Loader from '../../../ui/Loader.svelte';
  import CarteIndiceCyber from './CarteIndiceCyber.svelte';
  import { evolutionAPI } from './evolution.api';
  import type { EvolutionService } from './evolution.types';

  interface Props {
    idService: string;
    noteMax: number;
  }

  let { idService, noteMax }: Props = $props();

  let evolution: EvolutionService | undefined = $state.raw();

  onMount(async () => {
    evolution = await evolutionAPI.lis(idService);
  });
</script>

<div class="page-evolution">
  {#if evolution}
    <CarteIndiceCyber evolution={evolution.indiceCyber} {noteMax} />
  {:else}
    <Loader />
  {/if}
</div>

<style lang="scss">
  .page-evolution {
    max-width: 700px;
  }
</style>
