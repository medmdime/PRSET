# PRSET — 05 · Bibliothèque d'exercices

## 5.1 Liste (onglet Exercices, 4.1)
- **Barre de recherche** instantanée, tolérante aux fautes, FR + EN (« bench » trouve
  « Développé couché »).
- **Filtres** (chips, cumulables) :
  - **Groupe musculaire** : Pectoraux · Dos · Trapèzes · Lombaires · Épaules · Biceps · Triceps ·
    Avant-bras · Abdominaux · Quadriceps · Ischio-jambiers · Fessiers · Mollets ·
    Adducteurs/Abducteurs · Cardio · Corps entier.
  - **Équipement** : Barre · Haltères · Machine · Poulie · Poids du corps · Kettlebell ·
    Élastique · Smith machine · Autre.
- **Tri** : A→Z · Fréquents (mes plus utilisés) · Récents.
- **Ligne exercice** : vignette (GIF animé au tap), nom, muscle principal ;
  badge « Perso » pour les exercices créés par l'utilisateur.
- **Base fournie** : ~400 exercices avec médias, instructions et traductions FR/EN
  (extensible côté serveur).
- Bouton ➕ « **Créer un exercice** » (5.3).
- Mode « sélection » quand l'écran est ouvert depuis le logger ou l'éditeur de routine
  (multi-sélection + compteur, fichier 03.8).

## 5.2 Fiche exercice (4.2) — 4 onglets
**Header commun** : média (vidéo/GIF en boucle), nom, muscle principal, équipement,
bouton contextuel « Ajouter à la séance / à la routine ».

### a) À propos
- **Silhouette anatomique** : muscles primaires en couleur pleine, secondaires hachurés.
- Instructions numérotées (3 à 6 étapes courtes), erreurs fréquentes, exercice alternatif suggéré.

### b) Historique
- Liste anti-chronologique par séance : date, titre de la séance, tableau des séries réalisées
  (poids × reps, RPE, badges 🏆 sur les records du jour).
- Tap sur une entrée → détail de la séance complète.

### c) Graphiques
Sélecteur de période commun : **1M · 3M · 6M · 1A · Tout** — 6M/1A/Tout réservés au Pro (fichier 10).

| # | Graphique | Type | Axe Y | 1 point = |
|---|---|---|---|---|
| 1 | Poids le plus lourd | courbe | kg | charge max de la séance |
| 2 | 1RM estimé | courbe | kg | meilleur 1RM (Epley) de la séance |
| 3 | Volume par séance | barres | kg | Σ poids × reps de la séance |
| 4 | Reps max en une série | courbe | reps | utile pour le poids du corps |
| 5 | (cardio) Distance / allure | courbe | km ou min/km | par séance |

Interactions : tap ou glisser = **curseur avec tooltip** (valeur + date + lien vers la séance) ;
état vide : « Fais cet exercice une première fois pour voir ta progression. »
Style détaillé des graphiques : fichier 11.6.

### d) Records
- **Cartes** : Poids max · 1RM estimé max · Volume max (séance) · Reps max (série).
- **Table des records par répétitions** : lignes 1 → 12+ ; pour chaque nombre de reps,
  le meilleur poids réalisé + la date (tap → séance). Paliers vides grisés.
  C'est la référence du pratiquant : « mon meilleur 5 reps au squat ».

## 5.3 Créer / modifier un exercice perso (4.3)
- Champs : **Nom*** · **Type de mesure*** (Poids & reps / Reps / Assisté / Durée / Cardio) ·
  **Muscle principal*** · Muscles secondaires · Équipement · Photo (optionnelle).
- Un exercice perso est **privé au compte** (invisible des autres, mais ses séances restent lisibles).
- Modifiable à tout moment ; **suppression = archivage** : l'exercice disparaît de la bibliothèque
  mais l'historique des séances passées reste intact.
- **Limite gratuite** : 15 exercices perso (fichier 10).
- V2 : « fusionner avec… » — déclarer un exercice perso identique à un exercice du catalogue
  pour rapatrier tout l'historique.
