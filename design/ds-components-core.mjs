import { T, SUPERSET, page, section, specTable, rules } from './shell.mjs';

/* CSS partagé par les pages composants — recopié dans chaque page (rendu isolé). */
const KIT = `
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  height: 56px; padding: 0 22px; border-radius: 16px; border: 0; cursor: pointer;
  font-family: inherit; font-size: 17px; line-height: 24px; font-weight: 600;
  transition: transform 100ms ease-out, background 120ms linear, opacity 120ms linear;
  will-change: transform;
}
.btn:active { transform: scale(.97); }         /* retour à l'appui, pas au relâcher */
.btn.h44 { height: 44px; border-radius: 14px; font-size: 16px; }
.btn.h36 { height: 36px; border-radius: 12px; font-size: 15px; padding: 0 14px; }
.btn.block { width: 100%; }
.btn-primary { background: var(--primary); color: #fff; }
.btn-primary:hover { background: #E8523F; }
.btn-secondary { background: var(--s2); color: var(--t1); box-shadow: inset 0 0 0 1px var(--line); }
.btn-ghost { background: transparent; color: var(--t1); }
.btn-ghost:hover { background: rgba(255,255,255,.05); }
.btn-destructive { background: transparent; color: var(--fail); }
.btn-destructive:hover { background: rgba(255,107,107,.10); }
.btn-success { background: var(--success); color: #fff; }
.btn[disabled] { opacity: .38; pointer-events: none; }
.btn.focus { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--primary); }

.field {
  background: var(--s2); border: 1px solid var(--line); border-radius: 12px;
  height: 48px; display: flex; align-items: center; justify-content: center;
  font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--t1);
  transition: border-color 120ms linear;
}
.field.ph { color: var(--t3); }
.field.focus { border-color: var(--primary); }

.chip {
  display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 14px;
  border-radius: 999px; background: var(--s2); box-shadow: inset 0 0 0 1px var(--line);
  font-size: 14px; font-weight: 500; color: var(--t2); cursor: pointer;
  transition: transform 100ms ease-out;
}
.chip:active { transform: scale(.97); }
.chip.on { background: var(--primary); color: #fff; box-shadow: none; }

.tag { display: inline-flex; align-items: center; justify-content: center; min-width: 28px; height: 28px; padding: 0 8px; border-radius: 999px; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
.tag-n { background: var(--s2); color: var(--t2); }
.tag-w { background: rgba(232,161,60,.16); color: ${T.warm}; }
.tag-f { background: rgba(255,107,107,.16); color: ${T.fail}; }
.tag-d { background: rgba(154,107,255,.18); color: ${T.drop}; }

.demo-grid { display: grid; gap: 12px; }
.lbl { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--t3); font-weight: 600; margin-bottom: 10px; }
.cols-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.cols-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.cols-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
`;

/* ══════════════════════════════════════════════════════════════
   BOUTONS
   ══════════════════════════════════════════════════════════════ */

