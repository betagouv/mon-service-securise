<script lang="ts">
  import ConteneurGraphiqueDsfr from './ConteneurGraphiqueDsfr.svelte';
  import { graduationRadar } from './graduationRadar';
  import type { Serie } from './Serie';

  interface Props {
    axes: string[];
    series: Serie[];
    unite?: string;
    min?: number;
    max?: number;
    pasGraduation?: number;
  }

  let { axes, series, unite, min, max, pasGraduation }: Props = $props();

  const x = $derived(JSON.stringify([axes]));
  const y = $derived(JSON.stringify(series.map((serie) => serie.valeurs)));
</script>

<ConteneurGraphiqueDsfr>
  {#key x + y}
    <radar-chart
      {x}
      {y}
      name={JSON.stringify(series.map((serie) => serie.nom))}
      unit-tooltip={unite}
      scale-min={min}
      scale-max={max}
      aspect-ratio={1.2}
      selected-palette="categorical"
      {@attach graduationRadar(pasGraduation)}
    ></radar-chart>
  {/key}
</ConteneurGraphiqueDsfr>
