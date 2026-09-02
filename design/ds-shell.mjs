// PRSET — coquille commune des pages de design system.
// Chaque page est autonome (CSS inline) : les cartes du volet Design System
// rendent les fichiers HTML isolément, aucun asset relatif n'est garanti.

// ── Système Partiful appliqué à PRSET ────────────────────────────
// Le clair est la référence. Toute la hiérarchie d'action tient sur le
// contraste noir/blanc : aucun accent coloré ne vient la diluer.
// La couleur n'apparaît qu'à deux endroits, et jamais ailleurs :
//   1. les états sémantiques d'une série (validée / échauffement / échec) ;
//   2. les dégradés, qui sont des SURFACES — jamais un bouton, jamais un texte.
export const T = {
  bg: '#FFFFFF',        // Pure Canvas — fond de page
  s1: '#FFFFFF',        // Carte : elle flotte par son ombre, pas par sa couleur
  s2: '#F2F2F2',        // Champs, conteneurs de segmented — rgba(0,0,0,.05) aplati
  line: '#CCCCCC',      // Silver — hairlines
  edge: '#000000',      // Bordure franche (bouton fantôme, carte cadrée)
  t1: '#000000',        // Midnight Ink — titres, valeurs
  t2: '#333333',        // Graphite — texte courant secondaire
  t3: '#666666',        // Slate — descriptions, aide
  t4: '#999999',        // Ash — légendes, attributions
  t5: '#B3B3B3',        // Fog — libellés désactivés

  primary: '#000000',   // L'action principale est noire. Toujours.
  ink: '#FFFFFF',       // Texte sur l'action principale
  nav: '#D9C58B',       // Warm Sand — UNIQUEMENT l'onglet actif. Rien d'autre.

  // Sémantique de série. Ces trois couleurs ne servent qu'à un statut,
  // jamais à décorer — c'est la règle qui les garde lisibles.
  success: '#31C431',   // Leaf — série validée
  warm: '#FFAE00',      // Amber — échauffement (exclu du volume)
  fail: '#D91F26',      // Ember — échec (assombri : le #FF0000 d'origine
                        // ne tient pas le blanc à 4,5:1)
  drop: '#001666',      // Midnight Blue — drop set
};

// Registre sombre, dérivé des règles du système lui-même : sur fond sombre,
// le bouton plein s'inverse (blanc rempli, texte noir). Les couleurs de statut
// ne bougent pas — un statut ne change pas de sens selon la luminosité.
export const DARK = {
  bg: '#000000',
  s1: '#121212',
  s2: '#1C1C1C',
  line: '#333333',
  edge: '#FFFFFF',
  t1: '#FFFFFF',
  t2: '#CCCCCC',
  t3: '#999999',
  t4: '#808080',
  t5: '#4D4D4D',

  primary: '#FFFFFF',
  ink: '#000000',
  nav: '#D9C58B',

  success: '#31C431',
  warm: '#FFAE00',
  fail: '#FF5A5F',      // remonté en clarté pour tenir sur fond noir
  drop: '#7B8FE8',      // Midnight Blue éclairci — illisible tel quel sur noir
};

// ── Dégradés — surfaces et fonds uniquement ──────────────────────
// Jamais sur un bouton, un champ, un badge ou un texte.
export const GRADIENTS = {
  party: 'linear-gradient(rgb(248, 196, 255) 0%, rgb(240, 182, 224) 100%)',
  periwinkle: 'linear-gradient(rgba(150, 196, 255, 0.1) 0%, rgb(255, 255, 255) 100%)',
  spearmint: 'linear-gradient(130deg, rgb(133, 218, 220) 0%, rgb(192, 226, 226) 100%)',
};

export const SHADOWS = {
  sm: 'rgba(0, 0, 0, 0.1) 0px 0px 6px 0px',
  lg: 'rgba(0, 0, 0, 0.1) 0px 0px 20px 0px',
  card:
    'rgba(0,0,0,0.05) 0px 0.8px 2.4px -0.6px, rgba(0,0,0,0.05) 0px 2.4px 7.2px -1.25px, ' +
    'rgba(0,0,0,0.05) 0px 6.4px 19.1px -1.875px, rgba(0,0,0,0.05) 0px 20px 60px -2.5px',
};

