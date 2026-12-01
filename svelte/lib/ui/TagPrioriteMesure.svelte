<script lang="ts">
  import type { PrioriteMesure, ReferentielPriorite } from './types';

  interface Props {
    priorite: PrioriteMesure;
    actif?: boolean;
    priorites: ReferentielPriorite;
  }

  let { priorite, actif = false, priorites }: Props = $props();
</script>

<span class={priorite} class:actif>{priorites[priorite].libelleCourt}</span>

<style>
  span {
    margin: 0;
    --couleur-claire: transparent;
    --couleur-foncee: transparent;
    border: none;
    background: var(--couleur-claire);
    color: var(--couleur-foncee);
    padding: 4px 6px 5px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: bold;
    text-transform: uppercase;
    width: fit-content;
  }

  span.actif {
    color: white;
    background: var(--couleur-foncee);
  }

  span.p1 {
    --couleur-claire: var(--pink-tuile-950-100);
    --couleur-foncee: var(--pink-tuile-sun-425-moon-750);
  }

  span.p2 {
    --couleur-claire: var(--yellow-tournesol-950-100);
    --couleur-foncee: var(--yellow-tournesol-sun-407-moon-922);
  }

  span.p3 {
    --couleur-claire: var(--green-bourgeon-950-100);
    --couleur-foncee: var(--green-bourgeon-sun-425-moon-759);
  }
</style>
