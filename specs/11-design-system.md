# PRSET — 11 · Design system & fluidité

> Ambition : le niveau de finition d'une app Apple. Ce fichier fixe non seulement les couleurs
> et la typo, mais surtout **le comportement** de l'interface — car c'est le mouvement qui fait
> la sensation « premium », pas la palette. Référence : principes *Designing Fluid Interfaces* (Apple).

## 11.0 Les 4 besoins que sert chaque décision
Toute décision de design se justifie par l'un de ces besoins (sinon, on la coupe) :
1. **Sécurité / prévisibilité** — l'utilisateur sait toujours où il est et ce qui va se passer.
2. **Compréhension** — hiérarchie claire, un écran = une intention dominante.
3. **Accomplissement** — l'app célèbre la progression (PR, streak) sans infantiliser.
4. **Joie** — conséquence des trois premiers, jamais des confettis plaqués par-dessus.

Corollaires opérationnels :
- **Intention** : chaque fonctionnalité coûte du temps et de l'attention ; on décide aussi ce
  qu'on ne construit *pas* (cf. périmètre V1, fichier 00).
- **Agence & pardon** : annulation facile partout (toast « Annuler » 5 s après suppression de
  série), confirmation modale réservée aux actions réellement irréversibles (supprimer une
  séance, un compte). En abuser apprend aux gens à cliquer sans lire.
- **Familiarité** : mêmes patterns partout — un élément qui ressemble à un autre se comporte
  comme lui. « Fermer » est toujours au même endroit. On ne casse une convention que si on
  prouve (test) que c'est mieux.
- **Étiquettes spécifiques** : les onglets disent leur contenu (« Routines », « Exercices »),
  jamais d'ombrelle vague.

## 11.1 Identité & partis pris
- Ton : énergique, direct, précis. Pas de jargon « bro », pas de culpabilisation.
- **Sombre par défaut** : justifié par l'usage (salle de sport, écran regardé entre deux séries).
- **Signature visuelle : la barre chargée.** Les couleurs de données reprennent le **code
  couleur des disques de compétition** (rouge 25 kg · bleu 20 · jaune 15 · vert 10 · blanc 5) :
  - la **calculatrice de plaques** dessine une vraie barre chargée avec ces couleurs ;
  - le **timer de repos** se « décharge » disque par disque autour de l'anneau ;
  - un **record** déclenche un « slam » de disque doré (animation ≤ 1,5 s, spring).
  C'est l'élément mémorable ; tout le reste demeure sobre et discipliné.
- Logo : wordmark « PRSET » en chasse serrée + icône : un haltère de verre incliné, surmonté d'un
  éclat à quatre branches (le record), sur le halo bleu · violet · sarcelle du fond de l'app. La
  version à plat (`Monogram`, icône thématique Android) reprend la même silhouette en une couleur.

## 11.2 Couleurs (thème sombre = référence)

| Rôle | Hex | Usage |
|---|---|---|
| Fond | `#0C0D10` | écrans |
| Surface 1 | `#15171C` | cartes |
| Surface 2 | `#1D2027` | sheets, inputs, tooltips |
| Bordure / séparateur | `#2A2E37` | hairlines |
| Texte primaire | `#F4F6F9` | |
| Texte secondaire | `#A7AFBD` | |
| Texte désactivé | `#626B7A` | |
| **Primaire « Rouge 25 »** | `#E0402F` | CTA, onglet actif, interactifs |
| Info / liens | `#3D7DD8` (bleu 20) | liens, états informatifs |
| Succès / série validée | `#3E9B4F` (vert 10) | lignes validées, confirmations |
| **Record / or** | `#F2B92C` (jaune 15) | 🏆, célébrations, chips record |
| Échauffement (W) | `#E8A13C` | tag de série |
| Échec (F) | `#FF6B6B` | tag de série, erreurs |
| Drop set (D) | `#9A6BFF` | tag de série |
| Cycle supersets | `#3D7DD8` → `#F2B92C` → `#3E9B4F` → `#9A6BFF` → `#E86AA6` → `#4FC3C8` | barres de liaison |

- Thème clair : mêmes rôles, valeurs inversées (fond `#FFFFFF`, surfaces `#F5F6F8` / `#ECEEF2`,
  primaire assombri `#C7361F` pour le contraste). Le passage sombre↔clair est **adouci**
  (fondu 250 ms), jamais un saut de luminosité brutal.
