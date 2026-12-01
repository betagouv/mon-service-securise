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
    color: white;
    background: var(--couleur-foncee);
  }

  select:not(:disabled).accentuee:hover {
    color: var(--couleur-foncee);
    background: var(--couleur-claire);
  }

  select option {
    color: var(--texte-fonce);
  }

  select.fait {
    --couleur-claire: var(--green-emeraude-950-100);
    --couleur-foncee: var(--green-emeraude-sun-425-moon-753);
    --taille: 46px;
  }

  select.enCours {
    --couleur-claire: var(--green-archipel-950-100);
    --couleur-foncee: var(--green-archipel-sun-391-moon-716);
    --taille: 75px;
  }

  select.nonFait {
    --couleur-claire: var(--purple-glycine-950-100);
    --couleur-foncee: var(--purple-glycine-sun-319-moon-630);
    --taille: 155px;
  }

  select.aLancer {
    --couleur-claire: var(--blue-ecume-950-100);
    --couleur-foncee: var(--blue-ecume-sun-247-moon-675);
    --taille: 75px;
  }

  select.vide {
    --couleur-claire: var(--beige-gris-galet-950-100);
    --couleur-foncee: var(--beige-gris-galet-sun-407-moon-821);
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
