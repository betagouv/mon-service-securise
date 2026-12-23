<script lang="ts">
  import { onMount } from 'svelte';
  import Loader from '../../../ui/Loader.svelte';
  import CarteIndiceCyber from './CarteIndiceCyber.svelte';
  import FiltrePeriode from './FiltrePeriode.svelte';
  import { evolutionAPI } from './evolution.api';
  import type { EvolutionService, Periode } from './evolution.types';
  import { depuis, periodeParDefaut } from './periode';

  interface Props {
    idService: string;
    noteMax: number;
  }

  let { idService, noteMax }: Props = $props();

  let evolution: EvolutionService | undefined = $state.raw();
  let periodeChoisie: Periode | undefined = $state();

  onMount(async () => {
    evolution = await evolutionAPI.lis(idService);
  });
</script>

<div class="page-evolution">
  {#if evolution}
    {@const { debutsDePeriode, indiceCyber } = evolution}
    {@const periode = periodeChoisie ?? periodeParDefaut(debutsDePeriode)}
    {@const debut = debutsDePeriode[periode] ?? debutsDePeriode.creation}
    <FiltrePeriode
      {debutsDePeriode}
      {periode}
      {debut}
      onPeriodeChoisie={(choix) => (periodeChoisie = choix)}
    />
    <CarteIndiceCyber evolution={depuis(indiceCyber, debut)} {noteMax} />
  {:else}
    <Loader />
  {/if}
</div>

<style lang="scss">
  .page-evolution {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 700px;
  }
</style>
