<script lang="ts">
  import QuestionRadio from '../QuestionRadio.svelte';
  import type { MiseAJour } from '../../creationV2.api';
  import { questionsV2 } from '../../../../../donneesReferentielMesuresV2';

  interface Props {
    estComplete: boolean;
    onChampModifie: (miseAJour: MiseAJour) => void;
  }

  let { estComplete = $bindable(), onChampModifie }: Props = $props();

  const reponses = Object.entries(questionsV2.ouvertureSysteme).map(
    ([id, { nom, exemple }]) => ({ id, nom, exemple })
  );
</script>

<QuestionRadio
  propriete="ouvertureSysteme"
  question="Quelle est l'ouverture du système ?*"
  {reponses}
  bind:estComplete
  {onChampModifie}
/>
