import { T, LIGHT, GRADIENTS, PLATES, SUPERSET, page, section, specTable, rules } from './shell.mjs';

// Les surfaces sombres sont des voiles : pour les montrer en nuancier il faut
// les composer sur le fond, sinon la pastille est translucide et illisible.
const swatch = (value, role, usage, opts = {}) => `
<div class="sw">
  <div class="sw-chip" style="background:${opts.over ? opts.over : 'transparent'}">
    <span style="background:${value}"></span>
  </div>
  <div class="sw-meta">
    <div class="headline">${role}</div>
    <div class="caption t3"><code>${value.toUpperCase()}</code></div>
    <div class="caption t2">${usage}</div>
  </div>
</div>`;

export const colors = page({
  group: 'Fondations',
  name: 'Couleurs',
  subtitle: 'Sombre (référence) · voiles blancs · sémantique de série',
  title: 'Couleurs',
  intro:
    "Le sombre est le registre par défaut — l'app se consulte dans une salle, entre deux séries. Toute la hiérarchie d'action tient sur le contraste noir/blanc : sur fond noir, l'action s'inverse et devient blanche. La couleur n'apparaît qu'à deux endroits, jamais ailleurs : le statut d'une série, et les dégradés, qui sont des surfaces.",
  css: `
  .sw { display: flex; gap: 14px; align-items: center; }
  .sw-chip { width: 56px; height: 56px; border-radius: 12px; flex: none; background: var(--bg); box-shadow: inset 0 0 0 1px var(--line); overflow: hidden; }
  .sw-chip span { display: block; width: 100%; height: 100%; }
  .sw-meta { min-width: 0; }
  .sw-meta .headline { margin-bottom: 2px; }
  .cols-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 28px; }
  .cols-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px 24px; }

  .plate-strip { display: flex; align-items: flex-end; gap: 10px; }
  .plate { width: 54px; border-radius: 6px; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 8px; font-size: 13px; font-weight: 700; }

  /* Le registre clair, montré en encart — il n'est plus la référence. */
  .light { background: ${LIGHT.bg}; border-radius: 12px; padding: 24px; }
  .light .headline { color: ${LIGHT.t1}; }
  .light .caption { color: ${LIGHT.t2}; }
  .light code { background: ${LIGHT.s2}; color: ${LIGHT.t1}; }
  .light .sw-chip { background: ${LIGHT.bg}; box-shadow: inset 0 0 0 1px ${LIGHT.line}; }

  .cyc { display: flex; border-radius: 8px; overflow: hidden; height: 44px; }
  .cyc div { flex: 1; }

  .gradbox { height: 130px; border-radius: 12px; display: flex; align-items: flex-end; padding: 16px; font-size: 12px; font-weight: 600; color: #000; }
  .statepill { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 960px; font-size: 12px; font-weight: 700; letter-spacing: -.02em; color: #000; }
  .btnrow { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
  .b { padding: 10px 24px; border-radius: 8px; font-size: 14px; font-weight: 700; letter-spacing: -.04em; display: inline-block; }
  .b-fill { background: var(--primary); color: var(--ink); }
  .b-ghost { background: transparent; color: var(--t1); box-shadow: inset 0 0 0 1px var(--edge); border-radius: 4px; font-weight: 600; font-size: 16px; }
  .veils { display: flex; gap: 0; border-radius: 12px; overflow: hidden; border: 1px solid var(--line); }
  .veils div { flex: 1; height: 84px; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 8px; font-size: 11px; font-weight: 600; color: var(--t3); }
  `,
  body: [
    section(
      'Les surfaces sont des voiles, pas des gris pleins',
      "C'est la décision structurante du registre sombre. Un gris plein se pose <i>sur</i> le fond et masque tout ce qui passe dessous — nappe de lueurs, dégradé, photo de séance. Un voile blanc se compose avec, donc l'élévation reste lisible partout, y compris au-dessus d'une célébration.",
      `<div class="veils">
        <div style="background:transparent">fond · 0 %</div>
        <div style="background:rgba(255,255,255,.08)">carte · 8 %</div>
        <div style="background:rgba(255,255,255,.12)">sheet · 12 %</div>
        <div style="background:rgba(255,255,255,.16)">hairline · 16 %</div>
      </div>
      <div class="caption-note">Corollaire : <b style="color:var(--t1)">une ombre ne se voit pas sur du noir.</b> En sombre, c'est la <b style="color:var(--t1)">hairline</b> à 16 % qui détache la carte du canvas — pas une ombre portée, qui ne ferait que salir le fond.</div>`
    ),

    section(
      'Neutres',
      "Une seule rampe achromatique. Les quatre niveaux de texte descendent du blanc pur au gris de métadonnée.",
      `<div class="panel"><div class="cols-2">
        ${swatch(T.bg, 'Canvas', 'Fond des écrans — noir pur')}
        ${swatch(T.s1, 'Surface 1', 'Carte, champ — voile 8 %')}
        ${swatch(T.s2, 'Surface 2', 'Sheet, touche pressée — voile 12 %')}
        ${swatch(T.line, 'Hairline', 'Ce qui détache la carte — voile 16 %')}
        ${swatch(T.t1, 'Texte 1', 'Titres, valeurs · 21,0')}
        ${swatch(T.t2, 'Texte 2', 'Texte courant · 13,1')}
        ${swatch(T.t3, 'Texte 3', 'Descriptions, placeholders · 7,4')}
        ${swatch(T.t4, 'Texte 4', 'Métadonnées · 3,7 — voir avertissement')}
      </div>
      <div class="caption-note"><b style="color:var(--t1)">Texte 4 ne passe qu'à 3,66.</b> Utilisable pour une légende ou une attribution, jamais pour une information que l'utilisateur doit lire. En cas de doute : Texte 3.</div>
      </div>`
    ),

    section(
      'L’action est blanche',
      "Un seul traitement pour le CTA principal, et il s'inverse avec le fond : blanc plein sur noir, noir plein sur blanc. Aucune couleur ne remplace jamais ce couple — un CTA vert ou violet casserait le système entier.",
      `<div class="panel">
        <div class="btnrow">
          <span class="b b-fill">Démarrer une séance</span>
          <span class="b b-ghost">Se connecter</span>
          <span style="background:${LIGHT.bg};padding:16px;border-radius:12px"><span class="b" style="background:${LIGHT.primary};color:${LIGHT.ink}">Démarrer une séance</span></span>
        </div>
        <div class="caption-note">Le bouton fantôme porte un rayon de <b style="color:var(--t1)">4</b>, pas 8 : le rayon distingue les deux niveaux d'action mieux qu'une couleur, et ça ne coûte aucune teinte.</div>
      </div>`
    ),

    section(
      'Warm Sand — l’unique exception',
      "Une seule couleur chaude dans toute la navigation, et elle ne sert qu'à signaler l'onglet actif. L'employer ailleurs lui ferait perdre son sens de « sélectionné ».",
      `<div class="panel">
        <div class="cols-3">${swatch(T.nav, 'Warm Sand', 'Onglet actif — et rien d’autre · 12,3')}</div>
      </div>`
    ),

    section(
      'Sémantique de série',
      "Quatre couleurs réservées au statut d'une série. Elles ne décorent rien, jamais — c'est cette discipline qui les garde lisibles : quand du vert apparaît dans PRSET, il veut dire « validée », et rien d'autre.",
      `<div class="panel">
        <div class="row" style="gap:10px;margin-bottom:22px">
          <span class="statepill" style="background:${T.success}">✓ Validée</span>
          <span class="statepill" style="background:${T.warm}">W Échauffement</span>
          <span class="statepill" style="background:${T.fail}">F Échec</span>
          <span class="statepill" style="background:${T.drop}">D Drop set</span>
        </div>
        ${specTable(
          ['Rôle', 'Sombre', 'Clair', 'Encre', 'Contraste'],
          [
            ['Validée', `<code>${T.success}</code>`, `<code>${LIGHT.success}</code>`, 'noire', '9,07 ✓'],
            ['Échauffement', `<code>${T.warm}</code>`, `<code>${LIGHT.warm}</code>`, 'noire', '11,31 ✓'],
            ['Échec', `<code>${T.fail}</code>`, `<code>${LIGHT.fail}</code>`, 'noire', '6,88 ✓'],
            ['Drop set', `<code>${T.drop}</code>`, `<code>${LIGHT.drop}</code>`, 'noire', '6,94 ✓'],
          ]
        )}
        <div class="caption-note"><b style="color:var(--t1)">Une seule règle d'encre pour les quatre.</b> En registre sombre, les quatre pastilles pleines portent du <b style="color:var(--t1)">noir</b> — de 6,88 à 11,31, toutes confortables. Le blanc échouerait sur trois d'entre elles (2,32 sur le vert, 3,05 sur le rouge, 3,03 sur le bleu). Une seule règle, aucune exception à retenir.</div>
      </div>`
    ),

    section(
      'Le record n’a pas de couleur',
      "Le choix le plus contre-intuitif du système, et le plus juste : dans une ligne de pastilles voilées, le record est la seule pastille <b>pleine</b>. Il se détache par le contraste, pas par une teinte dorée — cohérent avec une hiérarchie qui tient entièrement sur le noir et le blanc.",
      `<div class="panel">
        <div class="row" style="gap:10px">
          <span class="statepill" style="background:var(--s1);color:var(--t1)">1</span>
          <span class="statepill" style="background:var(--s1);color:var(--t1)">2</span>
          <span class="statepill" style="background:var(--primary);color:var(--ink)">🏆 1RM 102,5 kg</span>
          <span class="statepill" style="background:var(--s1);color:var(--t1)">3</span>
        </div>
        <div class="caption-note">La <b style="color:var(--t1)">célébration</b>, elle, a droit à la couleur : plein écran, dégradé Party Pink, nappe de lueurs. Un dégradé est une surface — et une célébration est une surface, pas un composant.</div>
      </div>`
    ),

    section(
      'Dégradés — surfaces et fonds uniquement',
      'Jamais sur un bouton, un champ, un badge ou un texte. Ce sont des couches, pas des objets. Voir <i>Ambiance & lueurs</i> pour la couche atmosphérique qui en est faite.',
      `<div class="cols-3">
        <div class="gradbox" style="background:${GRADIENTS.party}">Party Pink · célébration PR, bandeau</div>
        <div class="gradbox" style="background:${GRADIENTS.spearmint}">Spearmint · visuels de partage</div>
        <div class="gradbox" style="background:linear-gradient(rgba(150,196,255,.22), rgba(150,196,255,0));color:var(--t1)">Sky Periwinkle · bandes de section<br><span style="font-weight:400;opacity:.7">en sombre, il se fond vers le noir</span></div>
      </div>`
    ),

    section(
      'Disques de compétition — en quarantaine',
      "Ces cinq couleurs ne servent qu'aux endroits où un disque est <b>littéralement dessiné</b> : la calculatrice de plaques et l'anneau du timer. Ce sont des couleurs de <i>contenu</i>, pas d'interface.",
      `<div class="panel">
        <div class="plate-strip">
          ${PLATES.map(
            (p, i) =>
              `<div class="plate" style="background:${p.hex};height:${104 - i * 12}px;color:${p.kg === 5 ? '#000' : '#fff'}">${p.kg}</div>`
          ).join('')}
        </div>
        <div class="caption-note">${PLATES.map((p) => `${p.name} <code>${p.hex}</code>`).join(' · ')}</div>
      </div>`
    ),

    section(
      'Cycle superset',
      "Six identifiants de groupe, ramenés à une clarté commune pour qu'aucun ne saute. On boucle au 7ᵉ groupe.",
      `<div class="panel">
        <div class="cyc">${SUPERSET.map((c) => `<div style="background:${c}"></div>`).join('')}</div>
        <div class="caption-note">${SUPERSET.map((c) => `<code>${c}</code>`).join(' → ')}</div>
      </div>`
    ),

    section(
      'Registre clair',
      "Il existe, il n'est pas la référence. Mêmes rôles, valeurs inversées — et deux différences de fond : les voiles redeviennent <b>noirs</b>, et l'élévation peut s'appuyer sur l'<b>ombre</b> plutôt que sur la hairline. Les couleurs de statut s'assombrissent pour tenir sur du blanc : le sens ne change pas, seule la clarté s'adapte au fond.",
      `<div class="light">
        <div class="cols-3">
          ${swatch(LIGHT.bg, 'Canvas', 'Fond des écrans')}
          ${swatch(LIGHT.s2, 'Surface champ', '')}
          ${swatch(LIGHT.primary, 'Action — noire', 'Inversion du blanc')}
          ${swatch(LIGHT.success, 'Validée', '')}
          ${swatch(LIGHT.warm, 'Échauffement', '')}
          ${swatch(LIGHT.fail, 'Échec', '')}
        </div>
        <div class="caption-note" style="color:${LIGHT.t3}">Warm Sand passe à <code>${LIGHT.nav}</code> : la valeur claire ne tient pas sur du blanc. Et le passage sombre ↔ clair est un fondu de 250 ms, jamais un saut de luminosité.</div>
      </div>`
    ),

    section(
      'Règles',
      '',
      `<div class="panel">${rules([
        "<b>Le sombre est le défaut, pas une option.</b> PRSET se consulte dans une salle, souvent peu éclairée, l'écran à bout de bras entre deux séries. Le clair est le registre secondaire.",
        "<b>Les surfaces sont des voiles, jamais des gris pleins.</b> Un gris plein masque ce qui passe dessous ; un voile se compose avec. C'est ce qui permet à une carte de flotter au-dessus d'une nappe de lueurs.",
        "<b>En sombre, la hairline remplace l'ombre.</b> Une ombre ne se voit pas sur du noir — elle ne fait que salir.",
        "<b>Jamais d'accent coloré comme remplissage de bouton principal.</b> L'action est blanche sur noir, noire sur blanc. Rien d'autre.",
        "<b>Warm Sand ne sert qu'à l'onglet actif.</b> Ce n'est pas un accent de marque, c'est un indicateur de sélection.",
        "<b>Les quatre couleurs de statut ne décorent jamais</b>, et portent toutes une encre noire en registre sombre.",
        "<b>Un dégradé ne touche jamais un composant interactif.</b> Bouton, champ, badge, pastille : jamais.",
        "<b>L'information n'est jamais portée par la seule couleur.</b> W / F / D portent leur lettre, un record porte le 🏆 — vital ici, puisque le système est presque entièrement achromatique.",
      ])}</div>`
    ),
  ].join('\n'),
});
