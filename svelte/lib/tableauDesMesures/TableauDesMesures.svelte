<script lang="ts">
  import {
    EtatEnregistrement,
    type IdCategorie,
    type IdMesureGenerale,
    type IdService,
    type MesureGenerale,
    type MesureSpecifique,
  } from './tableauDesMesures.d';
  import TitreMesure from './ligne/TitreMesure.svelte';
  import {
    ligneMesureGenerale,
    ligneMesureSpecifique,
  } from './ligne/lignesMesures';
  import SelectionPriorite from '../ui/SelectionPriorite.svelte';
  import SelectionEcheance from '../ui/SelectionEcheance.svelte';
  import SelectionResponsables from '../ui/SelectionResponsables.svelte';
  import SelectionStatut from '../ui/SelectionStatut.svelte';
  import { planDActionDisponible } from '../modeles/modeleMesure';
  import { ciblage, cibleDeVisiteGuidee } from '../visiteGuideeSPA/ciblage';
  import {
    enregistreMesureGenerale,
    metsAJourMesureSpecifique as metsAJourMesureSpecifiqueAPI,
    recupereAutorisations,
    recupereMesures,
    recupereService,
  } from './tableauDesMesures.api';
  import { onMount } from 'svelte';
  import type { ReferentielPriorite, ReferentielStatut } from '../ui/types.d';
  import { nombreResultats } from './stores/nombreDeResultats.store';
  import BarreFiltres from './BarreFiltres.svelte';
  import {
    autorisationsVisiteGuidee,
    contributeursVisiteGuidee,
    mesuresVisiteGuidee,
  } from './modeVisiteGuidee/donneesVisiteGuidee';
  import TitreOngletDSFR from '../ui/TitreOngletDSFR.svelte';
  import { ongletsAffiches, libellesOnglets } from './onglets';
  import { toasterStore } from '../ui/stores/toaster.store';
  import { afficheToasterSuccesSiParametre } from './toastersDeRetour';
  import {
    rechercheTextuelle,
    responsablesCorrespondent,
  } from './stores/rechercheTextuelle.store';
  import { resultatsDeRecherche } from './stores/resultatsDeRecherche.store';
  import { mesures } from './stores/mesures.store';
  import { rechercheParAvancement } from './stores/rechercheParAvancement.store';
  import { mesureDemandeeDansUrl } from './mesureDemandeeDansUrl';
  import AucunResultat from './aucunResultat/AucunResultat.svelte';
  import { volumetrieMesures } from './stores/volumetrieMesures.store';
  import BandeauActions from './BandeauActions.svelte';
  import TiroirTagsMesures from './tags/TiroirTagsMesures.svelte';
  import type { MesureAEditer } from './tableauDesMesures.d';
  import type { MesureEditee } from '../mesure/mesure.d';
  import Mesure from '../mesure/Mesure.svelte';
  import { store as mesureStore } from '../mesure/mesure.store';
  import { tiroirStore } from '../ui/stores/tiroir.store';
  import {
    contributeurs,
    nomsDesContributeursParId,
  } from './stores/contributeurs.store';
  import { storeAutorisations } from '../gestionContributeurs/stores/autorisations.store';
  import type { DonneesServicePourTiroirContributeurs } from '../gestionContributeurs/gestionContributeurs.d';
  import { donneesServiceVisiteGuidee } from '../gestionContributeurs/modeVisiteGuidee/donneesVisiteGuidee';
  import { rechercheParCategorie } from './stores/rechercheParCategorie.store';
  import { rechercheParReferentiel } from './stores/rechercheParReferentiel.store';
  import { rechercheParPriorite } from './stores/rechercheParPriorite.store';
  import { rechercheEcheanceDepassee } from './stores/rechercheParEcheance.store';
  import { rechercheMesMesures } from './stores/rechercheMesMesures.store';
  import { enleveParametreDeUrl } from '../outils/url';
  import type { VersionService } from '../../../src/modeles/versionService';
  import { rechercheParThematique } from './stores/rechercheParThematique.store';
  import { rechercheParPartieResponsable } from './stores/rechercheParPartieResponsable.store';
  import { rechercheParTags } from './stores/rechercheParTags.store';
  import { storeVraisemblanceRisqueV2 } from '../ui/stores/vraisemblanceRisqueV2.store';
  import ModaleExplicationRisquesV2 from '../risquesV2/modale/ModaleExplicationRisquesV2.svelte';
  import NavigationSecuriser from '../pagesService/kit/NavigationSecuriser.svelte';
  import type { EtapeService } from '../menuNavigationService/menuNavigationService.d';
  import { centreLesCasesACocherDuTableau } from '../ui/directives/centreLesCasesACocherDuTableau';
  import { featureFlags } from '../ui/stores/featureFlags.store';

  const { Jamais, EnCours, Fait } = EtatEnregistrement;

  interface Props {
    idService: IdService;
    categories: Record<IdCategorie, string>;
    statuts: ReferentielStatut;
    priorites: ReferentielPriorite;
    retoursUtilisateur: Record<string, string>;
    nonce: string;
    estLectureSeule: boolean;
    modeVisiteGuidee: boolean;
    versionService: VersionService;
    afficheExplicationRisquesV2: boolean;
    visible: Record<EtapeService, boolean>;
  }

  let {
    idService,
    categories,
    statuts,
    priorites,
    retoursUtilisateur,
    nonce,
    estLectureSeule,
    modeVisiteGuidee,
    versionService,
    afficheExplicationRisquesV2,
    visible,
  }: Props = $props();

  let modaleExplicationRisquesV2: ModaleExplicationRisquesV2 | undefined =
    $state();

  let service: DonneesServicePourTiroirContributeurs | undefined = $state.raw();

  const ouvreLaMesureDemandeeDansUrl = () => {
    const parametres = new URLSearchParams(window.location.search);
    const demande = mesureDemandeeDansUrl(parametres, $mesures);

    if (demande) {
      $rechercheParAvancement = demande.avancement;
      ouvreTiroirMesure(demande.mesureAEditer, demande.onglet);
      enleveParametreDeUrl(demande.parametreAEnlever);
    }
    if (parametres.has('onglet')) enleveParametreDeUrl('onglet');
  };

  const appliqueLeFiltreDemandeDansUrl = () => {
    const parametres = new URLSearchParams(window.location.search);
    if (parametres.get('echeance') !== 'depassee') return;

    $rechercheEcheanceDepassee = true;
    $rechercheParAvancement = 'enAction';
    enleveParametreDeUrl('echeance');
  };

  const rafraichisMesures = async () => {
    mesures.reinitialise(
      modeVisiteGuidee ? mesuresVisiteGuidee : await recupereMesures(idService)
    );
    if (!modeVisiteGuidee && versionService === 'v2')
      await storeVraisemblanceRisqueV2.rafraichis(idService);
  };

  const afficheTiroirMesure = (onglet?: string) => {
    tiroirStore.afficheContenu(Mesure, {
      service,
      categories,
      statuts,
      priorites,
      retoursUtilisateur,
      estLectureSeule,
      modeVisiteGuidee,
      nonce,
      versionService,
      onglet,
      onRetourALaMesure: () => afficheTiroirMesure(),
    });
  };

  const ouvreTiroirMesure = (
    mesureAEditer?: MesureAEditer,
    onglet?: string
  ) => {
    mesureStore.reinitialise(mesureAEditer as MesureEditee | undefined);
    afficheTiroirMesure(onglet);
  };

  const rafraichisService = async () => {
    service = modeVisiteGuidee
      ? donneesServiceVisiteGuidee
      : await recupereService(idService);

    contributeurs.reinitialise(
      modeVisiteGuidee ? contributeursVisiteGuidee : service.contributeurs
    );
  };

  const rafraichisAutorisations = async () => {
    storeAutorisations.charge(
      modeVisiteGuidee
        ? autorisationsVisiteGuidee
        : await recupereAutorisations(idService)
    );
  };

  onMount(async () => {
    afficheToasterSuccesSiParametre(
      'succesChangementReferentiel',
      'Le référentiel a été mis à jour avec succès',
      'Vous pouvez maintenant mettre à jour les mesures.'
    );
    afficheToasterSuccesSiParametre(
      'succesCreationService',
      'Service créé avec succès',
      'Vous pouvez maintenant mettre à jour les mesures.'
    );

    await Promise.all([
      rafraichisMesures(),
      rafraichisService(),
      rafraichisAutorisations(),
    ]);

    if (!$nombreResultats.nombreParAvancement.statutADefinir)
      $rechercheParAvancement = 'enAction';

    appliqueLeFiltreDemandeDansUrl();
    ouvreLaMesureDemandeeDansUrl();
  });

  let afficheLaModaleExplicationRisquesV2 = $derived.by(() => {
    const requete = new URLSearchParams(window.location.search);
    const vientDeCreerLeService = requete.get('succesCreationService');
    const vientDeMigrerLeService = requete.get('succesChangementReferentiel');

    return (
      !modeVisiteGuidee &&
      afficheExplicationRisquesV2 &&
      versionService === 'v2' &&
      (vientDeCreerLeService || vientDeMigrerLeService)
    );
  });
  $effect(() => {
    if (afficheLaModaleExplicationRisquesV2) {
      modaleExplicationRisquesV2?.affiche();
    }
  });

  let etatEnregistrement: EtatEnregistrement = $state(Jamais);

  const metsAJourMesureSpecifique = async (
    indexReel: number,
    affichetoast: boolean = false
  ) => {
    etatEnregistrement = EnCours;
    await metsAJourMesureSpecifiqueAPI(
      idService,
      $mesures.mesuresSpecifiques[indexReel]
    );
    etatEnregistrement = Fait;
    document.body.dispatchEvent(new CustomEvent('mesure-modifiee'));
    if (affichetoast) {
      toasterStore.afficheToastChangementStatutMesure(
        $mesures.mesuresSpecifiques[indexReel],
        statuts
      );
    }
  };

  const metsAJourMesureGenerale = async (
    idMesure: IdMesureGenerale,
    affichetoast: boolean = false
  ) => {
    etatEnregistrement = EnCours;
    await enregistreMesureGenerale(
      idService,
      idMesure,
      $mesures.mesuresGenerales[idMesure]
    );
    etatEnregistrement = Fait;
    document.body.dispatchEvent(new CustomEvent('mesure-modifiee'));

    if (affichetoast) {
      toasterStore.afficheToastChangementStatutMesure(
        $mesures.mesuresGenerales[idMesure],
        statuts
      );
    }
    if (
      $volumetrieMesures.totalSansStatut === 0 &&
      $rechercheParAvancement === 'statutADefinir'
    ) {
      $rechercheParAvancement = 'enAction';
    }
  };

  let affichePlanAction = $derived(
    $rechercheParAvancement !== 'statutADefinir'
  );

  $effect(() => {
    if (modeVisiteGuidee) {
      $rechercheParAvancement = 'enAction';
    }
  });

  const supprimeFiltres = () => {
    $rechercheParCategorie = [];
    $rechercheParThematique = [];
    $rechercheParReferentiel = [];
    $rechercheParPriorite = [];
    $rechercheEcheanceDepassee = false;
    $rechercheMesMesures = false;
    $rechercheParPartieResponsable = [];
    $rechercheParTags = [];
  };

  let afficheReferentielsExterne: boolean = $state(false);

  const parIdentifiantNumerique = (
    [, mesure1]: [string, MesureGenerale],
    [, mesure2]: [string, MesureGenerale]
  ) =>
    parseInt(mesure1.identifiantNumerique) -
    parseInt(mesure2.identifiantNumerique);

  const lignes = $derived([
    ...Object.entries($resultatsDeRecherche.mesuresGenerales)
      .sort(parIdentifiantNumerique)
      .map(([id, mesure]) =>
        ligneMesureGenerale(id, mesure, metsAJourMesureGenerale)
      ),
    ...$resultatsDeRecherche.mesuresSpecifiques.map((mesure) =>
      ligneMesureSpecifique(
        mesure,
        $mesures.mesuresSpecifiques,
        metsAJourMesureSpecifique
      )
    ),
  ]);

  let clesSelectionnees: string[] = $state([]);

  const estSelectionnable = $derived(
    !estLectureSeule && $featureFlags.avecTagsMesures
  );

  const ouvreTiroirTagsDeLaSelection = () => {
    tiroirStore.afficheContenu(TiroirTagsMesures, {
      idService,
      mesuresTaguees: clesSelectionnees.map((cle) => {
        const ligne = lignes.find((ligne) => ligne.cle === cle);
        return {
          idMesure: ligne!.idMesure,
          tags: ligne!.mesure.tags ?? [],
        };
      }),
    });
  };

  const colonnes = $derived([
    { key: 'titre', label: 'Mesure' },
    ...(affichePlanAction
      ? [
          { key: 'priorite', label: 'Priorité' },
          { key: 'echeance', label: 'Échéance' },
          { key: 'responsables', label: 'Responsables' },
        ]
      : []),
    { key: 'statut', label: 'Statut' },
  ]);

  const avancements = $derived(
    ongletsAffiches($volumetrieMesures.totalSansStatut)
  );
  const onglets = $derived(
    avancements.map((avancement) => ({
      id: avancement,
      label: libellesOnglets[avancement],
    }))
  );
  const indexOngletActif = $derived(
    Math.max(0, avancements.indexOf($rechercheParAvancement))
  );

  const estBloque = $derived.by(
    () => estLectureSeule || etatEnregistrement === EnCours
  );

  const responsablesSurlignes = (mesure: MesureGenerale | MesureSpecifique) =>
    !!$rechercheTextuelle &&
    responsablesCorrespondent(
      mesure,
      $rechercheTextuelle,
      $nomsDesContributeursParId
    );
