<script lang="ts">
  import QuestionRadio from '../QuestionRadio.svelte';
  import type { MiseAJour } from '../../creationV2.api';
  import { questionsV2 } from '../../../../../donneesReferentielMesuresV2';

  interface Props {
    estComplete: boolean;
    onChampModifie: (miseAJour: MiseAJour) => void;
  }

  let { estComplete = $bindable(), onChampModifie }: Props = $props();

  const reponses = Object.entries(questionsV2.audienceCible).map(
    ([id, { nom, description }]) => ({ id, nom, exemple: description })
  );
</script>

<QuestionRadio
  propriete="audienceCible"
  question="Quelle est l'audience cible du service ?*"
  precision="*En cas de socle technique (ex. système d'hébergement d'autres systèmes), l'audience doit être identifiée en prenant en compte l'audience de l'ensemble des systèmes utilisant ce socle."
  {reponses}
  bind:estComplete
  {onChampModifie}
/>
