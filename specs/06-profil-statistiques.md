# PRSET — 06 · Profil & statistiques (dashboard et graphiques)

## 6.1 Profil (onglet, 5.1)
- **Header** : avatar, pseudo, nom, bio (150 caractères), lien, 🔥 streak.
- **Compteurs** (tap → listes) : **Séances** · **Abonnés** · **Abonnements**.
- Boutons : **Modifier le profil** · Partager le profil (lien + QR code) · ⚙️ Réglages (fichier 09).
- Corps de l'écran = **Dashboard** (6.3) + raccourcis :
  📅 Calendrier (6.4) · 🗂 Historique des séances (6.5) · 📏 Mesures (fichier 07) · 🏆 Tous mes records.

## 6.2 Édition du profil (5.2)
- Avatar (photo / galerie, recadrage 1:1), nom, bio, lien.
- Sexe et date de naissance (privés ; serviront aux stats comparatives V2).
- **Compte privé** (toggle, détaillé fichier 08).

## 6.3 Dashboard — spécification de chaque graphique (5.3)

**Règles communes**
- Sélecteur de période (segmented control) : **8S · 3M · 6M · 1A · Tout** — 6M/1A/Tout = Pro (fichier 10).
- Granularité : la **semaine** (premier jour configurable, lundi par défaut).
- Interactions : tap sur un point/barre = **tooltip** (valeur exacte + période) ;
  long-press = curseur glissant sur toute la courbe.
- Chaque graphique a un **état vide** avec CTA (« Commence une séance pour voir tes stats »).
- Style visuel (couleurs, épaisseurs, animations) : fichier 11.6.

### 1) Séances par semaine
- **Barres**. Y = nombre de séances ; X = semaines.
- **Ligne pointillée = objectif hebdo** (issu du questionnaire, modifiable ici au tap).
- Barres sous l'objectif atténuées ; barres ≥ objectif en couleur pleine.
- Sous-texte : « Moyenne : 3,4 / semaine ».
- C'est la base du calcul du **streak** (semaines consécutives ≥ objectif).

### 2) Durée d'entraînement
- **Barres**. Y = heures par semaine (tooltip en « 4 h 32 »).
- Toggle : « par semaine » / « par séance (moyenne) ».

### 3) Volume
- **Barres**. Y = kg soulevés par semaine (formaté « 12,4 t » au-delà de 10 000 kg).
- Échauffements exclus (règle 03.13).

### 4) Répétitions
- **Barres**. Y = total de répétitions validées par semaine.

### 5) Répartition musculaire
Période au choix ; **deux vues commutables** :
- **Donut** : % des **séries de travail** par groupe (regroupement lisible : Pectoraux, Dos, Épaules,
  Bras, Jambes, Abdos, Autre) ; légende avec le nombre de séries par groupe.
- **Silhouette heatmap** (vue avant + vue arrière) : intensité de couleur = nombre de séries ;
  tap sur une zone = détail (séries, top 3 exercices de la zone).
- V2 : insight automatique (« Les ischios ne représentent que 4 % de ton volume »).

### 6) Calendrier d'activité
- **Vue mensuelle** : pastille sur chaque jour d'entraînement (taille/intensité = volume du jour) ;
  swipe horizontal pour changer de mois ; tap sur un jour → séance(s) du jour.
- **Vue annuelle compacte** type heatmap (12 mois d'un coup) — Pro.

### 7) Records récents
- Liste des 10 derniers 🏆 : exercice, type de record, valeur, **delta** (« +2,5 kg »), date.
- Lien « **Tous mes records** » → table filtrable par exercice et type.

### 8) Poids corporel
- **Courbe** (données du fichier 07) : points quotidiens atténués + **moyenne mobile 7 jours**
  en trait plein ; **objectif** en pointillé si défini.
- Bouton « + » directement sur la carte pour saisir son poids du jour.

**Personnalisation du dashboard** (Pro) : long-press = réorganiser les cartes, masquer celles
qu'on n'utilise pas.

## 6.4 Calendrier (page dédiée, 5.4)
- Mois empilés en scroll vertical, pastilles sur les jours d'entraînement.
- Tap sur un jour → liste des séances du jour → détail.
- Bouton « **Enregistrer une séance passée** » : ouvre le logger avec date/heure personnalisées.
- V2 : **planification** — glisser une routine sur un jour futur → rappel notifié (fichier 12).

## 6.5 Historique des séances (5.5)
- Liste groupée par mois avec entête récapitulatif : « Août 2026 — 12 séances · 96 400 kg ».
- Carte compacte : titre, date, durée, volume, nb de PRs.
- Recherche par titre + filtre par routine d'origine ; scroll infini jusqu'à la première séance.
- L'**historique des séances est illimité et gratuit** (seules les *périodes de graphiques*
  sont limitées en free — fichier 10).

## 6.6 Formules & définitions (rappel)
- Volume, 1RM Epley : voir fichier 03.13 (source de vérité unique).
- **Streak** = semaines consécutives avec un nombre de séances ≥ objectif hebdo.
- Une « semaine » respecte le premier jour configuré ; tous les calculs en fuseau local.
