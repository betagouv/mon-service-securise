<script lang="ts">
  import { onMount } from 'svelte';
  import Loader from '../../../ui/Loader.svelte';
  import type { IdCategorie } from '../../../tableauDesMesures/tableauDesMesures.d';
  import type { StatutMesure } from '../../../modeles/modeleMesure';
  import type { IndicesCyber } from '../indiceCyber/indiceCyber.types';
  import CarteIndiceCyber from './CarteIndiceCyber.svelte';
  import CarteRepartitionCategories from './CarteRepartitionCategories.svelte';
  import CarteStatutsMesures from './CarteStatutsMesures.svelte';
  import ChiffresCles from './ChiffresCles.svelte';
  import FiltrePeriode from './FiltrePeriode.svelte';
  import { evolutionAPI } from './evolution.api';
  import type { EvolutionService, Periode } from './evolution.types';
  import { depuis, periodeParDefaut } from './periode';

  interface Props {
    idService: string;
    noteMax: number;
    categories: Record<IdCategorie, string>;
    indicesCyber: IndicesCyber;
    statuts: Record<StatutMesure, string>;
  }

  let { idService, noteMax, categories, indicesCyber, statuts }: Props =
    $props();

  let evolution: EvolutionService | undefined = $state.raw();
  let periodeChoisie: Periode | undefined = $state();

  onMount(async () => {
    evolution = await evolutionAPI.lis(idService);
  });
</script>

<div class="page-evolution">
  {#if evolution}
    {@const { debutsDePeriode, indiceCyber, situations } = evolution}
    {@const { actuelle, enDebutDePeriode } = situations}
    {@const periode = periodeChoisie ?? periodeParDefaut(debutsDePeriode)}
    {@const debut = debutsDePeriode[periode] ?? debutsDePeriode.creation}
    {@const situationDeDebut =
      enDebutDePeriode[periode] ?? enDebutDePeriode.creation}
    <FiltrePeriode
      {debutsDePeriode}
      {periode}
      {debut}
      onPeriodeChoisie={(choix) => (periodeChoisie = choix)}
    />
    <ChiffresCles debut={situationDeDebut} {actuelle} {idService} />
    <div class="indices-cyber">
      <CarteIndiceCyber evolution={depuis(indiceCyber, debut)} {noteMax} />
      <CarteRepartitionCategories
        {categories}
        indiceCyberAnssi={indicesCyber.indiceCyberAnssi}
        indiceCyberPersonnalise={indicesCyber.indiceCyberPersonnalise}
        {noteMax}
      />
    </div>
    <CarteStatutsMesures
      libellesStatuts={statuts}
      debut={situationDeDebut}
      {actuelle}
    />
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
