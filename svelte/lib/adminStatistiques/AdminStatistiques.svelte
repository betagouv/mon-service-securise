<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from './adminStatistiques.api';
  import { api as apiEntites } from '../adminEntites/adminEntites.api';
  import type {
    ReferentielStatistiques,
    Statistiques,
    TrancheExpirationHomologation,
  } from './adminStatistiques.types';
  import donneesNiveauxDeSecurite from '../niveauxDeSecurite/donneesNiveauxDeSecurite';
  import CarteGraphique from './CarteGraphique.svelte';
  import GraphiqueBarres from '../ui/graphiques/GraphiqueBarres.svelte';
  import GraphiqueCirculaire from '../ui/graphiques/GraphiqueCirculaire.svelte';
  import GraphiqueLineaire from '../ui/graphiques/GraphiqueLineaire.svelte';
  import { singulierPluriel } from '../outils/string';
  import {
    CategorieMesure,
    type Entite,
    type IdNiveauDeSecurite,
  } from '../ui/types.d';
  import type { EntiteSupervisee } from '../adminEntites/adminEntites.types';
  import CarteChiffreCle from './CarteChiffreCle.svelte';
  import type { StatutMesure } from '../modeles/modeleMesure';
  import { donneesVisiteGuidee } from './donneesVisiteGuidee';
  import { ciblage, cibleDeVisiteGuidee } from '../visiteGuideeSPA/ciblage';
  import Loader from '../ui/Loader.svelte';
  import { apiGroupesEntites } from '../groupes/api/groupesEntites.api';
  import type { GroupeEntites } from '../groupes/groupes.d';

  interface Props {
    referentiel: ReferentielStatistiques;
    modeVisiteGuidee?: boolean;
  }

  let { referentiel, modeVisiteGuidee = false }: Props = $props();

  let statistiques: Statistiques | undefined = $state();
  let entites: Array<EntiteSupervisee> = $state([]);
  let groupes: GroupeEntites[] = $state([]);
  let enCoursChargement = $state(false);

  let siretsDansDesGroupes = $derived(
    new Set(groupes.flatMap((g) => g.siretsAssocies))
  );

  let entitesSansGroupe = $derived(
    entites.filter((e) => !siretsDansDesGroupes.has(e.siret))
  );

  let groupesAvecEntitesTries = $derived(
    groupes
      .filter((g) => g.siretsAssocies.length > 0)
      .sort((a, b) => a.libelle.localeCompare(b.libelle))
  );

  const selectionEntites = $derived.by(() => {
    const entiteEnOption = (e: Entite) => ({
      value: e.siret,
      label: e.nom ?? e.siret,
    });

    if (groupesAvecEntitesTries.length > 0) {
      const groupesDOptions = groupesAvecEntitesTries.map((g) => ({
        legend: g.libelle,
        options: entites
          .filter((e) => g.siretsAssocies.includes(e.siret))
          .map(entiteEnOption),
      }));
      if (entitesSansGroupe.length > 0) {
        groupesDOptions.push({
          legend: 'Sans groupe',
          options: entitesSansGroupe.map(entiteEnOption),
        });
      }
      return groupesDOptions;
    } else {
      return [
        {
          options: entites.map(entiteEnOption),
        },
      ];
    }
  });

  const rafraichisStatistiques = async () => {
    enCoursChargement = true;
    statistiques = await api.statistiques({
      filtreNiveauxSecurite,
      filtreEntites,
    });
    enCoursChargement = false;
  };

  onMount(async () => {
    if (!modeVisiteGuidee) {
      await rafraichisStatistiques();
      await rafraichisEntitesEtGroupes();
    } else {
      statistiques = donneesVisiteGuidee.statistiques;
      entites = donneesVisiteGuidee.entites;
      groupes = [];
    }
  });

  const rafraichisEntitesEtGroupes = async () => {
    enCoursChargement = true;
    const [entitesLues, groupesLus] = await Promise.all([
      apiEntites.entitesDansMonPerimetre(),
      apiGroupesEntites.lisGroupes(),
    ]);
    entites = entitesLues;
    groupes = groupesLus;
    enCoursChargement = false;
  };

  let parNiveauDeSecurite = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.servicesParNiveauSecurite;
    return {
      x: Object.keys(donnees).map(
        (niveau) =>
          donneesNiveauxDeSecurite.find((n) => n.id === niveau)?.nom as string
      ),
      y: Object.values(donnees),
    };
  });

  let parType = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.servicesParType;
    return {
      x: Object.keys(donnees).map((type) => referentiel.typesService[type]),
      y: Object.values(donnees),
    };
  });

  let parDateCreation = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.evolutionNombreServices;
    return {
      x: donnees.map((donnee) => donnee.mois),
      y: donnees.map((donnee) => donnee.total),
    };
  });

  let parDateHomologation = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.evolutionNombreHomologations;
    return {
      x: donnees.map((donnee) => donnee.mois),
      y: donnees.map((donnee) => donnee.total),
    };
  });

  let parEntite = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.evolutionNombreOrganisations;
    return {
      x: donnees.map((donnee) => donnee.mois),
      y: donnees.map((donnee) => donnee.total),
    };
  });

  let parTrancheIndiceCyber = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.servicesParTrancheIndiceCyber;
    return {
      x: Object.keys(donnees),
      y: Object.values(donnees),
    };
  });

  let parTrancheCompletude = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.servicesParTrancheCompletudeMesures;
    return {
      x: Object.keys(donnees),
      y: Object.values(donnees),
    };
  });

  let mesuresParCategorieEtStatut = $derived.by(() => {
    if (!statistiques) return { x: [], series: [] };

    const donnees = statistiques.nombreMesuresParStatutEtCategorie;
    const statuts = Object.keys(referentiel.statutsMesures);
    return {
      x: Object.keys(donnees).map(
        (c) => referentiel.categoriesMesures[c as CategorieMesure]
      ),
      series: Object.values(donnees).map(
        (nombreMesuresParStatutPourCategorie, index) => ({
          nom: Object.values(referentiel.statutsMesures)[index],
          valeurs: statuts.map(
            (s) => nombreMesuresParStatutPourCategorie[s as StatutMesure]
          ),
        })
      ),
    };
  });

  const LIBELLES_TRANCHES_EXPIRATION: Record<
    TrancheExpirationHomologation,
    string
  > = {
    expire: 'Expirée',
    '< 6': 'Expire dans 6 mois',
    '< 12': 'Expire dans 1 an',
    '< 24': 'Expire dans 2 ans',
    '< 36': 'Expire dans 3 ans',
  };

  let parTrancheDureeExpirationHomologation = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.servicesParTrancheExpirationHomologation;
    return {
      x: Object.keys(donnees).map(
        (tranche) =>
          LIBELLES_TRANCHES_EXPIRATION[tranche as TrancheExpirationHomologation]
      ),
      y: Object.values(donnees),
    };
  });

  let parTrancheDateModification = $derived.by(() => {
    if (!statistiques) return { x: [], y: [] };

    const donnees = statistiques.servicesParTrancheDateDerniereModification;
    return {
      x: Object.keys(donnees),
      y: Object.values(donnees),
    };
  });

  let nombreTotalServices = $derived(parDateCreation.y.at(-1) ?? 0);
  let nombreTotalEntites = $derived(parEntite.y.at(-1) ?? 0);

  let filtreNiveauxSecurite = $state<IdNiveauDeSecurite[]>([]);
  let filtreEntites = $state<string[]>([]);

  const filtreParNiveauxSecurite = (niveaux: IdNiveauDeSecurite[]) => {
    filtreNiveauxSecurite = niveaux;
    if (!modeVisiteGuidee) rafraichisStatistiques();
  };

  const filtreParEntites = (sirets: string[]) => {
    filtreEntites = sirets;
    if (!modeVisiteGuidee) rafraichisStatistiques();
  };
