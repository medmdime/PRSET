# PRSET — 16 · Intégration Strava

> Publier automatiquement les séances PRSET sur le compte Strava de l'utilisateur.
> Dépend du fichier 14 (synchronisation) et du fichier 09 (réglages).

## 16.1 La poussée part du mobile — avec un garde-fou

Le modèle est : lier son compte Strava, puis publier automatiquement chaque séance terminée.
**L'envoi part de l'app**, pas d'un worker serveur. C'est plus simple, plus rapide à livrer, et le
volume par utilisateur est dérisoire — une requête par séance, pas une par seconde.

Deux précisions qui conditionnent la suite.

### Le quota n'est pas contourné par l'origine de la requête

**Les limites Strava sont par application (`client_id`), pas par utilisateur ni par appareil.**
Une requête émise depuis le téléphone consomme exactement le même quota qu'une requête émise depuis un
serveur. Le fait de pousser depuis le mobile ne change donc rien au plafond du §16.5 — il faudra
demander l'augmentation dans les deux cas.

### Le vrai risque est le doublon, et il se règle en cinq lignes

Une app *local-first* avec réessais **produira** des doublons si on ne l'en empêche pas : la séance
est enregistrée hors ligne dans un sous-sol de salle, la requête échoue, elle est rejouée plus tard —
et pendant ce temps la séance s'est synchronisée sur la tablette de l'utilisateur, qui la publie aussi.

Deux verrous suffisent, et ils sont côté client :

```ts
// 1. Seul l'appareil qui a CRÉÉ la séance a le droit de la publier.
//    Tue la course multi-appareils sans coordination serveur.
if (workout.device_id !== thisDeviceId) return;

// 2. Jamais deux fois. Le champ est synchronisé comme le reste par Legend-State,
//    donc les autres appareils voient qu'elle est déjà partie.
if (workout.strava_activity_id != null) return;
```

### Ce que ce choix coûte, en toute honnêteté

| | Conséquence |
|---|---|
| App fermée | La publication attend la prochaine ouverture. Pour une séance de salle, c'est sans importance. |
| Réessais | La file vit dans Legend-State, donc elle survit au redémarrage — même mécanisme que le reste de l'app. |
| Jeton | Le *refresh token* vit dans `expo-secure-store` (Keychain / Keystore). Le périmètre est `activity:write` seul : le pire cas est la publication d'activités, pas une fuite de données. |

**Bascule serveur, plus tard si nécessaire.** Si la publication devient un point de friction — trop
d'échecs, besoin de publier app fermée, besoin de lisser le quota globalement — le même travail se
déplace dans une Edge Function déclenchée par l'arrivée de la séance en base. Le schéma du §16.4 ne
change pas ; seul l'appelant change.

## 16.2 Le bon point d'entrée de l'API

Une séance de musculation n'a pas de GPS. Il ne faut donc **pas** passer par `POST /uploads`
(qui attend un fichier FIT / TCX / GPX), mais par la création d'activité manuelle :

```http
POST https://www.strava.com/api/v3/activities
Authorization: Bearer <access_token>
```

| Champ | Valeur |
|---|---|
| `name` | Le titre de la séance (« Push A », « Séance du soir ») |
| `sport_type` | `WeightTraining` |
| `start_date_local` | Début de séance, heure locale |
| `elapsed_time` | Durée en secondes (fichier 03.13 : fin − début) |
| `distance` | `0` |
| `description` | **C'est là que tout se joue — voir §16.3** |

Scope OAuth requis : **`activity:write`**. C'est le seul. On ne demande **pas** `activity:read`,
`profile:read_all` ni quoi que ce soit d'autre : PRSET publie, il ne lit pas. Un écran de consentement
qui ne réclame qu'une seule permission se fait accepter beaucoup plus souvent.

## 16.3 La description est le produit

C'est le seul endroit de l'intégration qui a une valeur pour l'utilisateur *et* pour PRSET. Un
utilisateur Strava qui poste une séance de muscu n'a normalement rien à montrer — pas de trace, pas de
carte. PRSET lui donne un contenu à publier.

