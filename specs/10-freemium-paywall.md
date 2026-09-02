# PRSET — 10 · Modèle freemium & paywall

## 10.1 Philosophie
Le **logging complet reste gratuit à vie** (c'est le moteur d'acquisition, comme chez Hevy).
Pro monétise la **profondeur** : historique long dans les graphiques, personnalisation, confort.
Stratégie : être **un cran plus généreux que Hevy en gratuit** pour convertir ses utilisateurs.

**Benchmark Hevy (relevé août 2026, à revérifier avant lancement)** :
gratuit limité à 4 routines, 7 exercices perso et ~3 mois d'historique de graphiques ;
Pro ≈ 2,99 $/mois · 23,99 $/an · 74,99 $ à vie ; le « Trainer » IA est réservé au payant.

## 10.2 Tableau Free vs Pro (proposition à calibrer)

| Fonction | Free | Pro |
|---|---|---|
| Séances & logging complet (types de séries, RPE, supersets, timer, calculatrice de plaques) | ✔ illimité | ✔ |
| Historique des séances (liste, détail) | Illimité | Illimité |
| Routines | **6** (Hevy : 4) | Illimitées |
| Dossiers de routines | 1 | Illimités |
| Périodes des graphiques (dashboard + exercices) | 8 semaines & 3 mois | + 6M · 1A · Tout |
| Table des records par répétitions | ✔ | ✔ |
| Mesures corporelles | Poids + 3 mesures | Les 15 mesures |
| Photos de progression | 10 photos | Illimitées + comparateur |
| Exercices perso | **15** (Hevy : 7) | Illimités |
| Heatmap annuelle & réorganisation du dashboard | — | ✔ |
| Icônes d'app & thèmes | — | ✔ |
| Programmes templates | 5 de base | Bibliothèque complète |
| Export CSV | ✔ (les données t'appartiennent) | ✔ |
| Widgets (V2) | — | ✔ |

Règle d'or : **aucune donnée n'est supprimée** en free — les graphiques sont juste fenêtrés.
Repasser Pro ré-ouvre tout l'historique instantanément.

## 10.3 Prix (placeholders à tester en A/B)
- Mensuel : **2,99 €**
- Annuel : **22,99 €** (mis en avant, badge « −36 % »)
- À vie : **69,99 €**
- **Essai gratuit 14 jours** sur l'annuel uniquement.
- Prix localisés par région via les stores.

## 10.4 Écran paywall (8.1)
- **Header visuel** : mock animé d'un graphique qui s'étend de 3 mois → « Tout » (le bénéfice n°1, montré).
- Titre : « Passe en PRSET Pro ».
- Liste de bénéfices avec icônes (5 max), formulés côté utilisateur
  (« Vois ta progression depuis le premier jour », pas « Débloquez les périodes »).
- **3 cartes de prix** : annuel pré-sélectionné avec badge « Meilleure offre » ; mention claire
  de l'essai et du renouvellement ; **un seul bouton** « Commencer l'essai gratuit ».
- Liens : Restaurer mes achats · CGV · Confidentialité.
- Fermeture par ✕ toujours visible — le paywall **n'est jamais bloquant**.

## 10.5 Points de contact (soft paywall)
- Badges 🔒 contextuels : 7ᵉ routine · sélection d'une période 6M+ · 4ᵉ mesure · 11ᵉ photo ·
  2ᵉ dossier · 16ᵉ exercice perso.
- Chaque 🔒 ouvre le paywall avec **le bénéfice concerné en premier** (paywall contextualisé).
- **Jamais d'interruption pendant une séance en cours.** Aucune pub, nulle part.

## 10.6 Mesure
- Événements : `paywall_view (source)`, `trial_start`, `subscribe (plan)`, `restore`, `churn`.
- KPIs : conversion free→trial, trial→payant, part de l'annuel, LTV / CAC.
