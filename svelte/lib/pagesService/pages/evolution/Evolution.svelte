<script lang="ts">
  import { onMount } from 'svelte';
  import Loader from '../../../ui/Loader.svelte';
  import type { IdCategorie } from '../../../tableauDesMesures/tableauDesMesures.d';
  import type { IndicesCyber } from '../indiceCyber/indiceCyber.types';
  import CarteIndiceCyber from './CarteIndiceCyber.svelte';
  import CarteRepartitionCategories from './CarteRepartitionCategories.svelte';
  import FiltrePeriode from './FiltrePeriode.svelte';
  import { evolutionAPI } from './evolution.api';
  import type { EvolutionService, Periode } from './evolution.types';
  import { depuis, periodeParDefaut } from './periode';

  interface Props {
    idService: string;
    noteMax: number;
    categories: Record<IdCategorie, string>;
    indicesCyber: IndicesCyber;
  }

  let { idService, noteMax, categories, indicesCyber }: Props = $props();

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
    <div class="indices-cyber">
      <CarteIndiceCyber evolution={depuis(indiceCyber, debut)} {noteMax} />
      <CarteRepartitionCategories
        {categories}
        indiceCyberAnssi={indicesCyber.indiceCyberAnssi}
        indiceCyberPersonnalise={indicesCyber.indiceCyberPersonnalise}
        {noteMax}
      />
    </div>
  {:else}
    <Loader />
  {/if}
</div>

<style lang="scss">
  .page-evolution {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 1108px;

    .indices-cyber {
      display: grid;
      grid-template-columns: minmax(0, 700fr) minmax(0, 392fr);
      gap: 16px;

      @media (max-width: 1200px) {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  }
</style>
