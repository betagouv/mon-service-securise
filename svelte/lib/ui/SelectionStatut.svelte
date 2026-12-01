<script lang="ts">
  import type { ReferentielStatut } from './types.d';
  import { validationChamp } from '../directives/validationChamp';
  import type { StatutMesure } from '../modeles/modeleMesure';

  interface Props {
    id: string;
    statut: string | undefined;
    referentielStatuts: ReferentielStatut;
    label: string;
    avecLabel?: boolean;
    estLectureSeule?: boolean;
    requis?: boolean;
    version?: 'normale' | 'accentuee';
    labelChoixVide?: string;
    onStatutChange?: (statut: StatutMesure) => void;
  }

  let {
    id,
    statut = $bindable(),
    referentielStatuts,
    label,
    avecLabel = false,
    estLectureSeule = false,
    requis = false,
    version = 'normale',
    labelChoixVide = '',
    onStatutChange,
  }: Props = $props();

  $effect(() => {
    if (statut === undefined) statut = '';
  });

  const metAJour = (e: Event) => {
    onStatutChange?.((e.target as HTMLInputElement).value as StatutMesure);
  };
</script>

<label
  for={`statut-${id}`}
  class:requis
  class:a-label={avecLabel}
  class:avecAsterisqueRequis={avecLabel}
  aria-label={label}
>
  {#if avecLabel}
    {label}
  {/if}
  <select
    bind:value={statut}
    id={`statut-${id}`}
    class={`${statut} ${version}`}
    class:vide={!statut}
    class:labelChoixVide
    disabled={estLectureSeule}
    required={requis}
    use:validationChamp={requis
      ? 'Ce champ est obligatoire. Veuillez sélectionner une option.'
      : ''}
    oninput={metAJour}
    onclick={(e) => {
      e.stopPropagation();
    }}
  >
    <option value="" disabled={requis} selected>
      {labelChoixVide || 'Statut à définir'}
    </option>
    {#each Object.entries(referentielStatuts) as [valeur, label] (valeur)}
      <option value={valeur}>{label}</option>
    {/each}
  </select>
</label>

<style>
  label {
    margin: 0;
    font-size: 1rem;
    line-height: 1.5rem;
  }

  label.a-label {
    margin-bottom: 16px;
  }

  label.a-label select {
    margin-top: 8px;
  }

  select {
    appearance: none;
    margin: 0;
    --couleur-claire: transparent;
    --couleur-foncee: transparent;
    --taille: 32px;
    border: none;
    background: var(--couleur-claire);
    color: var(--couleur-foncee);
    padding: 4px 6px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: bold;
    text-transform: uppercase;
    width: var(--taille);
    font-family: Marianne;
  }

  select:not(:disabled) {
    cursor: pointer;
  }

  select.accentuee {
    color: white;
    background: var(--couleur-foncee);
  }

  select:not(:disabled):hover {
    color: var(--couleur-texte-survol);
    background: var(--couleur-survol);
  }

  select:not(:disabled):active {
    color: var(--couleur-texte-survol);
    background: var(--couleur-clic);
  }

  select:not(:disabled).accentuee:hover {
    color: var(--couleur-foncee);
    background: var(--couleur-claire);
  }

  select option {
    color: var(--texte-fonce);
  }

  select.fait {
    --couleur-claire: var(--background-action-low-green-emeraude);
    --couleur-foncee: var(--text-action-high-green-emeraude);
    --couleur-survol: var(--background-action-low-green-emeraude-hover);
    --couleur-clic: var(--background-action-low-green-emeraude-active);
    --couleur-texte-survol: var(--texte-action-fonce-green-emeraude);
    --taille: 46px;
  }

  select.enCours {
    --couleur-claire: var(--background-action-low-green-archipel);
    --couleur-foncee: var(--text-action-high-green-archipel);
    --couleur-survol: var(--background-action-low-green-archipel-hover);
    --couleur-clic: var(--background-action-low-green-archipel-active);
    --couleur-texte-survol: var(--texte-action-fonce-green-archipel);
    --taille: 75px;
  }

  select.nonFait {
    --couleur-claire: var(--background-action-low-purple-glycine);
    --couleur-foncee: var(--text-action-high-purple-glycine);
    --couleur-survol: var(--background-action-low-purple-glycine-hover);
    --couleur-clic: var(--background-action-low-purple-glycine-active);
    --couleur-texte-survol: var(--texte-action-fonce-purple-glycine);
    --taille: 155px;
  }

  select.aLancer {
    --couleur-claire: var(--background-action-low-blue-ecume);
    --couleur-foncee: var(--text-action-high-blue-ecume);
    --couleur-survol: var(--background-action-low-blue-ecume-hover);
    --couleur-clic: var(--background-action-low-blue-ecume-active);
    --couleur-texte-survol: var(--texte-action-fonce-blue-ecume);
    --taille: 75px;
  }

  select.vide {
    --couleur-claire: var(--background-action-low-beige-gris-galet);
    --couleur-foncee: var(--text-action-high-beige-gris-galet);
    --couleur-survol: var(--background-action-low-beige-gris-galet-hover);
    --couleur-clic: var(--background-action-low-beige-gris-galet-active);
    --couleur-texte-survol: var(--texte-action-fonce-beige-gris-galet);
    --taille: 124px;
  }

  select.vide.labelChoixVide {
    --taille: fit-content;
  }

  option {
    background: white;
  }

  label.requis.avecAsterisqueRequis:before {
    content: '*';
    color: var(--rose-anssi);
    transform: translate(6px, -3px);
    margin-left: -10px;
    margin-right: 4px;
  }
</style>