- Le rouge primaire n'est **jamais** utilisé seul pour signifier une erreur : les actions
  destructives combinent toujours icône + libellé + confirmation (voir 11.10).
- Contraste AA minimum partout (texte sur primaire : blanc `#FFFFFF`).

## 11.3 Typographie — optique, pas mécanique
- **Display / gros chiffres** : Archivo (Black, légèrement étendue) — esprit plateau de
  compétition sans « scoreboard » kitsch.
- **Texte courant** : Inter (Android) / SF Pro (iOS). SF Pro apporte nativement le calibrage
  optique ; Archivo est réservée aux tailles ≥ 22 où son dessin tient.
- **Chiffres tabulaires obligatoires** partout où des nombres s'alignent (poids, reps, chronos)
  — un chrono qui « tremble » à chaque seconde est disqualifiant.
- **Tracking dépendant de la taille, jamais une valeur unique** : les grands titres se
  resserrent (négatif), le corps reste ~0, les micro-labels en capitales s'aèrent (positif).
- **Interligne inverse de la taille** : serré sur les displays, confortable sur le corps.
- **Hiérarchie = graisse + taille + interligne ensemble** ; on accentue par la graisse avant
  d'agrandir (gagne de la présence sans prendre de place).

| Style | Taille / interligne | Tracking | Graisse | Usage |
|---|---|---|---|---|
| Display | 30 / 34 | −2 % | Black (Archivo) | chiffres du résumé, célébration PR |
| Title | 22 / 28 | −1 % | Bold | titres d'écran |
| Headline | 17 / 24 | 0 | Semibold | titres de cartes, noms d'exercices |
| Body | 16 / 22 | 0 | Regular | texte courant |
| Number | 18 / 22 | 0 (tabulaire) | Semibold | champs KG / REPS, tooltips |
| Caption | 13 / 18 | 0 | Medium | métadonnées, légendes |
| Micro | 11 / 14 | +6 %, capitales | Semibold | labels de colonnes (SÉRIE, KG, REPS) |

- **Dynamic Type / font scale respecté** : les espacements sont relatifs au corps de texte,
  le layout s'adapte jusqu'à 130 % sans casse (les tableaux de séries passent en lignes plus
  hautes, jamais en texte tronqué).

## 11.4 Grille & formes
- Espacements en multiples de **4** ; marges d'écran **16**.
- Rayons : cartes **16** · inputs **12** · pills **999** · sheets **24** (haut).
- Cible tactile ≥ **44 pt** partout, **48 pt** dans le logger (doigts fatigués, gants) +
  **~10 pt de tolérance invisible** autour des petites cibles (✓ de série, steppers).
