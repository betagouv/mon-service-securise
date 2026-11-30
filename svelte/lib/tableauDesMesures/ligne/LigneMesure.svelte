<script lang="ts">
  import { encode } from 'html-entities';
  import type {
    MesureGenerale,
    MesureSpecifique,
  } from '../tableauDesMesures.d';
  import {
    CategorieMesure,
    type EcheanceMesure,
    type PrioriteMesure,
    Referentiel,
    type ReferentielPriorite,
    type ReferentielStatut,
  } from '../../ui/types.d';
  import SelectionStatut from '../../ui/SelectionStatut.svelte';
  import {
    rechercheTextuelle,
    responsablesCorrespondent,
  } from '../stores/rechercheTextuelle.store';
  import { nomsDesContributeursParId } from '../stores/contributeurs.store';
  import SelectionPriorite from '../../ui/SelectionPriorite.svelte';
  import SelectionEcheance from '../../ui/SelectionEcheance.svelte';
  import {
    planDActionDisponible,
    type StatutMesure,
  } from '../../modeles/modeleMesure';
  import SelectionResponsables from '../../ui/SelectionResponsables.svelte';
  import { partieResponsable } from './mapPartieResponsable';
  import type { IdUtilisateur } from '../../mesure/mesure.d';
  import type { DonneesServicePourTiroirContributeurs } from '../../gestionContributeurs/gestionContributeurs.d';
  import { ciblage, cibleDeVisiteGuidee } from '../../visiteGuideeSPA/ciblage';
  import EncartReferentielsExternes from '../../referentielsExternesDeMesures/EncartReferentielsExternes.svelte';
  import CartouchesMesure from '../../ui/CartouchesMesure.svelte';
  import { echappePourRegExp } from '../../outils/string';

  type IdDom = string;

  interface Props {
    id: IdDom;
    referentiel: Referentiel;
    indispensable?: boolean;
    mesure: MesureSpecifique | MesureGenerale;
    nom: string;
    referentielStatuts: ReferentielStatut;
    estLectureSeule: boolean;
    affichePlanAction: boolean;
    afficheReferentielsExterne?: boolean;
    priorites: ReferentielPriorite;
    service: DonneesServicePourTiroirContributeurs | undefined;
    onModificationResponsables: (responsables: IdUtilisateur[]) => void;
    onModificationStatut: (statut: StatutMesure) => void;
    onModificationPriorite: (priorite: PrioriteMesure | undefined) => void;
    onModificationEcheance: (echeance: EcheanceMesure) => void;
    onclick: (e: MouseEvent) => void;
  }

  let {
    id,
    referentiel,
    indispensable = false,
    mesure = $bindable(),
    nom,
    referentielStatuts,
    estLectureSeule,
    affichePlanAction,
    afficheReferentielsExterne = false,
    priorites,
    service,
    onModificationResponsables,
    onModificationStatut,
    onModificationPriorite,
    onModificationEcheance,
    onclick,
  }: Props = $props();

  let texteSurligne = $derived.by(() => {
    const rechercheEncapsuleAvecMarqueur = nom.replace(
      new RegExp(echappePourRegExp($rechercheTextuelle), 'ig'),
      (texte: string) => ($rechercheTextuelle ? `_%%${texte}%%_` : texte)
    );
    const nomCompletEncodeAvecMarqueur = encode(rechercheEncapsuleAvecMarqueur);
    return nomCompletEncodeAvecMarqueur.replace(
      new RegExp(/_%%(.*?)%%_/, 'ig'),
      (_, texte: string) => `<mark>${texte}</mark>`
    );
  });

  let responsablesSurlignes = $derived(
    !!$rechercheTextuelle &&
      responsablesCorrespondent(
        mesure,
        $rechercheTextuelle,
        $nomsDesContributeursParId
      )
  );
</script>

<tr
  class="ligne-de-mesure"
  {@attach cibleDeVisiteGuidee(
    ciblage().securiser().deuxiemeLigneMesure().id()
  )}
>
  <td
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
    {#if afficheReferentielsExterne}
      <EncartReferentielsExternes
        donnees={(mesure as MesureGenerale).mesuresReferentielsExternes!}
      />
    {/if}
  </td>
  {#if affichePlanAction}
    <td>
      <SelectionPriorite
        priorite={mesure.priorite}
        {id}
        estLectureSeule={estLectureSeule ||
          !planDActionDisponible(mesure.statut)}
        {priorites}
        onPrioriteModifiee={(priorite) => onModificationPriorite(priorite)}
      />
    </td>
    <td>
      <SelectionEcheance
        echeance={mesure.echeance}
        estLectureSeule={estLectureSeule ||
          !planDActionDisponible(mesure.statut)}
        {onModificationEcheance}
      />
    </td>
    <td>
      <SelectionResponsables
        responsables={mesure.responsables}
        estLectureSeule={estLectureSeule ||
          !planDActionDisponible(mesure.statut)}
        surligne={responsablesSurlignes}
        {service}
        {onModificationResponsables}
      />
    </td>
  {/if}
  <td>
    <SelectionStatut
      statut={mesure.statut}
      {id}
      {estLectureSeule}
      {referentielStatuts}
      onStatutChange={(statut) => onModificationStatut(statut)}
      requis
      label="Statut"
    />
  </td>
</tr>

<style lang="scss">
  .ligne-de-mesure {
    position: relative;
    border: 1px solid var(--liseres-fonce);
  }

  .ligne-de-mesure:has(:global(.titre-mesure:hover)) {
    box-shadow: 0 12px 16px 0 rgba(0, 121, 208, 0.12);
  }

  .ligne-de-mesure td {
    padding: 24px 32px;
  }

  :global(.ligne-de-mesure label) {
    margin-bottom: 0 !important;
  }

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
  }

  .titre-mesure:hover .titre {
    color: var(--bleu-mise-en-avant);
  }

  .titre-mesure p {
    margin: 0;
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
