<script lang="ts">
  import QuestionRadio from '../QuestionRadio.svelte';
  import type { MiseAJour } from '../../creationV2.api';
  import { questionsV2 } from '../../../../../donneesReferentielMesuresV2';

  interface Props {
    estComplete: boolean;
    onChampModifie: (miseAJour: MiseAJour) => void;
  }

  let { estComplete = $bindable(), onChampModifie }: Props = $props();

  const reponses = Object.entries(questionsV2.localisationDonneesTraitees).map(
    ([id, { nom }]) => ({
      id,
      nom,
      illustration: `/statique/assets/images/localisationDonneesTraitees/${id}.svg`,
    })
  );
</script>

<QuestionRadio
  propriete="localisationDonneesTraitees"
  question="Où sont localisées les données traitées ?*"
  {reponses}
  bind:estComplete
  {onChampModifie}
/>
