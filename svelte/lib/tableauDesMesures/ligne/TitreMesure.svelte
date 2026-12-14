<script lang="ts">
  import { encode } from 'html-entities';
  import type {
    IdService,
    MesureGenerale,
    MesureSpecifique,
  } from '../tableauDesMesures.d';
  import { CategorieMesure, Referentiel } from '../../ui/types.d';
  import { rechercheTextuelle } from '../stores/rechercheTextuelle.store';
  import { partieResponsable } from './mapPartieResponsable';
  import { ciblage, cibleDeVisiteGuidee } from '../../visiteGuideeSPA/ciblage';
  import EncartReferentielsExternes from '../../referentielsExternesDeMesures/EncartReferentielsExternes.svelte';
  import CartouchesMesure from '../../ui/CartouchesMesure.svelte';
  import { echappePourRegExp } from '../../outils/string';
  import TagsMesure from './TagsMesure.svelte';
  import { featureFlags } from '../../ui/stores/featureFlags.store';

  interface Props {
    idService: IdService;
    idMesure: string;
    mesure: MesureSpecifique | MesureGenerale;
    referentiel: Referentiel;
    indispensable?: boolean;
    afficheReferentielsExterne?: boolean;
    estLectureSeule?: boolean;
    onclick: (e: MouseEvent) => void;
    desactiveActionTags: boolean;
  }

  let {
    idService,
    idMesure,
    mesure,
    referentiel,
    desactiveActionTags,
    indispensable = false,
    afficheReferentielsExterne = false,
    estLectureSeule = false,
    onclick,
  }: Props = $props();

  let texteSurligne = $derived.by(() => {
    const rechercheEncapsuleAvecMarqueur = mesure.description.replace(
      new RegExp(echappePourRegExp($rechercheTextuelle), 'ig'),
      (texte: string) => ($rechercheTextuelle ? `_%%${texte}%%_` : texte)
    );
    const nomCompletEncodeAvecMarqueur = encode(rechercheEncapsuleAvecMarqueur);
    return nomCompletEncodeAvecMarqueur.replace(
      new RegExp(/_%%(.*?)%%_/, 'ig'),
      (_, texte: string) => `<mark>${texte}</mark>`
    );
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  class="titre-mesure"
  {@attach cibleDeVisiteGuidee(ciblage().securiser().premiereMesure().id())}
  {onclick}
>
  {#if mesure.partieResponsable}
    <p class="partie-responsable">
      {partieResponsable[mesure.partieResponsable]}
    </p>
  {/if}
  <p class="titre">
    {@html texteSurligne}
  </p>
  <CartouchesMesure
    {referentiel}
    {indispensable}
    categorie={mesure.categorie as CategorieMesure}
    thematique={mesure.thematique}
    identifiantNumerique={mesure.identifiantNumerique}
  />
  {#if $featureFlags.avecTagsMesures}
    <TagsMesure
      {idService}
      {idMesure}
      tags={mesure.tags ?? []}
      {estLectureSeule}
      desactive={desactiveActionTags}
    />
  {/if}
  {#if afficheReferentielsExterne}
    <EncartReferentielsExternes
      donnees={(mesure as MesureGenerale).mesuresReferentielsExternes!}
    />
  {/if}
</div>

<style lang="scss">
  .titre-mesure {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    cursor: pointer;

    .partie-responsable {
      font-size: 0.75rem;
      line-height: 1.25rem;
      font-style: italic;
      color: #3a3a3a;
    }

    p {
      margin: 0;
    }

    &:hover .titre {
      color: var(--bleu-mise-en-avant);
    }
  }

  .titre {
    font-weight: 500;
    text-align: left;
    word-break: break-word;
  }

  :global(mark) {
    background: #d4f4db;
  }
</style>
