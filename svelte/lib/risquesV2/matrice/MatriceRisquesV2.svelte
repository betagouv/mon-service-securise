<script lang="ts">
  import { couleur } from '../kit/kit';
  import type { RisqueAAfficher } from './matrice';

  interface Props {
    risques: RisqueAAfficher[];
    enAttenteCompletionMesures?: boolean;
    transparent?: boolean;
    taille?: 'sm' | 'md';
  }

  let {
    risques,
    enAttenteCompletionMesures = false,
    transparent = false,
    taille = 'md',
  }: Props = $props();
</script>

<div class="relatif">
  <table
    class={[
      'relatif',
      { transparent, 'en-attente': enAttenteCompletionMesures },
    ]}
  >
    {#if !transparent}
      <caption class="legende"><span>Gravité</span></caption>
      <caption class="legende bas-droite"><span>Vraisemblance</span></caption>
    {/if}
    <tbody>
      {#each new Array(4).fill(0) as _ligne, indexLigne (indexLigne)}
        {const gravite = $derived(indexLigne * -1 + 4)}
        <tr>
          <th scope="row">
            <span>{indexLigne * -1 + 4}</span>
          </th>
          {#each new Array(4).fill(0) as _colonne, indexColonne (indexColonne)}
            {const vraisemblance = $derived(indexColonne + 1)}
            {const laCouleur = $derived(couleur(gravite, vraisemblance))}
            {const risqueDeCetteCellule = $derived(
              risques.filter(
                (r) =>
                  r.gravite === gravite && r.vraisemblance === vraisemblance
              )
            )}
            {const idRisques = $derived(
              risqueDeCetteCellule.map((r) => r.id).join(', ')
            )}
            <td>
              <div
                class={[
                  ['contenu-cellule ', laCouleur, ' ', taille].join(''),
                  { 'en-attente': enAttenteCompletionMesures },
                ]}
              >
                {#if idRisques}
                  <span>{idRisques}</span>
                {/if}
              </div>
            </td>
          {/each}
        </tr>
      {/each}
      <tr class="legende-x">
        <th aria-hidden="true"></th>
        {#each new Array(4).fill(0) as _colonne, indexColonne (indexColonne)}
          <th scope="col">
            <span>{indexColonne + 1}</span>
          </th>
        {/each}
      </tr>
    </tbody>
  </table>
  {#if enAttenteCompletionMesures}
    <dsfr-alert
      has-description
      text="En attente de complétion des mesures"
      type="info"
      size="sm"
    ></dsfr-alert>
  {/if}
</div>

<style lang="scss">
  table {
    border-collapse: collapse;
    --bordure: #929292;
    --rouge: #fa7659;
    --orange: #fcc63a;
    --vert: #7fc04b;
    --texte: #161616;
    --texte-axes: var(--texte-clair);

    &.en-attente {
      --bordure: #dddddd;
    }

    &.transparent {
      --bordure: transparent;
      --texte-axes: transparent;
      --rouge: transparent;
      --orange: transparent;
      --vert: transparent;
    }

    th {
      color: var(--texte-axes);
      font-size: 1rem;
      font-weight: 400;
      line-height: 1.5rem;

      span {
        margin-right: 10px;
      }
    }

    tr {
      td {
        padding: 2.5px;
        border-top: 2px dashed var(--bordure);

        &:first-of-type {
          border-left: 2px solid var(--bordure);
          padding-left: 6px;
        }

        .contenu-cellule {
          color: var(--texte);
          font-size: 0.875rem;
          font-weight: bold;
          line-height: 1rem;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;

          &.md {
            width: 123px;
            height: 72px;
          }

          &.sm {
            width: 107px;
            height: 63px;
          }

          &.vert {
            background: var(--vert);
          }

          &.orange {
            background: var(--orange);
          }

          &.rouge {
            background: var(--rouge);
          }

          &.en-attente {
            background: #f6f6f6;
          }
        }
      }
    }

    .legende-x {
      th:not([aria-hidden='true']) {
        border-top: 2px solid var(--bordure);
      }
    }

    .legende {
      position: absolute;
      top: 12px;
      left: 12px;
      transform: translateX(-100%) translateY(-100%);
      color: var(--texte-axes);
      font-size: 1rem;
      line-height: 1.5rem;

      &.bas-droite {
        top: unset;
        left: unset;
        bottom: 0;
        right: 12px;
        transform: translateX(100%);
      }
    }
  }

  dsfr-alert {
    position: absolute;
    top: 35%;
    left: 14%;
    text-align: left;
    background: white;
    max-width: 300px;
  }

  .relatif {
    position: relative;
  }
</style>
