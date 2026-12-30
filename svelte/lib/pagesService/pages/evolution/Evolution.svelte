<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Loader from '../../../ui/Loader.svelte';
  import type { IdCategorie } from '../../../tableauDesMesures/tableauDesMesures.d';
  import type { IndicesCyber } from '../indiceCyber/indiceCyber.types';
  import CarteIndiceCyber from './CarteIndiceCyber.svelte';
  import CarteRepartitionCategories from './CarteRepartitionCategories.svelte';
  import CarteStatutsMesures from './CarteStatutsMesures.svelte';
  import ChiffresCles from './ChiffresCles.svelte';
  import EncartHomologation from './EncartHomologation.svelte';
  import FilActivite from './FilActivite.svelte';
  import FiltrePeriode from './FiltrePeriode.svelte';
  import * as api from './evolution.api';
  import type { EvolutionService, Jalon } from './evolution.types';
  import type { Activite, ReferentielsActivite } from './filActivite.types';
  import { depuis, jalonParDefaut } from './jalon';

  interface Props {
    idService: string;
    noteMax: number;
    categories: Record<IdCategorie, string>;
    indicesCyber: IndicesCyber;
    referentielsActivite: ReferentielsActivite;
  }

  let {
    idService,
    noteMax,
    categories,
    indicesCyber,
    referentielsActivite,
  }: Props = $props();

  let evolution: EvolutionService | undefined = $state.raw();
  let activites: Activite[] | undefined = $state.raw();
  let jalonChoisi: Jalon | undefined = $state();
  let exportEnCours = $state(false);

  onMount(async () => {
    evolution = await api.lisEvolution(idService);
  });

  onMount(async () => {
    activites = await api.lisActivites(idService);
  });

  const prochainAffichage = () =>
    new Promise((resolve) => requestAnimationFrame(resolve));

  const exporteEnPDF = async () => {
    exportEnCours = true;
    await tick();
    await prochainAffichage();
    window.print();
  };
</script>

<svelte:window onafterprint={() => (exportEnCours = false)} />

<div class="page-evolution">
  {#if evolution}
    {const { jalons, indiceCyber, situations, homologationARenouveler } =
      $derived(evolution)}
    {const { actuelle, parJalon } = $derived(situations)}
    {const jalon = $derived(jalonChoisi ?? jalonParDefaut(jalons))}
    {const debut = $derived(new Date(jalons[jalon] ?? jalons.creation))}
    {const auJalonInitial = $derived(parJalon[jalon] ?? parJalon.creation)}
    {#if homologationARenouveler}
      <EncartHomologation homologation={homologationARenouveler} {idService} />
    {/if}
    <FiltrePeriode
      {jalons}
      {jalon}
      {debut}
      onJalonChoisi={(choix) => (jalonChoisi = choix)}
      onExport={exporteEnPDF}
    />
    <ChiffresCles debut={auJalonInitial} {actuelle} {idService} />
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
      libellesStatuts={referentielsActivite.statuts}
      debut={auJalonInitial}
      {actuelle}
    />
    {#if activites}
      <FilActivite
        {activites}
        {debut}
        creation={new Date(jalons.creation)}
        toutDeplier={exportEnCours}
        {idService}
        referentiels={referentielsActivite}
      />
    {:else}
      <Loader />
    {/if}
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

  @media print {
    :global(body:has(.page-evolution)) {
      print-color-adjust: exact;

      :global(#dsfr-header),
      :global(#footer),
      :global(lab-anssi-centre-aide),
      :global(.conteneur-bandeau-referentiel-v2),
      :global(.entete-service .indices-cyber),
      :global(.menu-navigation-service),
      :global(.invisible-print) {
        display: none;
      }

      :global(.conteneur-pages-service .contenu-page .conteneur-page) {
        padding: 24px 0 0;
      }
    }
  }
</style>