</script>

<div class="entete-statistiques">
  <h1>Statistiques</h1>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    class="invisible-print"
    kind="tertiary"
    label="Télécharger en PDF"
    icon="file-download-line"
    has-icon
    onclick={() => {
      window.print();
    }}
  ></dsfr-button>
</div>
{#if statistiques}
  <div class="conteneur-filtres invisible-print">
    <dsfr-combobox
      id="combobox-besoins"
      multiple
      label="Besoins de sécurité"
      option-groups={JSON.stringify([
        {
          options: [
            {
              value: 'niveau1',
              label: 'Basiques',
            },
            {
              value: 'niveau2',
              label: 'Modérés',
            },
            {
              value: 'niveau3',
              label: 'Avancés',
            },
          ],
        },
      ])}
      placeholder="Séléctionner un/des besoins"
      searchable={false}
      select-all-button
      values={filtreNiveauxSecurite}
      onvalueschanged={(e: CustomEvent<IdNiveauDeSecurite[]>) =>
        filtreParNiveauxSecurite(e.detail)}
    ></dsfr-combobox>
    <dsfr-combobox
      id="combobox-entites"
      multiple
      label="Entités"
      placeholder="Sélectionner une/des entités"
      option-groups={JSON.stringify(selectionEntites)}
      searchable
      select-all-button
      values={filtreEntites}
      onvalueschanged={(e: CustomEvent<string[]>) => filtreParEntites(e.detail)}
    ></dsfr-combobox>
  </div>
{/if}
{#if enCoursChargement}
  <div class="conteneur-loader">
    <Loader />
  </div>
{:else if statistiques}
  <div class="grille-graphiques">
    <div
      class="ligne-deux-items"
      {@attach cibleDeVisiteGuidee(ciblage().statistiques().id())}
    >
      <CarteGraphique
        titre="Évolution du nombre d’entités"
        baniereAvecChiffre={{
          chiffre: nombreTotalEntites,
          description: singulierPluriel(
            'Entité utilisatrice',
            'Entités utilisatrices',
            nombreTotalEntites
          ),
          icone: 'city_hall',
        }}
      >
        <GraphiqueLineaire
          abscisses={parEntite.x}
          series={[{ nom: "Nombre d'entités", valeurs: parEntite.y }]}
          unite="entités"
          min={0}
        />
      </CarteGraphique>
      <CarteGraphique
        titre="Évolution du nombre de services"
        baniereAvecChiffre={{
          chiffre: nombreTotalServices,
          description: singulierPluriel(
            'Service référencé',
            'Services référencés',
            nombreTotalServices
          ),
          icone: 'internet',
        }}
      >
        <GraphiqueLineaire
          abscisses={parDateCreation.x}
          series={[{ nom: 'Nombre de services', valeurs: parDateCreation.y }]}
          unite="services"
          min={0}
        />
      </CarteGraphique>
    </div>
    <div class="ligne-un-tiers-deux-tiers">
      <CarteChiffreCle
        chiffre={statistiques.indiceCyberMoyen.toFixed(1)}
        description="Moyenne Indice Cyber"
        icone="data_visualization"
      />
      <CarteGraphique titre="Répartition des Indices Cybers">
        <GraphiqueBarres
          categories={parTrancheIndiceCyber.x}
          series={[
            { nom: 'nombre de services', valeurs: parTrancheIndiceCyber.y },
          ]}
          unite="services"
        />
      </CarteGraphique>
    </div>

    <div class="ligne-trois-items">
      <CarteChiffreCle
        chiffre={statistiques.nombreServicesHomologues}
        description={singulierPluriel(
          'Service homologué',
          'Services homologués',
          statistiques.nombreServicesHomologues
        )}
        icone="success"
      />
      <CarteGraphique titre="Évolution du nombre d'homologations">
        <GraphiqueLineaire
          abscisses={parDateHomologation.x}
          series={[
            { nom: "Nombre d'homologations", valeurs: parDateHomologation.y },
          ]}
          unite="homologations"
          min={0}
        />
      </CarteGraphique>
      <CarteGraphique
        titre="Répartition des dates d’expiration des homologations "
      >
        <GraphiqueCirculaire
          categories={parTrancheDureeExpirationHomologation.x}
          valeurs={parTrancheDureeExpirationHomologation.y}
          unite="services"
        />
      </CarteGraphique>
    </div>

    <div class="ligne-trois-items">
      <CarteChiffreCle
        chiffre={statistiques.nombreServicesCompletudeSuperieur80}
        description="{singulierPluriel(
          'Service',
          'Services',
          statistiques.nombreServicesCompletudeSuperieur80
        )} dont les mesures de sécurité sont remplies à plus de 80%"
        icone="data_security"
      />
      <CarteGraphique titre="Taux de complétion moyen des mesures">
        <GraphiqueBarres
          categories={parTrancheCompletude.x}
          series={[
            { nom: 'nombre de services', valeurs: parTrancheCompletude.y },
          ]}
          unite="services"
        />
      </CarteGraphique>
      <CarteGraphique titre="Répartition des mesures par catégorie et statut">
        <GraphiqueBarres
          categories={mesuresParCategorieEtStatut.x}
          series={mesuresParCategorieEtStatut.series}
          unite="mesures"
          empile
          horizontal
        />
      </CarteGraphique>
    </div>
    <div class="ligne-trois-items-egaux">
      <CarteGraphique titre="Besoins de sécurité">
        <GraphiqueCirculaire
          categories={parNiveauDeSecurite.x}
          valeurs={parNiveauDeSecurite.y}
          unite="services"
        />
      </CarteGraphique>
      <CarteGraphique titre="Types de services">
        <GraphiqueCirculaire
          categories={parType.x}
          valeurs={parType.y}
          unite="services"
        />
      </CarteGraphique>
      <CarteGraphique
        titre="Répartitions des services en fonction de la dernière mise à jour"
      >
        <GraphiqueBarres
          categories={parTrancheDateModification.x}
          series={[
            {
              nom: 'nombre de services',
              valeurs: parTrancheDateModification.y,
            },
          ]}
          unite="services"
          horizontal
        />
      </CarteGraphique>
    </div>
  </div>
{/if}

