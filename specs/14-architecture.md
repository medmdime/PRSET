# PRSET — 14 · Architecture & mise sur le marché

> Décision d'architecture, orientée **temps de mise sur le marché** et **zéro infrastructure à gérer**.
> Contrainte structurante : l'app est *local-first* (fichier 00, §3.1).

## 14.1 La décision qui compte n'est pas celle qu'on croit

Le choix Convex / Supabase paraît central. Il ne l'est pas : **ni l'un ni l'autre n'est un moteur de
synchronisation local-first**. Ce sont tous les deux des bases serveur-autoritaires. La vraie question
est : *qui possède la base locale et la boucle de sync ?*

C'est ce composant-là qui décide du délai de mise sur le marché, parce que c'est le seul qu'on ne peut
pas remplacer plus tard sans réécrire l'app.

## 14.2 Décision : **Supabase + Legend-State v3**

Trois raisons, par ordre de poids.

### 1. PRSET est une app de statistiques déguisée en carnet

Regarde les fichiers 05 et 06 : 1RM estimé (Epley) par série, volume par séance, records par exercice,
meilleures reps par palier de charge, heatmap d'assiduité, silhouette musculaire, streaks.

En Postgres, ce sont des requêtes SQL avec fonctions de fenêtrage — une vingtaine de lignes chacune,
écrites une fois. En Convex (base documentaire, pas de SQL), chacune devient une fonction TypeScript qui
parcourt des index et agrège en mémoire, avec une pagination à gérer à la main et un composant
`aggregate` à câbler. Sur une app dont la moitié de la valeur est de l'agrégation, l'écart se compte en
semaines.

### 2. L'offline de Convex n'est pas encore prêt à porter une V1

Convex a un moteur offline officiel, **Curvilinear**, en *alpha*. Et **PowerSync** supporte Convex en
release *expérimentale*. Les deux sont crédibles à terme ; aucun des deux n'est un socle sur lequel
lancer un produit dont la promesse n°1 est « valider une série sans réseau ».

Côté Supabase, le chemin est balisé : Legend-State v3 a un plugin Supabase officiel, documenté par
Supabase eux-mêmes, qui fait exactement le travail — application optimiste locale, file d'attente
persistée entre les sessions, retry jusqu'à réussite, sync des diffs uniquement, realtime, soft deletes.

> **Nuance ajoutée au moment de l'implémentation (étape 1).** Il faut être honnête sur l'asymétrie :
> Legend-State v3 est lui aussi **en beta** — `3.0.0-beta.48`, publiée le 12 juillet 2026, et la
> version `latest` sur npm reste la v2. Le paragraphe ci-dessus opposait un peu vite « alpha » à
> « balisé ».
>
> L'écart réel n'est pas beta contre alpha, il est celui-ci : le plugin Supabase de Legend-State
> **existe, tourne en React Native, et est documenté par Supabase**, avec des publications régulières
> depuis deux ans ; Curvilinear, lui, **ne supporte pas React Native du tout** — c'est de
> l'IndexedDB, donc du web. Pour une app mobile, ce n'est pas un écart de maturité, c'est un écart
> de périmètre. La décision tient, mais elle repose sur une dépendance beta : c'est le risque le plus
> concret du projet, et il vit sur l'étape qui n'est pas rattrapable (§14.8, étape 2).

### 3. Le reste de la V1 est déjà dans la boîte

| Besoin | Fichier | Fourni par |
|---|---|---|
| Auth e-mail + Apple + Google | 01 | **Clerk** (voir §14.5 bis) |
| Photos de progression, avatars, médias de séance | 07 · 02 | Supabase Storage |
| Import CSV Hevy / Strong | 00 §8.5 | `copy` Postgres + table de mapping |
| Feed social, follows, likes | 08 | Postgres + RLS |
| Notifications push | 03.9 | Expo Push + Edge Function |

## 14.3 Ce qui vit hors ligne, et ce qui ne vit pas hors ligne

