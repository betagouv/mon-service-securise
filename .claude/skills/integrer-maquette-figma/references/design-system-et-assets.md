# Design system et assets Figma (MonServiceSécurisé)

## UI Kit installé

Manifest exact de la version installée, sans réseau :

```text
node_modules/@lab-anssi/ui-kit/dist/ui-kit-components.json
```

Pour chaque composant, vérifier `tagName`, `props` (nom de l'attribut HTML),
`events`, `slots` et `example`. Ne jamais inventer de tag ni de propriété.

Les web components sont chargés globalement par `src/vues/mss.pug`, depuis le
CDN, à la version de la constante `UI_KIT_VERSION`. Vérifier qu'elle correspond
à la version installée dans `node_modules` ; pour mettre à jour : `pnpm maj-ui-kit`.

Types Svelte complémentaires pour certains web components :
`svelte/lib/ui-kit.d.ts`.

Dans un composant Svelte, les props objet ou tableau d'un web component se
passent directement (ex. `columns={[…]}` dans `svelte/lib/groupes/OngletGroupes.svelte`,
`radios={[…]}` dans `EtapeDecision.svelte`) : pas de wrapper de sérialisation.
Si l'attribut HTML contient un tiret, utiliser le **nom de propriété en
camelCase** (`liensFilAriane={[…]}`, `currentStep={2}`) pour que Svelte affecte
la propriété et non un attribut sérialisé. Côté Pug, passer
`JSON.stringify(...)` sur l'attribut (cf. `statistiques.pug`).

## `id` des web components et tests Playwright

Dans `dsfr-input`, `dsfr-select`, `dsfr-checkbox`, `dsfr-combobox`…, l'`id`
passé depuis Svelte est porté par le **contrôle interne** (`input`, `select`,
`button`), pas par la balise `dsfr-*` : Svelte l'affecte en propriété sans
le refléter en attribut. Dans Playwright, cibler directement `#mon-id`
(ex. `page.fill('#champ-telephone', …)`), jamais `#mon-id input`. Les
options d'un `dsfr-combobox` ont l'id `<id>-option-<valeur>`.

## Thème MSS : `data-themeable`

Les tokens sémantiques du thème MSS (`lab-anssi-theme.mss.css`) ne s'appliquent
que sous `[data-themeable="true"]`. Certains web components se marquent seuls
(`setThemeable($host())`, ex. `dsfr-stepper`) ; d'autres non (ex.
`lab-anssi-bandeau-page`) et retombent sur les couleurs DSFR (bleu marine).
Vérifier dans le source du composant (`node_modules/@lab-anssi/ui-kit/dist/`)
et, si besoin, poser `data-themeable="true"` sur le composant ou un parent
(cf. `.landing(data-themeable="true")` dans les landings).

Une variable surchargée hors d'un élément themeable se résout aussi en valeur
DSFR. Pour le bandeau bleu des maquettes : `data-themeable="true"` +
`--background-color: var(--background-flat-blue-france-lab)`.

Les pages MSS héritent souvent d'un `text-align: center` : le remettre à
`left` sur le composant si la maquette est alignée à gauche.

Ordre de préférence quand un élément Figma doit être implémenté :

1. composant existant de `svelte/lib/ui/` (ou mixin de `src/vues/fragments/` côté Pug) ;
2. web component `dsfr-*` / `lab-anssi-*` présent dans le manifest ;
3. HTML natif sémantique.

## Tokens CSS

À consulter localement :

```text
node_modules/@lab-anssi/ui-kit/dist/assets/dsfr-variables.css
node_modules/@lab-anssi/ui-kit/dist/assets/lab-anssi-theme.mss.css
public/assets/styles/palette.css
```

`palette.css` porte les variables historiques de MSS. Les plus utilisées dans le
code : `--bleu-mise-en-avant`, `--liseres-fonce`, `--texte-clair`,
`--texte-fonce`, `--rose-anssi`, `--bleu-anssi`, `--fond-gris-pale`,
`--bleu-survol`. Les tokens DSFR sont aussi utilisés (`--text-title-grey`,
`--text-inverted-grey`, `--background-alt-blue-france`…).

Choisir le token dont la valeur **et** le sens correspondent à la maquette.
Couleur codée en dur seulement si aucun token ne convient ; le signaler.

## Breakpoints

Le projet n'a pas de mixins responsive partagés : les media queries sont écrites
à la main. Le breakpoint le plus courant est `@media (min-width: 992px)` ; on
trouve aussi 576/577 px, 768 px et 1200 px. S'aligner sur ce qu'utilisent les
fichiers voisins de la cible.

## Assets

- **SVG (icônes, illustrations, pictogrammes)** : ne pas les exporter depuis
  Figma. Demander à l'utilisatrice l'asset précis (nom proposé en snake_case
  comme les fichiers existants, usage, emplacement) et attendre qu'elle l'ait
  déposé dans `public/assets/images/` (sous-dossier métier si pertinent).
- Référencer via `/statique/assets/images/…` (`public/` est servi sous
  `/statique`), avec une balise `<img>`, jamais du `<svg>` inline.
- La CSP (`src/http/middleware.ts`) limite `img-src` à `'self'`, Crisp et le
  CDN du UI Kit : aucune URL Figma ni autre image externe.
- Fournir des dimensions intrinsèques ou un ratio explicite pour limiter les
  décalages de mise en page.
- Ne jamais committer de secret, d'URL Figma temporaire ou de donnée privée.

## Limites d'export Figma

Les outils Figma peuvent limiter capture ou téléchargement aux nodes de premier
niveau (`\d+:\d+`). Les calques imbriqués d'instances ont des IDs composés
(`I<instance>;<enfant>`) non ciblables directement.

Ne pas fabriquer de recadrage approximatif pour une composition complexe :
demander l'export à l'utilisatrice et utiliser un placeholder explicite en
attendant.
