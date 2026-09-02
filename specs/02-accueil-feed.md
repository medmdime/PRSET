# PRSET — 02 · Accueil (feed)

**Rôle** : point d'entrée quotidien. Montrer l'activité (la sienne + celle des comptes suivis),
donner accès aux notifications et à la recherche.

## 2.1 Structure de l'écran (1.1)
- **Header** : wordmark « PRSET » à gauche ; à droite :
  - 🔥 **Streak** : nombre de semaines consécutives où l'objectif hebdo est atteint (tap → sheet
    d'explication + progression de la semaine en cours, ex. « 2/4 séances »).
  - 🔍 **Recherche** (→ 2.6).
  - 🔔 **Notifications** avec badge rouge + compteur (→ 2.5).
- **Corps** : liste verticale infinie de **cartes de séance** (les siennes + celles des abonnements),
  triées de la plus récente à la plus ancienne.
- Pull-to-refresh ; pagination par lots de 20 ; skeleton cards pendant le chargement.

## 2.2 Carte de séance (composant central du feed)
Anatomie, de haut en bas :
1. **Ligne auteur** : avatar (tap → profil), pseudo + nom, horodatage relatif (« il y a 2 h »),
   menu ⋯ → Partager / Signaler / Masquer — ou Modifier / Supprimer si c'est ma séance.
2. **Titre** de la séance (ex. « Push — pecs/épaules ») + description éventuelle (2 lignes max, « voir plus »).
3. **Rangée de statistiques** (chips) : ⏱ Durée · 🏋️ Volume (ex. « 8 542 kg ») · 🏆 Records
   (chip dorée, uniquement si > 0).
4. **Aperçu des exercices** : 3 lignes max, format « 4 × Développé couché (barre) » avec vignette ;
   lien « Voir les 8 exercices ».
5. **Média** : photo de séance si présente (ratio 4:3, coins arrondis).
6. **Footer** : ❤️ J'aime (compteur) · 💬 Commenter (compteur) · ↗️ Partager.
   **Double-tap** n'importe où sur la carte = like (cœur animé).

Tap ailleurs sur la carte → **Détail de la séance** (2.3).

## 2.3 Détail d'une séance (1.2)
- Entête : mêmes infos que la carte + **mini-silhouette des muscles travaillés** (heatmap avant/arrière).
- Pour chaque exercice : nom (tap → fiche exercice), note éventuelle, **tableau des séries** :
  n° / type (W · F · D) / « poids × reps » (ou durée / distance) / RPE / 🏆 sur les séries record.
- Section likes (avatars empilés, tap → liste complète) puis commentaires (aperçu + « Tout voir »).
- **Si c'est ma séance** : bouton « Modifier » (rouvre le logger en mode édition, fichier 03)
  et « Supprimer » (confirmation ; les stats sont recalculées).

## 2.4 Commentaires (bottom sheet, 1.3)
- Liste chronologique : avatar, pseudo, texte, horodatage, ❤️ sur le commentaire,
  « Répondre » (1 niveau de réponses).
- Champ de saisie fixé en bas ; **mentions @pseudo** avec autocomplétion ; 500 caractères max.
- Long-press sur un commentaire : Copier / Signaler / Supprimer (si auteur du commentaire
  ou auteur de la séance).

## 2.5 Notifications 🔔 (1.4)
- Deux onglets : **Tout** / **Demandes** (visible si compte privé).
- Types de notifications :
  - « X a aimé ta séance »
  - « X a commenté : "…" »
  - « X a commencé à te suivre » (+ bouton « Suivre en retour »)
  - « Demande d'abonnement » → boutons Accepter / Refuser
  - « 🔥 Plus qu'une séance pour garder ton streak » (générée localement)
- Tap → ouvre le contenu concerné. Action « Tout marquer comme lu ».
- État vide : « Rien pour l'instant. Entraîne-toi, ça viendra. »

## 2.6 Recherche 🔍 (1.5)
- Champ de recherche avec résultats en direct (debounce 300 ms).
- **V1 : recherche d'utilisateurs** (pseudo / nom). Ligne résultat : avatar, pseudo, nb de séances,
  bouton **Suivre** (ou « Demandé » si compte privé).
- Bloc « Suggestions » : amis d'amis, et « Inviter des contacts » (partage d'un lien, opt-in,
  aucun upload du carnet d'adresses sans consentement explicite).
- V2 : onglets Utilisateurs / Routines publiques.

## 2.7 États & cas limites
- **Nouvel utilisateur sans abonnements** : le feed affiche ses propres séances + un bloc
  « Trouve tes partenaires d'entraînement » (CTA → recherche).
- **Aucune séance du tout** : illustration + CTA « Commencer ma première séance » (→ onglet Séance).
- **Hors ligne** : bandeau discret « Hors ligne — le feed se mettra à jour automatiquement » ;
  le reste de l'app reste 100 % fonctionnel.
- Contenu supprimé/bloqué : la carte disparaît sans trou (re-layout animé).
