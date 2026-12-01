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
  <span class={statut} class:actif>{referentielStatuts[statut]}</span>
{:else}
  <span class="aDefinir" class:actif>Statut à définir</span>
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
    --couleur-fond: var(--green-emeraude-950-100);
    --couleur-texte: var(--green-emeraude-sun-425-moon-753);
  }

  span.enCours {
    --couleur-fond: var(--green-archipel-950-100);
    --couleur-texte: var(--green-archipel-sun-391-moon-716);
  }

  span.nonFait {
    --couleur-fond: var(--purple-glycine-950-100);
    --couleur-texte: var(--purple-glycine-sun-319-moon-630);
  }

  span.aLancer {
    --couleur-fond: var(--blue-ecume-950-100);
    --couleur-texte: var(--blue-ecume-sun-247-moon-675);
  }

  span.aDefinir {
    --couleur-fond: var(--beige-gris-galet-950-100);
    --couleur-texte: var(--beige-gris-galet-sun-407-moon-821);
  }
</style>
