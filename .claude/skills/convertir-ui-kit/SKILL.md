---
name: convertir-ui-kit
description: >-
  Convertit un lot d'éléments du frontend de MonServiceSécurisé (boutons, liens,
  select, inputs, modales, tableaux, composants maison…) vers le UI Kit Lab ANSSI :
  web components `dsfr-*` / `lab-anssi-*` dans les vues Pug, composants Svelte de
  `@lab-anssi/ui-kit` dans les îlots Svelte. Analyse d'abord les comportements
  particuliers (listeners JS/MJS, sélecteurs CSS, état piloté par jQuery), prend
  des captures avant/après en mobile, tablette et desktop, puis compare au pixel.
  À utiliser dès qu'on demande de « convertir », « migrer », « passer au UI Kit »
  un bouton, un lien, un champ ou une ligne du chantier UI Kit (ex. « Pug -
  dsfr-button : 10 »).
---

# Convertir vers le UI Kit (MonServiceSécurisé)

## Règle générale

| Où                                | Cible                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Vue **Pug** (`src/vues/**`)       | **web component** du UI Kit (`dsfr-button`, `dsfr-link`…), déjà chargé globalement par `src/vues/mss.pug` |
| Îlot **Svelte** (`svelte/lib/**`) | **composant Svelte** importé depuis `@lab-anssi/ui-kit` (`DsfrButton`, `DsfrLink`…)                       |

Référence des composants (tags, attributs, slots, exemples), à la version installée :
`node_modules/@lab-anssi/ui-kit/dist/ui-kit-components.json`. Types des composants Svelte :
`node_modules/@lab-anssi/ui-kit/dist/dsfr/*.svelte.d.ts` et `dist/composants/*.svelte.d.ts`.
Ne jamais deviner un attribut : le lire dans le manifest.

Un **lot** = une ligne du chantier (ex. `Pug - dsfr-button : 10`). On traite un lot à la fois,
et on fait une pause review/commit entre chaque lot.

## Workflow d'un lot

### 1. Inventaire

Lister chaque occurrence du lot avec `fichier:ligne`, via grep (Pug : `^\s*button[.#(]`,
`a.bouton`… ; Svelte : `<button`, `import Bouton`…). Pour chacune, trouver **la route qui rend la vue**
(`reponse.render('…')` dans `src/routes/**`, `src/mss.js`, `src/http/**`) et **comment l'atteindre**
(page publique, connectée, état particulier : 403, session expirée, service v1…).

### 2. Analyse des comportements particuliers — STOP avant de convertir

Pour chaque occurrence, chercher et **présenter dans un tableau** :

- **Listeners JS/MJS** : grep de l'`id`, des classes et des sélecteurs dans `public/**/*.{js,mjs}`
  (hors `composants-svelte/` et `bibliotheques/`) et dans le script de la vue
  (`+moduleAvecVersion(...)`, `script(src=...)`, `block append scripts`). Attention aux
  sélecteurs composés (`'.bouton#diagnostic'`) qui cassent si on retire une classe.
- **État piloté par le JS** : `.css('display', …)`, `.show()/.hide()`, `.prop('disabled')`,
  `.attr(...)`, `.addClass(...)`, `.trigger(...)`.
- **Sémantique de formulaire** : `<button>` natif dans un `form` = `type="submit"` par défaut ;
  `dsfr-button` = `type="button"` par défaut. Vérifier si un submit est attendu.
- **Styles** : règles CSS qui ciblent l'élément (`public/assets/styles/**`, `.bouton`,
  `.bouton-primaire`, l'id) — elles deviendront mortes ou devront viser l'hôte.
- **Attributs exotiques** : attributs custom (`idService`), `disabled` initial, `title`, `target`.
- **Atteignabilité pour les captures** : si une page n'est pas atteignable dans
  l'environnement `test_accessibilite` (données en mémoire), le signaler.

Présenter ce tableau à l'utilisateur **et attendre sa validation** avant toute modification.

### 3. Captures « avant »

Écrire (ou compléter) le scénario du lot dans `captures/scenarios/<lot>.json` :

```json
{
  "lot": "pug-dsfr-button",
  "pages": [
    {
      "nom": "404",
      "url": "/page-inexistante",
      "selecteur": "main [href='/tableauDeBord']"
    },
    {
      "nom": "session-expiree",
      "url": "/tableauDeBord",
      "connecteEnTantQue": "utilisateur@mss.fr",
      "script": "$('.rideau#deconnexion').trigger('afficheModale')",
      "selecteur": {
        "avant": "a#reconnexion",
        "apres": "dsfr-button#reconnexion"
      }
    }
  ]
}
```

