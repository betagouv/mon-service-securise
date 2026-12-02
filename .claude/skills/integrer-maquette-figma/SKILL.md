---
name: integrer-maquette-figma
description: >-
  Intègre une maquette Figma dans MonServiceSécurisé, qu'elle représente une
  section, un composant, un état d'interface, une évolution visuelle d'un écran
  existant ou un nouvel îlot Svelte. Utiliser dès qu'une URL Figma, un file key
  ou un node ID est fourni, ou qu'une implémentation fidèle à une maquette Figma
  est demandée. Si la cible est une nouvelle page publique (landing), utiliser
  plutôt `integrer-landing-page`.
---

# Intégrer une maquette Figma (MonServiceSécurisé)

Traduire le design dans la bonne cible sans imposer la création d'une page.
Préserver l'architecture existante (Pug serveur + îlots Svelte 5), le UI Kit Lab
ANSSI, le responsive et l'accessibilité.

## Déterminer la portée

Avant toute modification, identifier la cible :

- composant Svelte existant (`svelte/lib/**`) ;
- vue Pug existante (`src/vues/**`) ;
- nouvelle section d'un écran existant ;
- nouveau composant local à un îlot, ou partagé dans `svelte/lib/ui/` ;
- nouvel îlot Svelte monté dans une page Pug ;
- nouvelle page publique → skill `integrer-landing-page` (ne pas dupliquer ici
  le câblage route + vue + tests).

Pour un **nouvel îlot Svelte**, suivre la section « Branchement d'un composant
Svelte » du `CLAUDE.md` racine (entrée `.ts` dans `svelte/lib/<dossier>/`,
point de montage `#id`, `+composantSvelte`, `+donneesPartagees`,
`+feuilleDeStyleSvelte`).

Inspecter le code cible, les composants voisins et les styles existants avant
d'extraire quoi que ce soit de Figma. Ne pas créer de composant si une variante
existante couvre le besoin (`svelte/lib/ui/`, puis web components `dsfr-*` /
`lab-anssi-*`).

## Cadrer la maquette

1. Extraire `fileKey` et `nodeId` de l'URL (`node-id=6172-6974` → `6172:6974`).
2. Appeler `create_session` avec le `fileKey`, puis charger le skill
   `/figma-design-to-code` avant tout `get_design_context`.
3. Récupérer la capture globale et la structure (`get_screenshot`,
   `get_metadata`).
4. Repérer frames, sections, composants, états, tailles et ordre visuel.
5. Appeler `get_design_context` sur le node précis avant chaque fragment
   implémenté. Sa sortie est une **référence à adapter**, pas du code à coller.
6. Si Code Connect est présent, s'en servir comme indication d'API, puis
   vérifier dans le manifest installé. Ne pas copier aveuglément.

Si l'URL ou le node exploitable manque, demander l'élément précis manquant.

## Intégrer progressivement

Pour un écran ou une page importante, travailler section par section :

1. isoler le node de la section ;
2. identifier composants existants et web components disponibles ;
3. construire un markup sémantique ;
4. appliquer des styles scopés et responsive ;
5. proposer les validations ciblées ;
6. comparer le rendu avec la capture Figma ;
7. présenter le résultat et **attendre la validation** avant la section
   suivante (cf. « Revue par étapes » du `CLAUDE.md`).

Pas de pause imposée pour un micro-composant autonome. Pour un gros écran, ne
jamais dérouler toutes les sections sans contrôle visuel intermédiaire.

Si un comportement change (état, interaction, donnée), avancer en **TDD par
petits pas** : un test rouge, le code minimal, refactor, test suivant. Une simple
retouche visuelle sans comportement ne demande pas de test.

## Design system et assets

Lire [references/design-system-et-assets.md](./references/design-system-et-assets.md)
avant d'ajouter un web component, un token CSS, une image ou une illustration.

Règles impératives :

- ne jamais inventer de tag `dsfr-*` ou `lab-anssi-*`, ni d'attribut : vérifier
  dans le manifest installé ;
- dans Svelte, préférer les wrappers existants (`InputDSFR`, `TextareaDSFR`,
  `Bouton`, `Modale`, `Tableau`…) au web component brut ; les règles et pièges
  sont dans `svelte/CLAUDE.md` (pas de `bind:value` sur un `dsfr-*`, toujours
  fermer la balise, etc.) ;
- préférer un token CSS existant à une couleur codée en dur ;
- **SVG : ne pas les exporter soi-même depuis Figma.** Demander à l'utilisatrice
  l'asset précis (nom, usage) et attendre qu'elle l'ait déposé dans
  `public/assets/images/` ;
- inclure un SVG via `<img>` pointant sur `/statique/assets/images/…`, jamais en
  inlinant `<svg>` ;
- fournir un texte alternatif utile, ou `alt=""` pour une image décorative ;
- ne pas reproduire du texte dans une image quand du HTML convient.

## Style Svelte

Appliquer `svelte/CLAUDE.md` (Svelte 5 runes). En résumé :

- `$props()`, `$state()`, `$derived`, snippets et `{@render}` ; pas de syntaxe
  legacy (`export let`, `$:`, `on:click`, `<slot>`) ;
- `<script lang="ts">` avant le markup, puis `<style lang="scss">` avec nesting ;
- `rem` pour `font-size` / `line-height`, `px` pour le layout ;
- noms français explicites ; pas de styles inline, pas d'`!important`, pas de
  commentaires évidents ;
- extraire un composant local si un fragment se répète dans le même îlot ; ne le
  déplacer dans `svelte/lib/ui/` que s'il est réellement partagé.

## Style Pug

Appliquer `src/vues/CLAUDE.md` : 2 espaces, `block append styles|scripts`,
mixin local en haut de page, déplacé dans `fragments/` seulement s'il est
réutilisé ; styles dans `public/assets/styles/` (CSS natif, pas de SCSS).

## Vérifier la fidélité

Proposer les commandes et **laisser l'utilisatrice les lancer** :

- `pnpm test` (eslint + vitest) ;
- `pnpm test:types` si du TypeScript a changé ;
- `pnpm test:a11y` si une page couverte par `test_accessibilite/` est touchée ;
- `pnpm dev:back` (+ `pnpm build:front` ou `pnpm dev:front` pour un îlot Svelte)
  pour visualiser.

Puis vérifier visuellement :

- structure, espacements et alignements ;
- typographie et hiérarchie des titres ;
- couleurs et états interactifs ;
- mobile, tablette et desktop ;
- focus clavier, ordre de lecture et contraste ;
- absence de débordement et de régression autour de la cible ;
- rendu avec un contenu réaliste, y compris des textes longs.

Comparer la capture locale à la capture Figma. Documenter les écarts
intentionnels (accessibilité, contenu réel, limites techniques).