```
Push A · 1 h 12

Volume    12 450 kg
Séries    24
Records   2 🏆

Développé couché    4 × 82,5 kg   🏆 1RM 102,5 kg
Dips lestés         3 × +20 kg
Élévations lat.     3 × 12 kg
Extensions poulie   3 × 25 kg

via PRSET
```

- Format texte simple : Strava n'affiche ni Markdown ni HTML.
- **Les records en premier** — c'est ce qui déclenche les kudos, donc ce qui fait revenir.
- Trois à cinq exercices maximum, puis « + N autres ». Une description de quarante lignes ne se lit pas.
- La mention finale est discrète et **sans lien** : Strava n'aime pas les descriptions promotionnelles.
- Le contenu suit les unités de l'utilisateur (fichier 09) — kg ou lb.

## 16.4 L'état de publication, côté données

Un seul champ synchronisé porte tout le mécanisme. Pas de table de file serveur : la file vit dans
Legend-State, comme le reste de l'app.

```sql
alter table workouts
  add column strava_activity_id bigint unique,   -- unique : deux séances ne peuvent
                                                 -- pas pointer la même activité
  add column strava_state text not null default 'none';
      -- none      jamais concernée (sync désactivée, ou séance privée)
      -- pending   à publier, en attente d'ouverture de l'app ou de réseau
      -- sent      publiée — strava_activity_id est renseigné
      -- failed    abandon après 5 tentatives, action utilisateur requise
```

Le champ étant synchronisé comme les autres, **les deux appareils d'un même utilisateur voient le même
état**. Combiné au garde `device_id` du §16.1, ça suffit à garantir l'unicité sans coordination
serveur.

### Le réessai

- Backoff exponentiel : **1 min · 5 · 30 · 2 h · 12 h**, persisté avec la séance.
- Au bout de **5 tentatives**, `strava_state = 'failed'` et on arrête. On ne boucle jamais
  indéfiniment sur un compte révoqué ou un quota saturé.
- L'échec est visible dans les Réglages, avec un bouton « Réessayer ». Jamais une notification :
  l'utilisateur n'a pas à être dérangé pour ça.
- **HTTP 429** (quota dépassé) n'incrémente pas le compteur de tentatives — ce n'est pas la faute de la
  séance. On repousse simplement au lendemain.

## 16.5 Les quotas — la contrainte qui dimensionne tout

C'est le chiffre à connaître **avant** de construire.

| Limite | Fenêtre | Valeur par défaut |
|---|---|---|
| Globale | 15 minutes | 200 requêtes |
| Globale | Jour (UTC) | **2 000 requêtes** |
| Hors upload | 15 minutes | 100 requêtes |
| Hors upload | Jour (UTC) | **1 000 requêtes** |

Ces limites sont **par application**, pas par utilisateur. La création d'activité manuelle relève très
probablement du seau « hors upload », donc **1 000 par jour pour l'ensemble de PRSET**.

Ce que ça donne :

> Un pratiquant fait ~4 séances par semaine, soit 0,57 par jour.
> **1 000 ÷ 0,57 ≈ 1 750 utilisateurs** ayant activé la synchronisation.

Le plafond arrive donc **avant même que le produit ait fait ses preuves**. Trois conséquences :

1. **Demander l'augmentation de quota dès qu'une démo fonctionne**, via le Developer Program de Strava.
   Le dossier exige des captures montrant le bouton officiel « Connect with Strava » et les endroits où
   la marque apparaît — donc §16.7 doit être fait *avant* la demande, pas après. Le délai de traitement
   n'est pas maîtrisé : **c'est le chemin critique de cette fonctionnalité.**
2. **Mettre en cache l'`access_token` côté serveur avec son expiration** (6 h). Rafraîchir à chaque
   poussée doublerait la consommation pour rien.
3. **Lisser dans le temps.** Une séance de salle n'a aucun besoin d'apparaître sur Strava en cinq
   secondes. Le worker tourne toutes les 5 minutes et traite un lot borné, avec une réserve pour les
   réessais. Cette latence est invisible pour l'utilisateur, et elle évite le pic de 19 h.

## 16.6 Vie privée et contrôle

Publier sur Strava, c'est publier chez un tiers. Le fichier 11.10 et le principe d'agence
(fichier 11, principe 2) imposent un contrôle explicite.

