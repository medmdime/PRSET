# PRSET — 01 · Onboarding & authentification

**Objectif** : amener l'utilisateur à sa première séance en moins de 2 minutes, capter le minimum d'infos
(unités, pseudo, objectif hebdo), demander chaque permission au bon moment, et faciliter la migration
depuis Hevy/Strong.

## 0.1 Splash
- Logo PRSET centré sur fond sombre. Durée < 1 s (le temps de vérifier la session).
- Session valide → Accueil. Sinon → Intro.

## 0.2 Intro (3 slides, skippables)
- Slide 1 : « Ton carnet d'entraînement, en 2 taps. » — mock du logger.
- Slide 2 : « Ta progression, en graphiques. » — mock des courbes de 1RM.
- Slide 3 : « Entraîne-toi avec tes amis. » — mock du feed.
- Composants : pagination par points, bouton principal **« Commencer »**, lien « J'ai déjà un compte ».

## 0.3 Hub d'authentification

Trois méthodes sociales — **Apple, Google, Strava** — plus l'e-mail. Toutes portées par Clerk
(fichier 14 §14.5 bis) ; Strava est configuré en fournisseur personnalisé (fichier 16 §16.9).

**Ordre des boutons, par plateforme :**

| iOS | Android |
|---|---|
| Continuer avec **Apple** | Continuer avec **Google** |
| Continuer avec **Google** | Continuer avec **Strava** |
| Continuer avec **Strava** | Continuer avec **e-mail** |
| Continuer avec **e-mail** | |

- **Apple est obligatoire sur iOS** dès qu'un autre login social est proposé (règle App Store 4.8),
  et il passe en premier. Sur Android il n'est pas proposé : personne ne l'y attend.
- **Strava est en troisième position, jamais en tête.** Le fichier 00 vise « du débutant qui remplace
  le carnet papier au confirmé » — le débutant n'a pas de compte Strava, et le mettre en avant
  désoriente exactement le segment le plus fragile à l'onboarding. Ceux qui en ont un le repèrent
  immédiatement ; les autres l'ignorent.
- **Bouton Strava officiel « Connect with Strava »**, non redessiné (fichier 16 §16.7). C'est la seule
  exception assumée au design system.

### Conséquence : Strava ne fournit pas d'e-mail

`/api/v3/athlete` ne renvoie **jamais** l'adresse e-mail. Un compte créé uniquement via Strava n'a
donc aucun moyen de récupération : perte d'accès Strava = perte du compte et de tout l'historique.

**Un utilisateur inscrit via Strava passe obligatoirement par un écran de saisie et de vérification
d'e-mail**, inséré entre 0.3 et 0.7. Non skippable — c'est la seule étape de l'onboarding qui ne le
soit pas, et c'est justifié : sans elle, on construit un piège.

Bénéfice secondaire : l'inscription par Strava arrive avec le lien de publication (fichier 16) déjà
établi. Aucun écran de liaison à découvrir plus tard.

- Mentions : « En continuant, tu acceptes les CGU et la Politique de confidentialité » (liens).
- Âge minimum : 16 ans (date de naissance demandée à l'inscription, jamais affichée publiquement).

## 0.4 Inscription par e-mail
- Champs : e-mail, mot de passe (8+ caractères, indicateur de force), date de naissance.
- Vérification par **code à 6 chiffres** envoyé par e-mail (écran dédié, renvoi possible après 30 s).
- Erreurs gérées : e-mail déjà utilisé (→ lien vers connexion), format invalide, pas de réseau.

## 0.5 Connexion
- E-mail + mot de passe, lien « Mot de passe oublié », mêmes boutons sociaux.
- 5 échecs consécutifs → temporisation + captcha.

## 0.6 Mot de passe oublié
- Saisie e-mail → code de réinitialisation → écran nouveau mot de passe → connexion automatique.

## 0.7 Pseudo & avatar
- **Pseudo unique** : 3–20 caractères, minuscules/chiffres/underscore ; vérification de disponibilité
  en direct (✓ vert / ✗ rouge + suggestions si pris).
- Nom affiché (optionnel), avatar : photo (recadrage 1:1) ou initiales sur fond coloré généré.

## 0.8 Questionnaire (4 étapes, skippables sauf les unités)
1. **Unités** : kg / lbs (+ cm / ft pour les mensurations). Pré-sélection selon la langue de l'appareil.
2. **Expérience** : Débutant / Intermédiaire / Avancé → filtre les programmes suggérés (fichier 04).
3. **Objectif** : Prendre du muscle / Force / Perte de gras / Forme générale (choix multiple).
4. **Fréquence cible** : 1 → 7 séances/semaine → devient l'objectif du graphique « Séances par semaine »
   et la base du streak (fichier 06).

## 0.9 Permissions (écran d'explication AVANT chaque popup système)
- **Notifications** : demandée en fin d'onboarding — « pour tes rappels d'entraînement et la fin
  du timer de repos ». Refus = OK, redemandable depuis les Réglages.
- **Apple Health / Health Connect** : proposée mais différable (« Plus tard ») ; aussi accessible
  dans Réglages > Intégrations.

## 0.10 Import de données (écran stratégique pour un concurrent)
- Question : « Tu utilises déjà Hevy ou Strong ? » → [Hevy] [Strong] [Non, je pars de zéro].
- Si oui : mini-tutoriel illustré pour exporter le CSV depuis l'autre app → sélecteur de fichier système
  → parsing → **aperçu** : « 214 séances · 46 exercices reconnus · 3 à associer ».
- **Mapping** des exercices non reconnus : liste « Bench Press → Développé couché ? »
  avec suggestion automatique, choix manuel, ou « Créer comme exercice perso ».
- Import en tâche de fond avec barre de progression ; notification à la fin.
- Ré-accessible à tout moment : Réglages > Données > Importer.

## 0.11 Fin d'onboarding
- Écran « C'est parti 💪 » avec deux CTA :
  **« Commencer une séance »** (→ onglet Séance) · « Explorer les programmes » (→ templates, fichier 04).

## Règles transverses
- Tout l'onboarding fonctionne hors ligne, sauf l'authentification et l'import.
- Retour arrière possible à chaque étape ; l'état est conservé si l'app est fermée.
- Événements analytics : `signup_method`, `onboarding_step_completed`, `import_source`, `import_rows`.
