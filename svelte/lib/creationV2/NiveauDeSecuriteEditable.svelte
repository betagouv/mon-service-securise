<script lang="ts">
  import donneesNiveauxDeSecurite from '../niveauxDeSecurite/donneesNiveauxDeSecurite.js';
  import Infobulle from '../ui/Infobulle.svelte';
  import type { IdNiveauDeSecurite } from '../ui/types';
  import { ordreDesNiveaux } from '../niveauxDeSecurite/niveauxDeSecurite.d';
  import ResumeNiveauSecurite from '../ui/ResumeNiveauSecurite.svelte';
  import { ciblage, cibleDeVisiteGuidee } from '../visiteGuideeSPA/ciblage';

  interface Props {
    niveauSelectionne: IdNiveauDeSecurite | '';
    niveauDeSecuriteMinimal: IdNiveauDeSecurite;
    infoMajNecessaire?: import('svelte').Snippet;
    onChampModifie: ({
      niveauSecurite,
    }: {
      niveauSecurite: IdNiveauDeSecurite;
    }) => Promise<void>;
  }

  let {
    niveauSelectionne = $bindable(),
    niveauDeSecuriteMinimal,
    infoMajNecessaire,
    onChampModifie,
  }: Props = $props();

  let estNiveauTropBas = $derived(
    (candidat: IdNiveauDeSecurite) =>
      ordreDesNiveaux[candidat] < ordreDesNiveaux[niveauDeSecuriteMinimal]
  );

  let estNiveauSuperieur = $derived(
    (candidat: IdNiveauDeSecurite) =>
      ordreDesNiveaux[candidat] > ordreDesNiveaux[niveauDeSecuriteMinimal]
  );

  const selectionneNiveau = async (niveau: IdNiveauDeSecurite) => {
    niveauSelectionne = niveau;
    onChampModifie({ niveauSecurite: niveauSelectionne });
  };

  let niveauxOuverts: Partial<Record<IdNiveauDeSecurite, boolean>> = $state({});

  const basculeDetail = (niveau: IdNiveauDeSecurite) => {
    niveauxOuverts[niveau] = !niveauxOuverts[niveau];
  };

  const basculeDetailDepuisEntete = (
    evenement: MouseEvent,
    niveau: IdNiveauDeSecurite
  ) => {
    const clicSurUnControle = (evenement.target as Element).closest(
      '.bouton-selection, .bascule-detail'
    );
    if (!clicSurUnControle) basculeDetail(niveau);
  };
</script>

