<script lang="ts">
  import ConteneurGraphiqueDsfr from './ConteneurGraphiqueDsfr.svelte';
  import type { Serie } from './Serie';

  interface Props {
    categories: string[];
    series: Serie[];
    unite?: string;
    empile?: boolean;
    horizontal?: boolean;
  }

  let {
    categories,
    series,
    unite,
    empile = false,
    horizontal = false,
  }: Props = $props();
</script>

<ConteneurGraphiqueDsfr>
  <bar-chart
    x={JSON.stringify([categories])}
    y={JSON.stringify(series.map((serie) => serie.valeurs))}
    name={JSON.stringify(series.map((serie) => serie.nom))}
    unit-tooltip={unite}
    stacked={empile}
    {horizontal}
    selected-palette="categorical"
  ></bar-chart>
</ConteneurGraphiqueDsfr>
