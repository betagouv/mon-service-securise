<script lang="ts">
  import type { MiseAJour } from '../../creationV2.api';
  import { leBrouillon } from '../brouillon.store';
  import {
    messageErreurPresentationTropLongue,
    messageLongueurMaximalePresentation,
    presentationEstTropLongue,
  } from '../presentation';

  interface Props {
    estComplete: boolean;
    onChampModifie: (miseAJour: MiseAJour) => void;
  }

  let { estComplete = $bindable(), onChampModifie }: Props = $props();

  $effect(() => {
    estComplete = !presentationEstTropLongue($leBrouillon.presentation);
  });
  let estInvalide = $derived(
    presentationEstTropLongue($leBrouillon.presentation)
  );

  const metAJourPresentation = (e: CustomEvent<string>) => {
    $leBrouillon.presentation = e.detail;
  };
</script>

<span class="titre-question" aria-hidden="true">
  Présentez votre service en quelques lignes
</span>
<dsfr-textarea
  id="presentationService"
  rows={5}
  label="Présentez votre service en quelques lignes"
  hideLabel
  value={$leBrouillon.presentation}
  status={estInvalide ? 'error' : 'info'}
  infoMessage={estInvalide ? '' : messageLongueurMaximalePresentation}
  errorMessage={estInvalide ? messageErreurPresentationTropLongue : ''}
  onvaluechanged={metAJourPresentation}
  onblur={() =>
    onChampModifie({
      presentation: $leBrouillon.presentation,
    })}
></dsfr-textarea>

<style lang="scss">
  dsfr-textarea {
    max-width: 586px;
  }
</style>