<div>
  <p class="explication-etape">
    Sur la base des informations renseignées, l'ANSSI a évalué à titre indicatif
    les besoins de sécurité de votre service et la démarche adaptée.
  </p>
  <p class="explication-cta">
    Sélectionnez les besoins identifiés ou des besoins plus élevés pour
    découvrir la liste des mesures pour sécuriser votre service. Si vous
    souhaitez en savoir plus retrouvez <lab-anssi-lien
      href="https://monservicesecurise-ressources.cellar-c2.services.clever-cloud.com/LAB_Homologation_Simplifiee.pdf"
      cible="_blank"
      titre="l’homologation simplifiée"
    ></lab-anssi-lien>
  </p>

  {@render infoMajNecessaire?.()}

  <div id="niveaux-securite">
    {#each donneesNiveauxDeSecurite as niveauSecurite, index (index)}
      {const estOuvert = $derived(!!niveauxOuverts[niveauSecurite.id])}
      <div
        id={niveauSecurite.id}
        {@attach cibleDeVisiteGuidee(
          ciblage().decrireV2().besoinsSecurite(niveauSecurite.id).id()
        )}
        class={[
          'conteneur-niveau-securite',
          { selectionne: niveauSelectionne === niveauSecurite.id },
        ]}
      >
        <!-- Le clic sur l'en-tête est un raccourci souris : au clavier, le détail s'ouvre avec le bouton bascule. -->
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div
          class="entete-niveau-securite"
          onclick={(evenement) =>
            basculeDetailDepuisEntete(evenement, niveauSecurite.id)}
        >
          <h3>{niveauSecurite.nom}</h3>
          {#if niveauSecurite.id === niveauDeSecuriteMinimal}
            <dsfr-tag
              label="Besoins identifiés par l'ANSSI"
              size="md"
              hasIcon
              icon="star-s-fill"
            ></dsfr-tag>
          {/if}
          <p>{niveauSecurite.resume}</p>
          <span class="bouton-selection">
            {#if estNiveauTropBas(niveauSecurite.id)}
              <Infobulle
                contenu="Il est impossible de sélectionner des besoins de sécurité moins élevés que ceux identifiés par l'ANSSI."
              />
            {/if}
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <lab-anssi-bouton
              titre={niveauSelectionne === niveauSecurite.id
                ? 'Sélectionné'
                : 'Sélectionner'}
              variante={niveauSelectionne === niveauSecurite.id
                ? 'primaire'
                : 'secondaire'}
              taille="sm"
              actif={!estNiveauTropBas(niveauSecurite.id)}
              icone={niveauSelectionne === niveauSecurite.id
                ? 'check-line'
                : ''}
              positionIcone={niveauSelectionne === niveauSecurite.id
                ? 'gauche'
                : 'sans'}
              onclick={async () => await selectionneNiveau(niveauSecurite.id)}
            ></lab-anssi-bouton>
          </span>
          <button
            type="button"
            class={['bascule-detail', { ouvert: estOuvert }]}
            aria-expanded={estOuvert}
            aria-controls="detail-{niveauSecurite.id}"
            aria-label="Détail des besoins {niveauSecurite.nom}"
            onclick={() => basculeDetail(niveauSecurite.id)}
          ></button>
        </div>
        <div id="detail-{niveauSecurite.id}" hidden={!estOuvert}>
          <hr />
          <ResumeNiveauSecurite
            niveau={niveauSecurite.id}
            afficheAvertissementAttaqueEtatique
            afficheToastNiveauSuperieurSelectionne={estNiveauSuperieur(
              niveauSecurite.id
            )}
          />
        </div>
      </div>
    {/each}
  </div>
</div>

<style lang="scss">
  .conteneur-niveau-securite {
    padding: 24px;
    border-radius: 8px;
    border: 1px solid #ddd;

    &.selectionne {
      border-color: var(--bleu-mise-en-avant);
    }
  }

  .entete-niveau-securite {
    display: grid;
    gap: 10px 8px;
    grid-template-columns: auto 1fr auto auto;
    grid-template-areas:
      'titre badge bouton switch'
      'resume resume bouton switch';
    cursor: pointer;
  }

  .bascule-detail {
    grid-area: switch;
    padding: 0;
    border: none;
    cursor: pointer;
    width: 24px;
    height: 24px;
    margin-left: 4px;
    background: url('/statique/assets/images/icone_fleche_bas.svg') no-repeat
      center;
    background-size: 16px;
    filter: brightness(0) saturate(100%) invert(31%) sepia(32%) saturate(4173%)
      hue-rotate(186deg) brightness(99%) contrast(101%) opacity(1);

    justify-self: end;
    align-self: center;
    transition: transform 0.2s ease-out;
  }

  .bascule-detail.ouvert {
    transform: rotate(180deg);
  }

  dsfr-tag {
    grid-area: badge;
    align-self: baseline;
  }

  .bouton-selection {
    grid-area: bouton;
    justify-self: end;
    align-self: center;
    display: flex;
    gap: 8px;
  }

  h3 {
    grid-area: titre;
    padding: 0;
    align-self: baseline;
    font-weight: 700;
    font-size: 1.375rem;
    line-height: 1.75rem;
    margin: 0 8px 0 0;
  }

  p {
    grid-area: resume;
    font-weight: 400;
    font-size: 1rem;
    line-height: 1.5rem;
    margin: 0;
    padding: 0;
  }

  .explication-etape {
    font-size: 1.25rem;
    font-weight: 700;
    line-height: 1.75rem;
  }

  .explication-etape,
  .explication-cta {
    max-width: 800px;
    margin-bottom: 24px;
  }

  hr {
    color: #ddd;
    background: #ddd;
    border-color: transparent;
    border-bottom: none;
    padding: 0;
    margin: 32px 0;
  }

  .conteneur-niveau-securite:not(:last-of-type) {
    margin-bottom: 16px;
  }
</style>