<style lang="scss">
  :global(#conteneur-admin-statistiques) {
    text-align: left;
    background: #fff;
    width: 100%;
    padding: 32px 20px;
    overflow: auto;
    height: 100%;
  }

  :global(main) {
    background: white;
  }

  .entete-statistiques {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    max-width: 1200px;

    dsfr-button {
      height: fit-content;
    }

    h1 {
      font-size: 2.5rem;
      line-height: 3rem;
      margin: 0 0 24px;
    }
  }

  .conteneur-filtres {
    display: flex;
    gap: 16px;
  }

  .conteneur-loader {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    max-width: 1200px;
  }

  .grille-graphiques {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    padding: 24px 0;
    box-sizing: border-box;
    max-width: 1200px;

    .ligne-deux-items {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }

    .ligne-un-tiers-deux-tiers {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: 1fr 2fr;
      gap: 24px;
    }

    .ligne-trois-items {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: 1fr 2fr 2fr;
      gap: 24px;
    }

    .ligne-trois-items-egaux {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 24px;
    }
  }

  @media print {
    @page {
      size: A4;
      margin: 1cm;
    }

    :global(#footer),
    :global(lab-anssi-centre-aide),
    .invisible-print {
      display: none;
    }

    :global(#conteneur-admin-statistiques) {
      background: none;
      padding: 1cm 0;
      margin: 0;
    }

    :global(main) {
      background: none;
      margin: 0;
    }

    :global(body) {
      zoom: 0.8;
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }
  }
</style>