export const buttons = page({
  group: 'Composants',
  name: 'Boutons',
  subtitle: 'Primaire · secondaire · fantôme · destructif',
  title: 'Boutons',
  intro:
    "Quatre variantes, trois hauteurs. Le retour visuel tombe à l'appui (pointer-down) — scale 0,97 en ~100 ms — jamais au relâcher. Un bouton qui attend le relâcher se sent mort.",
  css: KIT,
  body: [
    section(
      'Variantes',
      "Un seul bouton primaire par écran. S'il y en a deux, l'écran a deux intentions dominantes et il faut le découper.",
      `<div class="panel"><div class="cols-4" style="align-items:center">
        <div><div class="lbl">Primaire</div><button class="btn btn-primary block">Démarrer</button></div>
        <div><div class="lbl">Secondaire</div><button class="btn btn-secondary block">Ajouter</button></div>
        <div><div class="lbl">Fantôme</div><button class="btn btn-ghost block">Répéter</button></div>
        <div><div class="lbl">Destructif</div><button class="btn btn-destructive block">Annuler la séance</button></div>
      </div></div>`
    ),

    section(
      'Hauteurs',
      "56 pour le CTA d'écran, 44 pour l'action courante, 36 pour les actions en ligne dans une carte ou un header.",
      `<div class="panel"><div class="row" style="align-items:flex-end;gap:16px">
        <div><div class="lbl">56 · CTA d'écran</div><button class="btn btn-primary">Démarrer une séance vide</button></div>
        <div><div class="lbl">44 · courant</div><button class="btn btn-secondary h44">Ajouter un exercice</button></div>
        <div><div class="lbl">36 · en ligne</div><button class="btn btn-success h36">Terminer</button></div>
      </div></div>`
    ),

    section(
      'États',
      '',
      `<div class="panel"><div class="row" style="gap:16px;align-items:flex-end">
        <div><div class="lbl">Défaut</div><button class="btn btn-primary h44">Enregistrer</button></div>
        <div><div class="lbl">Pressé (scale .97)</div><button class="btn btn-primary h44" style="transform:scale(.97);background:#E8523F">Enregistrer</button></div>
        <div><div class="lbl">Focus clavier</div><button class="btn btn-primary h44 focus">Enregistrer</button></div>
        <div><div class="lbl">Désactivé</div><button class="btn btn-primary h44" disabled>Enregistrer</button></div>
      </div>
      <div class="caption-note">Essayez : maintenez un bouton ci-dessus. Le retour est immédiat, et il s'annule si vous glissez le doigt hors de la cible avant de relâcher.</div>
      </div>`
    ),

    section(
      'Règles',
      '',
      `<div class="panel">${rules([
        "<b>Un bouton dit exactement ce qu'il fait</b> et garde le même libellé partout dans l'app. Verbe à l'infinitif, objet explicite : « Enregistrer la séance ».",
        "<b>Le destructif n'est jamais un bouton plein rouge.</b> Le rouge est la couleur de marque — l'utiliser pour « supprimer » apprendrait à craindre le CTA principal. Destructif = fantôme rouge + icône + confirmation si irréversible.",
        "<b>Cible minimale 44 pt, 48 dans le logger</b>, avec ~10 pt de tolérance invisible autour des petites cibles.",
        "<b>Le tap se valide au relâcher, se signale à l'appui</b>, et s'annule si le doigt sort de la cible — puis se réarme s'il y revient.",
        "<b>Un bouton en cours de traitement garde sa taille</b> : le libellé cède la place à un indicateur, la largeur ne bouge pas. Un bouton qui rétrécit sous le doigt est une cible mouvante.",
      ])}</div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   NAVIGATION
   ══════════════════════════════════════════════════════════════ */

const tabIcon = (d, active) =>
  `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${active ? T.primary : T.t3}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>',
  routines: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M8 9h8M8 13h5"/>',
  exercises: '<path d="M4 9v6M20 9v6M7 7v10M17 7v10M7 12h10"/>',
  profile: '<circle cx="12" cy="8.5" r="3.5"/><path d="M4.5 20c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/>',
};

export const navigation = page({
  group: 'Composants',
  name: 'Navigation',
  subtitle: 'Tab bar · app bar · bandeau de séance',
  title: 'Navigation',
  intro:
    "Tab bar fixe à 5 entrées, translucide, avec l'entrée centrale « Séance » surélevée et remplie du primaire. Les étiquettes disent leur contenu — jamais d'ombrelle vague.",
  css:
    KIT +
    `
  .frame { width: 390px; background: var(--bg); border: 1px solid var(--line); border-radius: 28px; overflow: hidden; position: relative; }
  .content { padding: 76px 16px 130px; height: 380px; overflow: hidden; }
  .fakecard { background: var(--s1); border: 1px solid var(--line); border-radius: 16px; height: 66px; margin-bottom: 12px; display:flex; align-items:center; gap:12px; padding:0 16px; }
  .fakecard .dot { width: 36px; height: 36px; border-radius: 999px; background: var(--s2); flex:none; }
  .ln { height: 9px; border-radius: 999px; background: var(--s2); }

  .appbar {
    position: absolute; top: 0; left: 0; right: 0; height: 56px; z-index: 4;
    background: rgba(21,23,28,.62); backdrop-filter: blur(20px) saturate(1.6); -webkit-backdrop-filter: blur(20px) saturate(1.6);
    display: flex; align-items: center; justify-content: space-between; padding: 0 16px;
    border-bottom: 1px solid rgba(255,255,255,.06);
  }
  .appbar::after { content:''; position:absolute; inset:0 0 auto 0; height:1px; background: rgba(255,255,255,.10); }
  .edge { position:absolute; top:56px; left:0; right:0; height:20px; z-index:3; background: linear-gradient(${T.bg}, rgba(12,13,16,0)); }

  .tabbar {
    position: absolute; left: 0; right: 0; bottom: 0; height: 76px; z-index: 5;
    background: rgba(21,23,28,.66); backdrop-filter: blur(24px) saturate(1.8); -webkit-backdrop-filter: blur(24px) saturate(1.8);
    border-top: 1px solid rgba(255,255,255,.08);
    display: flex; align-items: flex-start; padding-top: 8px;
  }
  .tab { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; }
  .tab span { font-size: 10px; font-weight: 600; letter-spacing: .02em; }
  .tab.on span { color: var(--primary); }
  .tab span { color: var(--t3); }
  .tab-center { flex: 1; display: flex; justify-content: center; }
  .tab-center .fab {
    width: 56px; height: 56px; border-radius: 999px; background: var(--primary);
    display: flex; align-items: center; justify-content: center; margin-top: -22px;
    box-shadow: 0 8px 24px rgba(224,64,47,.34); transition: transform 100ms ease-out;
  }
  .tab-center .fab:active { transform: scale(.97); }
  .tab-center .lb { position: absolute; bottom: 12px; font-size: 10px; font-weight: 600; color: var(--primary); }

  .banner {
    position: absolute; left: 8px; right: 8px; bottom: 84px; height: 56px; z-index: 5;
    background: rgba(29,32,39,.80); backdrop-filter: blur(24px) saturate(1.6); -webkit-backdrop-filter: blur(24px) saturate(1.6);
    border: 1px solid rgba(255,255,255,.10); border-radius: 16px;
    display: flex; align-items: center; gap: 12px; padding: 0 14px; cursor: grab;
  }
  .banner .dot { width: 8px; height: 8px; border-radius: 999px; background: var(--primary); flex: none; }
  `,
  body: [
    section(
      'Tab bar — 5 entrées',
      "Le contenu défile <i>sous</i> le chrome. Le bandeau de séance en cours se pose au-dessus de la tab bar, sur tous les écrans, tant que la séance vit.",
      `<div class="row" style="gap:28px;align-items:flex-start">
        <div class="frame">
          <div class="appbar"><span class="title" style="font-size:17px">Accueil</span><span class="caption t2">Rechercher</span></div>
          <div class="edge"></div>
          <div class="content">
            ${[1, 2, 3, 4]
              .map(
                () =>
                  `<div class="fakecard"><div class="dot"></div><div style="flex:1"><div class="ln" style="width:58%;margin-bottom:8px"></div><div class="ln" style="width:34%"></div></div></div>`
              )
              .join('')}
          </div>
          <div class="banner">
            <div class="dot"></div>
            <div style="flex:1"><div class="headline" style="font-size:15px">Séance du soir</div></div>
            <div class="num" style="color:var(--t2)">00:41:12</div>
            <div style="color:var(--t3);font-size:14px">▲</div>
          </div>
          <div class="tabbar">
            <div class="tab on">${tabIcon(ICONS.home, true)}<span style="color:${T.primary}">Accueil</span></div>
            <div class="tab">${tabIcon(ICONS.routines, false)}<span>Routines</span></div>
            <div class="tab-center" style="position:relative">
              <div class="fab"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></div>
              <div class="lb">Séance</div>
            </div>
            <div class="tab">${tabIcon(ICONS.exercises, false)}<span>Exercices</span></div>
            <div class="tab">${tabIcon(ICONS.profile, false)}<span>Profil</span></div>
          </div>
        </div>
        <div style="flex:1;min-width:280px">
          ${rules([
            "<b>Étiquettes spécifiques.</b> « Routines », « Exercices » — le nom dit le contenu. « Plus » ou « Bibliothèque » seraient des ombrelles vagues qui obligent à explorer.",
            "<b>L'entrée centrale est une action, pas une destination.</b> Elle est surélevée et remplie du primaire parce qu'elle porte l'intention principale de l'app.",
            "<b>Chaque onglet a sa propre pile</b> ; l'état est conservé quand on change d'onglet. On peut consulter une fiche exercice puis revenir exactement où on était.",
            "<b>Le bandeau de séance minimisée est tirable.</b> Tap ou glissement vers le haut : il <i>grandit vers</i> l'écran de séance — le mouvement annonce la destination dès les premiers points du geste. Geste 1:1, inversable, la vitesse au lâcher décide.",
            "<b>Le chrono continue en tabulaire</b> dans le bandeau : preuve visible que rien n'est perdu.",
          ])}
        </div>
      </div>`
    ),

    section(
      'App bar',
      '',
      `<div class="panel">${specTable(
        ['Zone', 'Contenu', 'Comportement'],
        [
          ['Gauche', '‹ Retour, ou ✕ (fermer / minimiser)', 'Toujours au même endroit, sur tous les écrans. Le ✕ du logger minimise — il n’abandonne jamais.'],
          ['Centre', 'Titre d’écran (Title 22) ou titre éditable', 'Se réduit en Headline 17 quand le contenu défile dessous.'],
          ['Droite', '1 action max + menu ⋯', 'Le menu s’ouvre en sheet <b>ancrée au bouton</b> (origine de transformation sur le ⋯), jamais au centre.'],
          ['Matière', 'Blur 20 + saturation, liseré 1 px clair', 'Le contenu défile dessous ; bord de défilement dégradé, jamais de trait 1 px permanent.'],
        ]
      )}</div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   CARTES
   ══════════════════════════════════════════════════════════════ */

export const cards = page({
  group: 'Composants',
  name: 'Cartes',
  subtitle: 'Séance (feed) · routine · séance en cours',
  title: 'Cartes',
  intro:
    'Surface 1, rayon 16, padding 16, 12 pt entre cartes. La carte est un objet : elle se presse (scale 0,98), elle se pousse, elle ne clignote pas.',
  css:
    KIT +
    `
  .card { background: var(--s1); border: 1px solid var(--line); border-radius: 16px; padding: 16px; width: 358px; transition: transform 110ms ease-out; }
  .card:active { transform: scale(.985); }
  .card + .card { margin-top: 12px; }
  .card-head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
  .avatar { width: 40px; height: 40px; border-radius: 999px; background: linear-gradient(135deg, #2C313B, #1A1D24); box-shadow: inset 0 0 0 1px var(--line); display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:600; color: var(--t2); flex: none; }
  .stats { display: flex; gap: 22px; padding: 12px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); margin: 12px 0; }
  .stat .k { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--t3); font-weight: 600; margin-bottom: 3px; }
  .stat .v { font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .exline { display: flex; justify-content: space-between; font-size: 14px; color: var(--t2); padding: 3px 0; }
  .exline b { color: var(--t1); font-weight: 500; }
  .actions { display: flex; gap: 20px; align-items: center; color: var(--t2); font-size: 13px; margin-top: 12px; }
  .live { border-color: var(--primary); box-shadow: inset 0 0 0 1px var(--primary); }
  `,
  body: [
    section(
      'Carte séance — feed',
      "Trois exercices maximum en aperçu, puis « + 2 autres ». Un record est toujours visible dans l'aperçu : c'est le contenu qui mérite le tap.",
      `<div class="row" style="align-items:flex-start;gap:28px">
        <div>
          <div class="card">
            <div class="card-head">
              <div class="avatar">ML</div>
              <div style="flex:1">
                <div class="headline">Marie L.</div>
                <div class="caption t3">hier · 19:04</div>
              </div>
              <div class="t3">⋯</div>
            </div>
            <div class="title" style="font-size:18px;margin-bottom:2px">Push A</div>
            <div class="stats">
              <div class="stat"><div class="k">Durée</div><div class="v">1:12:08</div></div>
              <div class="stat"><div class="k">Volume</div><div class="v">12 450 kg</div></div>
              <div class="stat"><div class="k">Records</div><div class="v" style="color:${T.gold}">🏆 2</div></div>
            </div>
            <div class="exline"><b>4 × Développé couché</b><span>82,5 kg</span></div>
            <div class="exline"><b>3 × Dips lestés</b><span>+20 kg</span></div>
            <div class="exline"><b>3 × Élévations latérales</b><span>12 kg</span></div>
            <div class="caption t3" style="margin-top:6px">+ 2 autres exercices</div>
            <div class="actions"><span>♡ 12</span><span>💬 3</span></div>
          </div>
        </div>
        <div style="flex:1;min-width:260px">
          ${rules([
            '<b>Le corps de la carte ouvre le détail</b> ; les zones interactives internes (♡, 💬, ⋯) gardent leur propre cible de 44 pt et ne déclenchent pas la carte.',
            '<b>Le volume et la durée sont en chiffres tabulaires</b> — ils sont scannés verticalement dans le feed.',
            '<b>Aucune ombre.</b> La carte se détache par sa surface (#15171C sur #0C0D10) et sa hairline.',
          ])}
        </div>
      </div>`
    ),

    section(
      'Carte routine & séance en cours',
      "La carte « Séance en cours » remplace le CTA primaire du hub : on ne peut pas démarrer deux séances, donc on ne montre pas le bouton qui le proposerait.",
      `<div class="row" style="align-items:flex-start;gap:16px">
        <div class="card">
          <div class="headline" style="margin-bottom:4px">Push A</div>
          <div class="caption t2" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Développé couché · Dips lestés · Élévations latérales · Extensions poulie</div>
          <div class="row" style="justify-content:space-between;margin-top:14px">
            <span class="caption t3">il y a 3 j</span>
            <button class="btn btn-secondary h36">Démarrer</button>
          </div>
        </div>
        <div class="card live">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div>
              <div class="micro" style="color:${T.primary};margin-bottom:6px">Séance en cours</div>
              <div class="headline" style="margin-bottom:2px">Séance du soir</div>
              <div class="num" style="color:var(--t2)">00:23:41</div>
            </div>
          </div>
          <div class="row" style="margin-top:14px;gap:8px">
            <button class="btn btn-primary h36" style="flex:1">Reprendre</button>
            <button class="btn btn-ghost h36">Abandonner</button>
          </div>
        </div>
      </div>`
    ),

    section(
      'Supersets',
      "Une barre verticale de 4 pt relie les blocs groupés. Six couleurs cyclées ; on reboucle au 7ᵉ groupe. La couleur est un identifiant de groupe, jamais un statut.",
      `<div class="panel"><div class="row" style="gap:10px">
        ${SUPERSET.map(
          (c, i) =>
            `<div style="display:flex;gap:10px;align-items:center"><div style="width:4px;height:56px;border-radius:999px;background:${c}"></div><div><div class="caption">Groupe ${i + 1}</div><div class="caption t3"><code>${c}</code></div></div></div>`
        ).join('')}
      </div></div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   SAISIE
   ══════════════════════════════════════════════════════════════ */

export const inputs = page({
  group: 'Composants',
  name: 'Saisie',
  subtitle: 'Champs · segmented · chips · steppers · toggles',
  title: 'Saisie',
  intro:
    "Un champ vide n'est jamais vraiment vide dans PRSET : il affiche la performance précédente en placeholder grisé. Valider sans rien saisir reprend cette valeur — c'est de la progression sans saisie.",
  css:
    KIT +
    `
  .seg { display: inline-flex; background: var(--s2); border-radius: 12px; padding: 3px; box-shadow: inset 0 0 0 1px var(--line); position: relative; }
  .seg button { position: relative; z-index: 2; border: 0; background: transparent; color: var(--t2); font-family: inherit; font-size: 14px; font-weight: 600; height: 34px; padding: 0 18px; border-radius: 9px; cursor: pointer; }
  .seg button.on { color: var(--t1); background: #343A45; }
  .stepper { display: inline-flex; align-items: center; background: var(--s2); border-radius: 12px; box-shadow: inset 0 0 0 1px var(--line); overflow: hidden; }
  .stepper button { width: 48px; height: 48px; border: 0; background: transparent; color: var(--t1); font-size: 22px; cursor: pointer; font-family: inherit; transition: background 100ms; }
  .stepper button:active { background: rgba(255,255,255,.07); }
  .stepper .val { min-width: 88px; text-align: center; font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .toggle { width: 51px; height: 31px; border-radius: 999px; background: var(--s2); box-shadow: inset 0 0 0 1px var(--line); position: relative; cursor: pointer; transition: background 180ms; }
  .toggle .knob { position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 999px; background: #fff; transition: transform 260ms cubic-bezier(.32,.72,0,1); }
  .toggle.on { background: var(--success); box-shadow: none; }
  .toggle.on .knob { transform: translateX(20px); }
  `,
  body: [
    section(
      'Champs numériques',
      "Surface 2, rayon 12, valeur centrée en Number 18 tabulaire. Le focus borde le champ en primaire et ouvre le clavier custom — jamais le clavier système.",
      `<div class="panel"><div class="row" style="gap:24px;align-items:flex-end">
        <div style="width:110px"><div class="lbl">Rempli</div><div class="field">82,5</div></div>
        <div style="width:110px"><div class="lbl">Placeholder = précédent</div><div class="field ph">80</div></div>
        <div style="width:110px"><div class="lbl">Focus</div><div class="field focus">82,5</div></div>
        <div style="width:110px"><div class="lbl">Validé (figé)</div><div class="field" style="background:rgba(62,155,79,.10);border-color:rgba(62,155,79,.35)">82,5</div></div>
      </div>
      <div class="caption-note">Le placeholder est la performance précédente, pas un exemple générique. C'est ce qui rend possible « valider une série en un tap ».</div>
      </div>`
    ),

    section(
      'Segmented control',
      "Périodes de graphique, visibilité d'une séance. L'indicateur <i>glisse</i> vers le segment choisi (spring 1,0 / 0,30) — il n'apparaît pas.",
      `<div class="panel"><div class="row" style="gap:20px">
        <div class="seg"><button>1M</button><button class="on">3M</button><button>6M</button><button>1A</button></div>
        <div class="seg"><button class="on">Publique</button><button>Abonnés</button><button>Privée</button></div>
      </div></div>`
    ),

    section(
      'Chips de filtre',
      '',
      `<div class="panel"><div class="row">
        <div class="chip on">Pectoraux</div>
        <div class="chip">Dos</div>
        <div class="chip">Jambes</div>
        <div class="chip">Barre</div>
        <div class="chip">Haltères</div>
        <div class="chip">Poids du corps</div>
      </div></div>`
    ),

    section(
      'Steppers & toggles',
      "Le stepper porte une haptique de <i>sélection</i> à chaque tick — très légère, elle accompagne sans ponctuer. L'appui long répète en accélérant.",
      `<div class="panel"><div class="row" style="gap:32px;align-items:center">
        <div><div class="lbl">Pas 2,5 kg</div><div class="stepper"><button>−</button><div class="val">82,5</div><button>+</button></div></div>
        <div><div class="lbl">Timer par défaut</div><div class="stepper"><button>−</button><div class="val">2:00</div><button>+</button></div></div>
        <div><div class="lbl">Activé</div><div class="toggle on"><div class="knob"></div></div></div>
        <div><div class="lbl">Désactivé</div><div class="toggle"><div class="knob"></div></div></div>
      </div></div>`
    ),

    section(
      'Tags de type de série',
      "La lettre est toujours affichée. La couleur double l'information, elle ne la porte jamais seule.",
      `<div class="panel"><div class="row" style="gap:16px;align-items:center">
        <div class="row" style="gap:8px"><div class="tag tag-w">W</div><span class="caption t2">Échauffement — exclu du volume et des records</span></div>
      </div>
      <div class="row" style="gap:16px;margin-top:12px"><div class="tag tag-n">1</div><div class="tag tag-n">2</div><div class="tag tag-n">3</div><span class="caption t2">Séries normales — comptent partout</span></div>
      <div class="row" style="gap:16px;margin-top:12px"><div class="tag tag-f">F</div><span class="caption t2">Échec — compte, marquée en rouge</span></div>
      <div class="row" style="gap:16px;margin-top:12px"><div class="tag tag-d">D</div><span class="caption t2">Drop set — rattachée visuellement à la série mère</span></div>
      </div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   SHEETS
   ══════════════════════════════════════════════════════════════ */

export const sheets = page({
  group: 'Composants',
  name: 'Sheets & popovers',
  subtitle: 'Détentes · poignée · ancrage au déclencheur',
  title: 'Sheets & popovers',
  intro:
    "Rayon 24 en haut, poignée de 36 × 4. Une sheet arrive en se matérialisant — blur et échelle animent ensemble — et repart par le même chemin.",
  css:
    KIT +
    `
  .frame { width: 340px; height: 380px; background: var(--bg); border: 1px solid var(--line); border-radius: 24px; position: relative; overflow: hidden; }
  .bgc { padding: 20px 16px; }
  .fakecard { background: var(--s1); border: 1px solid var(--line); border-radius: 16px; height: 60px; margin-bottom: 12px; }
  .sh { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(29,32,39,.90); backdrop-filter: blur(30px) saturate(1.6); -webkit-backdrop-filter: blur(30px) saturate(1.6); border-top: 1px solid rgba(255,255,255,.10); border-radius: 24px 24px 0 0; padding: 12px 18px 20px; }
  .handle { width: 36px; height: 4px; border-radius: 999px; background: rgba(255,255,255,.22); margin: 0 auto 14px; }
  .scrim { position: absolute; inset: 0; background: rgba(0,0,0,.5); }
  .recede { transform: scale(.96); filter: brightness(.7); }
  .pop { background: rgba(29,32,39,.94); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255,255,255,.10); border-radius: 14px; padding: 6px; width: 210px; box-shadow: 0 16px 40px rgba(0,0,0,.5); }
  .pop .it { padding: 10px 12px; border-radius: 9px; font-size: 14px; color: var(--t1); cursor: pointer; }
  .pop .it:hover { background: rgba(255,255,255,.07); }
  .pop .it.destr { color: var(--fail); }
  .pop .sep { height: 1px; background: rgba(255,255,255,.08); margin: 4px 6px; }
  `,
  body: [
    section(
      'Détentes',
      "Trois hauteurs d'ancrage. Au lâcher, on <b>projette</b> la position de repos depuis la vitesse, puis on vise l'ancrage le plus proche de cette projection — jamais l'ancrage le plus proche du point de lâcher.",
      `<div class="panel">${specTable(
        ['Détente', 'Hauteur', 'Usage'],
        [
          ['Compacte', '~ 45 % de l’écran', 'Commentaires, réglage rapide du timer, sélecteur de type de série.'],
          ['Étendue', '~ 88 %', 'Sélecteur d’exercices, résumé de séance.'],
          ['Plein écran', '100 %, coins qui se redressent', 'Édition de routine, réorganisation. Les coins passent de 24 à 0 pendant la montée.'],
        ]
      )}
      <div class="caption-note">Au-delà du plein écran, résistance élastique progressive — jamais d'arrêt sec, qui se lirait comme un blocage.</div>
      </div>`
    ),

    section(
      'Modale vs panneau parallèle',
      "La distinction la plus souvent ratée. Le scrim n'est pas un ornement : c'est ce qui dit « cette tâche vous interrompt ».",
      `<div class="row" style="gap:28px;align-items:flex-start">
        <div>
          <div class="lbl">Tâche modale — scrim + arrière-plan en retrait</div>
          <div class="frame">
            <div class="bgc recede"><div class="fakecard"></div><div class="fakecard"></div><div class="fakecard"></div></div>
            <div class="scrim"></div>
            <div class="sh">
              <div class="handle"></div>
              <div class="headline" style="margin-bottom:6px">3 séries non validées</div>
              <div class="caption t2" style="margin-bottom:16px">Elles ne seront pas comptées.</div>
              <button class="btn btn-primary h44 block" style="margin-bottom:8px">Tout valider</button>
              <button class="btn btn-secondary h44 block" style="margin-bottom:8px">Les supprimer</button>
              <button class="btn btn-ghost h44 block">Continuer la séance</button>
            </div>
          </div>
        </div>
        <div>
          <div class="lbl">Panneau parallèle — pas de scrim, le flux continue</div>
          <div class="frame">
            <div class="bgc"><div class="fakecard"></div><div class="fakecard"></div><div class="fakecard"></div></div>
            <div class="sh" style="background:rgba(29,32,39,.86)">
              <div class="handle"></div>
              <div class="caption t2" style="margin-bottom:10px">Calculatrice de plaques</div>
              <div class="headline">Par côté : 1 × 25 · 1 × 15</div>
              <div class="caption t3" style="margin-top:6px">Reste non chargeable : 0 kg</div>
            </div>
          </div>
        </div>
        <div style="flex:1;min-width:240px">
          ${rules([
            "<b>Le scrim est réservé aux tâches qui interrompent.</b> Le clavier custom, la calculatrice, un tooltip : jamais de scrim — l'utilisateur doit garder sa ligne de série sous les yeux.",
            '<b>Sheets empilées</b> : chaque parent recule (scale 0,97) et s\'assombrit progressivement.',
            "<b>Entrée et sortie par le même chemin.</b> Venue du bas, elle repart par le bas ; les courbes sont miroirs l'une de l'autre.",
          ])}
        </div>
      </div>`
    ),

    section(
      'Popovers ancrés',
      "Un menu s'ouvre <i>depuis son déclencheur</i> : l'origine de transformation est posée sur le bouton source. Un popover qui grandit depuis le centre de l'écran perd la relation entre le bouton et son contenu.",
      `<div class="panel"><div class="row" style="gap:28px;align-items:flex-start">
        <div class="pop">
          <div class="it">Ajouter une note</div>
          <div class="it">Créer un superset</div>
          <div class="it">Remplacer l'exercice</div>
          <div class="it">Timer de repos…</div>
          <div class="it">Poids de la barre…</div>
          <div class="sep"></div>
          <div class="it destr">Supprimer de la séance</div>
        </div>
        <div style="flex:1">${rules([
          "<b>Le popover pointe son déclencheur</b> et grandit depuis lui (transform-origin).",
          "<b>Une action destructive est isolée</b> par un séparateur et colorée — mais elle porte aussi son libellé explicite.",
          "<b>Fermeture par tap extérieur ou swipe</b>, sans confirmation : rien n'a encore été fait.",
        ])}</div>
      </div></div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   FEEDBACK
   ══════════════════════════════════════════════════════════════ */

export const feedback = page({
  group: 'Composants',
  name: 'Feedback',
  subtitle: 'Toast · confirmation · états vides · skeletons',
  title: 'Feedback',
  intro:
    "L'annulation par toast est la règle ; la modale de confirmation est l'exception, réservée à l'irréversible. En abuser apprend aux gens à cliquer sans lire — et alors la confirmation ne protège plus rien.",
  css:
    KIT +
    `
  .toast { display: flex; align-items: center; gap: 16px; background: rgba(29,32,39,.94); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255,255,255,.10); border-radius: 14px; padding: 14px 16px; width: 358px; box-shadow: 0 12px 32px rgba(0,0,0,.45); }
  .toast .msg { flex: 1; font-size: 15px; }
  .toast .undo { color: var(--primary); font-weight: 600; font-size: 15px; cursor: pointer; }
  .toast .bar { position: absolute; left: 0; bottom: 0; height: 2px; background: var(--primary); border-radius: 999px; }
  .modal { background: var(--s1); border: 1px solid var(--line); border-radius: 20px; padding: 22px; width: 320px; }
  .empty { text-align: center; padding: 40px 24px; background: var(--s1); border: 1px solid var(--line); border-radius: 20px; width: 358px; }
  .empty .art { width: 96px; height: 96px; margin: 0 auto 18px; opacity: .9; }
  .sk { background: var(--s1); border: 1px solid var(--line); border-radius: 16px; padding: 16px; width: 358px; }
  .shimmer { background: linear-gradient(90deg, ${T.s2} 25%, #262B34 50%, ${T.s2} 75%); background-size: 200% 100%; animation: sh 1.4s linear infinite; border-radius: 999px; }
  @keyframes sh { from { background-position: 200% 0 } to { background-position: -200% 0 } }
  @media (prefers-reduced-motion: reduce) { .shimmer { animation: none; background: ${T.s2}; } }
  `,
  body: [
    section(
      'Toast — le mécanisme de pardon par défaut',
      "5 secondes avec « Annuler » pour une suppression, 2,5 s pour une simple confirmation. Il se pose au-dessus de la tab bar et ne bloque rien.",
      `<div class="panel"><div class="demo-grid">
        <div class="toast" style="position:relative;overflow:hidden">
          <div class="msg">Série supprimée</div>
          <div class="undo">Annuler</div>
          <div class="bar" style="width:62%"></div>
        </div>
        <div class="toast"><div class="msg">Séance enregistrée</div></div>
      </div>
      <div class="caption-note">La barre de progression rend le délai visible : l'utilisateur voit combien de temps il lui reste pour se raviser.</div>
      </div>`
    ),

    section(
      'Confirmation — uniquement pour l’irréversible',
      '',
      `<div class="row" style="gap:28px;align-items:flex-start">
        <div class="modal">
          <div class="headline" style="margin-bottom:8px">Supprimer cette séance ?</div>
          <div class="caption t2" style="margin-bottom:20px">Les records et statistiques seront recalculés. Cette action est définitive.</div>
          <button class="btn btn-secondary h44 block" style="margin-bottom:8px">Annuler</button>
          <button class="btn h44 block" style="background:rgba(255,107,107,.14);color:${T.fail}">Supprimer la séance</button>
        </div>
        <div style="flex:1;min-width:260px">${specTable(
          ['Action', 'Traitement'],
          [
            ['Supprimer une série', 'Toast + Annuler (5 s). <b>Pas de modale.</b>'],
            ['Supprimer un exercice de la séance', 'Toast + Annuler (5 s).'],
            ['Abandonner la séance', 'Modale — rien ne sera enregistré.'],
            ['Supprimer une séance passée', 'Modale — records et stats recalculés.'],
            ['Supprimer le compte', 'Modale + ressaisie du pseudo.'],
          ]
        )}</div>
      </div>`
    ),

    section(
      'États vides — une invitation, pas un constat',
      '',
      `<div class="row" style="gap:20px;align-items:flex-start">
        <div class="empty">
          <svg class="art" viewBox="0 0 96 96" fill="none">
            <rect x="6" y="42" width="84" height="6" rx="3" fill="${T.line}"/>
            <rect x="14" y="34" width="8" height="22" rx="2" fill="${T.s2}"/>
            <rect x="74" y="34" width="8" height="22" rx="2" fill="${T.s2}"/>
          </svg>
          <div class="headline" style="margin-bottom:6px">Aucune routine</div>
          <div class="caption t2" style="margin-bottom:20px">Une routine, c'est ta séance type — tu la démarres en un tap.</div>
          <button class="btn btn-primary h44 block">Créer ma première routine</button>
        </div>
        <div style="flex:1;min-width:260px">${rules([
          '<b>Illustration + titre + CTA directif.</b> Jamais un simple « Rien à afficher ».',
          "<b>Le CTA emploie un verbe à la première personne du parcours</b> : « Commence une séance », « Crée ma première routine ».",
          "<b>L'illustration reprend la barre chargée</b> — même en creux, l'identité tient.",
        ])}</div>
      </div>`
    ),

    section(
      'Skeletons',
      "Aucun spinner dans le logger : la séance est locale, elle n'a rien à charger. Les skeletons sont réservés au feed et aux profils distants.",
      `<div class="sk">
        <div class="row" style="gap:12px;margin-bottom:14px">
          <div class="shimmer" style="width:40px;height:40px;border-radius:999px"></div>
          <div style="flex:1"><div class="shimmer" style="width:44%;height:11px;margin-bottom:8px"></div><div class="shimmer" style="width:26%;height:9px"></div></div>
        </div>
        <div class="shimmer" style="width:60%;height:14px;margin-bottom:16px"></div>
        <div class="row" style="gap:22px"><div class="shimmer" style="width:66px;height:26px;border-radius:6px"></div><div class="shimmer" style="width:80px;height:26px;border-radius:6px"></div><div class="shimmer" style="width:52px;height:26px;border-radius:6px"></div></div>
      </div>
      <div class="caption-note">Le skeleton reprend la <b style="color:var(--t1)">géométrie exacte</b> du contenu à venir : aucun décalage au remplissage. Un skeleton qui ne correspond pas est pire qu'un fond vide.</div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   BADGES & AVATARS
   ══════════════════════════════════════════════════════════════ */

export const badges = page({
  group: 'Composants',
  name: 'Badges & avatars',
  subtitle: 'PR doré · pile d’avatars · célébration',
  title: 'Badges & avatars',
  intro:
    "Le badge PR est le seul élément doré de l'app. Sa rareté fait sa valeur : si tout brille, plus rien ne brille.",
  css:
    KIT +
    `
  .pr { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 999px; background: rgba(242,185,44,.16); box-shadow: inset 0 0 0 1px rgba(242,185,44,.35); color: ${T.gold}; font-size: 12px; font-weight: 600; }
  .stack { display: flex; }
  .stack .avatar { width: 32px; height: 32px; border-radius: 999px; background: #2C313B; box-shadow: 0 0 0 2px ${T.bg}; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 600; color: var(--t2); }
  .stack .avatar + .avatar { margin-left: -10px; }
  .slam { width: 120px; height: 120px; border-radius: 999px; background: radial-gradient(circle at 34% 30%, #FFD766, ${T.gold} 58%, #C99512); display: flex; align-items: center; justify-content: center; font-family: var(--display); font-weight: 900; font-size: 30px; color: #4A3300; box-shadow: 0 0 60px rgba(242,185,44,.35); animation: slam 2.4s cubic-bezier(.2,1.5,.4,1) infinite; }
  @keyframes slam { 0% { transform: scale(2.2) translateY(-60px); opacity: 0 } 22% { transform: scale(1) translateY(0); opacity: 1 } 88% { transform: scale(1) } 100% { transform: scale(1); opacity: 1 } }
  @media (prefers-reduced-motion: reduce) { .slam { animation: none; } }
  `,
  body: [
    section(
      'Badge PR',
      '',
      `<div class="panel"><div class="row" style="gap:20px;align-items:center">
        <span class="pr">🏆 PR</span>
        <span class="pr">🏆 1RM 102,5 kg</span>
        <span class="pr">🏆 +2,5 kg</span>
        <span class="caption t2">Apparition en spring 0,75 / 0,45 — un léger pop, le seul rebond généreux de l'app.</span>
      </div></div>`
    ),

    section(
      'Célébration de record',
      "Un disque doré qui « slam » : ≤ 1,5 s, haptique <i>success</i> déclenchée sur la <b>même frame</b> que l'impact. En mode « Réduire les animations », c'est un fondu simple — la célébration ne disparaît pas, elle change de forme.",
      `<div class="panel" style="display:flex;gap:32px;align-items:center">
        <div class="slam">25</div>
        <div style="flex:1">${rules([
          "<b>Sur la frame de l'impact</b> : haptique success, léger flash doré, le son (s'il est activé) — les trois ensemble, sinon l'illusion se casse.",
          "<b>Un léger flou d'étirement pendant la chute</b> encode la vitesse et lisse la perception du mouvement rapide.",
          "<b>Ignorable</b> : un tap ou un swipe interrompt la célébration et passe au partage. On ne retient jamais l'utilisateur.",
        ])}</div>
      </div>`
    ),

    section(
      'Avatars',
      '',
      `<div class="panel"><div class="row" style="gap:28px;align-items:center">
        <div class="stack"><div class="avatar">ML</div><div class="avatar">TR</div><div class="avatar">JD</div><div class="avatar" style="background:${T.s2};color:var(--t3)">+7</div></div>
        <span class="caption t2">Pile : 3 visages maximum, puis un compteur. Chevauchement de 10 pt, liseré de 2 pt à la couleur du fond.</span>
      </div></div>`
    ),
  ].join('\n'),
});