- `connecteEnTantQue` : email d'un utilisateur de `test_accessibilite/donneesTestAccessibilite.ts`
  (`utilisateur@mss.fr` propriétaire des services v1 `1832e76a-…` et v2 `85b26710-…`,
  `superviseur@mss.fr`, `admin@mss.fr`).
  Ajouter un utilisateur dans ces données (et dans
  `src/adaptateurs/adaptateurPersistanceMemoireTestsAccessibilite.ts`) si un état n'est pas atteignable
  (ex. `cgu-obsoletes@mss.fr`).
- `script` : expression JS exécutée dans la page avant capture (ouvrir une modale).
- `clics` : liste de sélecteurs cliqués à la souris par Playwright, dans l'ordre (passer une étape,
  ajouter puis supprimer un élément). **Préférer `clics` à `script`** pour tout ce qui déclenche un
  comportement : c'est un vrai clic, donc ça vérifie aussi que le listener marche sur l'hôte du web component.
- `selecteur` : chaîne, ou `{ avant, apres }` si le sélecteur change. Préférer garder `id`/classe sur
  l'hôte du web component pour que le même sélecteur marche avant et après. Seuls les éléments du
  light DOM sont capturés (Playwright traverse le shadow DOM, le spec filtre les éléments internes).
- Le spec recharge la page à chaque viewport, ferme la visite guidée et attend la fin des animations
  CSS **et** jQuery (`:animated`).

