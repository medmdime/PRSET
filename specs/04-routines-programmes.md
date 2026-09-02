# PRSET — 04 · Routines & programmes

Une **routine** = un template de séance réutilisable. Un **programme** = un ensemble de routines
(ex. PPL = 3 routines) livré sous forme de dossier.

## 4.1 Onglet Routines (2.1)
- Header : titre « Routines » + boutons 📁 **Nouveau dossier** / ➕ **Nouvelle routine**.
- Ligne d'accès : 🔎 **« Explorer les programmes »** (templates officiels, 4.4).
- Liste : **dossiers repliables** (nom + compteur de routines) puis routines hors dossier.
- **Carte routine** : titre, aperçu des exercices (« Squat, Presse, Fentes… », 2 lignes),
  dernière utilisation, bouton **Démarrer**, menu ⋯ :
  Modifier / Dupliquer / Partager / Déplacer vers un dossier / Archiver / Supprimer.
- Réorganisation par drag & drop (routines et dossiers).
- **Limite gratuite** : 6 routines (voir fichier 10) ; au-delà, la carte « + » affiche un 🔒
  et ouvre le paywall.

## 4.2 Éditeur de routine (2.2 — création & modification)
- Champs : **Titre*** + note de routine (optionnelle).
- « + Ajouter un exercice » → sélecteur multiple (identique au logger, fichier 03.8).
- **Bloc exercice dans l'éditeur** :
  - Vignette + nom, menu ⋯ (Remplacer / Supprimer / Superset / Note / Timer de repos / Réorganiser).
  - Tableau des **séries cibles** : SÉRIE · TYPE (W/N/F/D) · CIBLE.
  - **Cible par série**, au choix : reps fixes (« 8 ») · **fourchette** (« 8–12 ») · durée · distance.
    Champ **poids cible** optionnel, **RPE cible** optionnel.
  - **Repos** propre à l'exercice (hérite du défaut global sinon).
- Barre du bas : **Enregistrer** / Annuler — garde-fou si modifications non sauvegardées.
- Modifier une routine **n'altère jamais** les séances passées.

## 4.3 Détail d'une routine (2.3 — lecture)
- Titre, note, **muscles ciblés** (mini-silhouette), **durée estimée**
  (≈ nb de séries × (45 s + repos moyen)), liste complète des exercices avec leurs cibles.
- CTA principal : **« Démarrer la séance »**. Menu ⋯ identique à la carte.

## 4.4 Explorer les programmes (2.4 / 2.5 — templates officiels)
- Grille de programmes filtrable par objectif / niveau / matériel :
  - Débutant Full Body 3 j
  - Push Pull Legs 6 j
  - Upper / Lower 4 j
  - 5×5 Force
  - Haltères à la maison
  - Sans matériel (poids du corps)
  - Sèche express 30 min
  - (extensible côté serveur, sans mise à jour de l'app)
- **Fiche programme** : description, niveau, fréquence, matériel requis, aperçu de chaque séance,
  CTA **« Enregistrer dans mes routines »** → copie modifiable ; si plusieurs jours,
  création automatique d'un dossier au nom du programme.
- Le questionnaire d'onboarding (niveau, objectif, fréquence) pré-filtre les suggestions.
- V2 : routines partagées par la communauté + recherche.

## 4.5 Partage de routine
- « Partager » génère un lien `prset://routine/{id}` + aperçu web minimal (titre, exercices).
- Le destinataire ouvre l'app → écran « Ajouter à mes routines » (copie indépendante).

## 4.6 Interactions routine ↔ séance
- **Démarrer depuis une routine** pré-remplit : exercices, séries cibles (affichées en placeholder,
  ex. « 8–12 » sous REPS), notes, timers de repos, supersets.
- **Après la séance** : proposition de mise à jour des charges de la routine (fichier 03.10).
- « Enregistrer comme routine » depuis n'importe quelle séance passée (fichier 03.12).
