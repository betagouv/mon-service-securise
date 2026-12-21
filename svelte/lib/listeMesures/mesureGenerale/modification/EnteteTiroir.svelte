<script lang="ts">
  import CartouchesMesure from '../../../ui/CartouchesMesure.svelte';
  import { CategorieMesure, Referentiel } from '../../../ui/types.d';
  import TagsDuModele from '../../tags/TagsDuModele.svelte';

  interface Props {
    idModele: string;
    referentiel: Referentiel;
    indispensable?: boolean;
    categorie?: CategorieMesure;
    thematique?: string;
    identifiantNumerique: string;
    onAjouteDesTags?: () => void;
  }

  let {
    idModele,
    referentiel,
    indispensable,
    categorie,
    thematique,
    identifiantNumerique,
    onAjouteDesTags,
  }: Props = $props();
</script>

<div class="entete-mesure">
  <CartouchesMesure
    {referentiel}
    {indispensable}
    {identifiantNumerique}
    {categorie}
    {thematique}
    sansCartoucheIndispensable
  />
  <TagsDuModele {idModele} {onAjouteDesTags} />
</div>

<style lang="scss">
  .entete-mesure {
    margin-top: 1em;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
