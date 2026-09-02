import { T, PLATES, page, section, specTable, rules } from './shell.mjs';

const KIT = `
.btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; height:44px; padding:0 18px; border-radius:14px; border:0; cursor:pointer; font-family:inherit; font-size:16px; font-weight:600; transition: transform 100ms ease-out; }
.btn:active { transform: scale(.97); }
.btn.h36 { height:36px; border-radius:12px; font-size:15px; padding:0 14px; }
.btn-primary { background: var(--primary); color:#fff; }
.btn-secondary { background: var(--s2); color: var(--t1); box-shadow: inset 0 0 0 1px var(--line); }
.btn-ghost { background: transparent; color: var(--t1); }
.lbl { font-size:11px; letter-spacing:.06em; text-transform:uppercase; color: var(--t3); font-weight:600; margin-bottom:10px; }
.cols-2 { display:grid; grid-template-columns: 1fr 1fr; gap:20px; }
`;

/* ══════════════════════════════════════════════════════════════
   SETROW — le composant le plus manipulé de l'app
   ══════════════════════════════════════════════════════════════ */

const setRowHTML = (o) => `
<div class="sr ${o.cls || ''}">
  <div class="c-set"><div class="tag ${o.tagCls}">${o.tag}</div></div>
  <div class="c-prev caption ${o.prevMuted ? 't3' : 't2'}">${o.prev}</div>
  <div class="c-kg"><div class="fld ${o.kgCls || ''}">${o.kg}</div></div>
  <div class="c-reps"><div class="fld ${o.repsCls || ''}">${o.reps}</div></div>
  <div class="c-ok">${o.pr ? '<span class="pr">🏆</span>' : ''}<div class="check ${o.done ? 'on' : ''}">${o.done ? '✓' : ''}</div></div>
</div>`;