| Règle | Comportement |
|---|---|
| Liaison de compte | **Opt-in explicite** dans les Réglages. Jamais proposé pendant l'onboarding — trop tôt, ça ressemble à une demande de permission opportuniste. |
| Séance privée | **Jamais poussée.** `visibility = 'private'` (fichier 03.10) l'emporte toujours sur le réglage Strava. |
| Contrôle par séance | Interrupteur sur l'écran de résumé (fichier 13.7), pré-réglé sur le choix global. Une séance qu'on ne veut pas partager se désactive avant l'enregistrement. |
| Rétroactivité | **Aucune.** Lier son compte ne publie pas l'historique. Seules les séances postérieures à la liaison partent. Publier six mois d'un coup sur le fil d'un utilisateur serait une trahison. |
| Déliaison | Appelle `POST /oauth/deauthorize` **et** supprime les jetons. Ne pas se contenter d'effacer localement : le jeton doit être révoqué chez Strava. |
| Jetons | Table protégée par RLS, lisible **uniquement par le service role**. Le client ne voit qu'un booléen « connecté » et la date de liaison. |

## 16.7 Conformité de marque — obligatoire, et préalable

Strava impose ses règles de marque, et l'augmentation de quota (§16.5) en dépend.

- **Bouton officiel « Connect with Strava »**, tel que fourni, sans le redessiner. C'est la seule
  exception assumée au design system : il ne suit ni les couleurs ni les rayons du fichier 11.
- **« Powered by Strava »** partout où une donnée Strava est affichée.
- Pas de description promotionnelle dans les activités publiées (§16.3).
- L'Accord API a été mis à jour le **1ᵉʳ juin 2026** : à relire avant de soumettre le dossier.

## 16.8 Modification et suppression — dire la vérité

| Action dans PRSET | Effet sur Strava |
|---|---|
| Titre ou description modifiés | `PUT /activities/{id}` — l'activité est mise à jour. |
| Séance supprimée | **Rien.** L'API Strava ne permet pas de supprimer une activité. |

Ce dernier point est une limite réelle, et elle doit être **dite à l'utilisateur au moment de la
suppression**, pas découverte plus tard :

> « Cette séance restera visible sur ton Strava. Supprime-la depuis l'app Strava si tu le souhaites. »

Un produit qui cache ce genre de chose perd la confiance exactement une fois.

## 16.9 Strava comme connexion sociale Clerk

C'est faisable, et c'est même le meilleur montage — il règle trois problèmes d'un coup.

### La configuration

Clerk exige normalement un fournisseur OIDC, mais son formulaire de fournisseur personnalisé propose
**« Use Manual Configuration »** : on renseigne alors les points d'entrée un par un, ce qui couvre les
fournisseurs OAuth 2.0 sans `id_token` — le cas de Strava.

| Champ Clerk | Valeur Strava |
|---|---|
| Authorization endpoint | `https://www.strava.com/oauth/authorize` |
| Token endpoint | `https://www.strava.com/oauth/token` |
| User info endpoint | `https://www.strava.com/api/v3/athlete` |
| Scopes | `read,activity:write` |
| Client ID / Secret | Depuis les réglages API du compte Strava |

### Trois pièges, dans l'ordre où ils font perdre du temps

**1. Les scopes Strava sont séparés par des virgules**, pas par des espaces. `read activity:write`
échoue silencieusement ; `read,activity:write` fonctionne. C'est la première erreur que tout le monde
commet.

**2. Strava ne renvoie pas d'adresse e-mail.** `/api/v3/athlete` expose `id`, `firstname`,
`lastname`, `profile` — jamais l'e-mail. Un compte créé uniquement par Strava n'a donc **aucun
moyen de récupération** : perte d'accès Strava = perte du compte PRSET et de tout l'historique.

> **Conséquence produit :** si l'on active « Se connecter avec Strava », il faut **demander et vérifier
> un e-mail juste après la première connexion**. Clerk sait l'imposer. Ce n'est pas optionnel — c'est
> ce qui sépare une commodité d'un piège à utilisateur.

