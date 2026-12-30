<script lang="ts">
  import SelectionDomaineSpecialite from '../ui/SelectionDomaineSpecialite.svelte';
  import SelectionNombreServices from '../ui/SelectionNombreServices.svelte';
  import ChampOrganisation from '../ui/ChampOrganisation.svelte';
  import type {
    EstimationNombreServices,
    FormulaireInscription,
    InformationsProfessionnelles,
  } from './inscription.d';
  import Formulaire from '../ui/Formulaire.svelte';
  import {
    champsEnErreurEtape2,
    champsEnErreurEtape3,
    messageRecapitulatifErreurs,
    modeleTelephone,
    type ChampEtape2,
    type ChampEtape3,
  } from './etapesInscription';
  import {
    finaliseInscriptionSuiteInvitation,
    inscrisNouvelUtilisateur,
  } from './inscription.api';
  import { tick, untrack } from 'svelte';

  interface Props {
    estimationNombreServices: EstimationNombreServices[];
    informationsProfessionnelles: InformationsProfessionnelles;
    invite: boolean;
    token: string;
  }

  let {
    estimationNombreServices,
    informationsProfessionnelles,
    invite,
    token,
  }: Props = $props();

  let etapeCourante = $state(1);

  let titreEtape = $derived(
    [
      'Vos informations professionnelles',
      'Vos informations complémentaires',
      'Vos consentements',
    ][etapeCourante - 1]
  );

  let selectionDomaine: SelectionDomaineSpecialite | undefined = $state();
  let champOrganisation: ChampOrganisation | undefined = $state();
  let validationDemandeeEtape2 = $state(false);
  let validationDemandeeEtape3 = $state(false);

  const etapePrecedente = () => {
    if (etapeCourante > 1) etapeCourante--;
  };

  let messageErreurs = $state('');

  const annonceErreurs = async (
    champsEnErreur: (ChampEtape2 | ChampEtape3)[]
  ) => {
    messageErreurs = '';
    await tick();
    messageErreurs = messageRecapitulatifErreurs(champsEnErreur);
  };

  const signaleErreurs = (champsEnErreur: (ChampEtape2 | ChampEtape3)[]) => {
    annonceErreurs(champsEnErreur);
    defileVersPremierChampEnErreur(champsEnErreur);
  };

  const defileVersPremierChampEnErreur = (champsEnErreur: string[]) => {
    const premierChampEnErreur = [
      ...document.querySelectorAll<HTMLElement>('[data-champ]'),
    ].find((element) => champsEnErreur.includes(element.dataset.champ ?? ''));
    premierChampEnErreur?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const etape2EstValide = () => {
    validationDemandeeEtape2 = true;
    champOrganisation?.valide();
    const domaineValide = selectionDomaine?.valide() ?? false;
    const champsEnErreur = champsEnErreurEtape2(formulaireInscription);
    if (!domaineValide && !champsEnErreur.includes('domaineSpecialite'))
      champsEnErreur.push('domaineSpecialite');
    if (champsEnErreur.length > 0) signaleErreurs(champsEnErreur);
    return champsEnErreur.length === 0;
  };

  const etapeSuivante = () => {
    if (etapeCourante === 2 && !etape2EstValide()) return;
    messageErreurs = '';
    if (etapeCourante < 3) etapeCourante++;
  };

  let enCoursEnvoi = $state(false);

  const valide = async () => {
    if (enCoursEnvoi) return;
    validationDemandeeEtape3 = true;
    const champsEnErreur = champsEnErreurEtape3(formulaireInscription);
    if (champsEnErreur.length > 0) {
      signaleErreurs(champsEnErreur);
      return;
    }
    messageErreurs = '';
    try {
      enCoursEnvoi = true;
      if (invite) {
        await finaliseInscriptionSuiteInvitation(formulaireInscription);
      } else {
        await inscrisNouvelUtilisateur(formulaireInscription);
      }
    } finally {
      enCoursEnvoi = false;
    }
    window.location.href = '/oidc/connexion';
  };

  let formulaireInscription: FormulaireInscription = $state({
    prenom: untrack(() => informationsProfessionnelles).prenom,
    nom: untrack(() => informationsProfessionnelles).nom,
    siretEntite: untrack(() => informationsProfessionnelles).organisation
      ?.siret,
    telephone: untrack(() => informationsProfessionnelles).telephone,
    postes: untrack(() => informationsProfessionnelles).domainesSpecialite,
    estimationNombreServices: null,
    agentConnect: true,
    cguAcceptees: false,
    infolettreAcceptee: false,
    transactionnelAccepte: true,
    pixelDeSuiviAccepte: false,
    token: untrack(() => token),
  });

  let erreursEtape2 = $derived(
    validationDemandeeEtape2 ? champsEnErreurEtape2(formulaireInscription) : []
  );
  let erreursEtape3 = $derived(
    validationDemandeeEtape3 ? champsEnErreurEtape3(formulaireInscription) : []
  );
</script>

<lab-anssi-bandeau-page
  data-themeable="true"
  type="simple"
  titre="Créez votre compte MonServiceSécurisé"
  description="MonServiceSécurisé est accessible aux professionnels travaillant au sein d'une organisation publique ou privée dans la sécurisation de services publics numériques."
  avecFilAriane
  liensFilAriane={[
    { id: 'fil-ariane-accueil', label: 'Accueil', href: '/' },
    { id: 'fil-ariane-creation-compte', label: 'Création de compte' },
  ]}
></lab-anssi-bandeau-page>

{#snippet information(libelle: string, valeur: string | undefined)}
  <div class="information">
    <span>{libelle}</span>
    <span class="valeur">{valeur}</span>
  </div>
{/snippet}

<div class="contenu-inscription">
  <p role="alert" class="lecteur-ecran-uniquement">{messageErreurs}</p>
  <div class="indicateur-etapes">
    <dsfr-stepper
      title={titreEtape}
      currentStep={etapeCourante}
      stepCount={3}
      hide-details
    ></dsfr-stepper>
  </div>
  {#if etapeCourante === 2}
    <p class="mention-champs-obligatoires">
      Tous les champs sont obligatoires sauf mention contraire.
    </p>
  {/if}

  {#if etapeCourante === 1}
    <Formulaire classe="formulaire-inscription">
      <div class="contenu-etape">
        <div class="recapitulatif">
          <h3>Votre identité</h3>
          {@render information('Nom :', informationsProfessionnelles.nom)}
          {@render information('Prénom :', informationsProfessionnelles.prenom)}
          {@render information(
            'Mail professionnel :',
            informationsProfessionnelles.email
          )}
        </div>
        {#if informationsProfessionnelles.organisation}
          {const organisationProConnect = $derived(
            informationsProfessionnelles.organisation
          )}
          <div class="recapitulatif">
            <h3>Votre organisation</h3>
            {@render information(
              'Dénomination légale :',
              organisationProConnect.nom
            )}
            {@render information('SIRET :', organisationProConnect.siret)}
            {@render information(
              'Département de votre organisation :',
              organisationProConnect.departement
            )}
          </div>
        {/if}
      </div>
    </Formulaire>
  {/if}

  {#if etapeCourante === 2}
    <Formulaire classe="formulaire-inscription">
      <div class="contenu-etape">
        {#if !informationsProfessionnelles.organisation}
          <div class="section">
            <h3>Votre organisation</h3>
            <div data-champ="organisation">
              <ChampOrganisation
                bind:this={champOrganisation}
                afficheLabel
                label="Nom ou SIRET de votre organisation"
                bind:siret={formulaireInscription.siretEntite}
              />
            </div>
          </div>
        {/if}

        <div class="section">
          <h3>Votre identité</h3>
          <dsfr-input
            data-champ="telephone"
            id="champ-telephone"
            label="Téléphone"
            hint="Pour bénéficier d’un accompagnement personnalisé"
            placeholder="Ex : 0XXXXXXXXX"
            type="tel"
            autocomplete="tel"
            pattern={modeleTelephone}
            required
            status={erreursEtape2.includes('telephone') ? 'error' : 'default'}
            error-message="Le numéro de téléphone doit respecter le format 0XXXXXXXXX. Exemple : 0123456789."
            value={formulaireInscription.telephone}
            onvaluechanged={(e: CustomEvent<string>) =>
              (formulaireInscription.telephone = e.detail)}
          ></dsfr-input>
          <div data-champ="domaineSpecialite">
            <SelectionDomaineSpecialite
              bind:this={selectionDomaine}
              bind:valeurs={formulaireInscription.postes}
            />
          </div>
        </div>

        <div class="section">
          <h3>Vos services numériques</h3>
          <div data-champ="nombreServices">
            <SelectionNombreServices
              {estimationNombreServices}
              bind:valeur={formulaireInscription.estimationNombreServices}
              enErreur={erreursEtape2.includes('nombreServices')}
            />
          </div>
        </div>
      </div>
    </Formulaire>
  {/if}

  {#if etapeCourante === 3}
    <Formulaire classe="formulaire-inscription">
      <fieldset class="consentements">
        <legend>Consentements pour MonServiceSécurisé</legend>
        <dsfr-checkbox
          id="infolettreAcceptee"
          name="infolettreAcceptee"
          label="J'accepte de recevoir la lettre d'information MonServiceSécurisé."
          hint="Optionnel"
          checked={formulaireInscription.infolettreAcceptee}
          onvaluechanged={(e: CustomEvent<boolean>) =>
            (formulaireInscription.infolettreAcceptee = e.detail)}
        ></dsfr-checkbox>
        <dsfr-checkbox
          data-champ="cgu"
          id="cguAcceptees"
          name="cguAcceptees"
          required
          status={erreursEtape3.includes('cgu') ? 'error' : 'default'}
          error-message="Veuillez accepter les conditions générales d'utilisation pour créer votre compte."
          checked={formulaireInscription.cguAcceptees}
          onvaluechanged={(e: CustomEvent<boolean>) =>
            (formulaireInscription.cguAcceptees = e.detail)}
        >
          <span>
            J'accepte les
            <a
              href="/cgu"
              target="_blank"
              rel="noopener"
              title="Conditions générales d'utilisation - nouvelle fenêtre"
            >
              conditions générales d'utilisation
            </a>
            de MonServiceSécurisé.
          </span>
        </dsfr-checkbox>
        <dsfr-checkbox
          id="pixelDeSuiviAccepte"
          name="pixelDeSuiviAccepte"
          label="J'accepte que l'ouverture des e-mails qui me sont adressés puisse être mesurée afin d'en améliorer la pertinence."
          hint="Optionnel"
          checked={formulaireInscription.pixelDeSuiviAccepte}
          onvaluechanged={(e: CustomEvent<boolean>) =>
            (formulaireInscription.pixelDeSuiviAccepte = e.detail)}
        ></dsfr-checkbox>
      </fieldset>
    </Formulaire>
  {/if}

  <div class="actions">
    {#if etapeCourante > 1}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <dsfr-button kind="secondary" label="Précédent" onclick={etapePrecedente}>
      </dsfr-button>
    {/if}
    {#if etapeCourante === 3}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <dsfr-button label="Valider" onclick={valide}></dsfr-button>
    {:else}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <dsfr-button label="Suivant" onclick={etapeSuivante}></dsfr-button>
    {/if}
  </div>
</div>

<style lang="scss">
  lab-anssi-bandeau-page {
    --background-color: var(--background-flat-blue-france-lab);
    text-align: left;
  }

  .indicateur-etapes {
    border-bottom: 1px solid var(--border-default-grey);
  }

  .contenu-inscription {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 32px;
    margin: 56px auto;
    width: 792px;
    background-color: white;
    text-align: left;
    padding: 56px 102px;
    border-radius: 7px;
    box-shadow: var(--overlap-shadow);
    color: #000;
  }

  .recapitulatif {
    display: flex;
    flex-direction: column;
    gap: 8px;

    h3 {
      margin: 0 0 8px;
      font-size: 1.375rem;
      line-height: 1.75rem;
      font-weight: bold;
    }
  }

  .information {
    display: flex;
    gap: 8px;
    font-size: 1rem;
    line-height: 1.5rem;

    .valeur {
      font-weight: bold;
    }
  }

  .section {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding-bottom: 32px;
    border-bottom: 1px solid var(--border-default-grey);

    &:last-child {
      padding-bottom: 0;
      border-bottom: none;
    }

    h3 {
      margin: 0 0 -8px;
      font-size: 1.375rem;
      line-height: 1.75rem;
      font-weight: bold;
      color: var(--text-title-grey);
    }
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 16px;
  }

  .lecteur-ecran-uniquement {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .mention-champs-obligatoires {
    margin: 0;
    font-size: 0.75rem;
    line-height: 1.25rem;
    color: var(--text-mention-grey);
  }

  .contenu-etape {
    display: flex;
    flex-direction: column;
    gap: 32px;
  }

  .consentements {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin: 0;
    padding: 0;
    border: none;

    legend {
      margin-bottom: 16px;
      padding: 0;
      font-size: 1rem;
      line-height: 1.5rem;
      color: var(--text-label-grey);
    }

    a {
      color: var(--text-action-high-blue-france);
      text-decoration: underline;
    }
  }
</style>
