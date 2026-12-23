<script lang="ts">
  import ConteneurGraphiqueDsfr from './ConteneurGraphiqueDsfr.svelte';

  interface Props {
    categories: string[];
    valeurs: number[];
    unite?: string;
  }

  let { categories, valeurs, unite }: Props = $props();
</script>

<ConteneurGraphiqueDsfr>
  <pie-chart
    x={JSON.stringify([categories])}
    y={JSON.stringify([valeurs])}
    name={JSON.stringify(categories)}
    unit-tooltip={unite}
    selected-palette="categorical"
  ></pie-chart>
</ConteneurGraphiqueDsfr>