**3. Strava n'accepte qu'un *domaine* de rappel, pas une URL ni un schéma personnalisé.** C'est
précisément ce qui rend l'OAuth Strava pénible en Expo : `prset://` est refusé.
**Passer par Clerk supprime le problème** — le rappel pointe vers le domaine Clerk, qui est un domaine
valide. À lui seul, ce point justifie le montage.

### Récupérer le jeton pour publier

Clerk conserve les jetons Strava ; ils ne touchent jamais l'appareil. On les lit via l'API backend :

```ts
// Edge Function — vérifie le JWT Clerk, récupère le jeton, publie, renvoie l'id.
const [token] = await clerkClient.users.getUserOauthAccessToken(userId, 'oauth_custom_strava');
```

Ce qui déplace la poussée dans une **Edge Function d'une trentaine de lignes**, appelée par l'app à la
fin d'une séance. Contrairement au worker du premier jet, il n'y a **ni cron, ni table de file** :
l'app appelle, la fonction publie, elle écrit `strava_activity_id`. Et on récupère gratuitement
l'idempotence (§16.4), le rafraîchissement de jeton, et l'absence de secret sur l'appareil.

### Ce qui ne change pas

Deux réserves du §16.9 précédent tiennent toujours, et elles portent sur le *produit*, pas la technique :

- **Règle 4.8 d'Apple** — dès qu'un login social tiers existe, *Sign in with Apple* doit être proposé
  aussi. Strava est une porte de plus, jamais la seule.
- **Le segment débutant n'a pas de compte Strava** (fichier 00 : « du débutant qui remplace le carnet
  papier au confirmé »). Strava doit rester discret à l'inscription, sous Apple / Google / e-mail.

Le meilleur des deux mondes : **Strava disponible à l'inscription pour ceux qui en ont un**, et pour
tous les autres la proposition de liaison au bon moment — après la première séance enregistrée, sur
l'écran de partage (voir ci-dessous).

### Et pour ceux qui ne se sont pas inscrits avec Strava

Le réglage enfoui ne sera jamais découvert. Le bon moment, c'est **juste après l'enregistrement de la
première séance**, sur l'écran de partage (fichier 03.11), à côté d'Instagram Stories :

> **Publier aussi sur Strava ?**
> Tes séances de muscu apparaîtront sur ton fil, avec ton volume et tes records.
> [ Connect with Strava ]   [ Plus tard ]

L'utilisateur vient de produire quelque chose dont il est content, la valeur est évidente, et ça coûte
un tap. Proposé **une fois**, puis plus jamais : refusé, ça retourne dans les Réglages et n'en bouge
plus.

## 16.10 Périmètre et calendrier

**Ce n'est pas une fonctionnalité de lancement.** Elle ne sert aucun des trois points de la promesse
produit (fichier 00 §1), et elle dépend d'une validation externe dont le délai n'est pas maîtrisé.

En revanche c'est un **levier d'acquisition réel** : chaque séance publiée porte une mention PRSET dans
le fil d'un utilisateur Strava, auprès d'un public exactement ciblé. C'est de la distribution gratuite.

| | |
|---|---|
| Effort de développement | **3 à 4 jours** — OAuth, table, worker, écran de réglages |
| Chemin critique | **L'approbation Strava**, pas le code |
| Placement | **V1.1**, juste après le lancement |
| À démarrer tout de suite | L'inscription au Developer Program et le dossier de quota |

Autrement dit : **on construit après le lancement, mais on dépose le dossier avant.**

## 16.11 Recette

- [ ] Lier, délier, relier un compte : aucun jeton orphelin en base.
- [ ] Terminer une séance en mode avion, rallumer le réseau : **une seule** activité sur Strava.
- [ ] Terminer la même séance depuis deux appareils synchronisés : **une seule** activité.
- [ ] Une séance en visibilité « Privée » n'atteint jamais Strava.
- [ ] Jeton révoqué côté Strava : l'app affiche « reconnecte ton compte », elle ne boucle pas.
- [ ] Cinq échecs consécutifs : arrêt propre, état visible, bouton « Réessayer ».
- [ ] Les records apparaissent bien dans la description, dans les unités de l'utilisateur.
- [ ] La suppression d'une séance affiche l'avertissement du §16.8.
