<script lang="ts">
  import SelectionDomaineSpecialite from './SelectionDomaineSpecialite.svelte';
  import { validationChamp } from '../directives/validationChamp';
  import type {
    Departement,
    EstimationNombreServices,
    FormulaireInscription,
    InformationsProfessionnelles,
    Organisation,
  } from './inscription.d';
  import Formulaire from '../ui/Formulaire.svelte';
  import SelectionDepartement from './SelectionDepartement.svelte';
  import SelectionOrganisation from './SelectionOrganisation.svelte';
  import ChampTexte from '../ui/ChampTexte.svelte';
  import SelectionNombreServices from './SelectionNombreServices.svelte';
  import ControleFormulaire from '../ui/ControleFormulaire.svelte';
  import {
    finaliseInscriptionSuiteInvitation,
    inscrisNouvelUtilisateur,
  } from './inscription.api';
  import { untrack } from 'svelte';

  const modeleTelephone = '^0\\d{9}$';
  interface Props {
    estimationNombreServices: EstimationNombreServices[];
    informationsProfessionnelles: InformationsProfessionnelles;
    departements: Departement[];
    invite: boolean;
    token: string;
  }

  let {
    estimationNombreServices,
    informationsProfessionnelles,
    departements,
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

  let formulaireEtape1: Formulaire | undefined = $state();
  let formulaireEtape2: Formulaire | undefined = $state();
  let formulaireEtape3: Formulaire | undefined = $state();
  let selectionDomaine: SelectionDomaineSpecialite | undefined = $state();

  let tousFormulaires = $derived([
    formulaireEtape1,
    formulaireEtape2,
    formulaireEtape3,
  ]);
  let formulaireCourant = $derived(tousFormulaires[etapeCourante - 1]);

  const etapePrecedente = () => {
    if (etapeCourante > 1) etapeCourante--;
  };
  const ETAPE_AVEC_DOMAINE_SPECIALITE = 2;

  const etapeCouranteEstValide = () => {
    const formulaireValide = formulaireCourant?.estValide() ?? false;
    const domaineValide =
      etapeCourante !== ETAPE_AVEC_DOMAINE_SPECIALITE ||
      (selectionDomaine?.valide() ?? false);
    return formulaireValide && domaineValide;
  };

  const etapeSuivante = () => {
    if (etapeCouranteEstValide() && etapeCourante < 3) {
      etapeCourante++;
    }
  };

  let enCoursEnvoi = $state(false);

  const valide = async () => {
    if (formulaireCourant?.estValide()) {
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
    }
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

  let departement: Departement | undefined = $state();
  let organisation: Organisation | undefined = $state();

  $effect(() => {
    if (formulaireInscription) {
      formulaireInscription.siretEntite =
        informationsProfessionnelles.organisation?.siret ||
        organisation?.siret ||
        '';
    }
  });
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
  <div class="indicateur-etapes">
    <dsfr-stepper
      title={titreEtape}
      currentStep={etapeCourante}
      stepCount={3}
      hide-details
    ></dsfr-stepper>
  </div>
  {#if etapeCourante > 1}
    <div class="info-champ-obligatoire requis">Champ obligatoire</div>
  {/if}

  {#if etapeCourante === 1}
    <Formulaire classe="formulaire-inscription" bind:this={formulaireEtape1}>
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
          {@const organisationProConnect =
            informationsProfessionnelles.organisation}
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
    <Formulaire classe="formulaire-inscription" bind:this={formulaireEtape2}>
      <div class="contenu-etape">
        {#if !informationsProfessionnelles.organisation}
          <div class="bloc bloc-avec-separateur champs-saisie">
            <h1>Votre organisation</h1>
            <ControleFormulaire
              requis={true}
              libelle="Département de votre organisation"
            >
              <SelectionDepartement bind:valeur={departement} {departements} />
            </ControleFormulaire>
            <ControleFormulaire
              requis={true}
              libelle="Nom ou SIRET de votre organisation"
            >
              <SelectionOrganisation
                bind:valeur={organisation}
                filtreDepartement={departement}
              />
            </ControleFormulaire>
          </div>
        {/if}

        <div class="bloc bloc-avec-separateur champs-saisie">
          <h1>Votre identité</h1>
          <ControleFormulaire
            libelle="Téléphone"
            requis
            sousTitre="Pour bénéficier d'un accompagnement personnalisé"
          >
            <ChampTexte
              id="telephone"
              requis
              nom="telephone"
              aideSaisie="Ex : 0123456789"
              modele={modeleTelephone}
              bind:valeur={formulaireInscription.telephone}
              messageErreur="Le numéro de téléphone doit respecter le format 0XXXXXXXXX."
            />
          </ControleFormulaire>
          <ControleFormulaire requis={true} libelle="Domaine de spécialité">
            <SelectionDomaineSpecialite
              bind:this={selectionDomaine}
              id="domaine-specialite"
              requis
              bind:valeurs={formulaireInscription.postes}
            />
          </ControleFormulaire>
        </div>
        <div class="bloc">
          <h1>Vos services numériques</h1>
          <ControleFormulaire
            requis={true}
            libelle="Combien de services publics numériques avez-vous à sécuriser ?"
            sousTitre="Exemple : Systèmes d’information, site web, application mobile, API, téléservices"
          >
            <SelectionNombreServices
              id="estimation-nombre-services"
              {estimationNombreServices}
              bind:valeur={formulaireInscription.estimationNombreServices}
            />
          </ControleFormulaire>
        </div>
      </div>
    </Formulaire>
  {/if}

  {#if etapeCourante === 3}
    <Formulaire classe="formulaire-inscription" bind:this={formulaireEtape3}>
      <div class="contenu-etape">
        <div class="bloc">
          <div class="case-a-cocher">
            <input
              id="infolettreAcceptee"
              type="checkbox"
              bind:checked={formulaireInscription.infolettreAcceptee}
              name="infolettreAcceptee"
            />
            <label for="infolettreAcceptee">
              J'accepte de recevoir la lettre d'information MonServiceSécurisé.
            </label>
          </div>
          <div class="case-a-cocher cgu">
            <input
              id="cguAcceptees"
              type="checkbox"
              bind:checked={formulaireInscription.cguAcceptees}
              name="cguAcceptees"
              required
              use:validationChamp={'Ce champ est obligatoire. Veuillez le cocher.'}
            />
            <label for="cguAcceptees" class="requis">
              J'accepte les <dsfr-link href="/cgu" neutral>
                conditions générales d'utilisation
              </dsfr-link> de MonServiceSécurisé
            </label>
          </div>
          <div class="case-a-cocher">
            <input
              id="pixelDeSuiviAccepte"
              type="checkbox"
              bind:checked={formulaireInscription.pixelDeSuiviAccepte}
              name="pixelDeSuiviAccepte"
            />
            <label for="pixelDeSuiviAccepte">
              J'accepte que l'ouverture des emails qui me sont adressés puisse
              être mesurée afin d'en améliorer la pertinence.
            </label>
          </div>
        </div>
      </div>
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
      <dsfr-button label="Valider" onclick={valide} disabled={enCoursEnvoi}>
      </dsfr-button>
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
    color: #000;
  }

  .contenu-inscription h1 {
    font-size: 1.375rem;
    font-weight: bold;
    margin: 0 0 12px;
    padding: 0;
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

  .bloc h1 {
    margin-bottom: 16px;
  }

  .bloc-avec-separateur {
    padding-bottom: 8px;
    border-bottom: solid 1px var(--liseres-fonce);
  }

  .bloc div {
    margin-bottom: 8px;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 16px;
  }

  .contenu-etape {
    display: flex;
    flex-direction: column;
    gap: 32px;
  }

  .info-champ-obligatoire {
    text-align: right;
    font-size: 0.75rem;
  }

  .requis:before {
    content: '*';
    color: #e3271c;
    margin-right: 4px;
    font-size: 1rem;
  }

  label {
    font-weight: normal;
    margin: 0;
  }

  .case-a-cocher {
    background-color: #eff6ff;
    border-radius: 6px;
    padding: 16px;
  }

  input[type='checkbox'] {
    transform: none;
  }

  .case-a-cocher.cgu {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
  }

  .cgu #cguAcceptees {
    order: -1;
  }

  .cgu label {
    order: -1;
  }
</style>
