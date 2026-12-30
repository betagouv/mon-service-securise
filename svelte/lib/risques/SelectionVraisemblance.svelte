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
    class={[
      ['niveau-vraisemblance ', niveauVraisemblance].join(''),
      { vide: !niveauVraisemblance, avecLibelleOption },
    ]}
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
    --couleur-claire: var(--background-action-low-green-emeraude);
    --couleur-foncee: var(--text-action-high-green-emeraude);
    --couleur-survol: var(--background-action-low-green-emeraude-hover);
    --couleur-clic: var(--background-action-low-green-emeraude-active);
    --couleur-texte-survol: var(--texte-action-fonce-green-emeraude);
  }

  .conteneur-vraisemblance:has(:global(select.peuVraisemblable)) {
    --couleur-claire: var(--background-action-low-green-menthe);
    --couleur-foncee: var(--text-action-high-green-menthe);
    --couleur-survol: var(--background-action-low-green-menthe-hover);
    --couleur-clic: var(--background-action-low-green-menthe-active);
    --couleur-texte-survol: var(--texte-action-fonce-green-menthe);
  }

  .conteneur-vraisemblance:has(:global(select.vraisemblable)) {
    --couleur-claire: var(--background-action-low-blue-cumulus);
    --couleur-foncee: var(--text-action-high-blue-cumulus);
    --couleur-survol: var(--background-action-low-blue-cumulus-hover);
    --couleur-clic: var(--background-action-low-blue-cumulus-active);
    --couleur-texte-survol: var(--texte-action-fonce-blue-cumulus);
  }

  .conteneur-vraisemblance:has(:global(select.tresVraisemblable)) {
    --couleur-claire: var(--background-action-low-brown-caramel);
    --couleur-foncee: var(--text-action-high-brown-caramel);
    --couleur-survol: var(--background-action-low-brown-caramel-hover);
    --couleur-clic: var(--background-action-low-brown-caramel-active);
    --couleur-texte-survol: var(--texte-action-fonce-brown-caramel);
  }

  .conteneur-vraisemblance:has(:global(select.quasiCertain)) {
    --couleur-claire: var(--background-action-low-pink-tuile);
    --couleur-foncee: var(--text-action-high-pink-tuile);
    --couleur-survol: var(--background-action-low-pink-tuile-hover);
    --couleur-clic: var(--background-action-low-pink-tuile-active);
    --couleur-texte-survol: var(--texte-action-fonce-pink-tuile);
  }

  .conteneur-vraisemblance:has(:global(select.vide)) {
    --couleur-claire: var(--background-action-low-beige-gris-galet);
    --couleur-foncee: var(--text-action-high-beige-gris-galet);
    --couleur-survol: var(--background-action-low-beige-gris-galet-hover);
    --couleur-clic: var(--background-action-low-beige-gris-galet-active);
    --couleur-texte-survol: var(--texte-action-fonce-beige-gris-galet);
  }

  .niveau-vraisemblance:hover {
    cursor: pointer;
    color: var(--couleur-texte-survol);
    background: var(--couleur-survol);
  }

  .niveau-vraisemblance:active {
    color: var(--couleur-texte-survol);
    background: var(--couleur-clic);
  }

  .conteneur-vraisemblance:has(:global(select.avecLibelleOption)) {
    --couleur-option: var(--couleur-foncee);
  }

  .conteneur-vraisemblance:has(:global(select.avecLibelleOption:hover)) {
    --couleur-option: var(--couleur-texte-survol);
  }
</style>
