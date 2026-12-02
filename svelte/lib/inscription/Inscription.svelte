<script lang="ts">
  import Bouton from '../ui/Bouton.svelte';
  import Etapier from '../ui/Etapier.svelte';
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

<div class="entete-inscription">
  <div class="contenu">
    <h1>Créez votre compte MonServiceSécurisé</h1>
    <h2>
      MonServiceSécurisé est accessible aux professionnels travaillant au sein
      d'une
      <b>organisation publique ou privée</b> dans la sécurisation de services publics
      numériques.
    </h2>
  </div>
</div>

<div class="contenu-inscription">
  <div class="titre-contenu">
    <div class="etape">Étape {etapeCourante} sur 3</div>
    <h1>{titreEtape}</h1>
    <Etapier {etapeCourante} nombreEtapes={3} />
  </div>
  <div class="info-champ-obligatoire requis">Champ obligatoire</div>

  {#if etapeCourante === 1}
    <Formulaire classe="formulaire-inscription" bind:this={formulaireEtape1}>
      <div class="contenu-etape">
        <div class="bloc">
          <h1>Votre identité</h1>
          <div>
            <span class="info-label">Nom :</span>
            <span class="info-valeur">{informationsProfessionnelles.nom}</span>
          </div>
          <div>
            <span class="info-label">Prénom :</span>
            <span class="info-valeur">
              {informationsProfessionnelles.prenom}
            </span>
          </div>
          <div>
            <span class="info-label">Mail professionnel :</span>
            <span class="info-valeur">
              {informationsProfessionnelles.email}
            </span>
          </div>
        </div>
        {#if informationsProfessionnelles.organisation}
          <div class="bloc">
            <h1>Votre organisation</h1>
            <div>
              <span class="info-label">Dénomination légale :</span>
              <span class="info-valeur">
                {informationsProfessionnelles.organisation.nom}
              </span>
            </div>
            <div>
              <span class="info-label">SIRET :</span>
              <span class="info-valeur">
                {informationsProfessionnelles.organisation.siret}
              </span>
            </div>
            <div>
              <span class="info-label">
                Département de votre organisation :
              </span>
              <span class="info-valeur">
                {informationsProfessionnelles.organisation.departement}
              </span>
            </div>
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
              J'accepte les <a href="/cgu">
                conditions générales d'utilisation
              </a> de MonServiceSécurisé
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
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      kind="secondary"
      label="Précédent"
      onclick={etapePrecedente}
      disabled={etapeCourante <= 1}
    >
    </dsfr-button>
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

<style>
  .entete-inscription h1 {
    margin: 0;
    padding: 0;
    font-size: 2.5rem;
    font-weight: bold;
    text-align: left;
  }

  .entete-inscription h2 {
    font-size: 1.375rem;
    font-weight: normal;
    line-height: 1.875rem;
    text-align: left;
  }

  .entete-inscription {
    background-color: var(--bleu-mise-en-avant);
    color: white;
    display: flex;
    flex-direction: column;
    width: 100%;
  }

  .entete-inscription .contenu {
    width: 792px;
    margin: 0 auto;
    padding-top: 48px;
    padding-bottom: 56px;
  }

  .titre-contenu {
    padding-bottom: 32px;
    border-bottom: solid 1px var(--liseres-fonce);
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
    color: #000;
  }

  .contenu-inscription h1 {
    font-size: 1.375rem;
    font-weight: bold;
    margin: 0 0 12px;
    padding: 0;
  }

  .info-valeur {
    font-weight: bold;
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

  .etape {
    color: var(--texte-clair);
    font-size: 0.875rem;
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
