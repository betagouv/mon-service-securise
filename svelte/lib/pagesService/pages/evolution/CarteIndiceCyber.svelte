<script lang="ts">
  import CarteDonnees from '../../../ui/graphiques/CarteDonnees.svelte';
  import GraphiqueLineaire from '../../../ui/graphiques/GraphiqueLineaire.svelte';
  import { formateDateCourte } from '../../../ui/formatDate';
  import BadgeTendance from './BadgeTendance.svelte';
  import type { IndiceCyberMensuel } from './evolution.types';
  import {
    LIBELLE_INDICE_ANSSI,
    LIBELLE_INDICE_PERSONNALISE,
    presenteEvolutionIndiceCyber,
  } from './presentationIndiceCyber';
  import { untrack } from 'svelte';

  interface Props {
    evolution: IndiceCyberMensuel[];
    noteMax: number;
  }

  let { evolution, noteMax }: Props = $props();

  const HAUT_DE_L_AXE = untrack(() => noteMax);

  const presentation = $derived(presenteEvolutionIndiceCyber(evolution));
</script>

{#snippet badgeTendance()}
  {#if presentation.tendance}
    <BadgeTendance tendance={presentation.tendance} />
  {/if}
{/snippet}

<CarteDonnees
  id="evolution-indice-cyber"
  titre="Évolution de l'indice cyber"
  niveauTitre={2}
  description="Indice sur {noteMax}, {presentation.periode}"
  source="Source : MonServiceSécurisé"
  date={formateDateCourte(new Date())}
  tableau={presentation.tableau}
  reglages={presentation.tendance && badgeTendance}
>
  <GraphiqueLineaire
    abscisses={presentation.mois}
    series={[
      {
        nom: LIBELLE_INDICE_PERSONNALISE,
        valeurs: presentation.indicesPersonnalises,
      },
      { nom: LIBELLE_INDICE_ANSSI, valeurs: presentation.indicesAnssi },
    ]}
    min={0}
    maxSuggere={HAUT_DE_L_AXE}
  />
</CarteDonnees>
