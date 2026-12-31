<script lang="ts">
  import QuestionRadio from '../QuestionRadio.svelte';
  import type { MiseAJour } from '../../creationV2.api';
  import { questionsV2 } from '../../../../../donneesReferentielMesuresV2';

  interface Props {
    estComplete: boolean;
    onChampModifie: (miseAJour: MiseAJour) => void;
  }

  let { estComplete = $bindable(), onChampModifie }: Props = $props();

  const reponses = Object.entries(questionsV2.volumetrieDonneesTraitees).map(
    ([id, { nom, description }]) => ({ id, nom, exemple: description })
  );
</script>

<QuestionRadio
  propriete="volumetrieDonneesTraitees"
  question="Quel est le volume des données traitées au sein du système d’information ?*"
  {reponses}
  bind:estComplete
  {onChampModifie}
/>
