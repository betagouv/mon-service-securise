<script lang="ts">
  import ConteneurGraphiqueDsfr from './ConteneurGraphiqueDsfr.svelte';
  import type { Serie } from './Serie';

  interface Props {
    abscisses: string[];
    series: Serie[];
    unite?: string;
    min?: number;
    maxSuggere?: number;
  }

  let { abscisses, series, unite, min, maxSuggere }: Props = $props();
</script>

<ConteneurGraphiqueDsfr>
  <line-chart
    x={JSON.stringify(series.map(() => abscisses))}
    y={JSON.stringify(series.map((serie) => serie.valeurs))}
    name={JSON.stringify(series.map((serie) => serie.nom))}
    unit-tooltip={unite}
    y-min={min}
    y-max={maxSuggere}
    selected-palette="categorical"
  ></line-chart>
</ConteneurGraphiqueDsfr>
