# PRSET — 00 · Vision & architecture générale

> Spécification produit complète d'une app mobile de suivi de musculation, concurrente directe de Hevy.
> Ce fichier est l'index : chaque page de l'app est détaillée dans les fichiers 01 → 12.

## 1. Le concept

PRSET est une application **mobile uniquement** (iOS + Android) de carnet d'entraînement pour la musculation :
logging ultra-rapide des séances, statistiques de progression poussées, et une couche sociale légère.

Le nom : **PR** (personal record) + **SET** (série). La promesse : battre ses records, série après série.

**Cible** : pratiquants de musculation, powerlifting, cross-training — du débutant qui remplace le carnet papier
au confirmé qui veut des données précises.

**Promesse produit en 3 points :**
1. Valider une série en moins de 2 secondes, même sans réseau.
2. Voir sa progression sur chaque exercice avec des graphiques clairs.
3. S'entraîner avec ses amis (feed, likes, records) sans que ça devienne un réseau social envahissant.

## 2. Positionnement face à Hevy (référence marché, vérifiée août 2026)

| Axe | Hevy aujourd'hui | PRSET (différenciation) |
|---|---|---|
| Logging | Excellent (référence) | Égaler, + clavier custom avec incréments et calculatrice de plaques intégrée au clavier |
| Offre gratuite | 4 routines, 7 exercices perso, graphiques limités à 3 mois | Plus généreux : 6 routines, 15 exercices perso (même limite 3 mois sur les graphiques) |
| Prix Pro | ≈ 2,99 $/mois · 23,99 $/an · 74,99 $ à vie | S'aligner ou légèrement en dessous (fichier 10) |
| Progression | Hevy Trainer (IA payante) | V1 : stats solides · V2 : suggestions de surcharge progressive (fichier 12) |
| Social | Feed, follow, likes, classements | Idem V1, avec célébration des PR plus marquée |
| Marché | International, pensé en anglais | FR impeccable dès le jour 1 (noms d'exercices, contenus, support) |
| Migration | Import Strong | **Import Hevy + Strong** en CSV, mis en avant dès l'onboarding |
| Plateformes | Mobile + web + montres | Mobile uniquement en V1 (focus), montres/web en roadmap |

## 3. Principes produit (non négociables)

1. **Offline-first** : tout fonctionne sans réseau (logger, routines, stats locales) ; synchronisation en arrière-plan.
2. **Vitesse** : pas d'écran de chargement dans le logger, saisie au pouce, 60 fps.
3. **Zéro friction** : valeurs pré-remplies avec la performance précédente, timer de repos automatique.
4. **Les données appartiennent à l'utilisateur** : export CSV gratuit, suppression de compte en self-service.
5. **Sombre par défaut** (usage en salle), thème clair disponible.
6. **Aucune publicité**, jamais. Monétisation uniquement par l'abonnement Pro.

## 4. Plateformes & stack (recommandation)

- **App** : React Native (Expo) ou Flutter — une seule base de code iOS/Android.
- **Base locale** : SQLite (WatermelonDB / drift) + moteur de synchronisation (file d'actions offline,
  résolution *last-write-wins* champ par champ, horodatage + device_id).
- **Backend** : Postgres + API (Supabase/Firebase acceptable en V1), stockage médias S3, push FCM/APNs.
- **Graphiques** : rendu natif performant (react-native-skia / Victory Native).
- Analytics produit + crash reporting dès la V1.
- Limite technique conseillée : ~150 séries max par séance/routine (protège les perfs, comme Hevy).

## 5. Navigation

**Tab bar fixe à 5 entrées** (de gauche à droite) :

| # | Onglet | Rôle | Fichier |
|---|---|---|---|
| 1 | **Accueil** | Feed social, notifications, recherche | 02 |
| 2 | **Routines** | Routines, dossiers, programmes templates | 04 |
| 3 | **Séance** (bouton central mis en avant) | Démarrer / reprendre une séance | 03 |
| 4 | **Exercices** | Bibliothèque + stats par exercice | 05 |
| 5 | **Profil** | Profil, dashboard stats, mesures, réglages | 06 · 07 · 09 |

Règles de navigation :
- Une **séance en cours** affiche un **bandeau persistant** au-dessus de la tab bar sur tous les écrans
  (titre + chrono + « Reprendre »).
- Chaque onglet a sa propre pile de navigation ; l'état est conservé quand on change d'onglet.
- **Deep links** : `prset://workout/{id}`, `prset://user/{pseudo}`, `prset://routine/{id}` (partages).
- Bottom sheets pour les actions contextuelles (commentaires, réglages rapides, calculatrice de plaques).

## 6. Carte complète des écrans (index)

| Réf | Écran | Fichier |
|---|---|---|
| 0.1 → 0.11 | Splash, intro, auth, inscription, connexion, mot de passe oublié, pseudo, questionnaire, permissions, import, fin | 01 |
| 1.1 | Feed (accueil) | 02 |
| 1.2 | Détail d'une séance | 02 |
| 1.3 | Commentaires (sheet) | 02 |
| 1.4 | Notifications | 02 |
| 1.5 | Recherche | 02 |
| 2.1 | Liste routines & dossiers | 04 |
| 2.2 | Éditeur de routine | 04 |
| 2.3 | Détail d'une routine | 04 |
| 2.4 / 2.5 | Explorer les programmes / fiche programme | 04 |
| 3.1 | Hub Séance | 03 |
| 3.2 | Logger (séance en cours) | 03 |
| 3.3 | Sélecteur d'exercices | 03 |
| 3.4 | Résumé & enregistrement | 03 |
| 3.5 | Partage d'image | 03 |
| 4.1 | Bibliothèque d'exercices | 05 |
| 4.2 | Fiche exercice (À propos / Historique / Graphiques / Records) | 05 |
| 4.3 | Création d'exercice perso | 05 |
| 5.1 / 5.2 | Profil / édition du profil | 06 |
| 5.3 | Dashboard statistiques | 06 |
| 5.4 | Calendrier | 06 |
| 5.5 | Historique des séances | 06 |
| 5.6 → 5.8 | Mesures, détail mesure, photos de progression | 07 |
| 5.9 | Abonnés / abonnements | 08 |
| 6.1 | Profil public d'un autre utilisateur | 08 |
| 7.x | Réglages (et sous-pages) | 09 |
| 8.1 | Paywall Pro | 10 |

## 7. Modèle de données (simplifié)

- **User** : id, pseudo (unique), nom, bio, avatar, privé (bool), unités, objectif_hebdo, préférences.
- **Exercise** : id, nom (i18n FR/EN), type_mesure, muscle_principal, muscles_secondaires[], équipement,
  média (GIF/vidéo), owner_id (null = catalogue, sinon exercice perso).
- **Routine** : id, titre, folder_id?, note, position.
  - **RoutineExercise** : exercise_id, position, groupe_superset?, repos, note.
  - **RoutineSet** : type (W/N/F/D), cible (reps fixes | fourchette | durée | distance), poids_cible?, rpe_cible?.
- **Workout** : id, user_id, titre, description, début, fin, visibilité, médias[].
  - **WorkoutExercise** : exercise_id, position, groupe_superset?, note.
  - **WorkoutSet** : type, poids, reps, durée, distance, rpe, validé (bool), records[] (flags PR).
- **BodyMeasurement** : type, valeur, date, note, photo?.
- **ProgressPhoto** : date, pose (face/profil/dos), poids_lié?.
- **PersonalRecord** : exercise_id, type (poids_max | e1rm | volume_séance | reps@poids), valeur, workout_set_id, date.
- **Social** : Follow (statut : actif/demandé), Like, Comment, Notification, Report, Block.
- Toutes les entités portent `updated_at` + `device_id` pour la synchronisation.

## 8. Parcours clés (happy paths à maquetter en priorité)

1. **Première séance < 60 s** : onboarding → onglet Séance → « Séance vide » → recherche « développé couché »
   → 3 séries validées → Terminer → résumé → Enregistrer.
2. **Routine** : créer « Push » → démarrer → toutes séries validées → proposition de mise à jour des charges.
3. **Social** : rechercher un ami → suivre → liker sa séance → commenter.
4. **Progression** : Exercices → Squat → onglet Graphiques → 1RM estimé sur 6 mois.
5. **Migration** : import CSV Hevy → mapping des exercices → historique complet disponible.

## 9. Périmètre

- **V1** = fichiers 01 → 11 (hors éléments marqués « V2 »).
- **V2 / V3** = fichier 12 (widgets, montres, planification, IA, plateforme coach, web…).