// Disques de compétition — EN QUARANTAINE : uniquement là où un disque est
// littéralement dessiné (calculatrice de plaques, anneau de timer). Ce sont
// des couleurs de contenu, pas des couleurs d'interface.
export const PLATES = [
  { kg: 25, hex: '#E0402F', name: 'Rouge 25' },
  { kg: 20, hex: '#3D7DD8', name: 'Bleu 20' },
  { kg: 15, hex: '#F2B92C', name: 'Jaune 15' },
  { kg: 10, hex: '#3E9B4F', name: 'Vert 10' },
  { kg: 5, hex: '#EDEFF3', name: 'Blanc 5' },
];

// Cycle superset : construit sur les teintes décoratives du système
// (periwinkle, party pink, spearmint, midnight blue) ramenées à une clarté
// commune pour qu'aucune ne saute. Ce sont des identifiants de groupe.
export const SUPERSET = ['#5E93E8', '#C264D6', '#2FA8AB', '#001666', '#E07A9B', '#6F6F6F'];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
@import url('https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@500,700&f[]=satoshi@500,700&display=swap');

*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }

:root {
  --bg:${T.bg}; --s1:${T.s1}; --s2:${T.s2}; --line:${T.line}; --edge:${T.edge};
  --t1:${T.t1}; --t2:${T.t2}; --t3:${T.t3}; --t4:${T.t4}; --t5:${T.t5};
  --primary:${T.primary}; --ink:${T.ink}; --nav:${T.nav};
  --success:${T.success}; --warm:${T.warm}; --fail:${T.fail}; --drop:${T.drop};

  --grad-party:${GRADIENTS.party};
  --grad-periwinkle:${GRADIENTS.periwinkle};
  --grad-spearmint:${GRADIENTS.spearmint};

  --shadow-sm:${SHADOWS.sm};
  --shadow-lg:${SHADOWS.lg};
  --shadow-card:${SHADOWS.card};

  /* Partiful Display Medium → Cabinet Grotesk / Satoshi.
     Réservée aux titres ≥ 26 px : en dessous elle perd son identité. */
  --display: 'Cabinet Grotesk', 'Satoshi', system-ui, sans-serif;
  /* TWK Lausanne Pan → Neue Haas Grotesk / Inter. Tout le reste. */
  --sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;

  --ease-ui: cubic-bezier(.32,.72,0,1);
}

body {
  background: var(--bg);
  color: var(--t1);
  font-family: var(--sans);
  font-size: 14px;
  line-height: 1.4;
  letter-spacing: -0.02em;
  -webkit-font-smoothing: antialiased;
  padding: 40px 40px 120px;
}

/* ── Échelle typographique ────────────────────────────────────────
   Tracking serré : −0,02em jusqu'à 600, −0,04em à partir de 650.
   C'est cette densité qui donne le caractère éditorial. */
.display  { font-family: var(--display); font-weight: 500; font-size: 48px; line-height: 1; letter-spacing: -0.02em; }
.h-lg     { font-size: 36px; line-height: 1.2; letter-spacing: -0.04em; font-weight: 700; }
.h        { font-size: 24px; line-height: 1.2; letter-spacing: -0.04em; font-weight: 700; }
.h-sm     { font-size: 18px; line-height: 1.4; letter-spacing: -0.02em; font-weight: 600; }
.body     { font-size: 14px; line-height: 1.4; letter-spacing: -0.02em; font-weight: 400; }
.caption  { font-size: 11px; line-height: 1.2; letter-spacing: -0.02em; font-weight: 400; }
/* Ajout PRSET : les nombres s'alignent en colonne et changent chaque seconde.
   Chiffres tabulaires obligatoires — un chrono qui tremble est disqualifiant. */
.num      { font-size: 18px; line-height: 1.2; letter-spacing: -0.02em; font-weight: 600; font-variant-numeric: tabular-nums; font-feature-settings: 'tnum' 1; }
.num-xl   { font-size: 48px; line-height: 0.9; letter-spacing: -0.03em; font-weight: 800; font-variant-numeric: tabular-nums; }
.micro    { font-size: 11px; line-height: 1.2; letter-spacing: 0.02em; text-transform: uppercase; font-weight: 700; }
.t2 { color: var(--t2); } .t3 { color: var(--t3); } .t4 { color: var(--t4); }