C'est **la** décision technique de l'app, et elle neutralise la seule vraie faiblesse de Legend-State
(l'état vit en mémoire et se persiste dans un magasin clé-valeur, pas dans SQLite — il ne faut donc pas
lui confier des années d'historique).

L'insight : **le logger n'a jamais besoin de tout l'historique.** Il a besoin de la séance en cours, des
routines, du catalogue d'exercices, et de la performance précédente par (exercice, n° de série).
C'est un ensemble petit et borné.

| Donnée | Mode | Pourquoi |
|---|---|---|
| Séance active + ses séries | **Local d'abord, sync en fond** | Doit survivre au crash, au kill, au métro. |
| Routines, dossiers | **Local d'abord** | On démarre une séance sans réseau. |
| Catalogue d'exercices (~1 000) | **Livré avec le bundle** + sync des deltas | Immuable à 99 %. Aucune raison de le télécharger. |
| Exercices personnalisés | **Local d'abord** | Peu nombreux, créés hors ligne. |
| `last_performance` par (exercice, série) | **Local d'abord** | C'est ce qui remplit les placeholders. Vue matérialisée côté serveur, table plate côté client. |
| Records personnels | **Local d'abord** | Détection de PR en direct pendant la séance. |
| Historique > 3 mois | En ligne, avec cache | Consulté, pas édité. |
| Feed, profils, commentaires | En ligne, avec cache | Sans réseau, on affiche le cache et un bandeau. |
| Photos de progression | Upload différé | File d'attente, retry, comme le reste. |

Règle : **si ça se modifie pendant une séance, c'est local d'abord. Sinon, en ligne avec cache.**

## 14.4 Conflits

Le fichier 00 §7 demande du *last-write-wins* champ par champ avec `updated_at` + `device_id`.

Traitement retenu, plus simple et suffisant :

- **LWW au niveau de la ligne**, sur `updated_at`. Une série est éditée par un seul appareil à la fois
  dans la vraie vie ; le champ par champ résout un problème qui ne se pose pas.
- Toutes les tables portent `updated_at`, `device_id`, `deleted_at` (soft delete — indispensable, sinon
  une suppression hors ligne est ressuscitée par la sync).
- **Une seule séance active par compte**, imposée côté serveur par un index unique partiel. En cas de
  conflit, la plus récente gagne et l'autre est conservée en brouillon (fichier 00 §3.14).
- Les records sont **recalculés côté serveur** après sync, jamais fusionnés. C'est une dérivée, pas une
  donnée : la recalculer est toujours juste, la fusionner ne l'est jamais.

## 14.5 Stack complète

| Couche | Choix | Note |
|---|---|---|
| App | **Expo SDK 57** + expo-router | Dev builds via EAS. |
| État + sync | **Legend-State v3** + plugin Supabase | Persistance MMKV. **Encore en beta** — voir §14.2. |
| Identité | **Clerk** | `@clerk/expo` (Core 3). Zéro module natif. Voir §14.5 bis. |
| Backend | **Supabase** | Postgres, Storage, Realtime, Edge Functions. **Auth non utilisée.** |
| Motion | **Reanimated 4** + Gesture Handler 2 | Non négociable : le fichier 11.7 exige des springs interruptibles. |
| Graphiques | **React Native Skia** | Le curseur 1:1 du fichier 11.9 est impossible en SVG. |
| Paiement | **RevenueCat** | Ne jamais écrire soi-même la logique StoreKit / Play Billing. |
| Crash + produit | **Sentry** + **PostHog** | Dès la V1 (fichier 00 §4). |
| Push | **Expo Notifications** | + Live Activity iOS : voir §14.7. |

Aucun serveur à administrer. Cinq tableaux de bord, zéro machine.

## 14.5 bis · L'identité — Clerk

### La contrainte qui ferme le débat

La vitesse de l'app vient de ce que **Legend-State parle directement à Supabase, avec RLS**. Ça n'est
possible que si Supabase sait vérifier lui-même le token du fournisseur d'identité. Sinon il faut
proxyfier par un serveur maison, on perd le plugin, et on perd des semaines.

Supabase a un support natif pour **exactement cinq** fournisseurs : Clerk, Firebase Auth, Auth0,
AWS Cognito, WorkOS. Exigence : JWT signés en asymétrique, exposés via un *OIDC Issuer Discovery URL*,
avec un `kid` en en-tête. Tout le reste — Better Auth compris, qui coche pourtant la case
technique — imposerait le proxy. Hors sujet pour une V1.

### Décision : Clerk

Le critère qui tranche n'est ni le prix ni la liste de fonctionnalités, c'est **la quantité de
configuration native à porter dans l'app**.

Clerk fait passer Apple et Google par `expo-web-browser` (`useSSO()`). Conséquences concrètes :

- **Aucun package natif à installer** — ni `@react-native-google-signin/google-signin`, ni
  `@invertase/react-native-apple-authentication`.
- **Aucun `google-services.json`, aucune empreinte SHA-1** dans la configuration de build.
- **En développement, Clerk fournit ses propres identifiants OAuth partagés** : Google fonctionne sans
  avoir ouvert la console Google Cloud. La configuration console n'arrive qu'en production, côté
  dashboard, une seule fois.
- **Mot de passe oublié, vérification d'e-mail, magic link, suppression de compte** : des hooks, avec
  les e-mails hébergés. Pas de gymnastique deep-link / PKCE à écrire — c'est précisément là que
  Supabase Auth est pénible en Expo.

C'est la raison pour laquelle Firebase Auth est écarté malgré un coût plus bas :
`@react-native-firebase/auth` est un module natif, donc exactement le travail qu'on cherche à éviter.

### WorkOS — sérieux, mais pas pour cette app

| | **Clerk** | WorkOS AuthKit |
|---|---|---|
| Gratuit jusqu'à | ~50 k MAU | **1 M MAU** |
| Au-delà | ~0,02 $/MAU | ~2 500 $ / M MAU |
| Flux mobile | navigateur in-app, hook dédié | navigateur in-app, PKCE |
| SDK Expo | `@clerk/clerk-expo`, maintenu | exemples officiels + package communautaire |
| Orientation | grand public | **B2B** — SSO, SCIM, annuaires |
| Social listé | Apple, Google, etc. | Google, GitHub, Microsoft |

L'écart de prix est spectaculaire — 1 million de MAU gratuits contre 50 000 — et sur un freemium sans
publicité ce n'est pas rien. Mais WorkOS est taillé pour le B2B : sa valeur est dans le SSO d'entreprise
et la synchronisation d'annuaires, dont PRSET n'a aucun usage. Côté mobile grand public, il n'y a pas
d'équivalent maintenu de `@clerk/clerk-expo`, et la gestion des flux de compte (mot de passe oublié,
vérification) n'a pas la même finition.

