# PRSET — 03 · La séance (logger) — cœur de l'app

**Objectif** : zéro friction. Valider une série doit prendre 1 tap (valeurs pré-remplies),
tout doit être faisable d'une main, entre deux séries, sans réseau.

## 3.1 Hub « Séance » (onglet central, 3.1)
- Bouton primaire pleine largeur : **« Démarrer une séance vide »**.
- Si une séance est en cours : carte « Séance en cours — 00:23:41 » → Reprendre / Abandonner.
- Section **« Mes routines »** : cartes (titre, 3 premiers exercices, dernière utilisation)
  avec bouton **Démarrer** ; accès aux dossiers (fichier 04).
- Raccourci « **Répéter la dernière séance** ».
- V2 : section « Aujourd'hui » (routine planifiée du jour, fichier 12).

## 3.2 Écran de séance en cours (3.2) — structure
- **Header** : chrono total (démarre automatiquement) · titre éditable (défaut : nom de la routine,
  sinon « Séance du matin / midi / soir » selon l'heure) · bouton **Terminer** (vert) · menu ⋯ :
  - Ajuster l'heure de début
  - Réorganiser les exercices (drag & drop plein écran)
  - Paramètres de séance (timer, RPE, écran allumé)
  - Abandonner la séance (confirmation, rien n'est enregistré)
- **Bandeau timer de repos** (apparaît après validation d'une série) : anneau de progression +
  temps restant, boutons **−15 s / +15 s / Passer**. Tap sur le temps → réglage rapide.
- **Liste des exercices** (scroll) : un bloc par exercice (3.3).
- **Pied de liste** : « + Ajouter un exercice » · « Annuler la séance ».
- **Persistance** : l'état est sauvegardé localement à chaque interaction ; la séance survit
  au kill de l'app et au redémarrage du téléphone (reprise exacte).
- **Séance minimisée** : sur tous les autres écrans, bandeau persistant au-dessus de la tab bar
  (titre + chrono + « Reprendre ») — on peut consulter une fiche exercice ou le feed sans perdre la séance.

## 3.3 Bloc exercice
- **Entête** : vignette + nom (tap → fiche exercice ouverte en sheet, sans quitter la séance),
  barre colorée de superset si applicable, menu ⋯ :
  - Ajouter une **note** (persistée pour les prochaines séances, ex. « prise serrée, banc n°3 »)
  - Créer / rompre un **superset**
  - **Remplacer** l'exercice (garde les séries cibles, efface les valeurs saisies)
  - Réorganiser
  - **Timer de repos** propre à l'exercice (surcharge le défaut global)
  - **Poids de la barre** (utilisé par la calculatrice de plaques)
  - Supprimer de la séance
- **Tableau des séries** (3.4) + bouton « + Ajouter une série » (duplique la précédente).

## 3.4 Tableau des séries — colonnes selon le type d'exercice

| Type d'exercice | Colonnes |
|---|---|
| Poids & répétitions | SÉRIE · PRÉCÉDENT · KG · REPS · ✓ |
| Répétitions (poids du corps) | SÉRIE · PRÉCÉDENT · +KG (lest optionnel) · REPS · ✓ |
| Assisté (traction assistée…) | SÉRIE · PRÉCÉDENT · −KG (assistance) · REPS · ✓ |
| Durée (gainage…) | SÉRIE · PRÉCÉDENT · TEMPS · ✓ |
| Cardio (durée & distance) | SÉRIE · PRÉCÉDENT · KM · TEMPS · ✓ |

Comportements :
- **PRÉCÉDENT** : dernière performance de cette série n° pour cet exercice (« 80 kg × 8 ») ;
  **tap = auto-remplissage**.
- Un champ vide affiche la valeur précédente **en placeholder grisé** : valider sans rien saisir
  reprend cette valeur (progression sans saisie).
- **✓ Valider** : ligne teintée en vert, retour haptique léger, lancement du timer de repos ;
  re-tap pour dévalider.
- Swipe gauche sur une ligne → **Supprimer la série**.
- **Détection de record en direct** : badge 🏆 sur la ligne si la série bat un PR
  (poids max, 1RM estimé, volume séance, ou reps à ce poids).
- **RPE** (optionnel, activable dans les Réglages) : sélecteur 6 → 10 par pas de 0,5,
  accessible depuis la barre du clavier.

### Types de série (tap sur le n° de série → sélecteur)

| Code | Type | Usage | Impact sur les stats |
|---|---|---|---|
| W | Échauffement | montée en charge | exclu du volume et des records |
| 1, 2, 3… | Normale | série de travail | compte partout |
| F | Échec (failure) | série menée à l'échec | compte, marquée en rouge |
| D | Drop set | réduction de charge enchaînée | compte, rattachée visuellement à la série mère |

## 3.5 Clavier numérique custom
- Pavé chiffres + virgule, **grosses touches** (utilisable avec des mains moites, gants).
- Touches d'incrément **− / +** : pas configurable (1 / 1,25 / 2,5 / 5 kg).
- **Barre d'outils au-dessus du clavier** : 🧮 calculatrice de plaques · type de série (W/F/D) ·
  RPE · **« Suivant »** (passe au champ suivant, puis à la série suivante).
- Sur le dernier champ d'une ligne, « Suivant » devient **✓** (validation directe).

## 3.6 Calculatrice de plaques
- Bottom sheet : poids cible en haut, **visuel de la barre chargée** (disques colorés aux couleurs
  de compétition : rouge 25 · bleu 20 · jaune 15 · vert 10 · blanc 5), détail texte « par côté :
  1×20 + 1×5 + 1×2,5 ».
- Paramètres utilisés : poids de la barre (20 / 15 / 10 / autre) + **inventaire de plaques**
  configuré dans les Réglages (fichier 09).
- Boutons ± pour ajuster, **« Appliquer »** remplit le champ KG de la série.

## 3.7 Supersets
- Sélection de 2+ exercices → liés par une **barre verticale colorée** (6 couleurs cyclées, fichier 11).
- Le timer de repos ne se lance qu'après la dernière série du groupe (option).
- Un groupe se déplace d'un bloc lors des réorganisations.

## 3.8 Ajouter / remplacer un exercice (3.3 → sélecteur)
- Ouvre la bibliothèque (fichier 05) en **mode sélection** : recherche, filtres muscle/équipement,
  sélection multiple avec compteur, bouton « Ajouter (3) ».
- Option « Ajouter en superset » directement depuis la sélection multiple.
- Bouton « Créer un exercice » accessible depuis ce sélecteur (fichier 05.3).

## 3.9 Timer de repos — comportement complet
- Priorité des durées : réglage global (défaut 2:00) < surcharge par exercice < ajustement ponctuel.
- App en arrière-plan : **notification locale** à la fin (« Repos terminé — Squat, série 3 »),
  son + vibration configurables.
- iOS : **Live Activity / Dynamic Island** (temps restant + prochaine série).
  Android : notification persistante avec chrono.
- Option « démarrage automatique » désactivable ; bouton pour lancer le timer manuellement.

## 3.10 Terminer la séance (3.4)
1. Tap **Terminer** → si des séries ne sont pas validées : modale
   « Il reste 4 séries non validées » → [Tout valider] [Supprimer les non faites] [Continuer la séance].
2. **Écran Résumé** (avant enregistrement) :
   - Titre (éditable), date/heure de début et durée **modifiables** (permet de logger une séance a posteriori).
   - Stats : Durée · Volume total · Séries · **Records 🏆** listés en détail
     (« Développé couché — 1RM estimé : 102,5 kg ↑ »).
   - Silhouette des muscles travaillés.
   - Description (optionnelle) + jusqu'à 3 photos.
   - **Visibilité** : Publique / Abonnés / Privée (défaut = réglage global, fichier 09).
   - Bouton **« Enregistrer la séance »**.
3. **Après enregistrement** :
   - Si la séance vient d'une routine et que des charges diffèrent → modale
     « Mettre à jour la routine avec les charges du jour ? » [Mettre à jour] [Non].
   - Si ≥ 1 record : écran de **célébration** (animation sobre « slam » de disque doré + confettis ≤ 1,5 s)
     → CTA **Partager** (3.11).

## 3.11 Partage d'image (3.5)
- Génère une image **9:16 (stories)** et **1:1 (post)**.
- Fond au choix : couleur unie / dégradé sombre / photo de la séance.
- Données cochables : titre, durée, volume, PRs, top 3 exercices ; logo PRSET discret.
- Boutons : Instagram Stories (deep link), Enregistrer, Partager (share sheet système).

## 3.12 Éditer / gérer une séance passée
Depuis le détail d'une séance (fichier 02.3) :
- **Modifier** : rouvre le logger complet, chrono figé, timer désactivé.
- **Supprimer** : confirmation ; records et stats recalculés.
- **Enregistrer comme routine** : convertit la séance en template.
- **Répéter la séance** : démarre une nouvelle séance pré-remplie.

## 3.13 Règles de calcul (référence unique pour toute l'app)
- **Volume** = Σ (poids × reps) des séries validées, **échauffements exclus**.
  Poids du corps : volume = Σ (lest × reps) ; option « inclure le poids de corps » en V2.
- **1RM estimé (Epley)** = poids × (1 + reps ⁄ 30), calculé par série, appliqué aux séries ≤ 12 reps.
- **Records par exercice** : poids max · 1RM estimé max · volume max sur une séance ·
  meilleures reps par palier de poids (table du fichier 05).
- **Durée** = fin − début (modifiable) ; pas de décompte des pauses en V1.
- Fuseau horaire local ; « semaine » selon le premier jour configuré (fichier 09).

## 3.14 Cas limites
- Crash / batterie vide : reprise exacte à la réouverture.
- Séance > 8 h : proposer de la terminer automatiquement (oubli probable), heure de fin ajustable.
- Deux appareils : une seule séance active par compte ; en cas de conflit, la plus récente gagne,
  l'autre est conservée en brouillon.
- Option « Garder l'écran allumé pendant la séance » (Réglages).
- Limite de ~150 séries par séance (message clair si atteinte).
