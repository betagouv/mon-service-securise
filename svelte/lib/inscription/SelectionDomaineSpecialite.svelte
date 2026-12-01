<script lang="ts">
  import MenuFlottant from '../ui/MenuFlottant.svelte';
  import ChampTexte from '../ui/ChampTexte.svelte';
  import ControleFormulaire from '../ui/ControleFormulaire.svelte';
  import { untrack } from 'svelte';

  interface Props {
    valeurs: string[];
    requis?: boolean;
    id?: string;
  }

  let { valeurs = $bindable(), requis = false, id = '' }: Props = $props();
  let menu: MenuFlottant | undefined = $state();

  if (!valeurs) valeurs = [];

  const domaines = [
    { id: 'RSSI', libelle: 'Cybersécurité / SSI' },
    { id: 'DSI', libelle: 'Numérique et systèmes d’information' },
    { id: 'METIER', libelle: 'Direction métier' },
    { id: 'DPO', libelle: 'Protection des données' },
    { id: 'JURI', libelle: 'Juridique' },
    { id: 'RISQ', libelle: 'Gestion des risques' },
    { id: 'DG', libelle: 'Direction générale' },
    { id: 'autre', libelle: 'Autre' },
  ];
  const idsDesDomaines = domaines.map((f) => f.id);

  let autreDomaine: string = $derived(
    valeurs.find((v) => !idsDesDomaines.includes(v)) || ''
  );

  let selection: string[] = $derived.by(() => {
    const valeursInitiales = untrack(() => valeurs);
    const valeursSelectionnees = valeursInitiales.filter((v) =>
      idsDesDomaines.includes(v)
    );
    if (valeursInitiales.find((v) => !idsDesDomaines.includes(v))) {
      valeursSelectionnees.push('autre');
    }
    return valeursSelectionnees;
  });

  let label = $derived(
    selection.map((id) => domaines.find((f) => f.id === id)?.libelle).join(', ')
  );

  let labelRappelDeclencheur = $derived(
    selection.length === 0 ? 'Sélectionner un domaine de spécialité' : label
  );

  let afficheAutre = $derived(selection.includes('autre'));

  $effect(() => {
    valeurs = [
      ...selection.filter((f) => f !== 'autre'),
      ...(afficheAutre ? [autreDomaine] : ''),
    ];
  });

  const refermeMenu = () => {
    menu?.fermeLeMenu();
    menu?.focusDeclencheur();
  };

  let validationDemandee = $state(false);
  let afficheErreur = $derived(
    requis && validationDemandee && selection.length === 0
  );
  const idErreur = $derived(`${id}-erreur`);

  export const valide = () => {
    validationDemandee = true;
    if (afficheErreur) menu?.focusDeclencheur();
    return !afficheErreur;
  };
</script>

<div class="conteneur">
  <MenuFlottant
    bind:this={menu}
    parDessusDeclencheur={true}
    classePersonnalisee="selection-domaine"
    descriptionDeclencheur={afficheErreur ? idErreur : undefined}
  >
    {#snippet declencheur()}
      <span class="avec-fleche">
        <span
          class="bouton bouton-secondaire contenu-declencheur"
          class:complete={selection.length > 0}
        >
          {labelRappelDeclencheur}
        </span>
      </span>
    {/snippet}
    <div class="domaines">
      <button
        type="button"
        aria-expanded="true"
        class="rappel-declencheur contenu-declencheur"
        onclick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          refermeMenu();
        }}
      >
        {labelRappelDeclencheur}
      </button>
      <div class="options">
        {#each domaines as domaine (domaine.id)}
          <div class="case-et-label">
            <input
              type="checkbox"
              bind:group={selection}
              id={domaine.id}
              name={domaine.id}
              value={domaine.id}
            />
            <label for={domaine.id}>{domaine.libelle}</label>
          </div>
        {/each}
      </div>
    </div>
  </MenuFlottant>
  {#if afficheErreur}
    <span id={idErreur} class="erreur-champ-saisie">
      Le domaine est obligatoire. Veuillez le renseigner.
    </span>
  {/if}
  {#if afficheAutre}
    <ControleFormulaire
      {requis}
      libelle="Merci de préciser votre domaine de spécialité"
    >
      <ChampTexte
        id="autreDomaine"
        nom="autreDomaine"
        bind:valeur={autreDomaine}
        {requis}
        messageErreur="La précision du domaine de spécialité est obligatoire. Veuillez la renseigner."
      />
    </ControleFormulaire>
  {/if}
</div>

<style>
  .conteneur {
    display: flex;
    flex-direction: column;
  }

  .avec-fleche {
    display: block;
    position: relative;
  }

  .erreur-champ-saisie {
    display: flex;
  }

  .bouton {
    display: block;
    box-sizing: border-box;
    width: 100%;
    border-radius: 5px;
    color: var(--texte-clair);
    border-color: var(--liseres-fonce);
  }

  .bouton.complete {
    color: black;
  }

  .avec-fleche::after,
  .rappel-declencheur::after {
    content: '';
    display: inline-block;

    width: 0.4rem;
    height: 0.4rem;

    border: 2px #000 solid;
    border-left: 0;
    border-bottom: 0;

    transform: rotate(135deg);
    filter: brightness(0%);
    right: 16px;
    position: absolute;
    top: 14px;
  }

  .bouton:hover {
    border-color: var(--bleu-mise-en-avant);
  }

  :global(.selection-domaine .declencheur) {
    width: 100%;
  }

  :global(.selection-domaine .svelte-menu-flottant.parDessusDeclencheur) {
    width: 100%;
    left: 0;
    transform: translate(0, 0) !important;
  }

  .domaines {
    border: 1px solid var(--bleu-mise-en-avant);
    background-color: white;
    width: calc(100% - 2px);
    border-radius: 6px;
    color: black;
  }

  .rappel-declencheur {
    position: relative;
    display: block;
    width: 100%;
    background: none;
    border: none;
    border-bottom: 1px solid var(--bleu-mise-en-avant);
    cursor: pointer;
    padding-top: 17px;
  }

  .contenu-declencheur {
    padding: 8px 16px;
    margin: 0;
    text-align: left;
    font-size: 1rem;
    line-height: 1.5rem;
  }

  .options {
    display: flex;
    gap: 16px;
    flex-direction: column;
    padding: 12px 16px 26px;
  }

  input[type='checkbox'] + label {
    margin: 0;
  }
</style>
