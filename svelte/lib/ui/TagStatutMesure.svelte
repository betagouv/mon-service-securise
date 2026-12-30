<script lang="ts">
  import type { ReferentielStatut } from './types';
  import type { StatutMesure } from '../modeles/modeleMesure';

  interface Props {
    statut: StatutMesure | undefined;
    actif?: boolean;
    referentielStatuts: ReferentielStatut;
  }

  let { statut, actif = false, referentielStatuts }: Props = $props();
</script>

{#if statut}
  <span class={[statut, { actif }]}>{referentielStatuts[statut]}</span>
{:else}
  <span class={['aDefinir', { actif }]}>Statut à définir</span>
{/if}

<style>
  span {
    margin: 0;
    --couleur-fond: transparent;
    --couleur-texte: transparent;
    border: none;
    background: var(--couleur-fond);
    color: var(--couleur-texte);
    padding: 4px 6px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: bold;
    text-transform: uppercase;
    width: fit-content;
    height: fit-content;
    white-space: nowrap;
  }

  span.actif {
    color: white;
    background: var(--couleur-texte);
  }

  span.fait {
    --couleur-fond: var(--background-action-low-green-emeraude);
    --couleur-texte: var(--text-action-high-green-emeraude);
  }

  span.enCours {
    --couleur-fond: var(--background-action-low-green-archipel);
    --couleur-texte: var(--text-action-high-green-archipel);
  }

  span.nonFait {
    --couleur-fond: var(--background-action-low-purple-glycine);
    --couleur-texte: var(--text-action-high-purple-glycine);
  }

  span.aLancer {
    --couleur-fond: var(--background-action-low-blue-ecume);
    --couleur-texte: var(--text-action-high-blue-ecume);
  }

  span.aDefinir {
    --couleur-fond: var(--background-action-low-beige-gris-galet);
    --couleur-texte: var(--text-action-high-beige-gris-galet);
  }
</style>
