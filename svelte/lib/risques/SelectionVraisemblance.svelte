<script lang="ts">
  import type {
    IdentifiantVraisemblance,
    ReferentielVraisemblances,
  } from './risques.d';
  import type { ChangeEventHandler } from 'svelte/elements';

  interface Props {
    niveauVraisemblance: IdentifiantVraisemblance;
    estLectureSeule: boolean | undefined;
    referentielVraisemblances: ReferentielVraisemblances;
    avecLibelleOption?: boolean;
    onchange?: ChangeEventHandler<HTMLSelectElement>;
  }

  let {
    niveauVraisemblance = $bindable(),
    estLectureSeule,
    referentielVraisemblances,
    avecLibelleOption = false,
    onchange,
  }: Props = $props();
</script>

<div class="conteneur-vraisemblance">
  <select
    aria-label="Sélection du niveau de vraisemblance"
    class="niveau-vraisemblance {niveauVraisemblance}"
    class:vide={!niveauVraisemblance}
    class:avecLibelleOption
    bind:value={niveauVraisemblance}
    disabled={estLectureSeule}
    {onchange}
  >
    <option
      label={avecLibelleOption ? 'Définir la vraisemblance initiale' : '+'}
      value=""
      disabled
    ></option>
    {#each Object.entries(referentielVraisemblances) as [id, niveau] (id)}
      <option
        label={`${niveau.position.toString()} - ${niveau.libelle}`}
        value={id}
      ></option>
    {/each}
  </select>
</div>

<style lang="scss">
  select.niveau-vraisemblance {
    flex-grow: 1;

    &[disabled] {
      pointer-events: none;
      background: #f1f5f9;
      color: #cbd5e1;
    }
  }

  .niveau-vraisemblance {
    display: flex;
    width: 23px;
    padding: 0 6px 2px 7px;
    justify-content: center;
    align-items: center;
    gap: 4px;
    border-radius: 4px;
    background: var(--couleur-claire);
    color: var(--couleur-foncee);
    font-size: 14px;
    font-weight: 700;
    line-height: 22px;
    box-sizing: border-box;
    margin: 0;
    text-align: center;
    border: none;
  }

  .niveau-vraisemblance.vide {
    padding: 0 3px 3px;
  }

  .niveau-vraisemblance.vide.avecLibelleOption {
    padding: 8px;
  }

  select.avecLibelleOption {
    width: 100%;
    appearance: none;
    text-align: left;
    padding: 8px;
    border-radius: 4px;
    border: 1px solid transparent;
  }

  .conteneur-vraisemblance {
    position: relative;
  }

  .conteneur-vraisemblance::after {
    content: '';
    display: inline-block;

    width: 0.4rem;
    height: 0.4rem;

    border: 2px var(--couleur-option) solid;
    border-left: 0;
    border-bottom: 0;

    transform: rotate(135deg);
    right: 16px;
    position: absolute;
    top: 14px;
  }

  .conteneur-vraisemblance:has(:global(select.invraisemblable)) {
    --couleur-claire: var(--background-contrast-green-emeraude);
    --couleur-foncee: var(--text-label-green-emeraude);
  }

  .conteneur-vraisemblance:has(:global(select.peuVraisemblable)) {
    --couleur-claire: var(--background-contrast-green-menthe);
    --couleur-foncee: var(--text-label-green-menthe);
  }

  .conteneur-vraisemblance:has(:global(select.vraisemblable)) {
    --couleur-claire: var(--background-contrast-blue-cumulus);
    --couleur-foncee: var(--text-label-blue-cumulus);
  }

  .conteneur-vraisemblance:has(:global(select.tresVraisemblable)) {
    --couleur-claire: var(--background-contrast-brown-caramel);
    --couleur-foncee: var(--text-label-brown-caramel);
  }

  .conteneur-vraisemblance:has(:global(select.quasiCertain)) {
    --couleur-claire: var(--background-contrast-pink-tuile);
    --couleur-foncee: var(--text-label-pink-tuile);
  }

  .conteneur-vraisemblance:has(:global(select.vide)) {
    --couleur-claire: var(--beige-gris-galet-950-100);
    --couleur-foncee: var(--beige-gris-galet-sun-407-moon-821);
  }

  .niveau-vraisemblance:hover {
    cursor: pointer;
    color: white;
    background: var(--couleur-foncee);
  }

  .conteneur-vraisemblance:has(:global(select.avecLibelleOption)) {
    --couleur-option: var(--couleur-foncee);
  }

  .conteneur-vraisemblance:has(:global(select.avecLibelleOption:hover)) {
    --couleur-option: white;
  }
</style>
