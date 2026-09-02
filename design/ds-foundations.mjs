import { T, PLATES, SUPERSET, page, section, specTable, rules } from './shell.mjs';

/* ══════════════════════════════════════════════════════════════
   COULEURS
   ══════════════════════════════════════════════════════════════ */

const swatch = (hex, role, usage, opts = {}) => `
<div class="sw">
  <div class="sw-chip" style="background:${hex};${opts.border ? 'border:1px solid var(--line);' : ''}"></div>
  <div class="sw-meta">
    <div class="headline">${role}</div>
    <div class="caption t3"><code>${hex.toUpperCase()}</code></div>
    <div class="caption t2">${usage}</div>
  </div>
</div>`;

export const colors = page({
  group: 'Fondations',
  name: 'Couleurs',
  subtitle: 'Sombre (référence) · clair · disques de compétition',
  title: 'Couleurs',
  intro:
    "Sombre par défaut : l'app se regarde entre deux séries, dans une salle. Les couleurs de données ne sont pas décoratives — ce sont les couleurs des disques de compétition, et elles portent la signature visuelle de PRSET.",
  css: `
  .sw { display: flex; gap: 14px; align-items: center; }
  .sw-chip { width: 56px; height: 56px; border-radius: 12px; flex: none; }
  .sw-meta { min-width: 0; }
  .sw-meta .headline { margin-bottom: 2px; }
  .sw-meta .caption { margin-top: 2px; }
  .cols-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 28px; }
  .cols-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px 24px; }

  .plate-strip { display: flex; align-items: flex-end; gap: 10px; }
  .plate { width: 54px; border-radius: 6px; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 8px; font-size: 13px; font-weight: 700; color: #0C0D10; }

  .light { background: #FFFFFF; border-radius: 16px; padding: 20px; border: 1px solid #E2E5EA; }
  .light .headline, .light .title { color: #12141A; }
  .light .caption { color: #5A6270; }
  .light .sw-meta .caption code { background: #F5F6F8; border-color: #E2E5EA; color: #12141A; }

  .cyc { display: flex; gap: 0; border-radius: 8px; overflow: hidden; height: 40px; }
  .cyc div { flex: 1; }
  `,
  body: [
    section(
      'Rôles — thème sombre (référence)',
      "Les surfaces montent en clarté avec l'élévation. Pas d'ombres lourdes : la profondeur se lit au contraste de surface.",
      `<div class="panel"><div class="cols-2">
        ${swatch(T.bg, 'Fond', 'Fond des écrans')}
        ${swatch(T.s1, 'Surface 1', 'Cartes')}
        ${swatch(T.s2, 'Surface 2', 'Sheets, champs, tooltips')}
        ${swatch(T.line, 'Bordure', 'Hairlines, séparateurs')}
        ${swatch(T.t1, 'Texte primaire', 'Titres, valeurs')}
        ${swatch(T.t2, 'Texte secondaire', 'Métadonnées, labels')}
        ${swatch(T.t3, 'Texte désactivé', 'Placeholders, inactif')}
        ${swatch(T.primary, 'Primaire · Rouge 25', 'CTA, onglet actif, focus')}
      </div></div>`
    ),

    section(
      'Couleurs de données',
      "Chacune vient d'un disque. C'est ce qui rend PRSET reconnaissable en une capture d'écran.",
      `<div class="panel"><div class="cols-2">
        ${swatch(T.info, 'Info · Bleu 20', 'Liens, états informatifs, superset')}
        ${swatch(T.success, 'Succès · Vert 10', 'Série validée, confirmations')}
        ${swatch(T.gold, 'Record · Jaune 15', '🏆 badges PR, célébrations')}
        ${swatch(T.warm, 'Échauffement (W)', 'Tag de série')}
        ${swatch(T.fail, 'Échec (F)', 'Tag de série, erreurs')}
        ${swatch(T.drop, 'Drop set (D)', 'Tag de série')}
      </div></div>`
    ),

    section(
      'Disques de compétition — la signature',
      "La calculatrice de plaques dessine une vraie barre. L'anneau de timer se décharge disque par disque. Un record fait « slammer » un disque doré.",
      `<div class="panel">
        <div class="plate-strip">
          ${PLATES.map(
            (p, i) =>
              `<div class="plate" style="background:${p.hex};height:${104 - i * 12}px;${p.kg === 5 ? 'color:#0C0D10;' : 'color:#fff;'}">${p.kg}</div>`
          ).join('')}
        </div>
        <div class="caption-note">${PLATES.map((p) => `${p.name} <code>${p.hex}</code>`).join(' · ')}</div>
      </div>`
    ),

    section(
      'Cycle superset',
      'Six couleurs cyclées pour les barres de liaison entre exercices groupés. On boucle au 7ᵉ groupe.',
      `<div class="panel">
        <div class="cyc">${SUPERSET.map((c) => `<div style="background:${c}"></div>`).join('')}</div>
        <div class="caption-note">${SUPERSET.map((c) => `<code>${c}</code>`).join(' → ')}</div>
      </div>`
    ),

    section(
      'Thème clair',
      'Mêmes rôles, valeurs inversées. Le primaire est assombri pour tenir le contraste AA sur blanc. Le passage sombre ↔ clair est un fondu de 250 ms, jamais un saut de luminosité.',
      `<div class="light">
        <div class="cols-3">
          ${swatch('#FFFFFF', 'Fond', 'Écrans', { border: true })}
          ${swatch('#F5F6F8', 'Surface 1', 'Cartes')}
          ${swatch('#ECEEF2', 'Surface 2', 'Sheets, champs')}
          ${swatch('#C7361F', 'Primaire', 'CTA — assombri pour l’AA')}
          ${swatch('#12141A', 'Texte primaire', '')}
          ${swatch('#5A6270', 'Texte secondaire', '')}
        </div>
      </div>`
    ),

    section(
      'Règles',
      '',
      `<div class="panel">${rules([
        "<b>Le rouge primaire ne signifie jamais « erreur » à lui seul.</b> Une action destructive combine toujours icône + libellé explicite + confirmation. Sinon l'utilisateur apprend à craindre le CTA principal.",
        "<b>L'information n'est jamais portée par la seule couleur.</b> W / F / D portent leur lettre, un record porte le 🏆, une erreur porte un texte. Testé en simulation deutéranopie.",
        '<b>Contraste AA minimum partout.</b> Texte sur primaire = blanc pur <code>#FFFFFF</code>.',
        "<b>La couleur vit sur des couches opaques</b>, pas sur le chrome translucide — elle y perdrait sa saturation et sa lisibilité.",
      ])}</div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   TYPOGRAPHIE
   ══════════════════════════════════════════════════════════════ */

export const typography = page({
  group: 'Fondations',
  name: 'Typographie',
  subtitle: '7 styles · chiffres tabulaires · tracking optique',
  title: 'Typographie',
  intro:
    "Le calibrage est optique, pas mécanique : le tracking dépend de la taille, l'interligne est inverse de la taille, et la hiérarchie se gagne d'abord à la graisse avant de se gagner à la taille.",
  css: `
  .type-row { display: grid; grid-template-columns: 1fr 260px; gap: 24px; align-items: baseline; padding: 18px 0; border-bottom: 1px solid var(--line); }
  .type-row:last-child { border-bottom: 0; }
  .type-spec { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
  .type-spec span { font-size: 11px; color: var(--t3); background: var(--s2); border: 1px solid var(--line); border-radius: 6px; padding: 2px 7px; white-space: nowrap; }
  .tnum-demo { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .tick { background: var(--s2); border: 1px solid var(--line); border-radius: 12px; padding: 16px; text-align: center; }
  .tick .num { font-size: 30px; line-height: 34px; }
  .bad { font-variant-numeric: proportional-nums; font-feature-settings: 'tnum' 0; }
  `,
  body: [
    section(
      'Familles',
      '',
      `<div class="panel">${rules([
        "<b>Archivo</b> (Black, légèrement étendue) pour le display et les gros chiffres — esprit plateau de compétition, jamais « scoreboard » kitsch. Réservée aux tailles ≥ 22 px, où son dessin tient.",
        '<b>SF Pro</b> (iOS) / <b>Inter</b> (Android) pour tout le texte courant. SF Pro apporte nativement le calibrage optique ; Inter est son équivalent le plus proche.',
        "<b>Chiffres tabulaires obligatoires</b> partout où des nombres s'alignent ou changent : chronos, poids, reps, volumes.",
      ])}</div>`
    ),

    section(
      'Échelle',
      "Sept styles, pas un de plus. Si un besoin n'entre dans aucun, c'est le besoin qu'il faut réexaminer.",
      `<div class="panel">
        <div class="type-row"><div class="display">102,5 kg</div><div class="type-spec"><span>Display</span><span>30 / 34</span><span>−2 %</span><span>Archivo Black</span></div></div>
        <div class="type-row"><div class="title">Séance du soir</div><div class="type-spec"><span>Title</span><span>22 / 28</span><span>−1 %</span><span>Bold</span></div></div>
        <div class="type-row"><div class="headline">Développé couché</div><div class="type-spec"><span>Headline</span><span>17 / 24</span><span>0</span><span>Semibold</span></div></div>
        <div class="type-row"><div class="body">Valider une série doit prendre moins de deux secondes.</div><div class="type-spec"><span>Body</span><span>16 / 22</span><span>0</span><span>Regular</span></div></div>
        <div class="type-row"><div class="num">82,5 &nbsp;×&nbsp; 8</div><div class="type-spec"><span>Number</span><span>18 / 22</span><span>tabulaire</span><span>Semibold</span></div></div>
        <div class="type-row"><div class="caption t2">il y a 3 jours · 12 450 kg</div><div class="type-spec"><span>Caption</span><span>13 / 18</span><span>0</span><span>Medium</span></div></div>
        <div class="type-row"><div class="micro t2">Série &nbsp; Précédent &nbsp; Kg &nbsp; Reps</div><div class="type-spec"><span>Micro</span><span>11 / 14</span><span>+6 % caps</span><span>Semibold</span></div></div>
      </div>`
    ),

    section(
      'Chiffres tabulaires — non négociable',
      "Un chrono dont les chiffres changent de largeur à chaque seconde « tremble ». C'est le détail qui trahit une app amateur, et il coûte une ligne de CSS.",
      `<div class="tnum-demo">
        <div class="tick">
          <div class="num">00:41:12</div>
          <div class="micro t2" style="margin-top:8px">Tabulaire &nbsp;·&nbsp; stable</div>
          <div class="pill do" style="margin-top:10px">correct</div>
        </div>
        <div class="tick">
          <div class="num bad">00:41:12</div>
          <div class="micro t2" style="margin-top:8px">Proportionnel &nbsp;·&nbsp; tremble</div>
          <div class="pill dont" style="margin-top:10px">jamais</div>
        </div>
      </div>`
    ),

    section(
      'Règles optiques',
      '',
      `<div class="panel">${rules([
        "<b>Tracking dépendant de la taille, jamais une valeur unique.</b> Les grands titres se resserrent (négatif), le corps reste à zéro, les micro-labels en capitales s'aèrent (positif) — sans quoi ils se lisent comme un bloc.",
        "<b>Interligne inverse de la taille.</b> Serré sur les displays, confortable sur le corps.",
        "<b>Accentuer par la graisse avant d'agrandir.</b> On gagne de la présence sans prendre de place — précieux sur un écran tenu à bout de bras.",
        "<b>Dynamic Type / font scale jusqu'à 130 % sans casse.</b> Les espacements sont relatifs au corps de texte. Un tableau de séries passe en lignes plus hautes ; il ne tronque jamais.",
      ])}</div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   GRILLE & FORMES
   ══════════════════════════════════════════════════════════════ */

export const layout = page({
  group: 'Fondations',
  name: 'Grille & formes',
  subtitle: 'Grille 4 pt · rayons · cibles tactiles',
  title: 'Grille & formes',
  intro:
    "Grille de 4 pt, marges d'écran de 16. Les cibles tactiles sont dimensionnées pour des doigts fatigués et des mains moites — c'est une contrainte d'usage, pas une préférence esthétique.",
  css: `
  .ramp { display: flex; align-items: flex-end; gap: 10px; }
  .ramp div { background: var(--primary); border-radius: 4px 4px 0 0; width: 44px; display: flex; align-items: flex-start; justify-content: center; padding-top: 6px; font-size: 11px; font-weight: 700; color: #fff; }
  .radii { display: flex; gap: 14px; flex-wrap: wrap; }
  .radii div { width: 92px; height: 92px; background: var(--s1); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--t2); text-align: center; }
  .targets { display: flex; gap: 24px; align-items: flex-end; flex-wrap: wrap; }
  .tgt { position: relative; }
  .tgt .hit { position: absolute; inset: -10px; border: 1px dashed rgba(224,64,47,.5); border-radius: 14px; }
  .tgt .box { background: var(--s2); border: 1px solid var(--line); border-radius: 12px; display: flex; align-items: center; justify-content: center; color: var(--t2); font-size: 12px; }
  .tgt .lbl { margin-top: 14px; font-size: 11px; color: var(--t3); text-align: center; }
  .elev { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .elev div { border-radius: 12px; padding: 18px 16px; border: 1px solid var(--line); font-size: 12px; color: var(--t2); }
  `,
  body: [
    section(
      'Espacements — multiples de 4',
      "Marges d'écran : 16. Espace entre cartes : 12. Padding de carte : 16. Toute valeur hors grille doit se justifier (alignement optique d'une icône, par exemple).",
      `<div class="panel"><div class="ramp">
        ${[4, 8, 12, 16, 20, 24, 32, 40, 48].map((n) => `<div style="height:${n * 2 + 20}px">${n}</div>`).join('')}
      </div></div>`
    ),

    section(
      'Rayons',
      '',
      `<div class="panel"><div class="radii">
        <div style="border-radius:16px">Carte<br>16</div>
        <div style="border-radius:12px">Champ<br>12</div>
        <div style="border-radius:999px">Pill<br>999</div>
        <div style="border-radius:24px 24px 0 0">Sheet<br>24 (haut)</div>
      </div></div>`
    ),

    section(
      'Cibles tactiles',
      "44 pt partout, 48 pt dans le logger. Les petites cibles (✓ de série, steppers) portent en plus ~10 pt de tolérance invisible : la zone de tap déborde du visuel.",
      `<div class="panel"><div class="targets">
        <div>
          <div class="tgt"><div class="box" style="width:44px;height:44px">44</div></div>
          <div class="lbl">Minimum<br>général</div>
        </div>
        <div>
          <div class="tgt"><div class="box" style="width:48px;height:48px">48</div></div>
          <div class="lbl">Logger<br>(mains moites)</div>
        </div>
        <div>
          <div class="tgt">
            <div class="hit"></div>
            <div class="box" style="width:32px;height:32px;border-radius:999px">✓</div>
          </div>
          <div class="lbl">✓ de série : visuel 32,<br>zone de tap 48 <span style="color:var(--primary)">(pointillé)</span></div>
        </div>
      </div></div>`
    ),

    section(
      'Élévation',
      "En sombre, la profondeur se lit au contraste de surface — pas à l'ombre. Une ombre portée sur fond #0C0D10 ne se voit pas ; elle salit.",
      `<div class="panel"><div class="elev">
        <div style="background:${T.bg}">Fond<br><code>#0C0D10</code></div>
        <div style="background:${T.s1}">Surface 1 — carte<br><code>#15171C</code></div>
        <div style="background:${T.s2}">Surface 2 — sheet, champ<br><code>#1D2027</code></div>
      </div></div>`
    ),

    section(
      'Groupement & mapping',
      '',
      `<div class="panel">${rules([
        "<b>Un contrôle est placé près de ce qu'il modifie.</b> Le timer d'un exercice vit dans le menu de cet exercice, pas dans un écran de réglages global.",
        "<b>Si un contrôle a besoin d'un libellé pour être compris, c'est le placement qui est mauvais.</b> On corrige la position avant d'ajouter du texte.",
        "<b>Tous les CTA dans le tiers bas</b> ou ancrés au geste — l'app se tient à une main, pouce droit et pouce gauche.",
      ])}</div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   MATÉRIAUX & PROFONDEUR
   ══════════════════════════════════════════════════════════════ */

export const materials = page({
  group: 'Fondations',
  name: 'Matériaux & profondeur',
  subtitle: 'Chrome translucide · bord de défilement · scrim',
  title: 'Matériaux & profondeur',
  intro:
    "La hiérarchie se lit à la matière. Le chrome est une couche floutée sous laquelle le contenu défile — pas un bandeau opaque qui mange l'écran.",
  css: `
  .demo { display: grid; grid-template-columns: 390px 1fr; gap: 24px; align-items: start; }
  .screen { width: 390px; height: 300px; background: var(--bg); border: 1px solid var(--line); border-radius: 24px; position: relative; overflow: hidden; }
  .screen .content { position: absolute; inset: 0; padding: 74px 16px 16px; overflow: hidden; }
  .fakecard { background: var(--s1); border: 1px solid var(--line); border-radius: 16px; height: 62px; margin-bottom: 12px; display: flex; align-items: center; padding: 0 16px; gap: 12px; }
  .fakecard .dot { width: 34px; height: 34px; border-radius: 999px; background: var(--s2); flex: none; }
  .fakecard .ln { height: 9px; border-radius: 999px; background: var(--s2); }

  .chrome {
    position: absolute; left: 0; right: 0; top: 0; height: 56px; z-index: 3;
    background: rgba(21,23,28,.62);
    backdrop-filter: blur(20px) saturate(1.6);
    -webkit-backdrop-filter: blur(20px) saturate(1.6);
    border-bottom: 1px solid rgba(255,255,255,.06);
    display: flex; align-items: center; padding: 0 16px; justify-content: space-between;
  }
  .chrome::after { content:''; position:absolute; left:0; right:0; top:0; height:1px; background: rgba(255,255,255,.10); }
  .scrolledge { position: absolute; left:0; right:0; top:56px; height: 20px; z-index:2; background: linear-gradient(${T.bg}, rgba(12,13,16,0)); }

  .opaque .chrome { background: ${T.s1}; backdrop-filter: none; -webkit-backdrop-filter: none; border-bottom: 1px solid var(--line); }
  .opaque .scrolledge { display: none; }

  .scrim { position: absolute; inset: 0; background: rgba(0,0,0,.5); z-index: 4; }
  .recede { transform: scale(.96); filter: brightness(.7); transition: all .35s var(--ease-ui); }
  .sheet { position: absolute; left: 0; right: 0; bottom: 0; z-index: 5; background: rgba(29,32,39,.86); backdrop-filter: blur(30px) saturate(1.6); -webkit-backdrop-filter: blur(30px) saturate(1.6); border-radius: 24px 24px 0 0; border-top: 1px solid rgba(255,255,255,.10); padding: 12px 16px 20px; }
  .handle { width: 36px; height: 4px; border-radius: 999px; background: rgba(255,255,255,.22); margin: 0 auto 14px; }
  .stack-back { position:absolute; left:14px; right:14px; bottom:0; height: 120px; background: rgba(29,32,39,.5); border-radius: 24px 24px 0 0; z-index: 4; filter: brightness(.6); transform: translateY(-14px) scale(.97); }
  `,
  body: [
    section(
      'Chrome translucide',
      "Tab bar, app bar et bandeau de séance minimisée sont floutés (blur ~20 + saturation), avec un liseré supérieur 1 px clair — la lumière qui accroche la matière. Le contenu défile dessous : on sent la profondeur de la page.",
      `<div class="demo">
        <div class="screen">
          <div class="chrome"><span class="title" style="font-size:17px">Séance</span><span class="num" style="color:var(--t2)">00:23:41</span></div>
          <div class="scrolledge"></div>
          <div class="content">
            ${[1, 2, 3].map(() => `<div class="fakecard"><div class="dot"></div><div style="flex:1"><div class="ln" style="width:60%;margin-bottom:8px"></div><div class="ln" style="width:35%"></div></div></div>`).join('')}
          </div>
        </div>
        <div>
          ${rules([
            "<b>Bord de défilement, pas de trait dur.</b> Le masque dégradé sous le header n'apparaît que lorsque du contenu passe effectivement dessous. Une bordure 1 px permanente est un aveu de paresse.",
            '<b>Le poids de la matière est une hiérarchie.</b> Une sheet est plus « épaisse » (blur plus fort, ombre plus profonde) qu\'un tooltip ou une chip.',
            "<b>On n'empile jamais deux surfaces translucides claires.</b> La lisibilité s'effondre immédiatement.",
            "<b>Vibrance.</b> Sur fond flouté, le texte secondaire monte en contraste et en graisse. La couleur, elle, reste sur les couches opaques.",
            "<b>La matière se matérialise.</b> À l'ouverture d'une sheet, blur et échelle animent ensemble : la surface arrive. Ce n'est jamais un simple fondu d'opacité.",
          ])}
        </div>
      </div>`
    ),

    section(
      'Assombrir pour focaliser · séparer pour garder le flux',
      "Deux situations, deux traitements. Les confondre est la faute la plus courante.",
      `<div class="demo">
        <div class="screen">
          <div class="content recede">
            ${[1, 2].map(() => `<div class="fakecard"><div class="dot"></div><div style="flex:1"><div class="ln" style="width:60%;margin-bottom:8px"></div><div class="ln" style="width:35%"></div></div></div>`).join('')}
          </div>
          <div class="scrim"></div>
          <div class="stack-back"></div>
          <div class="sheet">
            <div class="handle"></div>
            <div class="headline" style="margin-bottom:6px">3 séries non validées</div>
            <div class="caption t2">Elles ne seront pas comptées.</div>
          </div>
        </div>
        <div>
          ${rules([
            "<b>Tâche modale</b> (fin de séance, suppression) : scrim + arrière-plan poussé en retrait — scale 0,96 et assombri. On assume l'interruption.",
            "<b>Panneau parallèle</b> (clavier custom, tooltip) : il flotte <i>sans</i> scrim. Le flux continue, l'utilisateur garde le contexte sous les yeux.",
            "<b>Sheets empilées</b> : chaque parent recule et s'assombrit progressivement, comme un jeu de cartes qu'on repousse.",
          ])}
        </div>
      </div>`
    ),

    section(
      'Réduire la transparence',
      "Préférence système activée → le chrome devient opaque, le blur disparaît, les bordures deviennent franches. Ce n'est pas une dégradation : c'est une autre version valide.",
      `<div class="demo">
        <div class="screen opaque">
          <div class="chrome"><span class="title" style="font-size:17px">Séance</span><span class="num" style="color:var(--t2)">00:23:41</span></div>
          <div class="content" style="padding-top:70px">
            ${[1, 2, 3].map(() => `<div class="fakecard"><div class="dot"></div><div style="flex:1"><div class="ln" style="width:60%;margin-bottom:8px"></div><div class="ln" style="width:35%"></div></div></div>`).join('')}
          </div>
        </div>
        <div>${rules([
          '<b>Contraste augmenté</b> → surfaces quasi pleines et bordures franches, en plus de l\'opacité.',
          "<b>Pas d'arrière-plans animés plein écran</b>, jamais d'oscillation lente en boucle.",
          '<b>Les grands éléments deviennent semi-transparents pendant un grand déplacement</b> — ils cessent de masquer le contexte.',
        ])}</div>
      </div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   MOTION
   ══════════════════════════════════════════════════════════════ */

export const motion = page({
  group: 'Fondations',
  name: 'Motion',
  subtitle: 'Springs · interruptibilité · projection d’élan',
  title: 'Motion',
  intro:
    "C'est le mouvement qui fait la sensation premium, pas la palette. Règle d'or : tout part de la valeur affichée à l'instant t, hérite de la vitesse du doigt, projette l'élan, et peut être rattrapé et inversé à tout moment.",
  css: `
  .lab { background: var(--s1); border: 1px solid var(--line); border-radius: 20px; padding: 0; overflow: hidden; }
  .lab-stage { height: 320px; position: relative; background: var(--bg); overflow: hidden; touch-action: none; cursor: grab; }
  .lab-stage:active { cursor: grabbing; }
  .lab-sheet {
    position: absolute; left: 12px; right: 12px; bottom: 0; height: 260px;
    background: rgba(29,32,39,.9); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
    border-radius: 24px 24px 0 0; border-top: 1px solid rgba(255,255,255,.10);
    padding: 12px 18px; will-change: transform;
  }
  .lab-bar { display: flex; gap: 18px; padding: 14px 18px; border-top: 1px solid var(--line); font-size: 12px; color: var(--t3); flex-wrap: wrap; }
  .lab-bar b { color: var(--t1); font-variant-numeric: tabular-nums; font-weight: 600; }
  .lab-hint { position: absolute; top: 16px; left: 0; right: 0; text-align: center; color: var(--t3); font-size: 12px; }
  .handle { width: 36px; height: 4px; border-radius: 999px; background: rgba(255,255,255,.22); margin: 0 auto 16px; }
  .formula { background: var(--s2); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 12px; line-height: 20px; color: var(--t2); overflow-x: auto; }
  .formula b { color: var(--gold); font-weight: 600; }
  `,
  body: [
    section(
      'Springs — les seuls paramètres autorisés',
      "Une spring n'a pas de durée : son temps de pose découle de l'amortissement et de la réponse. On ne code jamais <code>duration: 300ms</code> sur un élément manipulable.",
      `<div class="panel">${specTable(
        ['Interaction', 'Amortissement', 'Réponse', 'Note'],
        [
          ['Défaut UI', '1,0', '0,30 – 0,35 s', 'Aucun rebond. Menus, transitions, chevrons.'],
          ['Sheets / tiroirs', '0,8', '0,30 s', 'Léger rebond — le geste portait de l’élan.'],
          ['Séance minimisée ↔ plein écran', '0,8', '0,35 s', 'Suit le doigt, inversable en cours de route.'],
          ['Repositionnement', '1,0', '0,40 s', 'Réorganisation d’exercices.'],
          ['Slam PR', '0,75', '0,45 s', 'Le seul rebond généreux de l’app.'],
        ]
      )}
      <div class="caption-note"><b style="color:var(--t1)">Rebond uniquement si le geste portait de l'élan.</b> Un menu qui apparaît seul ne rebondit jamais — sinon l'interface a l'air nerveuse.</div>
      </div>`
    ),

    section(
      'Conversion vers le code',
      "Les paramètres SwiftUI (réponse / amortissement) se traduisent exactement en masse / raideur / amortissement pour Reanimated. C'est la même spring, pas une approximation.",
      `<div class="formula">
masse      = 1<br>
raideur    = (2π / <b>réponse</b>)² × masse<br>
amortiss.  = 4π × <b>fractionAmortissement</b> × masse / <b>réponse</b><br>
<br>
<span style="color:var(--t3)">// Sheet 0,8 / 0,30 s  →  stiffness ≈ 438,6 · damping ≈ 33,5</span>
      </div>`
    ),

    section(
      'Projection d’élan — la formule',
      "On ne « snappe » jamais au point le plus proche de la position de lâcher. On projette la position de repos depuis la vitesse, puis on vise l'ancrage le plus proche de cette projection. Un flick doit <i>lancer</i> la sheet.",
      `<div class="formula">
projection(v, taux) = (v / 1000) × taux / (1 − taux)&nbsp;&nbsp;&nbsp;<span style="color:var(--t3)">// taux ≈ <b>0,998</b></span><br>
<br>
<span style="color:var(--t3)">// v = 2400 pt/s  →  projection ≈ 1198 pt. La sheet part loin, comme dans la vraie vie.</span>
      </div>
      <div class="panel" style="margin-top:12px">${rules([
        "<b>Le sens de la vitesse décide, pas la position au lâcher.</b> Une sheet tirée aux ¾ vers le bas mais relancée vers le haut se rouvre. C'est ce qui rend le geste pardonnant.",
        "<b>Au lâcher, l'animation continue à la vitesse exacte du doigt.</b> On trace un historique de positions/timestamps sur les derniers événements pour la mesurer. Aucune couture visible entre le drag et l'animation.",
      ])}</div>`
    ),

    section(
      'Prototype — tirez la sheet, lâchez, rattrapez-la',
      "Un proto manipulable vaut mille maquettes statiques : il fixe la barre que l'implémentation devra atteindre. Celui-ci implémente vraiment la projection d'élan, la décision par le sens de la vitesse, le rubber-band et l'interruption à mi-course.",
      `<div class="lab">
        <div class="lab-stage" id="stage">
          <div class="lab-hint">Tirez la poignée · lâchez sec · rattrapez pendant l'animation</div>
          <div class="lab-sheet" id="sheet">
            <div class="handle"></div>
            <div class="headline" style="margin-bottom:6px">Calculatrice de plaques</div>
            <div class="caption t2">Par côté : 1 × 25 · 1 × 15</div>
          </div>
        </div>
        <div class="lab-bar">
          <span>vitesse au lâcher <b id="v">0</b> pt/s</span>
          <span>projection <b id="p">0</b> pt</span>
          <span>décision <b id="d">—</b></span>
          <span>état <b id="s">ouverte</b></span>
        </div>
      </div>
      <div class="caption-note">Repère : au-delà de ~1 200 pt/s, la projection dépasse à elle seule la hauteur de la sheet — le flick l'emporte quelle que soit la position du doigt.</div>`
    ),

    section(
      'Interruptibilité — non négociable',
      '',
      `<div class="panel">${rules([
        "<b>Aucune animation ne verrouille l'entrée.</b> Une sheet en train de se fermer peut être rattrapée du doigt et suit immédiatement, sans finir sa course.",
        "<b>À l'interruption, la nouvelle animation démarre de la valeur de présentation</b> — la position réellement à l'écran — jamais de la valeur cible. Sinon on voit un saut.",
        "<b>À l'inversion d'un geste, la vitesse est fondue, pas coupée net.</b> Sans quoi on sent un mur.",
        '<b>Mouvement 2D</b> (drag de carte) : springs X et Y indépendantes.',
      ])}</div>`
    ),

    section(
      'Manipulation directe & bords',
      '',
      `<div class="panel">${rules([
        "<b>L'élément reste collé au doigt</b> pendant un drag, en respectant l'offset du point de saisie. Jamais de recentrage sous le doigt.",
        '<b>Le retour visuel est continu pendant le geste</b>, pas seulement à la fin.',
        "<b>Seuil d'hystérésis ~10 pt</b> avant d'engager une direction. Les gestes plausibles sont reconnus en parallèle dès le premier mouvement, puis les perdants annulés.",
        '<b>Élastique aux bords.</b> En bout de course, résistance progressive — jamais d\'arrêt sec, qui se lit comme un blocage : <code>(1 − 1/(offset × 0,55 / dim + 1)) × dim</code>',
      ])}</div>`
    ),

    section(
      'Réponse instantanée & cohérence spatiale',
      '',
      `<div class="panel">${rules([
        "<b>Retour visuel à l'appui</b> (pointer-down), pas au relâcher : les boutons passent à scale 0,97 en ~100 ms, le ✓ d'une série s'allume au contact.",
        "<b>Traquer et éliminer toute latence artificielle</b> — debounce sur le chemin d'entrée, attente de fin de transition. La sensation de directité tombe d'une falaise au premier lag.",
        "<b>Entrée et sortie par le même chemin.</b> Une sheet venue du bas repart par le bas ; les courbes des transitions réversibles sont miroirs.",
        "<b>Menus, popovers et tooltips s'ancrent à leur déclencheur</b> (origine de transformation sur le bouton source), jamais au centre de l'écran.",
        '<b>Le mouvement intermédiaire annonce la destination</b> : la carte de séance minimisée grandit <i>vers</i> sa position plein écran dès les premiers points du geste.',
      ])}</div>`
    ),

    section(
      'Réduire les animations',
      '',
      `<div class="panel">${rules([
        '<b>Slides et springs deviennent des fondus courts</b> (~150 ms), aucun rebond, parallaxe coupée.',
        '<b>Les changements d\'opacité et de couleur utiles restent</b> — ils portent de l\'information, ce n\'est pas de la décoration.',
        '<b>Le slam PR devient un fondu simple.</b> La célébration ne disparaît pas, elle change de forme.',
      ])}</div>`
    ),

    `<script>
(function () {
  var stage = document.getElementById('stage');
  var sheet = document.getElementById('sheet');
  if (!stage || !sheet) return;
  var vEl = document.getElementById('v'), pEl = document.getElementById('p'),
      dEl = document.getElementById('d'), sEl = document.getElementById('s');

  var CLOSED = 210;            // translateY quand fermée (poignée visible)
  var OPEN = 0;
  var DECEL = 0.998;
  var y = OPEN, vel = 0, target = OPEN, raf = null;
  var dragging = false, startY = 0, grabOffset = 0, history = [];

  // Spring 0,8 / 0,30 s (table ci-dessus) → intégration à pas fixe.
  var RESPONSE = 0.30, DAMPING_RATIO = 0.8, MASS = 1;
  var K = Math.pow((2 * Math.PI) / RESPONSE, 2) * MASS;
  var C = 4 * Math.PI * DAMPING_RATIO * MASS / RESPONSE;

  function rubber(offset, dim) {
    return (1 - (1 / (Math.abs(offset) * 0.55 / dim + 1))) * dim * Math.sign(offset);
  }
  function render() { sheet.style.transform = 'translateY(' + y.toFixed(2) + 'px)'; }

  var last = 0;
  function tick(now) {
    if (!last) last = now;
    var dt = Math.min((now - last) / 1000, 1 / 30); last = now;
    // Intégration semi-implicite : stable, et démarre de la valeur de présentation.
    var a = (-K * (y - target) - C * vel) / MASS;
    vel += a * dt; y += vel * dt;
    render();
    if (Math.abs(y - target) < 0.3 && Math.abs(vel) < 3) {
      y = target; vel = 0; render(); raf = null; last = 0;
      sEl.textContent = target === OPEN ? 'ouverte' : 'fermée';
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  function animate() { if (raf === null) { last = 0; raf = requestAnimationFrame(tick); } }

  stage.addEventListener('pointerdown', function (e) {
    // Rattrapage : on interrompt sans finir la course, en gardant la vitesse.
    if (raf !== null) { cancelAnimationFrame(raf); raf = null; last = 0; }
    dragging = true; stage.setPointerCapture(e.pointerId);
    startY = e.clientY; grabOffset = y; history = [{ y: e.clientY, t: performance.now() }];
    sEl.textContent = 'saisie';
  });

  stage.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var raw = grabOffset + (e.clientY - startY);
    // 1:1 dans la plage, élastique au-delà.
    if (raw < OPEN) y = OPEN + rubber(raw - OPEN, 160);
    else if (raw > CLOSED) y = CLOSED + rubber(raw - CLOSED, 160);
    else y = raw;
    render();
    history.push({ y: e.clientY, t: performance.now() });
    if (history.length > 6) history.shift();
  });

  function release() {
    if (!dragging) return;
    dragging = false;
    var now = performance.now();
    var ref = history[0];
    for (var i = history.length - 1; i >= 0; i--) { if (now - history[i].t > 40) { ref = history[i]; break; } }
    var dt = (now - ref.t) / 1000;
    vel = dt > 0 ? (history[history.length - 1].y - ref.y) / dt : 0;

    var projection = (vel / 1000) * DECEL / (1 - DECEL);
    var projected = y + projection;
    // Le sens de la vitesse décide ; la position ne tranche qu'en l'absence d'élan.
    target = Math.abs(vel) > 120
      ? (vel > 0 ? CLOSED : OPEN)
      : (Math.abs(projected - OPEN) < Math.abs(projected - CLOSED) ? OPEN : CLOSED);

    vEl.textContent = Math.round(vel);
    pEl.textContent = Math.round(projection);
    dEl.textContent = Math.abs(vel) > 120 ? (vel > 0 ? 'flick ↓ fermer' : 'flick ↑ ouvrir') : 'projection';
    animate();
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  render();
})();
</script>`,
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   HAPTIQUE & SON
   ══════════════════════════════════════════════════════════════ */

export const haptics = page({
  group: 'Fondations',
  name: 'Haptique & son',
  subtitle: 'Causalité · harmonie · utilité',
  title: 'Haptique & son',
  intro:
    "Trois principes, dans cet ordre. Un retour qui ne respecte pas les trois est un retour qu'on apprend à ignorer — et une fois ignoré, il ne revient jamais.",
  body: [
    section(
      'Principes',
      '',
      `<div class="panel">${rules([
        "<b>Causalité.</b> Le retour part de l'événement réel — la série <i>se valide</i>, le disque <i>claque</i> — avec un caractère qui colle au physique de l'action. Un buzz générique sur trois actions différentes ne veut plus rien dire.",
        "<b>Harmonie.</b> Visuel, haptique et son tombent sur la <b>même frame</b>. Un son en retard de 60 ms sur l'animation détruit l'illusion aussi sûrement qu'une absence de son.",
        "<b>Utilité.</b> Réservé aux moments signifiants. Sur-solliciter apprend à ignorer.",
      ])}</div>`
    ),

    section(
      'Table',
      '',
      `<div class="panel">${specTable(
        ['Moment', 'Haptique', 'Pourquoi'],
        [
          ['Valider une série', 'Légère (impact light)', 'Des dizaines de fois par séance — doit rester discret.'],
          ['Fin du timer de repos', 'Moyenne (impact medium)', 'Doit se sentir poche ou sur un banc.'],
          ['Record', 'Success', 'Sur la même frame que l’impact du disque doré.'],
          ['Suppression / destructif', 'Rigide (rigid)', 'Sec, sans ambiguïté — l’action est irréversible sans le toast.'],
          ['Tick du clavier custom', 'Sélection', 'Très légère : elle accompagne, elle ne ponctue pas.'],
        ]
      )}</div>`
    ),

    section(
      'Son',
      '',
      `<div class="panel">${rules([
        '<b>Sons réservés au timer, et désactivés par défaut.</b> Une salle de sport a déjà sa bande-son.',
        "<b>Aucun son sur les interactions courantes.</b> Valider une série ne fait pas de bruit — on le fait 40 fois par séance.",
      ])}</div>`
    ),
  ].join('\n'),
});