- Élévation par contraste de surfaces (pas d'ombres lourdes en sombre).
- **Groupement & mapping** : un contrôle est placé près de ce qu'il modifie (le timer par
  exercice vit dans le menu de l'exercice, pas dans les réglages) ; si un contrôle a besoin
  d'un libellé pour être compris, c'est le placement qui est mauvais.

## 11.5 Matériaux & profondeur
La hiérarchie se lit par la matière, comme sur iOS :
- **Chrome translucide** : tab bar, app bar du logger et bandeau de séance minimisée sont des
  couches **floutées semi-transparentes** (blur ~20 + saturation) sous lesquelles le contenu
  défile — pas des bandeaux opaques qui mangent l'écran. Liseré supérieur 1 px clair
  (lumière qui accroche la matière).
- **Bord de défilement, pas de trait dur** : sous un header collant, un léger masque
  dégradé/flouté n'apparaît **que** lorsque le contenu passe effectivement dessous — jamais de
  bordure 1 px permanente.
- **Poids de la matière = hiérarchie** : sheets plus « épaisses » (blur plus fort, ombre plus
  profonde) que les chips ou tooltips. On n'empile **jamais** deux surfaces translucides
  claires (la lisibilité s'effondre).
- **Assombrir pour focaliser, séparer pour garder le flux** : une tâche modale (fin de séance,
  suppression) pose un scrim et **pousse l'arrière-plan en retrait** (scale 0,96 + assombri) ;
  un panneau parallèle (clavier custom, tooltip) flotte sans scrim pour ne pas casser le flux.
  Sheets empilées : chaque parent recule et s'assombrit progressivement.
- **La matière se matérialise** : à l'ouverture d'une sheet, blur et échelle animent ensemble —
  la surface « arrive », elle ne fait pas un simple fondu d'opacité.
- **Vibrance** : sur fond flouté, le texte secondaire monte en contraste et en graisse ;
  la couleur vit sur des couches opaques, pas sur le chrome translucide.

## 11.6 Bibliothèque de composants
À décliner dans Figma avec états (défaut / pressé / désactivé / focus) :
- **Tab bar** 5 items (translucide), item central « Séance » surélevé, rempli du primaire.
- App bar, boutons (Primaire plein / Secondaire surface / Fantôme / Destructif).
- **Carte séance** (feed) · **SetRow** (défaut, focus, validée, record).
- **Clavier numérique custom** (fichier 03.5) · **Anneau de timer** (disques, cf. 11.1).
- Bottom sheets (poignée, extensibles plein écran, **détachables au geste** cf. 11.7) ·
  Segmented control (périodes) · Chips de filtres · Champs de saisie · Toggles / steppers.
- Toast / snackbar (2,5 s, avec « Annuler » quand pertinent) · Modales de confirmation ·
  **Empty states** (illustration + titre + CTA directif : « Commence une séance »).
- Skeletons de chargement · Avatar (+ pile) · **Badge PR** doré · Calendrier · Tooltips.
- Chaque écran répond aux 4 questions du **wayfinding** : où suis-je ? où puis-je aller ?
  qu'y a-t-il là-bas ? comment je sors ? Aucun cul-de-sac.

## 11.7 Motion — le cœur du « premium »
Règle d'or : **tout part de la valeur affichée à l'instant t, hérite de la vitesse du doigt,
projette l'élan, et peut être rattrapé et inversé à tout moment.** L'outil : des **springs**,
jamais des durées figées, pour tout ce qui se touche.

### Springs (paramètres amortissement / réponse)
| Interaction | Amortissement | Réponse | Note |
|---|---|---|---|
| Défaut UI (menus, transitions) | 1,0 (aucun rebond) | 0,30–0,35 s | sobre, non distrayant |
| Sheets / tiroirs (fin de séance, commentaires) | 0,8 | 0,30 s | léger rebond car geste |
| Séance minimisée ↔ plein écran | 0,8 | 0,35 s | suit le doigt, cf. gestes |
| Repositionnement (réorganiser exos) | 1,0 | 0,40 s | |
| Slam PR | 0,75 | 0,45 s | le seul rebond « généreux » |

- **Rebond uniquement si le geste portait de l'élan** (flick, lâcher de drag). Un menu qui
  apparaît seul ne rebondit jamais.
- Une spring n'a pas de « durée » : son temps de pose découle des paramètres. On ne code
  jamais `duration: 300ms` sur un élément manipulable.

### Interruptibilité (non négociable)
- **Aucune animation ne verrouille l'entrée.** Une sheet en train de se fermer peut être
  rattrapée du doigt et suit immédiatement, sans finir sa course.
- À l'interruption, la nouvelle animation démarre de la **valeur de présentation** (position
  réellement à l'écran), jamais de la valeur cible — sinon saut visible.
- À l'inversion d'un geste, la **vitesse est fondue**, pas coupée net (pas d'effet « mur »).
- Mouvement 2D (drag de carte) : springs **X et Y indépendantes**.

### Passage de vitesse & projection d'élan
- Au lâcher, l'animation **continue à la vitesse exacte du doigt** (on trace un historique de
  positions/timestamps sur les derniers événements pour la mesurer). Aucune couture visible
  entre le drag et l'animation.
- On ne « snappe » pas au point le plus proche de la position de lâcher : on **projette** la
  position de repos depuis la vitesse (décélération exponentielle, taux ≈ 0,998) puis on vise
  le point d'ancrage le plus proche de cette projection. Un flick doit *lancer* la sheet.
- **Le sens de la vitesse décide** (fermer vs rouvrir), pas la position au lâcher : une sheet
  tirée aux ¾ vers le bas mais relancée vers le haut se rouvre.

### Manipulation directe 1:1
- Pendant un drag (réorganiser un exercice, tirer une sheet, swipe de suppression), l'élément
  reste **collé au doigt**, en respectant **l'offset du point de saisie** (jamais de recentrage).
- Le retour visuel est **continu pendant** le geste, pas seulement à la fin.
- Détection : seuil d'hystérésis ~10 pt avant d'engager une direction ; les gestes plausibles
  sont reconnus **en parallèle** dès le premier mouvement, puis les perdants annulés.

### Élastique aux bords (rubber-band)
- En bout de course (tirer une sheet au-delà du plein écran, scroller au-delà d'un graphique),
  résistance **progressive** — jamais d'arrêt sec, qui se lit comme un blocage.

### Réponse instantanée
- Retour visuel **à l'appui** (pointer-down), pas au relâcher : boutons scale 0,97 en ~100 ms,
  la validation ✓ d'une série s'allume au contact.
- Traquer et éliminer toute latence artificielle (debounce sur le chemin d'entrée, attente de
  fin de transition). La sensation de directité « tombe d'une falaise » au premier lag.

### Cohérence spatiale
- **Entrée et sortie par le même chemin** : une sheet venue du bas repart par le bas ; les
  courbes des transitions réversibles sont **miroirs** l'une de l'autre.
- Menus, popovers et tooltips **s'ancrent à leur déclencheur** (origine de transformation sur
  le bouton source), pas au centre de l'écran.
- Le mouvement intermédiaire **annonce la destination** (la carte de séance minimisée grandit
  *vers* sa position plein écran dès les premiers points du geste).

## 11.8 Haptique & son — causalité, harmonie, utilité
1. **Causalité** : le retour part de l'événement causal réel (la série *se valide*, le disque
   *claque*), avec un caractère qui colle au physique de l'action.
2. **Harmonie** : visuel + haptique + son tombent sur **la même frame**. Un son en retard sur
   l'animation détruit l'illusion.
3. **Utilité** : réservé aux moments signifiants — sur-solliciter apprend à ignorer.

| Moment | Haptique |
|---|---|
| Valider une série | légère |
| Fin du timer de repos | moyenne |
| Record (avec slam doré) | success |
| Suppression / action destructive | rigide |
| Tick du clavier custom (incréments) | sélection (très légère) |

Sons optionnels (timer uniquement), off par défaut.

## 11.9 Graphiques — style commun (référencé par 05, 06, 07)
- **Courbes** : trait 2,5 pt arrondi, dégradé sous la courbe (primaire 12 % → 0) ;
  points visibles uniquement au tap ; **le curseur (long-press) suit le doigt en 1:1**.
- **Barres** : rayon 6, largeur ≤ 60 % du pas, entrée animée en spring désactivable.
- Grille : lignes horizontales 1 px `#2A2E37`, 4 max ; axe X clairsemé (début/milieu/fin).
- **Tooltip** : carte Surface 2, valeur en Number + date en Caption, flèche vers le point,
  ancré au point de donnée (cohérence spatiale).
- Couleur principale : primaire ; séries secondaires : bleu 20 puis violet.
- **Donut** : épaisseur 18 pt, % au centre en Display. **Heatmap silhouette** : 5 paliers.
- Changement de période (1M→3M…) : la courbe **se re-morphe** depuis son état affiché
  (interruptible), pas un fondu-remplacement.

## 11.10 Accessibilité & rédaction
- **Réduire les animations** activé → fondus courts à la place des slides/springs, aucun
  rebond, parallaxe coupée ; les changements d'opacité/couleur utiles restent.
- **Réduire la transparence** → chrome opaque (plus de blur). **Contraste augmenté** →
  surfaces quasi pleines + bordures franches.
- Pas d'arrière-plans animés plein écran, pas d'oscillations lentes en boucle ; les grands
  éléments deviennent semi-transparents pendant un grand déplacement.
- Dynamic Type / font scale jusqu'à 130 % sans casse.
- VoiceOver / TalkBack : labels explicites (« Série 2, 80 kilos, 8 répétitions, validée »).
- L'information n'est **jamais portée par la seule couleur** : W / F / D ont une lettre,
  les records l'icône 🏆, les erreurs un texte.
- Micro-copie : voix active, verbes précis (« Enregistrer la séance ») ; un bouton dit
  exactement ce qu'il fait et garde le même nom partout ; les erreurs expliquent quoi faire ;
  un écran vide est une invitation à agir.

## 11.11 Process d'équipe
- **Prototyper en interactif** : un proto manipulable vaut mille maquettes statiques — et fixe
  la barre que l'implémentation finale devra atteindre.
- **Dessiner l'interaction et le visuel ensemble** : le mouvement n'est pas une couche ajoutée
  après les pixels.
- Revoir les animations **au ralenti / image par image** pour attraper ce qui est invisible à
  pleine vitesse ; tester en contexte réel (téléphone posé sur un banc, mains moites).
