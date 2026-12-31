<script lang="ts">
  import type { ChangeEventHandler } from 'svelte/elements';
  import Radio from '../Radio.svelte';
  import type { MiseAJour } from '../creationV2.api';
  import { leBrouillon } from './brouillon.store';

  type ProprieteAChoixUnique =
    | 'statutDeploiement'
    | 'ouvertureSysteme'
    | 'audienceCible'
    | 'dureeDysfonctionnementAcceptable'
    | 'volumetrieDonneesTraitees'
    | 'localisationDonneesTraitees';

  type Reponse = {
    id: string;
    nom: string;
    exemple?: string;
    illustration?: string;
  };

  interface Props {
    propriete: ProprieteAChoixUnique;
    question: string;
    precision?: string;
    reponses: Reponse[];
    estComplete: boolean;
    onChampModifie: (miseAJour: MiseAJour) => void;
  }

  let {
    propriete,
    question,
    precision,
    reponses,
    estComplete = $bindable(),
    onChampModifie,
  }: Props = $props();

  $effect(() => {
    estComplete = !!$leBrouillon[propriete];
  });

  const metsAJour: ChangeEventHandler<HTMLInputElement> = (e) => {
    onChampModifie({ [propriete]: e.currentTarget.value });
  };
</script>

<div>
  <span class="titre-question">{question}</span>
  {#if precision}
    <span class="precision">{precision}</span>
  {/if}
  <span class="indication">Sélectionnez une réponse</span>
  {#each reponses as { id, nom, exemple, illustration } (id)}
    <Radio
      {id}
      {nom}
      {exemple}
      {illustration}
      bind:valeur={$leBrouillon[propriete]}
      onchange={metsAJour}
    />
  {/each}
</div>

<style lang="scss">
  div {
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 586px;

    .precision {
      margin-top: -8px;
      font-size: 0.75rem;
      line-height: 1.25rem;
      color: #666;
      font-weight: 400;
    }

    .indication {
      font-size: 0.75rem;
      line-height: 1.15rem;
      color: #666;
      font-weight: normal;
      margin-top: 8px;
    }
  }
</style>