**À reconsidérer si — et seulement si — la base gratuite dépasse quelques dizaines de milliers de
comptes actifs.** À ce stade, c'est un problème de succès, et la migration reste bornée (voir plus bas).

### Sign in with Apple : le navigateur passe la revue

Apple impose d'offrir *Sign in with Apple* dès qu'un autre login social est proposé (règle 4.8), mais
**n'impose pas la feuille native**. Le flux par navigateur in-app passe la revue.

À savoir tout de même : la feuille native (Face ID, un tap, pas de navigateur) est sensiblement plus
soignée, et PRSET vise le niveau de finition d'une app Apple. Clerk supporte **les deux** — on démarre
avec le hook, et on bascule Apple en natif plus tard si l'écart se voit. C'est une amélioration
isolée, pas une refonte.

> **Vérifié à l'étape 1**, dans le paquet installé plutôt que dans la documentation. La bascule est
> bien isolée, et son coût est maintenant chiffré :
>
> | Flux | Chemin | Coût |
> |---|---|---|
> | Navigateur, les deux fournisseurs | `useSSO()` | **zéro module natif** — c'est le point de départ |
> | Apple natif (Face ID) | `useSignInWithApple` (`@clerk/expo/apple`) | ajouter `expo-apple-authentication`, **iOS uniquement**, + un rebuild |
> | Google natif | `useSignInWithGoogle` (`@clerk/expo/google`) | ajouter `@clerk/expo-google-signin` **et son plugin de config** |
>
> Ces deux paquets sont des *peer dependencies optionnelles* : rien à installer tant qu'on reste sur
> `useSSO()`. Sur non-iOS, `useSignInWithApple` lève d'ailleurs volontairement une erreur qui renvoie
> vers `useSSO()`.
>
> Lecture : passer **Apple** en natif est peu coûteux et purement additif. Passer **Google** en natif
> réintroduit exactement le module natif que §14.5 bis cherche à éviter — donc on ne le fera pas.

### Le paquet a changé de nom — Core 3

`@clerk/clerk-expo` est **déprécié**. Le paquet est désormais **`@clerk/expo`** (Core 3, SDK Expo ≥ 53).
Trois différences qui se voient dès la première ligne de code :

- `publishableKey` est **obligatoire** sur `<ClerkProvider>` et doit être passé explicitement : les
  variables d'environnement lues depuis `node_modules` ne sont plus inlinées dans les builds de
  production React Native.