**Toujours capturer l'« avant » de toutes les pages du scénario avant de modifier le code.** Pour
recapturer une seule page : `CAPTURES_PAGES=nom1,nom2` (n'efface que les captures de ces pages).

Puis lancer (le serveur de test est construit et démarré sur le port 3333 automatiquement) :

```bash
lsof -ti :3333 | xargs -r kill   # forcer un serveur à jour (sinon Playwright réutilise l'ancien)
CAPTURES_SCENARIO=.claude/skills/convertir-ui-kit/captures/scenarios/<lot>.json \
CAPTURES_PHASE=avant \
pnpm exec playwright test --config=.claude/skills/convertir-ui-kit/captures/playwright.captures.config.ts
```

Chaque page est capturée en **mobile (375), tablette (768) et desktop (1440)** : page entière

- chaque élément ciblé. Sortie : `test_accessibilite/screenshots/ui-kit/<lot>/avant/` (gitignoré).
  Regarder les captures (Read sur les PNG) pour vérifier qu'elles montrent bien l'élément.

### 4. Conversion

Appliquer la table de correspondance ci-dessous, en conservant `id` et classes utilisées par le JS.
Mettre à jour le JS/CSS repéré à l'étape 2. Supprimer le CSS devenu mort.

### 5. Captures « après » et comparaison

Même commande avec `CAPTURES_PHASE=apres` (après avoir tué le serveur sur 3333). Le test
« Comparaison avant / après » calcule le diff au pixel dans Chromium, écrit les images de diff
(`diff/`, pixels différents en rouge) et un `rapport.html` côte à côte, et affiche en console un
résumé avec des liens `file://`.

**Retour à l'utilisateur** : pour chaque capture, une ligne avec le statut et des liens
Markdown cliquables (`[avant](file:///…png) · [après](file:///…png) · [diff](file:///…png)`),
plus le lien vers `rapport.html`. Commenter chaque différence : attendue (nouveau style DSFR) ou
régression. Vérifier aussi le comportement (le `script` du scénario rejoue un clic, par exemple).

### 6. Contrôles CI — OBLIGATOIRES avant de rendre la main

Une conversion n'est **pas terminée** tant que les contrôles de la CI (`.github/workflows/node.js.yml`)
ne passent pas en local. Les lancer **soi-même**, à l'identique de la CI, et corriger jusqu'au vert :

```bash
lsof -ti :3333 | xargs -r kill
pnpm exec concurrently --group \
  --names prettier,eslint,eslint-svelte,tsc,tsc-tests,tsc-integration,tsc-a11y,svelte-check \
  "prettier --check ." \
  "eslint ." \
  "eslint -c svelte/eslint.config.js svelte" \
  "tsc --noEmit" \
  "tsc --noEmit -p test" \
  "tsc --noEmit -p test_integration" \
  "tsc --noEmit -p test_accessibilite" \
  "svelte-check --workspace svelte --fail-on-warnings"
pnpm exec vitest run $(git ls-files '*.spec.js' '*.spec.ts' '*.spec.mjs' \
  | grep -vE '^(test_accessibilite|test_integration)/' \
  | grep -vE 'Postgres|Powerpoint|metsAJourObservatoire')
pnpm test:a11y
pnpm test:integration
```

- Prettier en échec : `pnpm exec prettier --write <fichiers du lot>` (jamais sur tout le dépôt), puis relancer.
- Les fichiers de `.claude/` sont aussi contrôlés par `prettier --check .` (scénarios JSON, spec, SKILL.md).
- Vitest : **ne pas lancer les specs Postgres (pglite) et PowerPoint** : une conversion d'UI ne les
  concerne pas, et en suite complète ils tombent en timeout à cause de la charge (faux rouges). La commande
  ci-dessus les exclut (`--exclude` ne marche pas : les `projects` de `vitest.config.ts` l'écrasent).
  Tout échec restant est à corriger.
- Rapporter le résultat de chaque contrôle (✅ / ❌ + extrait de l'erreur) dans le retour à l'utilisateur.
- Si le lot est déjà commité, proposer un intitulé `fixup! …` pour les corrections.

### 7. Clôture

- Recompter le lot (le grep de l'étape 1 doit tomber à 0).
- Proposer un intitulé de commit `[SOIN] …`. **Un lot = une PR.**
- Rédiger la description de PR en Markdown, texte seul (les captures restent en local) : ce qui est
  converti, les comportements JS/CSS touchés, le tableau des écarts en % par page avec la nature
  du changement (style DSFR attendu ou régression), et ce qui reste à vérifier à la main.
- **Compléter ce skill** : ajouter à « Pièges rencontrés » tout ce qui a surpris pendant le lot.

## Table de correspondance

### Pug → web components

| Avant                              | Après                                                                              |
| ---------------------------------- | ---------------------------------------------------------------------------------- |
| `button.bouton` (primaire)         | `dsfr-button(label="…")` (kind `primary` par défaut)                               |
| `button.bouton.bouton-secondaire`  | `dsfr-button(label="…" kind="secondary")`                                          |
| `a.bouton(href=…)`                 | `dsfr-button(label="…" markup="a" href=…)`                                         |
| `a.bouton(href=… target="_blank")` | `dsfr-button(label="…" markup="a" href=… target="_blank")`                         |
| `a(href=…)` texte                  | `dsfr-link(label="…" href=…)`                                                      |
| Fil d'Ariane fait main (`a` + `>`) | `dsfr-breadcrumb(segments=JSON.stringify([{id, label, href}]))`                    |
| `table` (thead/tbody)              | `dsfr-table(caption=… no-caption multiline columns=JSON rows=JSON)` + slots `rich` |
| `input(type="checkbox")` + `label` | `dsfr-checkbox#id(label=… name=… checked)`                                         |

`dsfr-button` : attributs `label`, `kind` (`primary`, `secondary`, `tertiary`,
`tertiary-no-outline`, `inverted-*`), `size` (`sm`/`md`/`lg`), `id`, `title`, `disabled`,
`has-icon` + `icon` + `icon-place`, `markup` (`button`/`a`), `type`, `href`, `target`, `centered`.

### Svelte → composants Svelte du UI Kit

À compléter au premier lot Svelte (`import { DsfrButton } from '@lab-anssi/ui-kit'`).

## Pièges connus

- **Web component et jQuery** : `$('#id')` sélectionne l'hôte `dsfr-button` (light DOM) : `.on('click')`,
  `.css('display')` et `.prop('disabled', …)` fonctionnent sur l'hôte. Le `<button>` interne est dans
  le shadow DOM : ne pas le cibler.
- **`type` par défaut** : `dsfr-button` vaut `type="button"`, alors qu'un `<button>` natif dans un
  `form` soumet le formulaire. Mettre `type="submit"` si la soumission est voulue (le composant
  appelle alors `form.requestSubmit()`).
- **Styles maison** : `.bouton`, `.bouton-primaire`, `.bouton-secondaire` ne s'appliquent plus au
  rendu interne. Ne pas forcer le style de l'hôte pour imiter l'ancien bouton : le but est le style DSFR.
- **Svelte** : `Bouton` (lab-anssi) en mode Svelte ne transmet pas `onclick` ; préférer `DsfrButton`.
  Les callbacks des composants Svelte reçoivent la valeur (`onvaluechanged(coche: boolean)`),
  pas un `CustomEvent`.
- **Poids des bundles Svelte** : le premier composant du kit importé embarque ~395 ko (≈ 22 ko gzip)
  de CSS d'icônes inutile en mode Svelte (`utilitaires/icons-stylesheet.js`, `sideEffects` sur
  `**/*.css`). Correction attendue côté UI Kit avant les lots Svelte.

## Pièges rencontrés

### Lot `pug-dsfr-button`

- **⛔ Jamais de `git stash`** pour retrouver l'ancien code (un `push` raté suivi d'un `pop` applique
  une stash de Thibaud). Si une capture « avant » manque après coup, passer par un worktree jetable :
  ```bash
  WT=<scratchpad>/worktree-avant
  git worktree add --detach "$WT" HEAD
  ln -s "$PWD/node_modules" "$WT/node_modules"; ln -s "$PWD/svelte/node_modules" "$WT/svelte/node_modules"
  mkdir -p "$WT/.claude/skills" && cp -r .claude/skills/convertir-ui-kit "$WT/.claude/skills/"
  # dans $WT : lancer la capture avant avec CAPTURES_PAGES=…, puis recopier les PNG dans le dépôt
  rm "$WT/node_modules" "$WT/svelte/node_modules"; git worktree remove --force "$WT"
  ```
- **Page `erreur`** : `controleurPageErreur` est monté en `production` et en `test_accessibilite`
  (`src/mss.js`). La déclencher avec une URL mal encodée : `/service/%E0%A4%A/descriptionService`.
- **CGU (`#valider-cgu`)** : se connecter en `cgu-obsoletes@mss.fr` et ouvrir `/cgu`. Ne pas cliquer
  « Accepter » dans le scénario (ça modifie l'utilisateur pour les viewports suivants).
- **Fond coloré** : `kind="secondary"` est illisible sur le bandeau bleu des CGU ; utiliser `inverted-primary`.
- **Page 403** : se connecter en `superviseur@mss.fr` et ouvrir un service de `utilisateur@mss.fr`.
- **Session expirée** : `"script": "$('.rideau#deconnexion').trigger('afficheModale')"`.
- **Visite guidée** : elle s'ouvre sur le tableau de bord ; le spec la ferme. En mobile, son panneau
  latéral reste parfois visible derrière une modale : c'est identique avant/après, ce n'est pas une régression.
- **Bouton icône seule** : `has-icon icon="…" icon-place="only"` + `label` (nom accessible, masqué
  visuellement) + `title`.
- **Éléments ajoutables** : le bouton de suppression existe en deux versions, `button.icone-suppression`
  rendu en Pug et `div.icone-suppression` créé par `public/modules/saisieListeItems.js`. Les convertir
  ensemble, sinon les deux rendus divergent.
- **Bouton désactivé piloté de l'extérieur** : `#diagnostic` est rendu `disabled` puis réactivé par
  l'îlot Svelte `NiveauxDeSecurite` (`removeAttribute('disabled')`) et basculé par
  `enregistreRubrique.mjs` (`.prop('disabled')` + classe `en-cours-chargement`).
- **Contrôles CI** :
  - Ajouter un utilisateur au seed a11y ajoute un appel `hacheSha256` : mettre à jour le compteur de
    `src/adaptateurs/adaptateurPersistanceMemoireTestsAccessibilite.ts` dans
    `test/sel/inventaireHachagesSha256.spec.ts` (catégorie « aucun hash persisté »).
  - Tout fichier `*.spec.ts` est ramassé par vitest (projet `autres`), y compris sous `.claude/` : le spec
    Playwright du skill s'appelle donc `captures.playwright.ts`.
  - Les fichiers TS du skill sont lintés par `eslint .` : `eslint.config.cjs` les autorise à importer
    `@playwright/test` comme les tests a11y.
  - `pnpm test:a11y` dépasse le timeout de 15 s du `webServer` en local (il rebuild tout) : builder,
    démarrer `node dist/server.js` avec l'env de `playwright.accessibilite.config.ts`, puis lancer
    `pnpm test:a11y` (`reuseExistingServer`). Ce workflow ne tourne pas sur les PR (cron hebdo, déjà
    rouge sur `master`) : vérifier seulement qu'aucune violation du `test_accessibilite/rapport/violations.jsonl`
    ne vise un élément converti.

### Lot `pug-dsfr-link`

- **Fil d'Ariane** : `dsfr-breadcrumb` plutôt que des `dsfr-link`. Chaque segment exige un `id` (clé du
  `#each`) ; le dernier n'a pas besoin de `href` (il reçoit `aria-current="page"`). Sur fond bleu :
  `inverse`. Le tableau peut être partagé avec `+schemaFilAriane(filAriane)`, qui ignore `id`.
- **`button-label` obligatoire** : sous 48em le fil se replie derrière un bouton, rendu **vide** sans
  `button-label`. Mettre `button-label="Voir le fil d’Ariane"` et `button-aria-label="vous êtes ici :"`.
- **Marges** : le composant a 1rem au-dessus et 2rem (2,5rem ≥ 48em) en dessous, dans le shadow DOM. Pour
  les régler : attribut `has-margin-variant` + variable CSS sur l'hôte (elle traverse le shadow DOM),
  par ex. `--dsfr-breadcrumb-margin: 1rem 0`. La règle n'existe que dans le bundle des web components
  (`dist/webcomponents/lab-anssi-ui-kit.iife.js`), pas dans `DsfrBreadcrumb.svelte` : chercher là quand un
  attribut semble sans effet. Supprimer en même temps les marges / paddings / `gap` maison qui
  entouraient l'ancien fil. L'hôte est `inline` : `display: block` pour lui appliquer `max-width` / `margin: auto`.
- **Marge desktop ≠ mobile** : sous 48em le fil devient un bouton replié, il lui faut plus d'air sous lui.
  Valeurs retenues : documentation `0` en desktop / `0 0 1rem` sous 767px ; statistiques `1rem 0 0.5rem` /
  `1rem 0`. Vérifier l'écart fil ↔ titre sur les captures **mobile et desktop**.
- Les bandeaux bleus « fil d'Ariane + titre » maison ressemblent à `lab-anssi-bandeau-titre(fil-ariane=…)`
  (déjà utilisé par `article`, `conseilsCyber`, `listeMesures`) : candidat à un lot dédié.

### Lot `pug-dsfr-table`

- **Alimentation** : `dsfr-table` ne lit pas de `<table>` enfant. Passer `columns` (`{key, label, size?, rich?}`)
  et `rows` (objets indexés par `key`) en `JSON.stringify`. Les cellules sont rendues **en texte**.
- **Contenu riche** (lien, HTML) : `rich: true` sur la colonne (pas l'attribut global `rich`, qui crée un
  slot par cellule), puis un enfant `div(slot="cell:<key>:<index>")` par ligne (index à partir de 0).
  Le texte de `rows` sert de rendu de secours.
- **Ancres sur les lignes** : pas d'`id` possible sur un `tr`. Mettre l'`id` sur l'élément slotté
  (`span(slot=… id=…)`) : il est dans le light DOM, `#ancre` fonctionne toujours.
- **`caption` obligatoire pour l'a11y** : `caption="…" no-caption` (masqué visuellement).
- **Mobile** : `multiline` sans largeur rend les colonnes de texte très étroites (page × 1,7). Donner
  `size: 'md'` (200px) / `'lg'` (400px) aux colonnes longues ; le reste défile horizontalement.
- **Pages très hautes** : au-delà de 32 767 px, le diff canvas est impossible. Le spec l'indique
  (« trop haute pour le diff ») : comparer à l'œil en recadrant dans Chromium (ImageMagick refuse ces PNG).

### Lot `pug-dsfr-checkbox`

- **Événements** : le `change` de la case interne ne sort pas du shadow DOM. Écouter `valuechanged` sur
  l'hôte ; avec jQuery, l'état coché est dans `originalEvent.detail`. `.is(':checked')` ne marche pas sur
  l'hôte : lire le `detail` ou la propriété `checked`.
- **Libellé dynamique** : plus de `<label>` à remplir avec `.text()`, modifier l'attribut `label` de l'hôte.
- **État initial piloté par le JS** : `.prop('checked', …)` sur l'hôte.
- **`id` recopié** : le composant reporte l'`id` sur l'`input` interne. Playwright (qui traverse le shadow
  DOM) trouve alors 2 éléments : utiliser `.first()` pour cibler l'hôte. axe ne le signale pas en doublon.
- **`localStorage`** : le spec le vide avant chaque viewport, sinon un clic en mobile modifie l'état de
  départ en tablette et desktop.
