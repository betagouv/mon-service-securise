# Objectif principal

On veut ajouter des "tags" sur les mesures d'un service.
Un tag est accroché à une mesure générale ou à une spécifique.
Une mesure générale peut être taguée même si elle n'a pas encore de statut.
Il est persisté.
Il n'appartient à aucun utilisateur.
Il faut être au moins en ECRITURE sur SECURISER pour pouvoir en ajouter un.

## Feature flag

Tout le chantier doit s'activer en même temps : quand le feature flag (dans adaptateurEnvironnement) `avecTagsMesures()` vaut true.
Var. env. : `FEATURE_FLAG_AVEC_TAGS_MESURES`.
Le flag est exposé au front (`reponse.locals.featureFlags`) pour que Svelte y accède.
Les routes `/tags-mesures` répondent 404 quand le flag est désactivé.

## Modèle de données

### Persistance

Les tags ne sont **pas** stockés dans le JSON chiffré du service. On crée une table dédiée `tags_mesures` :

| colonne       | type  | note                                              |
| ------------- | ----- | ------------------------------------------------- |
| `id_service`  | uuid  |                                                   |
| `type_mesure` | text  | `'generale'` ou `'specifique'`                    |
| `id_mesure`   | text  | id du référentiel (générale) ou UUID (spécifique) |
| `tags`        | jsonb | `string[]`, **en clair**                          |

Clé primaire `(id_service, type_mesure, id_mesure)`.
Une ligne dont les tags deviennent vides est supprimée.

### Le modèle `TagsMesures`

Un agrégat `TagsMesures` représente tous les tags des mesures **d'un service** (`idService` + les tags par mesure, générales et spécifiques).
Il porte la logique métier :

- `metsAJour(tuples, mesuresDuService)` : applique des tuples `{ idMesure, tags }`. `mesuresDuService` lui permet de déduire le type de chaque mesure (générale applicable ou spécifique existante) et d'ignorer les ID inconnus ;
- `renomme(avant, apres)` : renomme un tag sur toutes les mesures du service ;
- `supprime(tag)` : retire un tag de toutes les mesures du service ;
- `supprimeMesure(idMesure)` : oublie les tags d'une mesure (ex. suppression d'une spécifique) ;
- `tags()` : la liste dédoublonnée des tags du service ;
- il garde la trace des mesures modifiées (`modifications()` : `{ typeMesure, idMesure, tags }`), pour que la persistance n'écrive que ce qui a changé.

### Le dépôt `depotDonneesTagsMesures`

C'est lui qui lit et persiste l'agrégat :

- `tagsDuService(idService): Promise<TagsMesures>` ;
- `tagsDesServices(idsServices): Promise<TagsMesures[]>` ;
- `sauvegarde(tagsMesures, idUtilisateur)` : persiste `modifications()` (upsert, ou suppression de la ligne si les tags sont vides), puis publie l'événement de journal ;
- `lis(idUtilisateur): Promise<string[]>` (voir plus bas).

### Hydratation de `Service`

Rien n'empêche de construire un `Service` avec cet agrégat : le dépôt de services joint la table au moment de la lecture d'un service (`LEFT JOIN LATERAL` dans `servicesComplets`, comme `modelesDisponiblesDeMesureSpecifique`) et passe un `TagsMesures` au constructeur de `Service` (`service.tagsMesures`).
`Service` le transmet aux agrégats qui en ont besoin pour l'affichage (`Mesures`), sur le même modèle que `modelesDisponiblesDeMesureSpecifique`.
Les tags ne font **pas** partie de `donneesAPersister()` : ils ne finissent jamais dans le JSON chiffré du service, seul `depotDonneesTagsMesures` les écrit.
Les tags sont exposés au front via `enrichiesAvecDonneesPersonnalisees()` (générales applicables, avec ou sans statut, et spécifiques).

### Format d'un tag

C'est une string, sans cycle de vie. On trimme, on refuse les tags vides, longueur max 50, dédoublonnage à l'identique (sensible à la casse : « Prod » ≠ « prod »).

## API

Nouveau routeur, sur le modèle de :

```js
routes.use(
  '/groupes-services',
  middleware.verificationAcceptationCGU,
  routesConnecteApiGroupesServices({ depotDonnees })
);
```

Préfixe `/api/tags-mesures`.

### Modifier les tags d'une ou plusieurs mesures

`PUT /tags-mesures/service/:id`, avec `trouveService({ [SECURISER]: ECRITURE })`.
Body : `{ mesures: [{ idMesure, tags: string[] }] }`.
Chaque tuple donne **la liste complète** des tags de la mesure : elle peut en recevoir, en perdre ou en conserver. Un `tags: []` retire tous les tags.
Une seule route pour la ligne, le tiroir de la mesure et la multi-sélection.

La route délègue à l'agrégat, puis au dépôt :

```ts
const { service } = requete;
service.tagsMesures.metsAJour(tuples, service.mesures);
await depotDonnees.sauvegardeTagsMesures(service.tagsMesures, idUtilisateur);
```

C'est `TagsMesures` qui déduit le type de chaque mesure, ignore les ID inconnus et note les modifications. Le dépôt ne persiste que celles-ci.

### Lister les tags