- Le `tokenCache` s'importe de `@clerk/expo/token-cache` (il s'appuie sur `expo-secure-store`).
- **L'export `Clerk` a disparu.** Le token ne s'obtient plus que via `useClerk()`, donc depuis l'arbre
  React — alors que le client Supabase est un singleton de module créé avant le premier rendu. D'où le
  petit composant-pont `<SupabaseAuthBridge>` (`mobile/src/components/`), qui donne au client de quoi
  lire le token courant puis n'ouvre la sync qu'une fois ce token disponible. Le code du §14.5 bis
  ci-dessous décrit toujours le bon mécanisme ; c'est seulement la *provenance* de `getToken()` qui
  change.

### Deux conséquences à ne pas découvrir en route

**1. Les identifiants utilisateur ne sont plus des UUID.** Un ID Clerk ressemble à `user_2abc…` : c'est
du texte. Toutes les colonnes `user_id` du schéma sont en `text`, pas en `uuid`. À décider à la
première migration — le changer après coup touche chaque table et chaque policy.

**2. Il n'y a plus de table `auth.users`, donc plus de trigger de création de profil.**

- **Retenu pour la V1 :** *upsert paresseux* du profil au premier lancement, depuis le client. Aucun
  webhook, rien à héberger.
- Un webhook Clerk `user.deleted` → Edge Function reste **nécessaire** : la suppression de compte en
  self-service est une exigence produit (fichier 09), et elle doit purger les données côté Supabase.

### Câblage

L'ancienne intégration Clerk ↔ Supabase — celle qui a donné au couple sa mauvaise réputation —
exigeait de **confier le secret JWT du projet Supabase à Clerk**, avec un token à récupérer avant
chaque requête. Elle est **dépréciée depuis le 1ᵉʳ avril 2025**. Le mécanisme actuel est différent :

1. **Clerk** → page *Connect with Supabase* : ajoute le claim `role: "authenticated"` aux tokens de session.
2. **Supabase** → *Authentication · Third-Party Auth* : déclarer le domaine Clerk. Même valeur dans
   `supabase/config.toml` pour le local.
3. **Client** : le token de session Clerk *est* celui envoyé à Supabase. Aucun secret partagé, aucun
   aller-retour supplémentaire, et les policies RLS s'appliquent partout — base, Storage, Realtime.

```ts
// Une seule instance, partagée avec Legend-State — qui hérite donc de l'auth.
export const supabase = createClient(URL, ANON_KEY, {
  accessToken: async () => (await getToken()) ?? null,   // getToken() vient de @clerk/clerk-expo
});
```

### Sortie de secours

`requesting_user_id()` (§14.6) isole le claim dans une seule fonction. Changer de fournisseur plus
tard, c'est : réécrire cette fonction, migrer les identifiants, refaire l'écran de login. Pas une
refonte des policies ni du schéma.

## 14.6 Schéma Postgres — le cœur

```sql
-- Toutes les tables portent ce trio.
-- updated_at TIMESTAMPTZ, device_id TEXT, deleted_at TIMESTAMPTZ

-- L'identité vient de Clerk : l'ID est du TEXTE (« user_2abc… »), pas un UUID.
create table profiles (
  id text primary key,                          -- = claim `sub` du token Clerk
  username text unique not null,
  display_name text, bio text, avatar_url text,
  is_private boolean not null default false,
  units text not null default 'metric',
  weekly_goal int
);

-- Le claim qui identifie l'appelant, isolé dans une fonction :
-- si l'on change un jour de fournisseur d'identité, une seule ligne bouge.
create or replace function requesting_user_id() returns text
language sql stable as $$
  select coalesce(auth.jwt() ->> 'sub', '')
$$;

create table exercises (
  id uuid primary key,
  owner_id text references profiles(id),        -- null = catalogue
  name_fr text not null, name_en text,
  measure_type text not null,                   -- weight_reps | reps | assisted | duration | cardio
  primary_muscle text, secondary_muscles text[],
  equipment text, media_url text
);

create table workouts (
  id uuid primary key,
  user_id text not null references profiles(id),
  title text, description text,
  started_at timestamptz not null, ended_at timestamptz,
  visibility text not null default 'followers',
  is_active boolean not null default false
);

-- Une seule séance active par compte — la contrainte du fichier 00 §3.14,
-- imposée par la base plutôt que par le code client.
create unique index one_active_workout
  on workouts (user_id) where is_active and deleted_at is null;

create table workout_sets (
  id uuid primary key,
  workout_exercise_id uuid not null references workout_exercises(id),
  position int not null,
  set_type text not null default 'normal',      -- warmup | normal | failure | drop
  weight numeric, reps int, duration_s int, distance_m numeric, rpe numeric,
  is_done boolean not null default false
);

-- Ce qui remplit les placeholders du logger. Rafraîchie après chaque sync.
create materialized view last_performance as
select distinct on (w.user_id, we.exercise_id, ws.position)
       w.user_id, we.exercise_id, ws.position, ws.weight, ws.reps, w.started_at
from workout_sets ws
join workout_exercises we on we.id = ws.workout_exercise_id
join workouts w on w.id = we.workout_id
where ws.is_done and ws.set_type <> 'warmup' and ws.deleted_at is null
order by w.user_id, we.exercise_id, ws.position, w.started_at desc;
```

