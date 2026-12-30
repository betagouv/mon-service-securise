<script lang="ts" generics="T extends string | number">
  import type { OptionsListeDeroulante } from './ui.types.d';
  import { validationChampDsfr } from '../directives/validationChampDsfr';
  import AsterisqueChampRequis from './AsterisqueChampRequis.svelte';
  import type { ChangeEventHandler } from 'svelte/elements';

  interface Props {
    label: string;
    id: string;
    options: OptionsListeDeroulante<T>;
    valeur?: T | null;
    aideSaisie?: string;
    texteDescriptionAdditionnel?: string;
    desactive?: boolean;
    requis?: boolean;
    messageErreur?: string;
    messageValide?: string;
    onchange?: ChangeEventHandler<HTMLSelectElement>;
  }

  let {
    label,
    id,
    options,
    valeur = $bindable(null),
    aideSaisie = 'Sélectionner une option',
    texteDescriptionAdditionnel = '',
    desactive = false,
    requis = false,
    messageErreur = '',
    messageValide = '',
    onchange,
  }: Props = $props();
</script>

<div class={['conteneur-liste-deroulante', { desactive }]}>
  <label for={id}>
    {#if requis}
      <AsterisqueChampRequis />
    {/if}
    {label}
    {#if texteDescriptionAdditionnel}
      <span>{texteDescriptionAdditionnel}</span>
    {/if}
  </label>

  <div class="conteneur-select">
    <img
      src="/statique/assets/images/ui-kit/fleche_bas.svg"
      alt="Icône de flêche de la liste déroulante"
    />
    <select
      {id}
      disabled={desactive}
      bind:value={valeur}
      required={requis}
      use:validationChampDsfr={requis && messageErreur && messageValide
        ? { invalide: messageErreur, valide: messageValide }
        : { invalide: '', valide: '' }}
      class={{ avecValidation: messageValide !== '' }}
      {onchange}
    >
      <option value={null} selected disabled hidden>{aideSaisie}</option>
      {#each options as option (option.valeur)}
        <option label={option.label} value={option.valeur}></option>
      {/each}
    </select>
  </div>
</div>

<style>
  label {
    font-size: 1rem;
    line-height: 1.5rem;
    display: block;
    margin-bottom: 8px;
    width: fit-content;
  }

  .conteneur-liste-deroulante {
    position: relative;
  }

  .conteneur-liste-deroulante.desactive label {
    color: var(--gris-inactif);
  }

  label span {
    display: block;
    font-size: 0.75em;
    line-height: 1.57em;
    margin-top: 4px;
    color: var(--gris-texte-additionnel);
  }

  .conteneur-select {
    position: relative;
    width: fit-content;
  }

  .conteneur-select img {
    position: absolute;
    right: 12px;
    top: 12px;
    pointer-events: none;
  }

  select {
    appearance: none;
    padding: 8px 38px 8px 16px;
    border-radius: 4px 4px 0 0;
    border: none;
    box-shadow: inset 0 -2px 0 0 var(--gris-fonce);
    cursor: pointer;
    font-size: 1.11em;
    line-height: 1.5em;
    background: var(--fond-gris-pale-composant);
    background-size: 1.11em 1.11em;
    min-width: 288px;
    max-width: 400px;
    font-family: 'Marianne';
  }

  select:hover {
    background: var(--fond-gris-fonce);
  }

  select:focus-visible {
    outline: 2px solid var(--bleu-mise-en-avant);
    outline-offset: 2px;
  }

  select:user-invalid {
    box-shadow: inset 0 -2px 0 0 var(--erreur-texte);
  }

  select.avecValidation:valid {
    box-shadow: inset 0 -2px 0 0 var(--succes-texte);
  }

  select option {
    font-size: 1.11em;
    line-height: 1.5em;
  }

  select[disabled] {
    background-color: #e5e5e5;
    color: var(--gris-inactif);
    box-shadow: none;
    cursor: not-allowed;
  }

  .conteneur-liste-deroulante.desactive .conteneur-select img {
    filter: brightness(0) invert(66%) sepia(0%) saturate(140%)
      hue-rotate(144deg) brightness(88%) contrast(84%);
  }

  .conteneur-liste-deroulante:has(:global(select:user-invalid)) label {
    color: var(--erreur-texte);
  }

  .conteneur-liste-deroulante:has(:global(select.avecValidation:valid)) label {
    color: var(--succes-texte);
  }

  .conteneur-liste-deroulante:has(:global(select:user-invalid)):before {
    content: '';
    display: block;
    position: absolute;
    top: 0;
    left: -12px;
    width: 2px;
    height: 100%;
    background: var(--erreur-texte);
  }

  .conteneur-liste-deroulante:has(:global(select.avecValidation:valid)):before {
    content: '';
    display: block;
    position: absolute;
    top: 0;
    left: -12px;
    width: 2px;
    height: 100%;
    background: var(--succes-texte);
  }
</style>
