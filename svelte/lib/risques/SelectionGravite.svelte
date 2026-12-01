<script lang="ts">
  import type { IdentifiantGravite, ReferentielGravites } from './risques.d';
  import type { ChangeEventHandler } from 'svelte/elements';

  interface Props {
    niveauGravite: IdentifiantGravite;
    referentielGravites: ReferentielGravites;
    estLectureSeule: boolean | undefined;
    avecLibelleOption?: boolean;
    onchange?: ChangeEventHandler<HTMLSelectElement>;
  }

  let {
    niveauGravite = $bindable(),
    referentielGravites,
    estLectureSeule,
    avecLibelleOption = false,
    onchange,
  }: Props = $props();
</script>

<div class="conteneur-gravite">
  <select
    aria-label="Sélection du niveau de gravité"
    class="niveau-gravite {niveauGravite}"
    class:vide={!niveauGravite}
    class:avecLibelleOption
    bind:value={niveauGravite}
    disabled={estLectureSeule}
    {onchange}
  >
    <option
      label={avecLibelleOption ? 'Définir la gravité' : '+'}
      value=""
      disabled
    ></option>
    {#each Object.entries(referentielGravites) as [id, niveau] (id)}
      <option
        label={`${niveau.position.toString()} - ${niveau.description}`}
        value={id}
      ></option>
    {/each}
  </select>
</div>

<style lang="scss">
  select.niveau-gravite {
    flex-grow: 1;

    &[disabled] {
      pointer-events: none;
      background: #f1f5f9;
      color: #cbd5e1;
    }
  }

  .niveau-gravite {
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

  .niveau-gravite.vide {
    padding: 0 3px 3px;
  }

  .niveau-gravite.vide.avecLibelleOption {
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

  .conteneur-gravite {
    position: relative;
  }

  .conteneur-gravite::after {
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

  .conteneur-gravite:has(:global(select.nonConcerne)) {
    --couleur-claire: var(--background-contrast-green-emeraude);
    --couleur-foncee: var(--text-label-green-emeraude);
  }

  .conteneur-gravite:has(:global(select.minime)) {
    --couleur-claire: var(--background-contrast-green-menthe);
    --couleur-foncee: var(--text-label-green-menthe);
  }

  .conteneur-gravite:has(:global(select.significatif)) {
    --couleur-claire: var(--background-contrast-blue-cumulus);
    --couleur-foncee: var(--text-label-blue-cumulus);
  }

  .conteneur-gravite:has(:global(select.grave)) {
    --couleur-claire: var(--background-contrast-brown-caramel);
    --couleur-foncee: var(--text-label-brown-caramel);
  }

  .conteneur-gravite:has(:global(select.critique)) {
    --couleur-claire: var(--background-contrast-pink-tuile);
    --couleur-foncee: var(--text-label-pink-tuile);
  }

  .conteneur-gravite:has(:global(select.vide)) {
    --couleur-claire: var(--beige-gris-galet-950-100);
    --couleur-foncee: var(--beige-gris-galet-sun-407-moon-821);
  }

  .niveau-gravite:hover {
    cursor: pointer;
    color: white;
    background: var(--couleur-foncee);
  }

  .conteneur-gravite:has(:global(select.avecLibelleOption)) {
    --couleur-option: var(--couleur-foncee);
  }

  .conteneur-gravite:has(:global(select.avecLibelleOption:hover)) {
    --couleur-option: white;
  }
</style>
