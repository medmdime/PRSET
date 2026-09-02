# PRSET — 15 · Le catalogue d'exercices embarqué

> Comment les ~400 exercices vivent sur le téléphone. Complète le fichier 05 (qui décrit les écrans)
> et le fichier 14 (qui décrit la synchronisation).

## 15.1 Le principe : le texte est livré, les pixels sont diffusés

C'est la seule décision structurante de ce fichier, et elle règle tout le reste.

Un GIF d'exercice correct pèse entre 200 Ko et 1 Mo. Quatre cents exercices, c'est **150 à 400 Mo** —
impossible à embarquer : l'App Store le refuserait de fait, et le poids de téléchargement est la
première cause d'abandon à l'installation.

Mais **le logger n'a jamais besoin d'un média**. Pour enregistrer une série, il faut un nom. Le média
ne sert que sur la fiche exercice, un écran de consultation.

D'où la ligne de partage :

| | Embarqué dans le bundle | Diffusé et mis en cache |
|---|---|---|
| Nom FR / EN, alias | ✓ | |
| Muscles, équipement, type de mesure | ✓ | |
| Poids de barre par défaut, alternative | ✓ | |
| Instructions numérotées | ✓ *(voir 15.6)* | |
| GIF / vidéo, vignette | | ✓ Storage + CDN, cache disque |
| Silhouette anatomique | ✓ *(SVG, une seule pour toute l'app)* | |

**Conséquence :** l'app est intégralement fonctionnelle hors ligne sans avoir téléchargé une seule
image. Un utilisateur qui installe PRSET dans le métro peut chercher un exercice, créer une routine et
logger une séance complète. C'est exactement la promesse du fichier 00 §3.1.

## 15.2 Ce que pèse vraiment le catalogue

Format compact, clés courtes — ce fichier n'est jamais lu par un humain.

```json
{
  "id": "developpe-couche-barre",
  "fr": "Développé couché",
  "en": "Barbell Bench Press",
  "q":  "developpe couche barre barbell bench press dc",
  "m":  "pectoraux",
  "s":  ["triceps", "epaules"],
  "e":  "barre",
  "t":  "weight_reps",
  "bar": 20,
  "alt": "developpe-couche-halteres"
}
```

| | Par exercice | × 400 | Gzippé |
|---|---|---|---|
| Ligne de catalogue (ci-dessus) | ~200 o | **80 Ko** | ~25 Ko |
| Instructions FR + EN | ~600 o | ~240 Ko | ~70 Ko |
| **Total embarqué** | | **~320 Ko** | **~95 Ko** |

Trois cent vingt kilo-octets. C'est moins qu'une seule photo de l'app. Il n'y a **aucune raison de
paginer, d'indexer ou de mettre en base SQLite** : le catalogue est un `require()` de JSON, chargé une
fois au démarrage et gardé en mémoire.

## 15.3 La recherche — le vrai travail

Le fichier 05.1 demande une recherche « instantanée, tolérante aux fautes, FR + EN ». Concrètement,
toutes ces saisies doivent trouver *Développé couché* :

`développé couché` · `developpe couche` · `developper couche` · `bench` · `bench press` · `dc` ·
`couché` · `DÉVELOPPÉ`

Sur 400 lignes, aucune bibliothèque n'est nécessaire. Deux mécanismes suffisent.

### a) Une clé normalisée, calculée au build

Le champ `q` est pré-calculé — **jamais au runtime**, jamais à chaque frappe :

1. minuscules
2. `normalize('NFD')` puis suppression des diacritiques → `développé` devient `developpe`
3. tirets et ponctuation remplacés par des espaces
4. concaténation : nom FR + nom EN + tous les alias

### b) Une liste d'alias écrite à la main

C'est du travail de données, pas de code, et c'est ce qui fait la différence entre une recherche qui
marche et une qui frustre. Par exercice : le nom anglais, les abréviations de salle (`dc`, `sdt`,
`rdl`), les synonymes régionaux, les fautes fréquentes.

### c) L'ordre de correspondance

```
1. égalité exacte sur q
2. un token de la requête préfixe un token de q      ← couvre 95 % des cas
3. sous-chaîne dans q
4. Levenshtein ≤ 2, uniquement sur les tokens ≥ 4 caractères
```

Le tri final applique ensuite « Fréquents » puis « Récents » (fichier 05.1) : **un exercice que
l'utilisateur fait toutes les semaines doit remonter avant un homonyme du catalogue.**

### d) La même liste sert deux fois

**L'insight qui économise une semaine.** L'import CSV Hevy / Strong (fichier 14 §14.7) doit faire
correspondre `"Bench Press (Barbell)"` à un exercice PRSET. C'est exactement le problème de la
recherche : on normalise la chaîne du CSV avec la même fonction, on la confronte au même champ `q`.

Les correspondances certaines passent seules ; les ambiguës tombent dans l'écran de résolution
manuelle. **Une seule chose à construire, utilisée aux deux endroits** — et chaque exercice résolu à la
main par un utilisateur est un alias candidat pour la version suivante du catalogue.

## 15.4 D'où viennent les données — et le piège de la licence

C'est la décision à ne pas prendre à la légère : une mauvaise licence sur le catalogue contamine le
cœur du produit et ne se défait pas.

### Le piège général des « bases gratuites avec GIF »

La plupart des dépôts GitHub qui promettent des milliers de GIF d'exercices sont des **ré-hébergements
d'assets commerciaux**, republiés sous une licence que l'auteur n'avait pas le droit d'accorder.

Exemple vérifié — `omercotkd/exercises-gifs` déclare une licence **MIT**, et écrit dans le même README :

> « I do not own any of the content in this repository. All rights belong to the original creators and
> dataset owner. »

Une licence MIT posée sur du contenu qu'on ne possède pas **ne vaut rien**. L'utiliser en production,
c'est de la contrefaçon avec une trace publique de la connaissance du problème. Règle simple :
**si un dépôt ne nomme pas le titulaire des droits sur les médias, on ne l'utilise pas.**

### La bonne trouvaille : `hasaneyldrm/exercises-dataset`

Le seul dépôt trouvé qui sépare honnêtement les deux couches — et c'est ce qui le rend utilisable.

- **1 324 exercices**, GIF 180 × 180 + vignettes
- **Instructions pas à pas en 10 langues, dont le français**
- Métadonnées : catégorie, partie du corps, équipement, muscle cible, muscles secondaires
- Schéma proche de celui du §15.2 (`id`, `name`, `equipment`, `muscle_group`,
  `secondary_muscles`, `target`, `gif_url`…)

Licence, textuellement :

> « Code, tooling, dataset structure, and instruction text are released under the **MIT License**.
> Exercise media (images & GIFs) is **© Gym visual** and redistributed here with permission, at
> 180×180 resolution. […] obtain your own license there before reusing the media. »

**Donc : les données et les instructions françaises sont gratuites et réutilisables ; les GIF ne le
sont pas.** C'est exactement la ligne de partage du §15.1, et elle tombe bien.

### Les médias : licence GymVisual

| | |
|---|---|
| Autorisé | Usage dans une app iOS / Android commerciale, perpétuel, mondial, **sans attribution** |
| Interdit | Revendre ou redistribuer les fichiers bruts · les proposer au téléchargement · les verser à une plateforme d'IA |
| Prix indicatif | Illustrations ~3 $ l'unité, ~0,75 $ à partir de 10 · vidéos ~10 $, ~6 $ à partir de 5 · packs en gros disponibles |

Pour les ~400 exercices retenus, l'ordre de grandeur est de **quelques centaines d'euros en une fois**
sur les illustrations. C'est le poste le moins cher du projet, et le seul qui protège juridiquement.

**Conséquence d'implémentation, à ne pas rater :** « interdit de proposer au téléchargement » signifie
que le bucket Storage qui sert les GIF **ne doit pas être public et listable**. Les servir à l'app est
un usage ; exposer la bibliothèque entière en accès libre est une redistribution. URLs signées, ou
bucket privé derrière le CDN.

### Alternatives média

| Source | Modèle | Note |
|---|---|---|
| **GymVisual** | À l'unité / en pack | Titulaire des droits sur le jeu `hasaneyldrm`. Le chemin le plus direct. |
| **Exercise Animatic** | Bundle ~2 000 vidéos, licence à vie | Forfait unique, à comparer si l'on vise large. |
| **ExerciseDB** | Abonnement ~10–25 $/mois | Affichage autorisé, redistribution du jeu brut interdite. Dépendance récurrente. |

### Sources de données écartées

| Source | Licence | Verdict |
|---|---|---|
| **free-exercise-db** (yuhonas) | Domaine public | ✅ Utile en complément : ~800 exercices, EN, aucune obligation. Photos, pas de GIF. |
| **wger** | Catalogue en **CC-BY-SA 4.0** | ⛔ *Share-alike* : tout dérivé doit être republié sous la même licence. Le catalogue est le différenciateur — on ne le rend pas obligatoirement partageable. |
| Dépôts « MIT » sans titulaire nommé | Sans valeur | ⛔ Voir ci-dessus. |

### Le français existe déjà — mais il est à relire, pas à recopier

Le jeu `hasaneyldrm` fournit des instructions françaises pour 1 324 exercices. **Elles sont presque
certainement issues d'une traduction automatique** : c'est précisément ce qui produit
« *Presse de banc à barre* » et fait fermer l'app à un pratiquant français.

Mais relire et corriger vaut mieux que rédiger : le pipeline devient

1. **Structure et instructions** importées de `hasaneyldrm` (MIT).
2. **Réduction à ~400** — on coupe les variantes marginales. Un catalogue de 1 300 entrées dont les
   deux tiers sont des doublons subtils rend la recherche *pire*, pas meilleure.
3. **Noms français réécrits un par un** avec le vocabulaire de salle réel. Aucune traduction
   automatique n'est acceptable ici : c'est ce que l'utilisateur lit cent fois par séance.
4. **Instructions françaises relues**, pas réécrites — sauf pour les grands mouvements, où l'on rédige.
5. **Alias** saisis dans la foulée (§15.3 b).
6. **GIF** achetés chez GymVisual pour les 400 retenus, ré-encodés et servis depuis Storage.

Estimation révisée : **une à deux semaines** de travail de données au lieu de deux à trois. Le gain
vient des instructions ; les noms, eux, restent à écrire à la main.

## 15.5 Vocabulaire contrôlé — verrouillé, pas libre

Trois champs sont des **énumérations fermées**. Les laisser en texte libre casse des fonctionnalités
entières, et le constat arrive toujours trop tard.

| Champ | Valeurs | Ce qui casse si c'est libre |
|---|---|---|
| `m` / `s` — muscles | Les 16 groupes du fichier 05.1 | **La silhouette anatomique** (fichiers 05.2a, 03.10, 06) associe des régions SVG à ces clés exactes. Une valeur hors liste = un muscle qui ne s'allume jamais. |
| `e` — équipement | Les 9 du fichier 05.1 | Les chips de filtre. |
| `t` — type de mesure | `weight_reps` · `reps` · `assisted` · `duration` · `cardio` | **Les colonnes du logger** (fichier 03.4). Une erreur ici, et l'exercice s'affiche avec les mauvais champs de saisie. |

`t` est, après le nom, **le champ le plus important du catalogue**. Il faut le vérifier exercice par
exercice à la relecture : c'est lui qui décide de ce que l'utilisateur voit pendant sa séance.

Les exercices personnalisés (fichier 05.3) sont contraints aux mêmes énumérations — le formulaire
n'offre que des listes déroulantes, jamais de champ libre.

## 15.6 Instructions : les 150 d'abord

Rédiger 3 à 6 étapes plus les erreurs fréquentes, en français, pour 400 exercices, c'est un livre.

Priorisation retenue :

- **~150 exercices** couvrent la quasi-totalité des séances réelles (les grands mouvements et leurs
  variantes courantes). Ils partent avec des instructions complètes.
- Les autres partent avec nom, muscles, équipement et média. L'onglet « À propos » affiche alors la
  silhouette et l'alternative suggérée, sans bloc d'instructions — **pas un état vide, une fiche plus
  courte.**
- Les instructions manquantes arrivent ensuite par sync delta, sans mise à jour de l'app.

## 15.7 Versionnement et deltas

Le serveur est la source de vérité ; le bundle en est un **instantané**.

```
Postgres (table exercises, owner_id is null)
   │  script d'export au build
   ▼
assets/catalog.v12.json   ──embarqué dans l'app──▶  téléphone
                                                      │
                          delta au démarrage ─────────┘
```

- L'app embarque `catalog.vN.json` et retient `last_catalog_sync`.
- Au démarrage (opportuniste, jamais bloquant) :
  `select * from exercises where owner_id is null and updated_at > last_catalog_sync`
- Le résultat est fusionné dans une **surcouche MMKV**. Catalogue effectif = bundle + surcouche.
- Une entrée retirée du catalogue porte `deleted_at` : elle disparaît de la bibliothèque mais **reste
  résoluble**, sinon les séances passées perdraient le nom de leur exercice.
- À chaque mise à jour de l'app, un `catalog.vN+1.json` frais est embarqué et la surcouche est purgée.

**Le catalogue complet n'est jamais retéléchargé.** Un correctif de faute de frappe = une ligne
transférée.

## 15.8 Catalogue et exercices perso : un seul index

Deux origines, deux modes de stockage, **une seule liste à l'écran** (fichier 05.1).

| | Catalogue | Perso |
|---|---|---|
| `owner_id` | `null` | ID Clerk |
| Stockage local | bundle + surcouche MMKV | Legend-State (synchronisé) |
| Modifiable | non | oui |
| Suppression | soft delete serveur | **archivage** — l'historique reste intact (fichier 05.3) |
| Limite | — | 15 en gratuit (fichier 10) |

L'index de recherche est l'**union des deux**, reconstruit au démarrage et à chaque création d'exercice
perso. Un exercice perso porte le badge « Perso » et remonte avant un homonyme du catalogue : si
l'utilisateur a pris la peine de le créer, c'est celui qu'il veut.

## 15.9 Les champs qu'on oublie et qu'on regrette

- **`bar`** — poids de barre par défaut (20 kg olympique, 15 kg barre femme, 10 kg barre EZ, `null`
  pour les haltères). Alimente la calculatrice de plaques (fichiers 03.6 et 13.9). Sans ce champ, la
  calculatrice suppose 20 kg partout et se trompe sur chaque exercice à barre EZ.
- **`alt`** — l'alternative suggérée du fichier 05.2a. Un seul ID suffit ; la réciproque n'a pas besoin
  d'être vraie.
- **`s` — muscles secondaires** — indispensable à la silhouette (primaires en couleur pleine,
  secondaires hachurés). Souvent bâclé à la saisie ; il se voit immédiatement à l'écran de résumé.
- **`media`** — une **clé**, jamais une URL. Le CDN, le format et la taille doivent pouvoir changer
  sans réécrire le catalogue ni republier l'app.

## 15.10 Le test de recette

Avant de considérer le catalogue livrable :

- [ ] Les 20 exercices les plus courants se trouvent **sans accent et sans faute** (`developpe couche`,
      `souleve de terre`, `tirage horizontal`).
- [ ] `bench`, `squat`, `deadlift`, `row` trouvent leur équivalent français.
- [ ] Chaque exercice a un `t` **vérifié à la main** — c'est lui qui décide des colonnes du logger.
- [ ] Aucun muscle hors des 16 groupes : la silhouette s'allume pour **tous** les exercices.
- [ ] Un export Hevy réel se mappe automatiquement à plus de 90 %.
- [ ] Mode avion, cache vidé : recherche, filtres, création de routine et séance complète fonctionnent.
      Seules les vignettes manquent, remplacées par un placeholder — jamais par un écran d'erreur.
