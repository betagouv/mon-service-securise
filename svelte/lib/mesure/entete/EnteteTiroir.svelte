<script lang="ts">
  import { configurationAffichage, store } from '../mesure.store';
  import CartouchesMesure from '../../ui/CartouchesMesure.svelte';
  import TagsMesure from '../../tableauDesMesures/ligne/TagsMesure.svelte';
  import { featureFlags } from '../../ui/stores/featureFlags.store';

  interface Props {
    idService?: string;
    estLectureSeule?: boolean;
    onRetourALaMesure?: () => void;
  }

  let {
    idService,
    estLectureSeule = false,
    onRetourALaMesure,
  }: Props = $props();

  const {
    referentiel,
    indispensable,
    identifiantNumerique,
    categorie,
    thematique,
  } = $configurationAffichage;

  let tags = $derived($store.mesureEditee.mesure.tags ?? []);
  let idMesure = $derived(
    $store.mesureEditee.metadonnees.typeMesure === 'GENERALE'
      ? ($store.mesureEditee.metadonnees.idMesure as string)
      : $store.mesureEditee.mesure.id
  );
  let afficheTags = $derived(
    $featureFlags.avecTagsMesures &&
      $store.etape !== 'Creation' &&
      (tags.length > 0 || !estLectureSeule)
  );
</script>

<div class="entete-mesure">
  <CartouchesMesure
    {referentiel}
    {indispensable}
    {identifiantNumerique}
    {categorie}
    {thematique}
  />
  {#if afficheTags && idService}
    <TagsMesure
      {idService}
      {idMesure}
      {tags}
      {estLectureSeule}
      onMesuresTaguees={(mesuresTaguees) => {
        const mesureTaguee = mesuresTaguees.find(
          ({ idMesure: idMesureTaguee }) => idMesureTaguee === idMesure
        );
        store.metsAJourTags(mesureTaguee!.tags);
      }}
      onTermine={onRetourALaMesure}
    />
  {/if}
</div>

<style lang="scss">
  .entete-mesure {
    margin-top: 1em;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