**RLS partout, dès la première table.** Une app sociale sans RLS est une fuite de données, pas un
prototype. Les règles suivent le fichier 08 : lecture publique si `visibility = 'public'`, sinon
follower accepté, sinon propriétaire — et toutes passent par `requesting_user_id()`.

```sql
create policy "séances : le propriétaire fait ce qu il veut"
  on workouts for all
  using (user_id = requesting_user_id())
  with check (user_id = requesting_user_id());
```

Les règles de calcul du fichier 03.13 (volume, 1RM Epley, records) vivent **en SQL, en un seul endroit**,
et le client ne les réimplémente que pour la détection de PR en direct pendant la séance. Deux
implémentations, une source de vérité : le serveur tranche.

## 14.7 Les trois seuls endroits qui coûtent cher

Tout le reste est conventionnel. Ces trois-là sont à budgéter honnêtement.

1. **Le logger au niveau du fichier 11.7.** Springs interruptibles, projection d'élan, swipe décidé par
   le sens de la vitesse, clavier custom, minimisation 1:1. C'est le différenciateur face à Hevy — c'est
   aussi le seul endroit où il ne faut pas économiser. Les deux prototypes du design system
   (`foundations/motion`, `logger/set-row`) contiennent déjà la physique : elle se transpose ligne à
   ligne en Reanimated.
2. **La Live Activity / Dynamic Island du timer** (fichier 03.9). Pas de solution Expo clé en main :
   c'est un module natif Swift, plus un équivalent Android en notification persistante. Compter une
   semaine. **Repoussable après le lancement** — la notification locale simple suffit à la V1.
3. **L'import CSV Hevy / Strong** (fichier 00 §8.5). Le parsing est trivial, le *mapping des noms
   d'exercices* ne l'est pas : c'est du travail de données, pas du code. Prévoir un écran de
   résolution manuelle des ambiguïtés, il sera utilisé.

## 14.8 Ordre de construction

Chaque étape produit quelque chose de testable sur un vrai téléphone.

| # | Étape | Contenu |
|---|---|---|
| 1 | Socle | Expo + schéma Postgres + RLS + auth. Aucun écran. |
| 2 | Sync | Legend-State branché, une seule table, testé en mode avion. **Ne pas avancer tant que ça ne tient pas.** |
| 3 | Logger | Fichiers 03 et 13, motion comprise. Le cœur du produit. |
| 4 | Routines + exercices | Fichiers 04 et 05. |
| 5 | Stats | Fichier 06, requêtes SQL + Skia. |
| 6 | Social | Fichier 08. Premier moment où le réseau est indispensable. |
| 7 | Paywall | Fichier 10, RevenueCat. |
| 8 | Import | Le CSV, avec son écran de mapping. |

L'étape 2 est le point de non-retour : c'est la seule dont l'échec impose une réécriture. Elle se valide
avec un test bête et non négociable — *saisir trois séries en mode avion, tuer l'app, redémarrer le
téléphone, réactiver le réseau, vérifier que rien n'a bougé.*

## 14.9 Ce qui ferait changer d'avis

Honnêteté sur les limites de cette décision :

- **Si l'historique complet doit être consultable hors ligne**, Legend-State ne suffit plus : il faut du
  vrai SQLite embarqué, donc **PowerSync + Supabase** (SQLite sur l'appareil, règles de sync partielle).
  Compter une semaine de plus et un service géré supplémentaire. La bascule reste possible plus tard :
  le schéma Postgres ne change pas, seule la couche cliente est remplacée.
- **Si l'app devient collaborative** (coach qui édite la séance d'un élève en direct, roadmap V2 du
  fichier 12), le LWW ne suffit plus et il faut des CRDT. Convex + Replicate (Yjs) devient alors
  pertinent — mais c'est un problème de V3, pas de V1.