</script>

<svelte:body
  on:mesure-modifiee={rafraichisMesures}
  on:collaboratif-service-modifie={() =>
    Promise.all([
      rafraichisService(), // Pour la liste des contributeurs (sélection des responsables) et la réouverture du tiroir avec des données à jour
      rafraichisAutorisations(), // Pour des pastilles de couleur à jour sur les droits
      rafraichisMesures(), // Pour avoir les responsables de mesures à jour
    ])}
  on:modeles-mesure-specifique-associes={() =>
    ($rechercheParAvancement = 'enAction')}
/>
<NavigationSecuriser {idService} {visible} {versionService} />
<BarreFiltres
  {categories}
  {priorites}
  {versionService}
  bind:afficheReferentielsExterne
  onSupprimeFiltres={supprimeFiltres}
/>
{#if versionService === 'v1'}
  <div class="info-ancien-référentiel">
    <dsfr-badge
      label="Ancien référentiel"
      type="status"
      status="warning"
      size="md"
    ></dsfr-badge>
  </div>
{/if}

<!-- #key pour une hauteur toujours correcte. Voir `git log`. -->
{#key avancements.join()}
  <dsfr-tabs
    tabs={onglets}
    aria-label="Avancement des mesures"
    active-tab-index={indexOngletActif}
    ontabchanged={(e: CustomEvent<{ index: number }>) =>
      ($rechercheParAvancement = avancements[e.detail.index])}
  >
    {#each avancements as avancement, i (avancement)}
      {const nombre = $derived(
        $nombreResultats.nombreParAvancement[avancement]
      )}
      <div slot="tab-{i + 1}">
        <TitreOngletDSFR
          active={i === indexOngletActif}
          libelle={libellesOnglets[avancement]}
          libellePastille={nombre ? nombre.toString() : undefined}
        />
      </div>
    {/each}
    <div slot="panel-{indexOngletActif + 1}">
      {#if !estLectureSeule}
        <BandeauActions
          {etatEnregistrement}
          nombreMesuresSelectionnees={clesSelectionnees.length}
          {categories}
          {idService}
          avecReferentielsExternes={afficheReferentielsExterne}
          onAjouterMesure={() => ouvreTiroirMesure()}
          onTaguerMesures={ouvreTiroirTagsDeLaSelection}
        />
      {/if}
      {#if lignes.length === 0}
        <AucunResultat
          referentielStatuts={statuts}
          onSupprimeFiltres={supprimeFiltres}
        />
      {:else}
        <dsfr-table
          caption="Mesures du service"
          no-caption
          rich
          multiline
          {@attach centreLesCasesACocherDuTableau}
          columns={colonnes}
          rows={lignes}
          row-key="cle"
          selectable={estSelectionnable || undefined}
          select-all={estSelectionnable || undefined}
          selected-row-keys={JSON.stringify(clesSelectionnees)}
          onselectionchanged={(e: CustomEvent<{ keys: string[] }>) =>
            (clesSelectionnees = e.detail.keys)}
        >
          {#each lignes as ligne, i (ligne.cle)}
            {const cibleLigne = $derived(
              cibleDeVisiteGuidee(
                ciblage().securiser().celluleLigneMesure(i).id()
              )
            )}
            {const planDActionBloque = $derived(
              estBloque || !planDActionDisponible(ligne.mesure.statut)
            )}
            <div slot="cell:titre:{i}" {@attach cibleLigne}>
              <TitreMesure
                {idService}
                idMesure={ligne.idMesure}
                mesure={ligne.mesure}
                referentiel={ligne.referentiel}
                indispensable={ligne.indispensable}
                {afficheReferentielsExterne}
                {estLectureSeule}
                desactiveActionTags={clesSelectionnees.length > 1}
                onclick={() =>
                  ouvreTiroirMesure({
                    mesure: { ...ligne.mesure },
                    metadonnees: ligne.metadonnees,
                  })}
              />
            </div>
            {#if affichePlanAction}
              <div slot="cell:priorite:{i}" {@attach cibleLigne}>
                <SelectionPriorite
                  id={ligne.cle}
                  priorite={ligne.mesure.priorite}
                  {priorites}
                  estLectureSeule={planDActionBloque}
                  onPrioriteModifiee={ligne.modifiePriorite}
                />
              </div>
              <div slot="cell:echeance:{i}" {@attach cibleLigne}>
                <SelectionEcheance
                  echeance={ligne.mesure.echeance}
                  estLectureSeule={planDActionBloque}
                  onModificationEcheance={ligne.modifieEcheance}
                />
              </div>
              <div slot="cell:responsables:{i}" {@attach cibleLigne}>
                <SelectionResponsables
                  responsables={ligne.mesure.responsables}
                  estLectureSeule={planDActionBloque}
                  surligne={responsablesSurlignes(ligne.mesure)}
                  {service}
                  onModificationResponsables={ligne.modifieResponsables}
                />
              </div>
            {/if}
            <div slot="cell:statut:{i}" {@attach cibleLigne}>
              <SelectionStatut
                id={ligne.cle}
                statut={ligne.mesure.statut}
                estLectureSeule={estBloque}
                referentielStatuts={statuts}
                requis
                label="Statut"
                onStatutChange={ligne.modifieStatut}
              />
            </div>
          {/each}
        </dsfr-table>
      {/if}
    </div>
  </dsfr-tabs>
{/key}

{#if afficheLaModaleExplicationRisquesV2}
  <ModaleExplicationRisquesV2
    {idService}
    bind:this={modaleExplicationRisquesV2}
  />
{/if}

<style>
  dsfr-table :global(label) {
    margin-bottom: 0 !important;
  }

  .info-ancien-référentiel {
    margin-bottom: 24px;
    width: 100%;
    text-align: left;
  }
</style>
