<script lang="ts">
  import ConteneurGraphiqueDsfr from './ConteneurGraphiqueDsfr.svelte';

  interface Props {
    categories: string[];
    valeurs: number[];
    unite?: string;
    ratio?: number;
  }

  let { categories, valeurs, unite, ratio = 2 }: Props = $props();
</script>

<ConteneurGraphiqueDsfr>
  <pie-chart
    x={JSON.stringify([categories])}
    y={JSON.stringify([valeurs])}
    name={JSON.stringify(categories)}
    unit-tooltip={unite}
    aspect-ratio={ratio}
    selected-palette="categorical"
  ></pie-chart>
</ConteneurGraphiqueDsfr>