`GET /tags-mesures` : la liste dédoublonnée et triée de tous les tags de toutes les mesures de tous mes services dont j'ai au moins le droit ÉCRITURE sur SÉCURISER.
Utilisé dès la phase 1 par le tiroir de choix de tags.
`depotDonneesTagsMesures.lis(idUtilisateur): Promise<string[]>`, fait en SQL (`DISTINCT jsonb_array_elements_text`) puisque les tags sont en clair.

### Créer une mesure spé : on accepte les tags

`POST /api/service/:id/mesuresSpecifiques` accepte un `tags` optionnel (ignoré si le flag est désactivé).
Après création de la mesure (id généré), on applique les tags via `service.tagsMesures.metsAJour(...)` puis `depotDonneesTagsMesures.sauvegarde(...)`.

## Cycle de vie des tags (hors JSON du service, donc à gérer explicitement)

- **Suppression d'un service** : on supprime ses lignes de `tags_mesures` (`persistance.supprime` du dépôt de services).
- **Suppression d'une mesure spécifique** : `tagsMesures.supprimeMesure(idMesure)` puis sauvegarde.
- **Duplication d'un service** : on recopie les lignes vers le nouveau service (les ID des mesures spécifiques sont conservés par `donneesADupliquer`).
- **Migration V1 → V2** : on reporte les tags des mesures générales V1 vers leurs équivalents V2 (`conversionMesuresV1versV2`, uniquement si `conservationDonnees`), puis on supprime les lignes V1.

## IHM

Tout ça est feature flaggué.

### Le tiroir dédié

Quand on parle du tiroir du choix de tags, c'est https://www.figma.com/design/3KfAhOnBGSK1b7eVZGYkne/-MSS--Tableau-de-bord?node-id=1009-10648&m=dev
La verison où on veut créer : https://www.figma.com/design/3KfAhOnBGSK1b7eVZGYkne/-MSS--Tableau-de-bord?node-id=1009-10667&m=dev
Si jamais le tag existe déjà, pas de problème : ce n'est qu'une string et on fera comme si le tag existant avait été coché.

### IHM sur une mesure

Dans la liste des mesures, 2 façons de choisir des tags :

- directement sur la ligne de mesure https://www.figma.com/design/3KfAhOnBGSK1b7eVZGYkne/-MSS--Tableau-de-bord?node-id=1009-12775&m=dev le "Ajouter des tags" ouvre le tiroir dédié
- dans le tiroir de la mesure, dans son entête https://www.figma.com/design/3KfAhOnBGSK1b7eVZGYkne/-MSS--Tableau-de-bord?node-id=1042-12923&m=dev
  - dans ce cas-là c'est plutôt un pop-over : https://www.figma.com/design/3KfAhOnBGSK1b7eVZGYkne/-MSS--Tableau-de-bord?node-id=1042-13039&sublayer-id=I1042-13039%3B12256-45721&m=dev

Attention : côté front, les mesures spécifiques sont indexées par position. Il faut remonter leur `id` pour l'API.

### IHM sur plusieurs mesures

On pourra cocher plusieurs lignes, et cliquer une nouvelle action "Taguer", qui ouvre le tiroir de choix de tags.
https://www.figma.com/design/3KfAhOnBGSK1b7eVZGYkne/-MSS--Tableau-de-bord?node-id=1009-12501&m=dev
Le tableau des mesures n'a pas encore de sélection multiple : on reprend le modèle du tableau de bord (`TableauDeServices.svelte`).

L'API de ça, c'est `PUT /tags-mesures/service/:id`, avec un tuple par mesure sélectionnée.

---

# Gestion de tous les tags

Ça vient dans un second temps.

### IHM

On veut un écran qui liste tous les tags accessibles à l'utilisateur (`GET /tags-mesures`).
On veut un nouvel onglet sur l'écran /profil/groupes
Le titre de cet écran devient "Mes groupes & tags".

### Modification sur tous les services

Sur l'écran, on peut renommer un tag. On veut alors que le tag soit modifié dans tous les services (ECRITURE sur SECURISER) de l'utilisateur.
On veut une route dédiée
`PATCH /tags-mesures/renomme`, dans le body `{ avant: …, apres: … }`
On veut que la route appelle le dépôt : `renomme(idUtilisateur, {avant, apres})`
Le dépôt :

- liste les services de l'utilisateur en ÉCRITURE sur SÉCURISER (dépôt d'autorisations) ;
- charge leurs `TagsMesures` (`tagsDesServices`), **sans** charger les `Service` complets ;
- appelle `tagsMesures.renomme(avant, apres)` sur chacun ;
- ne sauvegarde que ceux qui ont des `modifications()`.

Renommer vers un tag existant fusionne les deux (dédoublonnage dans la mesure). On refuse `apres` vide et `avant === apres`.

Même principe pour une éventuelle suppression globale d'un tag (`tagsMesures.supprime(tag)`).

## Journal

On va vouloir consigner dans le journal :

- assignation de tags à une mesure, `idUtilisateur, idService, idMesure`, une entrée par mesure modifiée
- un renommage de tags se traduit par une assignation côté journal

Événement de bus dédié (pas `EvenementMesureServiceModifiee`, pour ne pas déclencher complétude, notifications, indice cyber).

## Hors périmètre (à confirmer plus tard)

Filtre/recherche par tag dans le tableau, colonne tags dans l'export CSV, historique « Activité » de la mesure, écran de suppression globale d'un tag (le modèle sait déjà le faire).