- **Si Curvilinear sort de l'alpha** avant le début du développement, Convex redevient discutable pour
  la partie temps réel. Le point sur les statistiques SQL, lui, ne bougera pas.

## 14.10 Bibliothèque de composants — ce qu'on prend, ce qu'on laisse

**React Native Reusables** (RNR) porte le modèle shadcn en React Native : on copie le code, on le
possède, il n'y a pas de dépendance à faire évoluer. C'est un bon projet. La question n'est pas sa
qualité, c'est ce qu'il apporte *à cette app-ci*.

### Ce que RNR couvrirait vraiment

| | |
|---|---|
| **Couvert** | Bouton, carte, champ, avatar, badge, skeleton, séparateur, dialogue, select, onglets, toast, popover, switch, checkbox |
| **Non couvert** | SetRow, clavier numérique, anneau de timer à disques, calculatrice de plaques, bandeau de séance minimisé, nappe de lueurs, tab bar à centre surélevé, barres de superset, graphiques Skia |

RNR couvre environ **40 % du nombre de composants — mais ce sont les 40 % les moins chers.** Tout ce
qui coûte réellement (fichiers 03, 13, et le motion du 11.7) n'existe nulle part et sera écrit à la
main de toute façon.

### Le coût caché : NativeWind

RNR impose **NativeWind**. Or PRSET est une app dont le différenciateur est le mouvement — springs
interruptibles, projection d'élan, suivi 1:1, le tout en **Reanimated 4** sur chaque écran manipulable.

Les frictions documentées entre les deux sont directement sur ce chemin :

- `useAnimatedRef` ne se câble pas correctement avec NativeWind ; `useScrollOffset` avertit que la
  ref n'est pas initialisée.
- Les classes ne s'appliquent pas sur `Animated.View` sur certaines versions (régression réapparue
  en Reanimated 4.1.1).
- Un banc d'essai mesure NativeWind v4 **~4× plus lent que StyleSheet** au rendu de 1 000 vues
  stylées.

Ce dernier point tombe exactement sur le composant le plus sollicité de l'app : le **SetRow**, rendu
par dizaines dans une liste défilante, avec des styles animés, et soumis à une exigence de 60 fps et de
retour visuel à l'appui (fichier 13.3).

**On ne place pas un risque de compatibilité sur le seul chemin qui fait la valeur du produit.**

### Décision

| Couche | Choix |
|---|---|
| Tokens | Le module TypeScript déjà écrit (`design-system/src/shell.mjs` → `tokens.ts`) |
| Comportement | **`@rn-primitives/*`** — les primitives sans style (portail, focus trap, accessibilité) sur lesquelles RNR est lui-même bâti |
| Style | `StyleSheet.create` alimenté par les tokens |
| Mouvement | Reanimated 4 + Gesture Handler, sans couche de style intermédiaire |
| RNR | **Référence à lire, pas dépendance à installer** |

L'essentiel : **`@rn-primitives` est la partie qui a de la valeur, et elle est séparable.** C'est le
portage de Radix en React Native — toute la plomberie pénible d'un Dialog, d'un Popover ou d'un Select
(focus, portail, lecteur d'écran), sans une ligne de style imposée. On la prend sans prendre NativeWind.

Et puisque RNR est du copier-coller par philosophie, **on lit son implémentation quand on écrit la
nôtre**. Reprendre une structure de composant est exactement l'usage prévu ; ça n'oblige pas à adopter
sa chaîne d'outils.

### Si l'ergonomie Tailwind manque vraiment

Position de repli acceptable, à condition de tenir la règle :

> **Aucune classe NativeWind sur un composant qui porte un style animé Reanimated.**

Tailwind pour la mise en page statique, StyleSheet pour tout ce qui bouge. C'est tenable, mais ça
introduit deux façons de styler dans la même base de code — un coût de cohérence à payer chaque jour,
contre un confort de frappe. À ne faire que si le manque se fait réellement sentir.

### Ce qui ferait changer d'avis

- **Une version web de PRSET** (roadmap V2, fichier 12) : NativeWind + RNR deviendraient nettement plus
  attractifs, puisqu'ils sont universels.
- **Une app à dominante formulaires** plutôt qu'à dominante mouvement. Ce n'est pas celle-ci.
