<script lang="ts">
  import QuestionRadio from '../QuestionRadio.svelte';
  import type { MiseAJour } from '../../creationV2.api';
  import { questionsV2 } from '../../../../../donneesReferentielMesuresV2';

  interface Props {
    estComplete: boolean;
    onChampModifie: (miseAJour: MiseAJour) => void;
  }

  let { estComplete = $bindable(), onChampModifie }: Props = $props();

  const reponses = Object.entries(
    questionsV2.dureeDysfonctionnementAcceptable
  ).map(([id, { nom }]) => ({ id, nom }));
</script>

<QuestionRadio
  propriete="dureeDysfonctionnementAcceptable"
  question="Quelle serait la durée maximale acceptable de dysfonctionnement du système ?*"
  {reponses}
  bind:estComplete
  {onChampModifie}
/>
