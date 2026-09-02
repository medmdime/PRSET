# PRSET — 13 · Maquettes écrites : le logger de séance

> Wireframes décrits zone par zone, avec cotes (pt), styles typo (fichier 11.3), couleurs
> (11.2) et comportements de motion (11.7). Référence viewport : 390 × 844 (iPhone standard) ;
> tout est en grille 4 pt, marges d'écran 16.

Légende des schémas ASCII : `▓` = surface pleine · `░` = surface translucide (blur) ·
`◉` = élément primaire rouge · `✓` = validation verte · `═` = séparateur hairline.

---

## 13.1 Hub « Séance » (onglet central)

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ← app bar translucide, 56 pt
   Séance                    (Title 22)

┌─────────────────────────────────┐
│  ◉  Démarrer une séance vide    │  ← bouton primaire, h 56, rayon 16
└─────────────────────────────────┘
   Répéter la dernière séance        ← bouton fantôme, h 44

   MES ROUTINES        (Micro 11 caps)
┌─────────────────────────────────┐
│ Push A                (Headline)│
│ Développé couché · Dips · …     │  ← Caption, 1 ligne, ellipse
│ il y a 3 j          [Démarrer]  │  ← Caption gauche · bouton secondaire h 36
└─────────────────────────────────┘
┌─────────────────────────────────┐
│ ▸ Dossier « PPL »   4 routines  │  ← rangée repliable, chevron animé (spring 1,0/0,3)
└─────────────────────────────────┘

░░░░░░░░ TAB BAR (5 items) ░░░░░░░░  ← translucide, item central ◉ surélevé
```

| Zone | Cotes & styles | Comportement |
|---|---|---|
| Bouton « Démarrer une séance vide » | pleine largeur − 32, h 56, fond primaire, texte blanc Headline | scale 0,97 à l'appui ; ouvre 13.2 en **push venant du bas** (spring 0,8/0,30) |
| Carte routine | Surface 1, rayon 16, padding 16, espace inter-cartes 12 | tap corps = détail routine ; tap Démarrer = séance pré-remplie |
| Carte « Séance en cours » (si active) | remplace le bouton primaire ; bord 1 pt primaire, chrono en Number 18 tabulaire, boutons Reprendre (primaire) / Abandonner (fantôme) | le chrono tourne en direct |
| Dossiers | rangée h 48, chevron ; le contenu se déplie **depuis sa hauteur affichée** (interruptible) | drag & drop pour réordonner (long-press 300 ms, hystérésis 10 pt) |

État vide (aucune routine) : illustration barre à vide + « Crée ta première routine » +
CTA secondaire vers l'onglet Routines.

---

## 13.2 Écran de séance en cours — vue d'ensemble

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  header translucide 56 pt
 ✕   Séance du soir ▾     [Terminer]
      00:23:41  (Number, tabulaire)      ⋯

▓▓▓▓▓▓▓▓ BANDEAU TIMER (si actif) ▓▓▓▓▓  h 64, collé sous le header
  ◔ 01:12      −15 s   +15 s   Passer

┌── BLOC EXERCICE 1 ─────────────────┐
│ [vign] Développé couché         ⋯  │
│ ═══════════════════════════════════│
│ SÉRIE  PRÉCÉDENT    KG   REPS   ✓  │   ← Micro 11 caps, #A7AFBD
│  W     40 × 10      40    10   ( ) │
│  1     80 × 8      [80]  [ 8]  (✓) │   ← ligne validée : fond vert 8 %
│  2     80 × 8       80̶    8̶    ( ) │   ← placeholders grisés (précédent)
│  + Ajouter une série               │
└────────────────────────────────────┘
┃ ← barre superset bleue (4 pt) reliant les blocs 2 et 3
┌── BLOC EXERCICE 2 ─────────────────┐ …

   + Ajouter un exercice     (bouton secondaire pleine largeur)
   Annuler la séance         (bouton destructif fantôme)

░░░░░░░░░░░ TAB BAR ░░░░░░░░░░░
```