/* ── Chrome de la page de doc ─────────────────────────────────── */
.page-head { max-width: 1120px; margin: 0 0 60px; }
.page-head .eyebrow { color: var(--t4); margin-bottom: 16px; }
.page-head h1 { font-family: var(--display); font-weight: 500; font-size: 48px; line-height: 1; letter-spacing: -0.02em; margin: 0 0 16px; }
.page-head p { color: var(--t3); font-size: 18px; line-height: 1.4; letter-spacing: -0.02em; margin: 0; max-width: 62ch; }

section { max-width: 1120px; margin: 0 0 60px; }
section > h2 { font-size: 24px; line-height: 1.2; letter-spacing: -0.04em; font-weight: 700; margin: 0 0 6px; }
section > .lede { color: var(--t3); font-size: 14px; line-height: 1.4; margin: 0 0 20px; max-width: 62ch; }

.panel { background: var(--s1); border-radius: 12px; box-shadow: var(--shadow-sm); padding: 24px; }
.panel + .panel { margin-top: 12px; }
.grid { display: grid; gap: 12px; }
.row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }

/* Bandes alternées : le rythme vertical du système */
.wash { background: var(--grad-periwinkle); border-radius: 12px; padding: 40px; }

.stage { background: var(--bg); border-radius: 12px; box-shadow: var(--shadow-sm); padding: 24px; position: relative; overflow: hidden; }
.phone { width: 390px; background: var(--bg); border-radius: 12px; box-shadow: var(--shadow-card); overflow: hidden; position: relative; flex: none; }

table.spec { width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.4; }
table.spec th { text-align: left; font-size: 11px; letter-spacing: 0.02em; text-transform: uppercase; color: var(--t4); font-weight: 700; padding: 0 16px 10px 0; border-bottom: 1px solid var(--line); }
table.spec td { padding: 12px 16px 12px 0; border-bottom: 1px solid var(--line); color: var(--t3); vertical-align: top; }
table.spec td:first-child { color: var(--t1); font-weight: 500; white-space: nowrap; }
table.spec tr:last-child td { border-bottom: 0; }
code { font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 12px; background: var(--s2); border-radius: 4px; padding: 2px 6px; color: var(--t1); }

.rules { margin: 0; padding: 0; list-style: none; }
.rules li { position: relative; padding: 0 0 0 20px; color: var(--t3); font-size: 14px; line-height: 1.5; margin-bottom: 10px; }
.rules li::before { content: ''; position: absolute; left: 2px; top: 8px; width: 5px; height: 5px; border-radius: 999px; background: var(--t1); }
.rules li:last-child { margin-bottom: 0; }
.rules b, .rules strong { color: var(--t1); font-weight: 600; }

.pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 960px; font-size: 12px; font-weight: 700; letter-spacing: -0.02em; background: rgba(0,0,0,.05); color: var(--t1); }
.pill.do { background: ${T.success}; color: #fff; }
.pill.dont { background: ${T.fail}; color: #fff; }

.caption-note { color: var(--t3); font-size: 12px; line-height: 1.4; margin-top: 12px; }
`;

/**
 * @param {object} o
 * @param {string} o.group  — section du volet Design System
 * @param {string} o.name
 * @param {string} o.subtitle
 * @param {string} o.title
 * @param {string} o.intro
 * @param {string} o.body   — HTML
 */
export function page(o) {
  const card = `<!-- @dsCard group="${o.group}" name="${o.name}" subtitle="${o.subtitle}" width="${o.width ?? 1200}" height="${o.height ?? 1400}" -->`;
  return `${card}
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PRSET — ${o.name}</title>
<style>${CSS}${o.css ?? ''}</style>
</head>
<body>
<header class="page-head">
  <div class="eyebrow micro">PRSET · ${o.group}</div>
  <h1>${o.title}</h1>
  <p>${o.intro}</p>
</header>
${o.body}
</body>
</html>
`;
}

export function section(title, lede, body) {
  return `<section>
  <h2>${title}</h2>
  ${lede ? `<p class="lede">${lede}</p>` : ''}
  ${body}
</section>`;
}

export function specTable(headers, rows) {
  return `<table class="spec">
  <thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
</table>`;
}

export function rules(items) {
  return `<ul class="rules">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
}
