<script lang="ts">
  import type { PrioriteMesure, ReferentielPriorite } from './types.d';

  type IdDom = string;

  interface Props {
    id: IdDom;
    priorite: PrioriteMesure | undefined | '';
    avecLabel?: boolean;
    estLectureSeule?: boolean;
    avecLibelleOption?: boolean;
    priorites: ReferentielPriorite;
    onPrioriteModifiee?: (priorite: PrioriteMesure) => void;
  }

  let {
    id,
    priorite = $bindable(),
    avecLabel = false,
    estLectureSeule = false,
    avecLibelleOption = false,
    priorites,
    onPrioriteModifiee,
  }: Props = $props();

  $effect(() => {
    if (priorite === undefined) priorite = '';
  });

  const metAJour = (e: Event) => {
    onPrioriteModifiee?.(
      (e.target as HTMLInputElement).value as PrioriteMesure
    );
  };
</script>

<label for={`priorite-${id}`} class:a-label={avecLabel} aria-label="Priorité">
  {#if avecLabel}
    Priorité
  {/if}
  <select
    bind:value={priorite}
    id={`priorite-${id}`}
    class={priorite}
    class:avecLibelleOption
    class:vide={!priorite}
    disabled={estLectureSeule}
    oninput={metAJour}
    onclick={(e) => e.stopPropagation()}
  >
    <option value="" disabled selected>
      {avecLibelleOption ? 'Définir la priorité' : '+'}
    </option>
    {#each Object.entries(priorites) as [valeur, labels] (valeur)}
      <option value={valeur}>{labels.libelleComplet}</option>
    {/each}
  </select>
</label>

<style>
  label {
    margin: 0;
    font-weight: 500;
    line-height: 22px;
    color: var(--texte-clair);
  }

  label:has(:global(> select:disabled)) {
    color: var(--liseres-fonce);
  }

  label.a-label select {
    margin-top: 8px;
  }

  select {
    appearance: none;
    margin: 0;
    --couleur-claire: transparent;
    --couleur-foncee: transparent;
    border: none;
    background: var(--couleur-claire);
    color: var(--couleur-foncee);
    padding: 2px 6px 4px 6px;
    border-radius: 4px;
    font-size: 0.9rem;
    width: 29px;
    text-align: center;
  }

  select:not(:disabled) {
    cursor: pointer;
  }

  select:disabled.avecLibelleOption.vide {
    color: var(--liseres-fonce);
  }

  select:disabled {
    color: var(--liseres-fonce) !important;
    background: var(--fond-gris-pale) !important;
  }

  select.avecLibelleOption {
    width: fit-content;
    appearance: auto;
    text-align: left;
  }

  select:not(:disabled):hover {
    color: white;
    background: var(--couleur-foncee);
  }

  select option {
    color: var(--texte-fonce);
  }

  select.p1 {
    --couleur-claire: var(--pink-tuile-950-100);
    --couleur-foncee: var(--pink-tuile-sun-425-moon-750);
  }

  select.p2 {
    --couleur-claire: var(--yellow-tournesol-950-100);
    --couleur-foncee: var(--yellow-tournesol-sun-407-moon-922);
  }

  select.p3 {
    --couleur-claire: var(--green-bourgeon-950-100);
    --couleur-foncee: var(--green-bourgeon-sun-425-moon-759);
  }

  select.vide {
    --couleur-claire: var(--beige-gris-galet-950-100);
    --couleur-foncee: var(--beige-gris-galet-sun-407-moon-821);

    font-size: 18px;
    line-height: 20px;
    padding-top: 0;
    padding-bottom: 6px;
  }

  select.avecLibelleOption.vide {
    --couleur-claire: white;
    --couleur-foncee: var(--texte-clair);

    font-size: 0.9rem;
    line-height: 20px;
  }

  select:not(:disabled).avecLibelleOption.vide {
    border: 1px solid var(--liseres-fonce);
  }

  select:not(:disabled).avecLibelleOption.vide:hover {
    color: var(--couleur-foncee);
    background: var(--couleur-claire);
  }

  select.avecLibelleOption {
    padding: 8px;
    border-radius: 4px;
    border: 1px solid transparent;
  }

  option {
    background: white;
    font-size: 0.9rem;
  }
</style>