| Zone | Détail |
|---|---|
| ✕ (fermer) | **minimise** la séance (ne l'abandonne pas) — transition : l'écran entier rétrécit vers le bandeau 13.8, spring 0,8/0,35, geste inversable à tout instant |
| Titre ▾ | tap = édition inline (curseur, clavier système) ; défaut « Séance du soir » |
| Chrono | Number 18 tabulaire, sous le titre ; ne saute jamais (chiffres tabulaires) |
| Terminer | bouton vert `#3E9B4F`, h 36, toujours visible ; ouvre 13.6 |
| ⋯ menu | sheet ancrée au bouton (transform-origin sur ⋯) : Ajuster l'heure de début · Réorganiser · Paramètres de séance · Abandonner |
| Bandeau timer | voir 13.5 ; apparaît en **se matérialisant** (blur + scale ensemble), pousse la liste vers le bas en spring |
| Scroll | le contenu défile **sous** le header translucide ; bord de défilement dégradé (pas de trait 1 px permanent) |

---

## 13.3 Ligne de série (SetRow) — anatomie & états

Hauteur **48 pt** (cible tactile logger), grille interne :

```
| 40 pt | 96 pt      | 64 pt | 64 pt | 48 pt |
| SÉRIE | PRÉCÉDENT  |  KG   | REPS  |   ✓   |
```

- **SÉRIE** : pastille 28 pt, chiffre Number ; tap → sélecteur de type (popover ancré) :
  `W` orange · `1,2,3` neutre · `F` rouge · `D` violet. Lettre toujours affichée (jamais
  couleur seule).
- **PRÉCÉDENT** : « 80 kg × 8 » en Caption `#A7AFBD` ; **tap = auto-remplissage** des deux
  champs (les valeurs « tombent » dans les champs, fondu 150 ms).
- **KG / REPS** : champs Surface 2, rayon 12, valeur Number 18 centrée ; vide → placeholder
  grisé `#626B7A` = valeur précédente ; focus → bord 1 pt primaire + ouverture du clavier 13.4.
- **✓** : cercle 32 pt (zone de tap élargie à 48 invisible). Appui → remplissage vert
  **à l'appui** (pas au relâcher), haptique légère, la ligne se teinte `#3E9B4F` à 8 %,
  le timer démarre. Re-tap = dévalidation (fondu inverse).

| État | Rendu |
|---|---|
| Défaut | fond transparent |
| Focus | champ actif bordé primaire |
| Validée | fond vert 8 %, ✓ plein, valeurs figées (les placeholders deviennent valeurs réelles) |
| Record | badge 🏆 or à droite du ✓, apparition en spring 0,75/0,45 (léger pop) |
| Suppression | swipe gauche 1:1 (suit le doigt, offset respecté) ; au-delà de 96 pt le fond rouge + icône poubelle s'engage ; lâcher au-delà du seuil **ou** flick vers la gauche = suppression (le **sens de la vitesse** décide) ; toast « Série supprimée — Annuler » 5 s |

---

## 13.4 Clavier numérique custom

Sheet basse **non modale** (pas de scrim — panneau parallèle, le flux continue), h ≈ 280 :

```
┌───────────────────────────────────┐
│  🧮   W/F/D   RPE        Suivant  │  ← barre d'outils h 44
│═══════════════════════════════════│
│   −      [    82,5    ]      +    │  ← steppers, pas configurable (2,5 kg déf.)
│   7        8        9             │
│   4        5        6             │     touches 72 × 56, Number 22
│   1        2        3             │
│   ,        0        ⌫             │
└───────────────────────────────────┘
```

- Ouverture/fermeture en spring 0,8/0,30, **rattrapable au geste** (tirer la poignée).
- − / + : haptique « sélection » très légère à chaque tick ; appui long = répétition accélérée.
- **Suivant** : KG → REPS → série suivante ; sur le dernier champ de la ligne, la touche
  devient **✓** (fond vert) = validation directe sans lever le pouce.
- W/F/D et RPE : popovers ancrés à leur bouton.
- 🧮 ouvre la calculatrice de plaques (13.9) par-dessus, en sheet plus « épaisse ».

---

## 13.5 Timer de repos — les trois états

**A. Bandeau in-app (h 64)** : anneau 40 pt à gauche — **l'anneau est une barre vue en bout,
chargée de disques colorés qui se déchargent** au fil du temps (signature 11.1) ; temps
restant en Number tabulaire ; −15 s / +15 s / Passer (fantômes, h 36).

**B. Écran verrouillé / Dynamic Island (iOS) & notification persistante (Android)** :
temps restant + boutons +15 / Passer. Fin de timer : haptique moyenne + son optionnel.

**C. Réglage rapide** : tap sur le temps → popover roue (0:30 → 5:00 par 15 s) ancré au
bandeau ; « Par défaut pour cet exercice » en case à cocher.

Fin du timer pendant que l'app est ouverte : l'anneau « claque » (dernier disque retiré),
le bandeau se dé-matérialise (blur + scale inverses du même chemin d'entrée).

---

## 13.6 Fin de séance — modale de contrôle

Si des séries sont **non validées** :

```
┌─────────────────────────────┐
│  3 séries non validées      │  (Headline)
│  Elles ne seront pas        │  (Body secondaire)
│  comptées.                  │
│                             │
│  [ Tout valider ]           │  ← primaire
│  [ Les supprimer ]          │  ← secondaire
│  [ Continuer la séance ]    │  ← fantôme
└─────────────────────────────┘
```

Scrim + arrière-plan poussé en retrait (scale 0,96, assombri) — tâche modale assumée.
Sinon, passage direct au résumé 13.7.

---

## 13.7 Résumé de séance (avant enregistrement)

```
░ header : ‹ Retour        Enregistrer ◉
   Séance du soir ▾          (Title, éditable)
   mar. 10 août · 19:04 ▾    (Caption, date/heure modifiables)

┌─ STATS ────────────────────────┐
│  1:12:08     12 450 kg    🏆 2 │   ← Display 30, chiffres tabulaires
│  Durée       Volume    Records │   ← Micro caps
└────────────────────────────────┘
┌─ RECORDS ──────────────────────┐
│ 🏆 Développé couché — 1RM 102,5 kg (+2,5)   │
│ 🏆 Squat — volume 4 200 kg                  │
└────────────────────────────────┘
[ silhouette avant/arrière — muscles travaillés teintés primaire ]
┌─ Description… (500 car) ───────┐
[ + Photos (max 3) ]
Visibilité :  ( Publique | Abonnés | Privée )   ← segmented control
```

**Enregistrer** → 3 suites possibles, dans l'ordre :
1. Si la séance vient d'une routine et que des charges/séries diffèrent : sheet « Mettre à
   jour la routine ? » (diff affiché ligne à ligne : `80 → 82,5 kg`).
2. **Célébration PR** (si records) : plein écran bref — disque doré qui « slam » (spring
   0,75/0,45, ≤ 1,5 s), haptique success **sur la même frame** que l'impact, liste des
   records. Reduced motion : fondu simple, pas de slam.
3. Sheet de partage (image 9:16 / 1:1, fichier 03.8) — ignorable d'un swipe.

---

## 13.8 Séance minimisée (bandeau global)

```
┌──────────────────────────────────┐
│ ◉ Séance du soir   00:41:12   ▲ │   h 56, posé au-dessus de la tab bar
└──────────────────────────────────┘
```

- Surface translucide (blur), présent sur **tous** les écrans tant que la séance vit.
- Tap ou **tirer vers le haut** : le bandeau **grandit vers** l'écran de séance (le mouvement
  annonce la destination) ; geste 1:1, inversable, la vitesse au lâcher décide
  (flick bas = re-minimiser même à mi-course).
- Le chrono continue en tabulaire — preuve visible que rien n'est perdu.

---

## 13.9 Calculatrice de plaques

```
   Barre : 20 kg ▾        Cible : [ 100 ] kg
   ┌────────────────────────────────────┐
   │      ▐█▌▐█▌────────────▐█▌▐█▌      │   ← barre dessinée, disques couleurs
   │      25  15              15  25    │      compétition, par côté
   └────────────────────────────────────┘
   Par côté : 1 × 25 · 1 × 15
   Reste non chargeable : 0 kg
   [ Inventaire de plaques… ]             ← sheet secondaire (quantités par disque)
```

- La barre se **recharge en direct** à chaque frappe (les disques glissent depuis les bords,
  spring 1,0/0,30) ; si la cible est inatteignable avec l'inventaire, le reste s'affiche
  en orange avec la suggestion la plus proche (« 97,5 kg possible »).
- Le poids de barre est celui défini pour l'exercice (menu ⋯, 13.2).

---

## 13.10 Checklist de fluidité (recette du « premium »)

- [ ] Toute sheet / transition du logger est **rattrapable au doigt** à mi-course.
- [ ] Le ✓ réagit **à l'appui**, jamais au relâcher.
- [ ] Swipe de suppression : décision au **sens de la vitesse**, pas à la position.
- [ ] Chrono et champs numériques : **chiffres tabulaires**, zéro tremblement.
- [ ] Header/tab bar/bandeau : translucides, contenu défilant dessous.
- [ ] Haptique et animation PR sur la **même frame**.
- [ ] Reduced motion : fondus courts, pas de slam, pas de rebond — testé.
- [ ] Une main, pouce droit **et** gauche : tous les CTA dans le tiers bas ou ancrés au geste.
