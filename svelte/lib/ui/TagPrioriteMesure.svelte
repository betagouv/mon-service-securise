<script lang="ts">
  import type { PrioriteMesure, ReferentielPriorite } from './types';

  interface Props {
    priorite: PrioriteMesure;
    actif?: boolean;
    priorites: ReferentielPriorite;
  }

  let { priorite, actif = false, priorites }: Props = $props();
</script>

<span class={[priorite, { actif }]}>{priorites[priorite].libelleCourt}</span>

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
    --couleur-claire: var(--background-action-low-pink-tuile);
    --couleur-foncee: var(--text-action-high-pink-tuile);
  }

  span.p2 {
    --couleur-claire: var(--background-action-low-yellow-tournesol);
    --couleur-foncee: var(--text-action-high-yellow-tournesol);
  }

  span.p3 {
    --couleur-claire: var(--background-action-low-green-bourgeon);
    --couleur-foncee: var(--text-action-high-green-bourgeon);
  }
</style>