export const setRow = page({
  group: 'Logger',
  name: 'SetRow',
  subtitle: 'Anatomie · 5 états · swipe décidé par la vitesse',
  title: 'SetRow',
  intro:
    "48 pt de haut — la cible du logger, pensée pour des doigts fatigués et des mains moites. C'est la ligne qu'on touche des dizaines de fois par séance : chaque milliseconde de latence s'y paie au centuple.",
  css:
    KIT +
    `
  .table { width: 358px; background: var(--s1); border: 1px solid var(--line); border-radius: 16px; padding: 8px 12px 12px; }
  .thead, .sr { display: grid; grid-template-columns: 40px 96px 64px 64px 48px; gap: 8px; align-items: center; }
  .thead { height: 30px; }
  .thead div { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--t2); font-weight: 600; }
  .thead .c-kg, .thead .c-reps { text-align: center; }
  .thead .c-ok { text-align: center; }
  .sr { height: 48px; border-radius: 10px; padding: 0 2px; position: relative; }
  .sr.done { background: rgba(62,155,79,.08); }
  .fld { height: 40px; border-radius: 12px; background: var(--s2); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .fld.ph { color: var(--t3); }
  .fld.focus { border-color: var(--primary); }
  .fld.frozen { background: transparent; border-color: transparent; }
  .tag { width: 28px; height: 28px; border-radius: 999px; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .tag-n { background: var(--s2); color: var(--t2); }
  .tag-w { background: rgba(232,161,60,.16); color: ${T.warm}; }
  .tag-f { background: rgba(255,107,107,.16); color: ${T.fail}; }
  .tag-d { background: rgba(154,107,255,.18); color: ${T.drop}; }
  .c-ok { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
  .check { width: 32px; height: 32px; border-radius: 999px; border: 1.5px solid var(--line); display: flex; align-items: center; justify-content: center; color: transparent; font-size: 15px; font-weight: 700; cursor: pointer; transition: background 90ms linear, border-color 90ms linear; }
  .check.on { background: var(--success); border-color: var(--success); color: #fff; }
  .check:active { background: var(--success); border-color: var(--success); color: #fff; }
  .pr { font-size: 13px; }
  .addset { display: flex; align-items: center; justify-content: center; height: 40px; margin-top: 6px; border-radius: 10px; color: var(--t2); font-size: 14px; font-weight: 500; cursor: pointer; }
  .addset:hover { background: rgba(255,255,255,.04); }

  /* Démo de swipe */
  .swipe-wrap { position: relative; overflow: hidden; border-radius: 10px; background: ${T.fail}; touch-action: pan-y; }
  .swipe-wrap .trash { position: absolute; right: 18px; top: 0; bottom: 0; display: flex; align-items: center; color: #fff; font-size: 15px; font-weight: 600; }
  .swipe-inner { background: var(--s1); will-change: transform; }
  .readout { display: flex; gap: 18px; padding: 12px 0 0; font-size: 12px; color: var(--t3); flex-wrap: wrap; }
  .readout b { color: var(--t1); font-variant-numeric: tabular-nums; font-weight: 600; }
  `,
  body: [
    section(
      'Grille interne',
      "Cinq colonnes fixes, 48 pt de haut. La colonne PRÉCÉDENT est large parce qu'elle est la plus utile : c'est elle qui permet de valider sans rien saisir.",
      `<div class="row" style="gap:28px;align-items:flex-start">
        <div class="table">
          <div class="thead"><div>Série</div><div>Précédent</div><div class="c-kg">Kg</div><div class="c-reps">Reps</div><div class="c-ok"></div></div>
          ${setRowHTML({ tag: 'W', tagCls: 'tag-w', prev: '40 × 10', kg: '40', reps: '10', kgCls: '', repsCls: '' })}
          ${setRowHTML({ tag: '1', tagCls: 'tag-n', prev: '80 × 8', kg: '82,5', reps: '8', kgCls: 'frozen', repsCls: 'frozen', done: true, cls: 'done', pr: true })}
          ${setRowHTML({ tag: '2', tagCls: 'tag-n', prev: '80 × 8', kg: '82,5', reps: '8', kgCls: 'focus' })}
          ${setRowHTML({ tag: '3', tagCls: 'tag-n', prev: '80 × 8', kg: '80', reps: '8', prevMuted: true, kgCls: 'ph', repsCls: 'ph' })}
          <div class="addset">+ Ajouter une série</div>
        </div>
        <div style="flex:1;min-width:280px">
          ${specTable(
            ['Colonne', 'Largeur', 'Comportement'],
            [
              ['SÉRIE', '40 pt', 'Pastille 28 pt. Tap → sélecteur de type en popover ancré (W / 1,2,3 / F / D).'],
              ['PRÉCÉDENT', '96 pt', '« 80 kg × 8 » en Caption. <b>Tap = auto-remplissage</b> : les valeurs tombent dans les champs (fondu 150 ms).'],
              ['KG', '64 pt', 'Surface 2, rayon 12, Number 18 centré. Vide → placeholder grisé = valeur précédente.'],
              ['REPS', '64 pt', 'Idem. Focus → bord 1 pt primaire + ouverture du clavier custom.'],
              ['✓', '48 pt', 'Cercle 32 pt, zone de tap élargie à 48 (invisible).'],
            ]
          )}
        </div>
      </div>`
    ),

    section(
      'États',
      "La 3ᵉ ligne ci-dessus montre le cas le plus important de l'app : <b>tout est en placeholder</b>. Un tap sur ✓ et la série est validée avec 80 × 8 — sans une seule frappe.",
      `<div class="panel">${specTable(
        ['État', 'Rendu'],
        [
          ['Défaut', 'Fond transparent. Les champs vides portent le précédent en placeholder <code>#626B7A</code>.'],
          ['Focus', 'Champ actif bordé 1 pt primaire ; le clavier custom se matérialise sans scrim.'],
          ['Validée', 'Fond vert 8 %, ✓ plein, valeurs figées — les placeholders <b>deviennent</b> des valeurs réelles.'],
          ['Record', 'Badge 🏆 doré à gauche du ✓, apparition en spring 0,75 / 0,45.'],
          ['Suppression', 'Swipe gauche 1:1 ; au-delà de 96 pt le fond rouge s’engage. Voir ci-dessous.'],
        ]
      )}</div>`
    ),

    section(
      'Le ✓ — la micro-interaction la plus critique',
      '',
      `<div class="panel">${rules([
        "<b>Le remplissage vert tombe à l'appui, pas au relâcher.</b> Essayez de maintenir un ✓ dans le tableau ci-dessus : il s'allume au contact. Attendre le relâcher rend l'app molle sur la seule action qu'on répète 40 fois par séance.",
        "<b>Haptique légère sur la même frame</b> que le remplissage. Pas 30 ms après.",
        "<b>La ligne se teinte à 8 %</b> et le timer de repos démarre — trois conséquences d'un seul tap, toutes visibles immédiatement.",
        "<b>Re-tap = dévalidation</b>, en fondu inverse par le même chemin. Aucune confirmation : rien n'est perdu.",
        "<b>Zone de tap 48 pt pour un visuel de 32</b> — ~10 pt de tolérance invisible tout autour. Le tap s'annule si le doigt sort, et se réarme s'il revient.",
      ])}</div>`
    ),

    section(
      'Swipe de suppression — le sens de la vitesse décide',
      "Tirez la ligne vers la gauche, puis lâchez. Un flick rapide supprime même à mi-course ; un relâchement lent au-delà du seuil supprime aussi ; un flick vers la droite annule même tiré au maximum.",
      `<div style="width:358px">
        <div class="swipe-wrap" id="sw">
          <div class="trash">Supprimer</div>
          <div class="swipe-inner" id="swi">
            <div class="table" style="border:0;border-radius:0;background:var(--s1);width:358px">
              <div class="thead"><div>Série</div><div>Précédent</div><div class="c-kg">Kg</div><div class="c-reps">Reps</div><div class="c-ok"></div></div>
              ${setRowHTML({ tag: '2', tagCls: 'tag-n', prev: '80 × 8', kg: '82,5', reps: '8' })}
            </div>
          </div>
        </div>
        <div class="readout">
          <span>offset <b id="off">0</b> pt</span>
          <span>vitesse <b id="vel">0</b> pt/s</span>
          <span>projection <b id="prj">0</b> pt</span>
          <span>décision <b id="dec">—</b></span>
        </div>
      </div>
      <div class="panel" style="margin-top:16px">${rules([
        "<b>1:1 pendant tout le geste</b>, avec l'offset du point de saisie respecté. Jamais de recentrage sous le doigt.",
        "<b>Seuil d'hystérésis ~10 pt</b> avant d'engager la direction horizontale — sinon le scroll vertical devient impossible.",
        "<b>Au-delà de 96 pt le fond rouge et l'icône s'engagent</b> : le geste dit ce qu'il va faire avant de le faire.",
        "<b>Résistance élastique</b> au-delà de la course utile, jamais d'arrêt sec.",
        '<b>Et toujours un toast « Série supprimée — Annuler » 5 s.</b> Le swipe est rapide <i>parce qu\'il est réversible</i> — les deux vont ensemble.',
      ])}</div>`,
    ),

    `<script>
(function(){
  var wrap=document.getElementById('sw'), inner=document.getElementById('swi');
  if(!wrap||!inner) return;
  var offEl=document.getElementById('off'),velEl=document.getElementById('vel'),
      prjEl=document.getElementById('prj'),decEl=document.getElementById('dec');
  var MAX=-140, THRESHOLD=-96, HYST=10, DECEL=0.998;
  var x=0, vel=0, target=0, raf=null, last=0;
  var dragging=false, engaged=false, startX=0, base=0, hist=[];
  var RESP=0.30, DR=1.0;                                   // repositionnement : aucun rebond
  var K=Math.pow(2*Math.PI/RESP,2), C=4*Math.PI*DR/RESP;

  function rubber(o,dim){ return (1-(1/(Math.abs(o)*0.55/dim+1)))*dim*Math.sign(o); }
  function render(){ inner.style.transform='translateX('+x.toFixed(2)+'px)'; offEl.textContent=Math.round(x); }
  function tick(now){
    if(!last) last=now;
    var dt=Math.min((now-last)/1000,1/30); last=now;
    var a=-K*(x-target)-C*vel; vel+=a*dt; x+=vel*dt; render();
    if(Math.abs(x-target)<0.3&&Math.abs(vel)<3){ x=target; vel=0; render(); raf=null; last=0;
      if(target<=MAX){ decEl.textContent='supprimée → toast'; setTimeout(function(){ target=0; last=0; raf=requestAnimationFrame(tick); },700); }
      return; }
    raf=requestAnimationFrame(tick);
  }
  wrap.addEventListener('pointerdown',function(e){
    if(raf!==null){ cancelAnimationFrame(raf); raf=null; last=0; }   // rattrapage à mi-course
    dragging=true; engaged=false; wrap.setPointerCapture(e.pointerId);
    startX=e.clientX; base=x; hist=[{x:e.clientX,t:performance.now()}];
  });
  wrap.addEventListener('pointermove',function(e){
    if(!dragging) return;
    var d=e.clientX-startX;
    if(!engaged){ if(Math.abs(d)<HYST) return; engaged=true; startX=e.clientX; d=0; }  // hystérésis
    var raw=base+d;
    x = raw>0 ? rubber(raw,90) : (raw<MAX ? MAX+rubber(raw-MAX,90) : raw);
    render();
    hist.push({x:e.clientX,t:performance.now()}); if(hist.length>6) hist.shift();
  });
  function release(){
    if(!dragging) return; dragging=false;
    var now=performance.now(), ref=hist[0];
    for(var i=hist.length-1;i>=0;i--){ if(now-hist[i].t>40){ ref=hist[i]; break; } }
    var dt=(now-ref.t)/1000;
    vel = dt>0 ? (hist[hist.length-1].x-ref.x)/dt : 0;
    var projection=(vel/1000)*DECEL/(1-DECEL);
    var projected=x+projection;
    if(Math.abs(vel)>250){ target = vel<0 ? MAX : 0; decEl.textContent = vel<0?'flick ← supprimer':'flick → annuler'; }
    else { target = projected<THRESHOLD ? MAX : 0; decEl.textContent='projection'; }
    velEl.textContent=Math.round(vel); prjEl.textContent=Math.round(projection);
    if(raf===null){ last=0; raf=requestAnimationFrame(tick); }
  }
  wrap.addEventListener('pointerup',release); wrap.addEventListener('pointercancel',release);
  render();
})();
</script>`,
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   CLAVIER NUMÉRIQUE
   ══════════════════════════════════════════════════════════════ */

export const keypad = page({
  group: 'Logger',
  name: 'Clavier numérique',
  subtitle: 'Panneau parallèle · touches 72 × 56 · Suivant → ✓',
  title: 'Clavier numérique',
  intro:
    "Sheet basse <b>non modale</b> : pas de scrim, le flux continue, la ligne de série reste visible. Grosses touches, utilisables avec des mains moites et des gants.",
  css:
    KIT +
    `
  .kb { width: 358px; background: rgba(29,32,39,.94); backdrop-filter: blur(30px) saturate(1.6); -webkit-backdrop-filter: blur(30px) saturate(1.6); border: 1px solid rgba(255,255,255,.10); border-radius: 24px 24px 0 0; overflow: hidden; }
  .kb-bar { height: 44px; display: flex; align-items: center; justify-content: space-between; padding: 0 14px; border-bottom: 1px solid rgba(255,255,255,.08); }
  .kb-bar .grp { display: flex; gap: 6px; align-items: center; }
  .kb-tool { height: 30px; padding: 0 11px; border-radius: 9px; background: rgba(255,255,255,.07); color: var(--t1); font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 5px; cursor: pointer; }
  .kb-next { height: 30px; padding: 0 14px; border-radius: 9px; background: var(--primary); color: #fff; font-size: 13px; font-weight: 600; display: flex; align-items: center; cursor: pointer; }
  .kb-next.ok { background: var(--success); }
  .kb-step { display: grid; grid-template-columns: 72px 1fr 72px; gap: 8px; padding: 12px; }
  .kb-step .b { height: 48px; border-radius: 12px; background: rgba(255,255,255,.07); display: flex; align-items: center; justify-content: center; font-size: 24px; color: var(--t1); cursor: pointer; transition: transform 90ms ease-out; }
  .kb-step .b:active { transform: scale(.96); background: rgba(255,255,255,.12); }
  .kb-step .v { height: 48px; border-radius: 12px; background: rgba(0,0,0,.28); border: 1px solid var(--primary); display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .kb-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 0 12px 16px; }
  .key { height: 56px; border-radius: 12px; background: rgba(255,255,255,.07); display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; cursor: pointer; transition: transform 90ms ease-out, background 90ms linear; }
  .key:active { transform: scale(.96); background: rgba(255,255,255,.14); }
  .key.dim { color: var(--t2); }
  `,
  body: [
    section(
      'Anatomie',
      '',
      `<div class="row" style="gap:28px;align-items:flex-start">
        <div class="kb">
          <div class="kb-bar">
            <div class="grp">
              <div class="kb-tool">🧮</div>
              <div class="kb-tool">W/F/D</div>
              <div class="kb-tool">RPE</div>
            </div>
            <div class="kb-next">Suivant</div>
          </div>
          <div class="kb-step">
            <div class="b">−</div>
            <div class="v">82,5</div>
            <div class="b">+</div>
          </div>
          <div class="kb-grid">
            <div class="key">7</div><div class="key">8</div><div class="key">9</div>
            <div class="key">4</div><div class="key">5</div><div class="key">6</div>
            <div class="key">1</div><div class="key">2</div><div class="key">3</div>
            <div class="key dim">,</div><div class="key">0</div><div class="key dim">⌫</div>
          </div>
        </div>
        <div style="flex:1;min-width:280px">
          ${specTable(
            ['Élément', 'Détail'],
            [
              ['Hauteur totale', '≈ 280 pt. Ouverture / fermeture en spring 0,8 / 0,30, <b>rattrapable au geste</b> (tirer la poignée).'],
              ['Touches', '72 × 56. Retour visuel à l’appui (scale 0,96), pas au relâcher.'],
              ['− / +', 'Pas configurable : 1 / 1,25 / 2,5 / 5 kg. Haptique <i>sélection</i> à chaque tick, appui long = répétition accélérée.'],
              ['🧮', 'Ouvre la calculatrice de plaques par-dessus, en sheet plus « épaisse » (blur plus fort).'],
              ['W/F/D · RPE', 'Popovers <b>ancrés à leur bouton</b>, jamais au centre.'],
              ['Suivant', 'KG → REPS → série suivante.'],
            ]
          )}
        </div>
      </div>`
    ),

    section(
      'Suivant devient ✓',
      "Sur le dernier champ de la ligne, la touche « Suivant » devient un ✓ vert : validation directe, sans lever le pouce. C'est ce détail qui fait tomber une série sous les deux secondes.",
      `<div class="row" style="gap:16px;align-items:flex-start">
        <div class="kb" style="width:358px">
          <div class="kb-bar">
            <div class="grp"><div class="kb-tool">🧮</div><div class="kb-tool">W/F/D</div><div class="kb-tool">RPE</div></div>
            <div class="kb-next ok">✓ Valider</div>
          </div>
          <div class="kb-step"><div class="b">−</div><div class="v">8</div><div class="b">+</div></div>
        </div>
      </div>
      <div class="caption-note">Séquence complète d'une série sans quitter le clavier : <b style="color:var(--t1)">82,5 → Suivant → 8 → ✓</b>. Quatre gestes, un seul pouce, la ligne suivante prend le focus automatiquement.</div>`
    ),

    section(
      'Règles',
      '',
      `<div class="panel">${rules([
        "<b>Jamais le clavier système dans le logger.</b> Il est trop petit, il masque la ligne en cours, et il n'a ni incréments ni calculatrice.",
        '<b>Pas de scrim.</b> C\'est un panneau parallèle : la ligne en cours de saisie doit rester visible juste au-dessus.',
        "<b>La virgule, pas le point.</b> Marché français d'abord : « 82,5 ».",
        "<b>Le clavier se ferme par la poignée ou par un tap hors champ</b>, en repartant par le bas — le chemin d'entrée en miroir.",
      ])}</div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   TIMER DE REPOS — l'anneau de disques
   ══════════════════════════════════════════════════════════════ */

function plateRing(size, remaining) {
  const r = size / 2 - 7;
  const cx = size / 2;
  const C = 2 * Math.PI * r;
  const seg = C / 5;
  const gap = 4;
  let out = '';
  PLATES.forEach((p, i) => {
    const active = i < Math.round(remaining * 5);
    out += `<circle cx="${cx}" cy="${cx}" r="${r}" fill="none"
      stroke="${active ? p.hex : '#22262F'}" stroke-width="9" stroke-linecap="butt"
      stroke-dasharray="${seg - gap} ${C - seg + gap}"
      stroke-dashoffset="${-i * seg}" transform="rotate(-90 ${cx} ${cx})"
      opacity="${active ? 1 : 0.5}"/>`;
  });
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${out}</svg>`;
}

export const restTimer = page({
  group: 'Logger',
  name: 'Timer de repos',
  subtitle: 'L’anneau se décharge disque par disque',
  title: 'Timer de repos',
  intro:
    "La signature visuelle de PRSET : l'anneau est une barre vue en bout, chargée de disques de compétition qui se déchargent au fil du temps. Un anneau de progression générique aurait fait le même travail — mais pas la même impression.",
  css:
    KIT +
    `
  .ringrow { display: flex; gap: 32px; align-items: center; flex-wrap: wrap; }
  .ringbox { text-align: center; }
  .ringbox .cap { margin-top: 10px; font-size: 12px; color: var(--t3); }
  .band { width: 358px; height: 64px; background: rgba(29,32,39,.86); backdrop-filter: blur(24px) saturate(1.6); -webkit-backdrop-filter: blur(24px) saturate(1.6); border: 1px solid rgba(255,255,255,.10); border-radius: 16px; display: flex; align-items: center; gap: 14px; padding: 0 14px; }
  .band .t { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; min-width: 62px; }
  .band .acts { display: flex; gap: 6px; margin-left: auto; }
  .band .a { height: 34px; padding: 0 11px; border-radius: 10px; background: rgba(255,255,255,.07); font-size: 13px; font-weight: 600; display: flex; align-items: center; cursor: pointer; }
  .island { width: 300px; background: #000; border-radius: 26px; padding: 14px 18px; display: flex; align-items: center; gap: 14px; }
  `,
  body: [
    section(
      'A — Bandeau in-app',
      "Il se matérialise sous le header (blur + échelle ensemble) et pousse la liste vers le bas en spring. Il ne recouvre jamais la ligne en cours.",
      `<div class="band">
        ${plateRing(40, 0.6)}
        <div class="t">01:12</div>
        <div class="acts"><div class="a">−15 s</div><div class="a">+15 s</div><div class="a">Passer</div></div>
      </div>
      <div class="caption-note">Le temps restant est en Number tabulaire : il ne tremble jamais, seconde après seconde.</div>`
    ),

    section(
      'Le déchargement',
      "Cinq paliers, cinq disques, du plus lourd au plus léger. À la fin, l'anneau « claque » — le dernier disque est retiré — et le bandeau se dé-matérialise par le chemin inverse de son entrée.",
      `<div class="panel"><div class="ringrow">
        ${[
          [1, '2:00 · plein'],
          [0.8, '1:36'],
          [0.6, '1:12'],
          [0.4, '0:48'],
          [0.2, '0:24 · dernier disque'],
          [0, '0:00 · claque'],
        ]
          .map(([v, cap]) => `<div class="ringbox">${plateRing(88, v)}<div class="cap">${cap}</div></div>`)
          .join('')}
      </div></div>`
    ),

    section(
      'B — Hors de l’app',
      '',
      `<div class="row" style="gap:28px;align-items:center;flex-wrap:wrap">
        <div class="island">
          ${plateRing(36, 0.4)}
          <div><div style="font-size:11px;color:#8A93A3;letter-spacing:.05em;text-transform:uppercase;font-weight:600">Squat · série 3</div><div style="font-size:18px;font-weight:600;font-variant-numeric:tabular-nums">00:48</div></div>
          <div style="margin-left:auto;display:flex;gap:6px"><div class="a" style="height:30px;padding:0 10px;border-radius:9px;background:rgba(255,255,255,.10);font-size:12px;font-weight:600;display:flex;align-items:center">+15</div><div class="a" style="height:30px;padding:0 10px;border-radius:9px;background:rgba(255,255,255,.10);font-size:12px;font-weight:600;display:flex;align-items:center">Passer</div></div>
        </div>
        <div style="flex:1;min-width:280px">${rules([
          '<b>iOS</b> : Live Activity / Dynamic Island — temps restant + prochaine série.',
          '<b>Android</b> : notification persistante avec chrono.',
          "<b>Fin de timer</b> : notification locale « Repos terminé — Squat, série 3 », haptique moyenne, son optionnel (off par défaut).",
        ])}</div>
      </div>`
    ),

    section(
      'C — Réglage rapide & priorités',
      '',
      `<div class="panel">${specTable(
        ['Niveau', 'Portée', 'Où'],
        [
          ['Global', 'Défaut 2:00', 'Réglages.'],
          ['Par exercice', 'Surcharge le global', 'Menu ⋯ de l’exercice — <b>près de ce qu’il modifie</b>, pas dans les réglages.'],
          ['Ponctuel', 'Cette pause seulement', 'Tap sur le temps → popover roue (0:30 → 5:00 par 15 s), ancré au bandeau.'],
        ]
      )}
      <div class="caption-note">La case « Par défaut pour cet exercice » du popover promeut un réglage ponctuel en surcharge d'exercice : on apprend le réglage au moment où on en a besoin.</div>
      </div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   CALCULATRICE DE PLAQUES
   ══════════════════════════════════════════════════════════════ */

function loadedBar(perSide) {
  const H = { 25: 74, 20: 68, 15: 58, 10: 48, 5: 38, 2.5: 30, 1.25: 24 };
  const plate = (kg, side) => {
    const c = PLATES.find((p) => p.kg === kg);
    const hex = c ? c.hex : '#8E97A6';
    const h = H[kg] || 28;
    return `<div style="width:13px;height:${h}px;border-radius:3px;background:${hex};box-shadow:inset 0 0 0 1px rgba(0,0,0,.28)" title="${kg} kg"></div>`;
  };
  const left = [...perSide].reverse().map((k) => plate(k)).join('');
  const right = perSide.map((k) => plate(k)).join('');
  return `
  <div style="display:flex;align-items:center;justify-content:center;gap:0;height:96px;background:var(--s2);border:1px solid var(--line);border-radius:16px;padding:0 14px">
    <div style="height:7px;width:34px;background:#8E97A6;border-radius:3px 0 0 3px"></div>
    <div style="display:flex;gap:2px;align-items:center">${left}</div>
    <div style="height:11px;width:26px;background:#6E7embed"></div>
    <div style="height:11px;flex:1;min-width:70px;background:linear-gradient(#A6AEBC,#7D8794);border-radius:2px"></div>
    <div style="display:flex;gap:2px;align-items:center">${right}</div>
    <div style="height:7px;width:34px;background:#8E97A6;border-radius:0 3px 3px 0"></div>
  </div>`;
}

export const plateCalculator = page({
  group: 'Logger',
  name: 'Calculatrice de plaques',
  subtitle: 'La barre se recharge en direct',
  title: 'Calculatrice de plaques',
  intro:
    "Une vraie barre, dessinée aux couleurs de compétition, qui se recharge à chaque frappe. Les disques glissent depuis les bords en spring 1,0 / 0,30 — ils ne clignotent pas en place.",
  css:
    KIT +
    `
  .calc { width: 390px; background: rgba(29,32,39,.94); backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px); border: 1px solid rgba(255,255,255,.10); border-radius: 24px; padding: 18px; }
  .calc .top { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; }
  .calc .sel { flex: 1; height: 44px; border-radius: 12px; background: rgba(255,255,255,.07); display: flex; align-items: center; justify-content: space-between; padding: 0 14px; font-size: 15px; }
  .calc .sel .k { color: var(--t3); font-size: 12px; letter-spacing: .05em; text-transform: uppercase; font-weight: 600; }
  .calc .sel .v { font-weight: 600; font-variant-numeric: tabular-nums; }
  .detail { display: flex; justify-content: space-between; font-size: 14px; margin-top: 14px; }
  .detail .t3 { color: var(--t3); }
  `,
  body: [
    section(
      'Barre chargée',
      '',
      `<div class="row" style="gap:28px;align-items:flex-start">
        <div class="calc">
          <div class="top">
            <div class="sel"><span class="k">Barre</span><span class="v">20 kg ▾</span></div>
            <div class="sel" style="border:1px solid var(--primary)"><span class="k">Cible</span><span class="v">100 kg</span></div>
          </div>
          ${loadedBar([25, 15])}
          <div class="detail"><span>Par côté</span><span><b>1 × 25</b> · <b>1 × 15</b></span></div>
          <div class="detail"><span class="t3">Reste non chargeable</span><span class="t3">0 kg</span></div>
          <div class="row" style="gap:8px;margin-top:16px">
            <div class="btn btn-secondary" style="flex:1">Inventaire de plaques…</div>
            <div class="btn btn-primary" style="flex:1">Appliquer</div>
          </div>
        </div>
        <div style="flex:1;min-width:260px">${rules([
          "<b>Le poids de barre vient de l'exercice</b> (menu ⋯), pas d'un réglage global : la barre olympique et la barre EZ ne pèsent pas pareil.",
          "<b>L'inventaire de plaques</b> (Réglages) limite les combinaisons proposées à ce que l'utilisateur a réellement dans sa salle.",
          "<b>Si la cible est inatteignable</b>, le reste s'affiche en orange avec la suggestion la plus proche : « 97,5 kg possible ». On ne dit jamais juste « impossible ».",
          "<b>« Appliquer » remplit le champ KG</b> de la série en cours et referme la sheet — le chemin retour est immédiat.",
        ])}</div>
      </div>`
    ),

    section(
      'Autres charges',
      '',
      `<div class="panel" style="display:grid;gap:16px">
        <div><div class="lbl">140 kg — 3 × (25 + 20 + 5)</div>${loadedBar([25, 20, 5])}</div>
        <div><div class="lbl">62,5 kg — barre 20 + 15 + 5 + 1,25</div>${loadedBar([15, 5, 1.25])}</div>
      </div>`
    ),
  ].join('\n'),
});

/* ══════════════════════════════════════════════════════════════
   GRAPHIQUES
   ══════════════════════════════════════════════════════════════ */

export const charts = page({
  group: 'Données',
  name: 'Graphiques',
  subtitle: 'Courbes · barres · donut · heatmap',
  title: 'Graphiques',
  intro:
    "Style commun à toute l'app : exercices, statistiques, mesures. Un changement de période ne remplace pas la courbe — elle se <b>re-morphe</b> depuis son état affiché, et l'animation reste interruptible.",
  css:
    KIT +
    `
  .chart { background: var(--s1); border: 1px solid var(--line); border-radius: 16px; padding: 18px; width: 390px; }
  .chart h4 { margin: 0 0 2px; font-size: 15px; font-weight: 600; }
  .chart .sub { font-size: 12px; color: var(--t3); margin-bottom: 14px; }
  .tip { position: absolute; background: var(--s2); border: 1px solid var(--line); border-radius: 10px; padding: 7px 10px; font-size: 12px; box-shadow: 0 8px 22px rgba(0,0,0,.45); }
  .tip .v { font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .tip .d { font-size: 11px; color: var(--t3); }
  .hm { display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px; }
  .hm div { aspect-ratio: 1; border-radius: 2px; }
  `,
  body: [
    section(
      'Courbe',
      "Trait 2,5 pt arrondi, dégradé sous la courbe (primaire 12 % → 0). Les points n'apparaissent qu'au tap ; le curseur de long-press suit le doigt en 1:1.",
      `<div class="row" style="gap:20px;align-items:flex-start;flex-wrap:wrap">
        <div class="chart" style="position:relative">
          <h4>1RM estimé — Développé couché</h4>
          <div class="sub">6 derniers mois · Epley</div>
          <svg width="354" height="170" viewBox="0 0 354 170">
            <defs>
              <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="${T.primary}" stop-opacity="0.12"/>
                <stop offset="100%" stop-color="${T.primary}" stop-opacity="0"/>
              </linearGradient>
            </defs>
            ${[30, 65, 100, 135].map((y) => `<line x1="0" y1="${y}" x2="354" y2="${y}" stroke="${T.line}" stroke-width="1"/>`).join('')}
            <path d="M0,132 C40,128 62,112 92,108 C124,104 140,92 172,78 C204,64 220,70 250,56 C282,41 306,38 354,26 L354,170 L0,170 Z" fill="url(#g)"/>
            <path d="M0,132 C40,128 62,112 92,108 C124,104 140,92 172,78 C204,64 220,70 250,56 C282,41 306,38 354,26"
              fill="none" stroke="${T.primary}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <line x1="250" y1="0" x2="250" y2="170" stroke="${T.t3}" stroke-width="1" stroke-dasharray="3 3"/>
            <circle cx="250" cy="56" r="5" fill="${T.primary}" stroke="${T.bg}" stroke-width="2.5"/>
          </svg>
          <div class="tip" style="left:196px;top:22px"><div class="v">98,3 kg</div><div class="d">12 juil.</div></div>
          <div class="row" style="justify-content:space-between;margin-top:6px"><span class="caption t3">févr.</span><span class="caption t3">mai</span><span class="caption t3">août</span></div>
        </div>
        <div style="flex:1;min-width:280px">${rules([
          '<b>Grille horizontale uniquement</b>, 4 lignes maximum, 1 px <code>#2A2E37</code>. Axe X clairsemé : début, milieu, fin.',
          "<b>Le tooltip s'ancre au point de donnée</b> et pointe vers lui — cohérence spatiale, comme un popover ancré à son bouton.",
          "<b>Valeur en Number tabulaire, date en Caption.</b> Le curseur suit le doigt en 1:1, sans latence ni magnétisme.",
          '<b>Séries secondaires</b> : bleu 20, puis violet. Jamais plus de trois séries sur un même graphique.',
        ])}</div>
      </div>`
    ),

    section(
      'Barres, donut, heatmap',
      '',
      `<div class="row" style="gap:20px;align-items:flex-start;flex-wrap:wrap">
        <div class="chart" style="width:280px">
          <h4>Volume hebdomadaire</h4><div class="sub">8 dernières semaines</div>
          <svg width="244" height="140" viewBox="0 0 244 140">
            ${[54, 78, 62, 96, 84, 110, 92, 126]
              .map((h, i) => `<rect x="${i * 30 + 4}" y="${140 - h}" width="18" height="${h}" rx="6" fill="${i === 7 ? T.primary : '#2E3440'}"/>`)
              .join('')}
          </svg>
          <div class="caption t3" style="margin-top:6px">Rayon 6 · largeur ≤ 60 % du pas · entrée en spring désactivable</div>
        </div>

        <div class="chart" style="width:230px">
          <h4>Objectif hebdo</h4><div class="sub">3 séances sur 4</div>
          <div style="display:flex;justify-content:center;padding:6px 0">
            <svg width="150" height="150" viewBox="0 0 150 150">
              <circle cx="75" cy="75" r="60" fill="none" stroke="#22262F" stroke-width="18"/>
              <circle cx="75" cy="75" r="60" fill="none" stroke="${T.primary}" stroke-width="18" stroke-linecap="round"
                stroke-dasharray="${2 * Math.PI * 60 * 0.75} ${2 * Math.PI * 60}" transform="rotate(-90 75 75)"/>
              <text x="75" y="84" text-anchor="middle" font-family="Archivo, system-ui" font-weight="900" font-size="30" fill="${T.t1}">75%</text>
            </svg>
          </div>
          <div class="caption t3">Épaisseur 18 pt · % au centre en Display</div>
        </div>

        <div class="chart" style="width:390px">
          <h4>Assiduité</h4><div class="sub">20 dernières semaines · 5 paliers</div>
          <div class="hm">
            ${Array.from({ length: 140 }, (_, i) => {
              const lv = [0, 0, 1, 0, 2, 3, 1, 4, 2, 0, 3, 1, 4, 2][i % 14];
              const c = ['#1A1E25', 'rgba(224,64,47,.28)', 'rgba(224,64,47,.5)', 'rgba(224,64,47,.75)', T.primary][lv];
              return `<div style="background:${c}"></div>`;
            }).join('')}
          </div>
          <div class="caption t3" style="margin-top:10px">5 paliers, du vide au primaire plein. Jamais de dégradé continu : on doit pouvoir compter.</div>
        </div>
      </div>`
    ),

    section(
      'Règles de transition',
      '',
      `<div class="panel">${rules([
        "<b>Changement de période (1M → 3M) : la courbe se re-morphe</b> depuis son état affiché, interruptible. Un fondu-remplacement casse la lecture de la progression.",
        "<b>L'entrée animée des barres est désactivable</b> et automatiquement coupée en mode « Réduire les animations ».",
        "<b>Aucune information portée par la seule couleur</b> : chaque série a son libellé, chaque palier de heatmap sa valeur au tap.",
      ])}</div>`
    ),
  ].join('\n'),
});
