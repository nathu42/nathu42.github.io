/* ==========================================================================
   The room — assembly and behaviour
   The drawing is 4892x2360. Everything below works in those coordinates and
   the stage is scaled to fit, so every number here can be read straight off
   the artwork.
   ========================================================================== */
(() => {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smallScreen = matchMedia('(max-width: 820px)');
  const INSTAGRAM = 'https://www.instagram.com/';

  let studio, focusPoint = null, zoom = 1;
  const WORKS = [
    ['Showreel 2026', 'showreel', true],
    ['綠燈俠戒指爛透了', 'greenlantern', true, 'DdtWbNGy8lB'],
    ['鞋鬼法蘭克', 'frank', true, 'DczIhWTTBtP'],
    ['Peeta 葛格片頭', 'peeta-intro', true],
    ['沖繩', 'okinawa', true, 'DdMY1yPSKis'],
    ['師大健美社封面', 'gym-01', true],
    ['臺大 × 師大 聯合迎新', 'gym-02', true],
    ['9/22 社課', 'gym-03', true],
    ['10/22 講座', 'gym-04', true],
    ['鋼鐵人著裝 VFX', 'ironman-final'],
    ['打水機', 'water-final'],
    ['Alfred App | Features', 'alfred-features'],
    ['Alfred App | Notifications', 'alfred-notify']
  ].map(([t, file, mobile, reel], i) => ({
    n: String(i).padStart(2, '0'),
    t, file,
    src: 'media/' + file + '.mp4',
    m: mobile ? 'media/mobile/' + file + '.mp4' : null,
    p: 'posters/' + file + '.jpg',
    alfred: file.startsWith('alfred-'),
    ig: reel ? INSTAGRAM + 'reel/' + reel + '/' : null
  }));
  const BIO = [
    '2005.08.19 (21)',
    'NTNU Physics Dep',
    'Based in TPE',
    'Motion Designer',
    'Video Editor',
    'Developer',
    'Producer (STR Network)',
    '-'
  ];
  const A = 'img/room2/';
  const roomArt = slug => A + slug + '.webp?lighting=1';
  // WebKit needs HEVC to preserve video alpha. Check decoding support too,
  // since an embedded browser can report a Safari user agent.
  const ua = navigator.userAgent;
  const webKitVideo = /iPhone|iPad|iPod/i.test(ua) ||
    (/Safari/i.test(ua) && !/Chrome|Chromium|Android|Edg/i.test(ua));
  const hevcAlpha = webKitVideo && document.createElement('video').canPlayType('video/mp4; codecs="hvc1"');
  const clip = name => 'media/room/' + name + (hevcAlpha ? '.mp4' : '.webm');
  const VHS = '<div class="vhs" aria-hidden="true"></div>';

  const view = $('.view'), stage = $('.stage');
  let M = null, W = 4892, H = 2360;

  /* The room was built at artwork size (4892x2360) and scaled down with a
     transform. Measured consequence: three <video> elements inside a promoted
     layer that big cannot use hardware overlays, so every video frame forced a
     raster of a huge surface — long animation frames of 500ms with no script
     running at all.
     So the DOM is built at DISPLAY size instead. U converts artwork
     coordinates to DOM pixels; the stage then only ever translates. */
  let U = 1;
  const geom = [];                       // everything positioned in artwork units
  const place = (el, x, y, w, h) => { geom.push({ el, x, y, w, h }); return el; };
  function layout() {
    for (const g of geom) {
      g.el.style.left = (g.x * U) + 'px';
      g.el.style.top = (g.y * U) + 'px';
      if (g.w != null) { g.el.style.width = (g.w * U) + 'px'; g.el.style.height = (g.h * U) + 'px'; }
    }
    for (const s2 of surfaces) warp(s2.el, s2.quad, s2.w, s2.h);
    stage.style.width = (W * U) + 'px';
    stage.style.height = (H * U) + 'px';
  }
  const surfaces = [];

  /* ---- power-on --------------------------------------------------------- */
  (function boot(){
    const el = $('.boot');
    if (!el) return;
    if (reduced) { el.classList.add('done'); return; }
    // The shutters are opaque: if the animation never runs the room would stay
    // black for good, so this timer does not depend on it firing.
    setTimeout(() => el.classList.add('done'), 1800);
  })();

  /* The drawn quads are close to parallelograms. Average opposite edges
     to align the live surfaces using a 2D transform and keep clipping stable. */
  function warp(el, quad, w, h) {
    const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = quad;
    const a = (x1 - x0 + x2 - x3) * U / (2 * w);
    const b = (y1 - y0 + y2 - y3) * U / (2 * w);
    const c = (x3 - x0 + x2 - x1) * U / (2 * h);
    const d = (y3 - y0 + y2 - y1) * U / (2 * h);
    const x = (x0 + x1 + x2 + x3) * U / 4 - (a * w + c * h) / 2;
    const y = (y0 + y1 + y2 + y3) * U / 4 - (b * w + d * h) / 2;
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.transform = `matrix(${a},${b},${c},${d},${x},${y})`;
  }
  const bboxOf = q => {
    const xs = q.map(p => p[0]), ys = q.map(p => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs)-Math.min(...xs), Math.max(...ys)-Math.min(...ys)];
  };

  /* ---- fit, focus, pan --------------------------------------------------- */
  let panX = 0, panMax = 0, panHome = 0, frame = 0;
  function positionStage() {
    const x = Math.max(-panMax, Math.min(panMax, panX));
    const y = focusPoint ? Math.min(0, Math.max(view.clientHeight-H*U, view.clientHeight*.46-focusPoint[1]*U)) : 0;
    view.classList.toggle('east',panHome+x+3320*U < view.clientWidth-12);
    stage.style.transform = `translate(${panHome + x}px,${y}px)`;
  }
  function fit(snap) {
    const vw = view.clientWidth, vh = view.clientHeight;
    if (!vw || !vh) return;
    // One unit per viewport: the room always fills the height exactly, so the
    // stage is about 1700x830 rather than 4892x2360 and nothing is scaled.
    const u = vh / H * zoom;
    if (Math.abs(u - U) > 0.0005) { U = u; if (M) layout(); }
    panMax = Math.max(0, (W * U - vw) / 2);
    panX = Math.max(-panMax, Math.min(panMax, panX));
    panHome = (vw - W * U) / 2;
    if(focusPoint) panX = Math.max(-panMax,Math.min(panMax,(W/2-focusPoint[0])*U));
    stage.style.setProperty('--unit', U+'px');
    stage.classList.toggle('snap', snap || reduced);
    positionStage();
    view.classList.toggle('pannable', panMax > 8);
  }
  function camera(point) {
    focusPoint = point;
    zoom = point ? Math.min(2.5, Math.max(1.05, Math.min(view.clientWidth/point[2], view.clientHeight/point[3])/(view.clientHeight/H))) : 1;
    panX = 0;
    stage.classList.toggle('close-up',!!point);
    $('.focus-tools').hidden = !point;
    $('.focus-tools').classList.toggle('screen-tools', point?.[0] === 2707);
    fit(false);
  }
  function panTo(x) {
    panX = Math.max(-panMax, Math.min(panMax, x));
    stage.classList.toggle('snap', reduced);
    positionStage();
  }
  function centerAt(x) { panTo((W / 2 - x) * U); }
  addEventListener('resize', () => focusPoint ? camera(focusPoint) : fit(true));

  (function pan(){
    let start = null, suppressClick = false, speed = 0;
    view.addEventListener('pointerdown', e => {
      if (e.target.closest('.drifter'))return;
      if (start || e.button !== 0 || !panMax) return;
      speed = 0; start = { last:e.clientX, time:e.timeStamp, id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false };
      suppressClick = false;
    }, true);
    view.addEventListener('pointermove', e => {
      if (start?.id !== e.pointerId) return;
      const dx = e.clientX - start.x;
      if (!start.dragging) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < 1.2 * Math.abs(e.clientY - start.y)) return;
        const matrix = new DOMMatrixReadOnly(getComputedStyle(stage).transform);
        start.base = matrix.m41 - panHome;
        start.dragging = suppressClick = true;
        stage.classList.add('snap');
        view.setPointerCapture(e.pointerId);
      }
      speed = (e.clientX-start.last) / Math.max(8,e.timeStamp-start.time);
      start.last=e.clientX; start.time=e.timeStamp;
      e.stopPropagation();
      panX = Math.max(-panMax, Math.min(panMax, start.base + dx));
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; positionStage(); });
    }, true);
    const end = e => {
      if (start?.id !== e.pointerId) return;
      if (start.dragging && !reduced && e.timeStamp-start.time<90 && Math.abs(speed)>.18) panTo(panX + Math.max(-240,Math.min(240,speed*140)));
      start=null;
    };
    addEventListener('pointerup', end, true);
    addEventListener('pointercancel', end, true);
    view.addEventListener('click', e => {
      if (!suppressClick || !e.detail) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    view.addEventListener('focusin', e => {
      if (!e.target.matches(':focus-visible') || !panMax) return;
      const r = e.target.getBoundingClientRect();
      const width = view.clientWidth;
      if (r.left >= 0 && r.right <= width) return;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(stage).transform);
      panTo(matrix.m41 - panHome + (width - r.left - r.right) / 2);
    });
    addEventListener('keydown', e => {
      if (e.defaultPrevented || e.target.closest('input,textarea,.modal,#sL')) return;
      if (e.key === 'ArrowLeft')  panTo(panX + 160);
      if (e.key === 'ArrowRight') panTo(panX - 160);
    });
  })();

  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* ---- build ------------------------------------------------------------- */
  let z = 1;
  function addLayer(spec, extra) {
    if (!spec) return null;          // a slug that is no longer in the manifest
    const img = new Image();
    img.className = 'layer ' + (extra || '');
    img.fetchPriority = ['room','desk','monitors','lamp','door','keys'].includes(spec.slug)?'high':spec.slug.endsWith('-off')?'low':'auto';
    img.dataset.layer=spec.slug;
    img.addEventListener('error',()=>{
      img.style.opacity='0';
      let n=Number(img.dataset.attempt||0);
      if(n<2)setTimeout(()=>{img.dataset.attempt=String(n+1);img.src=roomArt(spec.slug)+'&retry='+(n+1)},220*(n+1));
    });
    img.onload=()=>{img.style.opacity=''};
    img.src = roomArt(spec.slug); img.alt = '';
    img.style.zIndex = ++z;
    stage.appendChild(img);
    return place(img, spec.x, spec.y, spec.w, spec.h);
  }
  function addLitLayer(spec, extra = '') {
    return [
      addLayer(spec, extra + ' lighting-on'),
      addLayer({ ...spec, slug: spec.slug + '-off' }, extra + ' lighting-off')
    ];
  }
  function addSurface(id, quad, w, h, cls) {
    const d = document.createElement('div');
    d.className = 'surface ' + (cls || ''); d.id = id;
    stage.appendChild(d);
    d.style.zIndex = ++z;
    if (d.classList.contains('clipvid')) place(d, ...bboxOf(quad));
    else surfaces.push({ el: d, quad, w, h });
    return d;
  }

  fetch(A + 'room.json?v=2').then(r => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(man => {
    M = man; [W,H] = man.canvas;
    const L = Object.fromEntries(man.layers.map(l => [l.slug, l]));
    addLayer(L.room);
    addLightingLayer('wall-grade', [0,0,W,H]);
    addLightingLayer('window-cast', [1130,498,2210,1600]);

    const dance = addSurface('dance', [[417,220],[1385,220],[1385,1860],[417,1860]],
                             968, 1640, 'clipvid');
    dance.innerHTML = `<img class="dance-still" src="${A}dance-first.webp" alt="">
      <video class="av" playsinline muted preload="auto" src="${clip('dance')}?v=2"></video>`;

    addLightingLayer('door-spill', [374, 1858, 1080, 489]);
    const doorEl = addLayer(L.door, 'door sh');

    const win = addSurface('win', man.quads.window, 746, 445, 'win');
    addLayer(L.window, 'sh');
    addLayer(L.board, 'sh');
    addLayer(L.paper, 'sh');
    const note = addSurface('note', man.quads.paper, 231, 325, 'is-target');
    ['photo1','photo2','photo3'].forEach((p,i) => {
      // Deadpan on purpose: the caption is the file name and nothing else.
      const PH = [
        { src: A + 'arm.webp', cap: 'arm.jpg' },
        { src: A + 'roe.webp', cap: 'salmon-roe.jpg' },
        { src: A + 'nap.webp', cap: 'IMG_5.jpg', bio: BIO }][i];
      const s = addSurface('ph'+i, man.quads[p], 256, 150, 'photo is-target');
      s.innerHTML = `<img src="${PH.src}" alt="${esc(PH.cap)}">`;
      activateSurface(s, PH.cap, () => openPhoto(PH));
      addLayer(L[p], 'sh');
    });
    addLayer(L.tower, 'sh');
    addLayer(L.bed, 'sh');
    addLayer(L.wallink);                 // the handwriting on the wall
    addLightingLayer('lamp-bounce', [1190,142,1620,1580]);
    addLightingLayer('desk-shadow', [1410,1730,2090,625]);
    addLitLayer(L.desk);
    addLightingLayer('pool', [1610,1182,1640,313]);
    ['deskbit','switch'].forEach(s => addLayer(L[s], 'sh'));
    addLitLayer(L.whey);

    const midi = addLitLayer({ ...man.midiPos, slug: 'midi-default' });

    addLitLayer(L.keys);
    addLayer(L.mouse);
    addLitLayer(L.dish);
    addLightingLayer('bulb-bloom', [1908, 259, 211, 213]);
    addLitLayer(L.lamp);
    addLitLayer(L.headphones);
    const sL = addSurface('sL', man.quads.screenL, 310, 500, 'is-target');
    const sR = addSurface('sR', man.quads.screenR, 744, 494, 'is-target');
    addLitLayer(L.monitors);
    addLightingLayer('figure-shadow', [2105, 1255, 260, 88]);
    addLitLayer(L.superman);
    addLightingLayer('screen-spill',[1940,1040,1510,455]);
    addLightingLayer('key-light',[1710,846,761,627]);
    addLayer(L.backpack, 'sh');

    // The box: closed until someone opens it. The falling clip sits ABOVE
    // the box so you watch him go in, rather than behind it where he would
    // be hidden by the very thing he is falling into.
    const boxOpen   = addLayer(L.boxopen, 'sh boxstate');
    const boxClosed = addLayer(L.boxclosed, 'sh boxstate on');
    // Smaller, and built last so it is in front of the wall: falling in from
    // behind the posters made no sense.
    const jump = addSurface('jump', [[4140,300],[4860,300],[4860,1707],[4140,1707]], 720, 1407, 'clipvid');
    jump.innerHTML = `<video class="av" playsinline muted preload="metadata" src="${clip('jump')}"></video>`;
    ['slipperA','slipperB','basket'].forEach(s => addLayer(L[s], 'sh'));

    buildLamp();
    const contact = [
      ['@neil_e_mc2', INSTAGRAM + 'neil_e_mc2/', [2575, 1130, 228, 55]],
      ['@neil_art_art', INSTAGRAM + 'neil_art_art/', [3260, 844, 405, 154]],
      ['@ntnu_strong', INSTAGRAM + 'ntnu_strong/', [2538, 1805, 422, 91]],
      ['Email', 'mailto:nathanielcoop3.14159@gmail.com', [208, 1993, 1050, 100]]
    ];
    for (const [label, href, rect] of contact) {
      const link = addHotspot('a', label, rect);
      link.href = href;
      if (href.startsWith('https:')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    }

    buildWall(man);
    stage.appendChild(jump);  jump.style.zIndex = ++z;
    buildWindow(win);
    buildNote(note);
    buildReel(sL, sR);
    buildMidi(midi, man);
    buildDoor(doorEl, dance, man);
    buildBox(boxOpen, boxClosed, jump);
    studio = buildStudio({stage,view,man,L,WORKS,addHotspot,addLightingLayer,place,layout,camera,centerAt,
      getFocus:()=>focusPoint, openModal,closeModal,openPhoto,openArt,openComments, modal, BIO, reduced,
      play:(i,stay)=>playWork(i,stay), onClose:fn=>{onModalClose=fn;}, scale:()=>U,
      current:()=>selected, muted:()=>snd.getAttribute('aria-pressed')!=='true'});
    studio.init(); studio.notes(board);
    layout();
    fit(true);
    $('.works').hidden = false;
    $('.works').addEventListener('click', openGrid);
  }).catch(err => {
    console.error('room build failed:', err);
    $('.room-error').hidden = false;
  });

  function addHotspot(tag, label, rect) {
    const el = document.createElement(tag);
    el.className = 'hot';
    el.setAttribute('aria-label', label);
    el.style.zIndex = ++z;
    stage.appendChild(el);
    return place(el, ...rect);
  }

  function activateSurface(el, label, activate) {
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', label);
    el.addEventListener('click', activate);
    el.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      activate();
    });
  }

  function addLightingLayer(className, rect) {
    const layer = document.createElement('div');
    layer.className = 'light-layer ' + className;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.zIndex = ++z;
    stage.appendChild(layer);
    return place(layer, ...rect);
  }

  function buildLamp() {
    const toggle = addHotspot('button', 'Desk lamp', [1910, 278, 168, 190]);
    toggle.setAttribute('aria-pressed', 'true');
    toggle.addEventListener('click', () => {
      const off = toggle.getAttribute('aria-pressed') === 'true';
      toggle.setAttribute('aria-pressed', String(!off));
      stage.classList.toggle('lamp-off', off); studio?.sound('switch',-.25);
    });
  }

  /* ---- the wall of drawings ---------------------------------------------
     A salon hang on the empty wall right of the pinboard. Every picture keeps
     its own aspect ratio — they are packed by height, never squeezed into a
     common frame — and clicking one opens it at full size. */
  function buildWall(man) {
    const BAND = { x: 3320, y: 39, w: 1515, h: 530 };
    const GAP = 26, SPLIT = 39;
    // The studies are bigger than before and sit well clear of the colour
    // work below them; the band cannot grow (the box starts at y 527), so the
    // posters give back what the sketches take.
    const rows = [
      { h: 170, items: man.art.filter(a => a.size === 'sm'), jitter: 16, tilt: 2.6 },
      { h: 324, items: man.art.filter(a => a.size !== 'sm'), jitter: 11, tilt: 1.5 }
    ];
    // a fixed shuffle, so the wall is irregular but never re-arranges itself
    const rnd = (seed => () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)(20261121);
    const wall = document.createElement('div');
    wall.className = 'wall';
    wall.style.zIndex = ++z;
    stage.appendChild(wall);
    place(wall, BAND.x, BAND.y, BAND.w, BAND.h);
    let top = 0;
    rows.forEach((row, ri) => {
      // each piece is hung at a slightly different size, the way a real wall is
      const scale = row.items.map(() => 0.9 + rnd() * 0.22);
      const hs = row.items.map((a, i) => row.h * scale[i]);
      let natural = row.items.reduce((s2, a, i) => s2 + a.ar * hs[i], 0);
      if (natural + GAP * (row.items.length - 1) > BAND.w) {
        const k = (BAND.w - GAP * (row.items.length - 1)) / natural;
        hs.forEach((h, i) => hs[i] = h * k);
        natural = row.items.reduce((s2, a, i) => s2 + a.ar * hs[i], 0);
      }
      const gap = row.items.length > 1
        ? Math.max(GAP, (BAND.w - natural) / (row.items.length - 1)) : 0;
      let x = (BAND.w - (natural + gap * (row.items.length - 1))) / 2;
      row.items.forEach((a, i) => {
        const h = hs[i], w = a.ar * h;
        const dy = (rnd() - 0.5) * 2 * row.jitter;
        const tilt = (rnd() - 0.5) * 2 * row.tilt;
        const el = document.createElement('button');
        el.className = 'pic ' + (a.size === 'sm' ? 'sm' : 'lg');
        el.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
        place(el, x, top + (row.h - h) / 2 + dy, w, h);
        // The wall shows a copy already sitting in the room's light; the viewer
        // opens the painting as painted.
        el.innerHTML = `<img src="${roomArt('art/wall/' + a.slug)}" alt="${esc(a.title)}" draggable="false">`;
        el.setAttribute('aria-label', a.title);
        el.addEventListener('click', () => {studio?.sound('paper',.7);openArt(a)});
        wall.appendChild(el);
        x += w + gap;
      });
      top += row.h + SPLIT;
    });
  }

  /* ---- the door ---------------------------------------------------------- */
  function buildDoor(doorEl, dance, man) {
    const hot = addHotspot('button', 'DO NOT OPEN', bboxOf(man.quads.doorway));
    hot.classList.add('door-hot');
    const v = $('video', dance);
    let open = false;
    let transition = 0;

    const setOpen = on => {
      studio?.sound('door', -0.8);
      open = on;
      const cycle = ++transition;
      const alreadyVisible = dance.classList.contains('on');
      doorEl.classList.toggle('ajar', on);
      hot.setAttribute('aria-expanded', String(on));
      if (on) {
        dance.classList.add('on');
        if (!alreadyVisible || v.ended) {
          dance.classList.remove('playing');
          if (v.ended) v.currentTime = 0;
        }
        // Keep the first frame visible while playback is unavailable.
        if (v.paused) v.play().catch(() => {});
        return;
      }

      // The door sits above the video. Keep the picture live until the same
      // transform that covers it has finished, including when a tap reverses it.
      const slides = doorEl.getAnimations().filter(animation => animation.transitionProperty === 'transform');
      Promise.allSettled(slides.map(animation => animation.finished)).then(() => {
        if (open || cycle !== transition) return;
        v.pause();
        dance.classList.remove('on', 'playing');
        if (v.readyState > HTMLMediaElement.HAVE_NOTHING) v.currentTime = 0;
      });
    };
    hot.setAttribute('aria-expanded', 'false');
    hot.addEventListener('click', () => setOpen(!open));
    v.addEventListener('playing', () => {
      if (dance.classList.contains('on')) dance.classList.add('playing');
    });
    v.addEventListener('ended', () => {
      if (open) setOpen(false);
    });
  }

  /* ---- the box ---------------------------------------------------------- */
  function buildBox(boxOpen, boxClosed, jump) {
    const hot = addHotspot('button', 'Box', [3860, 620, 1000, 1340]);
    const v = $('video', jump);
    let timer = 0;
    const shut = () => {
      clearTimeout(timer);
      timer = 0;
      v.pause();
      jump.classList.remove('on', 'playing');
      boxOpen.classList.remove('on');
      boxClosed.classList.add('on');
      hot.setAttribute('aria-expanded', 'false');
    };
    hot.setAttribute('aria-expanded', 'false');
    hot.addEventListener('click', () => {
      studio?.sound('paper',.8); if (timer) { shut(); return; }
      boxClosed.classList.remove('on');
      boxOpen.classList.add('on');
      hot.setAttribute('aria-expanded', 'true');
      jump.classList.add('on');
      timer = setTimeout(shut, 8000);
      if(v.readyState)v.currentTime=0;
      v.play().catch(() => {});
    });
    v.addEventListener('playing', () => { if (timer) jump.classList.add('playing'); });
    v.addEventListener('ended', shut);
  }

  /* ---- the window -------------------------------------------------------- */
  function buildWindow(el) {
    let s = '';
    for (let i = 0; i < 28; i++) {
      s += `<i style="left:${(Math.random()*100).toFixed(1)}%;top:${(Math.random()*70).toFixed(1)}%;` +
           `opacity:${(0.25+Math.random()*0.6).toFixed(2)};animation-duration:${(2+Math.random()*5).toFixed(1)}s"></i>`;
    }
    el.innerHTML = s;
  }

  /* ---- the note ---------------------------------------------------------- */
  function buildNote(el) {
    el.classList.add('note');
    el.innerHTML = '<div class="note-in"></div>';
    const render = () => {
      const msgs = board;
      studio?.notes(msgs);
      $('.note-in', el).innerHTML = '<p class="note-h">Guestbook</p>' +
        (msgs.length ? msgs.slice(-8).map(m => `<p><b>${esc(m.who||'Anonymous')}</b> ${esc(m.text)}</p>`).join('')
                     : '<p class="note-e">No entries yet</p>');
    };
    render();
    activateSurface(el, 'Guestbook', openComments);
    window.__renderNote = render;
  }

  /* ---- the reel ---------------------------------------------------------- */
  function buildReel(sL, sR) {
    const ROW = 84, TRACK_TOP = 54, CURSOR_Y = 250, REST = CURSOR_Y - TRACK_TOP - ROW/2;
    sL.innerHTML = `<div class="reel">
      <div class="reel-head">REEL</div>
      <div class="reel-track"><div class="reel-list"></div></div>
      <div class="reel-cursor"></div>
      <div class="reel-fade t"></div><div class="reel-fade b"></div>
      ${VHS}</div>`;
    const list = $('.reel-list', sL);
    sL.tabIndex = 0;
    sL.setAttribute('aria-label', 'Reel. Use the arrow keys to browse videos.');
    list.innerHTML = WORKS.map((w,i) =>
      `<div class="reel-item" data-i="${i}"><span class="no">${w.n}</span><b>${w.t}</b></div>`).join('') +
      `<div class="reel-item more" data-more="1"><span class="no">+</span><b>All Work</b></div>`;

    sR.innerHTML = `<div class="play">
      <video playsinline loop preload="none" muted></video>
      <p class="media-status" role="status" hidden></p>
      <div class="deck"><div class="osd">
        <p class="l1">▶ SHOWREEL</p><p class="l2">NATHANIEL HU &nbsp; / &nbsp; 2026</p>
        <p class="l3">Tap to play &nbsp; ↗</p><p class="ctr">0:00:00</p></div></div>
      <a class="store" href="https://apps.apple.com/tw/app/alfred/id6762342807"
         target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>
        App Store</a>
      <div class="meta">
        <span class="title"></span><span class="clock" data-clock>--:--</span>
        <a class="reel-ig" target="_blank" rel="noopener noreferrer" hidden aria-label="View on Instagram">IG ↗</a>
        <button class="vol" aria-label="Volume" disabled><span class="volbar"></span></button>
        <button class="fs" aria-label="Play fullscreen" disabled>⤢</button>
      </div>${VHS}</div>`;
    const video = $('video', sR), title = $('.title', sR), bars = $('.volbar', sR);
    let vol = 0; const VOLS = 5;
    const paintVol = () => {
      bars.innerHTML = Array.from({length: VOLS}, (_,i) =>
        `<span class="${i < vol ? 'on':''}" style="height:${8+i*4}px"></span>`).join('');
      video.muted = vol === 0;
      video.volume = vol / VOLS; studio?.audio(vol>0);
      if(vol===0&&AC?.state==='running')AC.suspend().catch(()=>{});
      $('.sound').setAttribute('aria-pressed', String(vol > 0));
    };
    $('.vol', sR).addEventListener('click', e => {
      e.stopPropagation(); vol = (vol+1) % (VOLS+1); paintVol();
      if (vol) video.play().catch(() => {});
    });
    paintVol();
    const fs = $('.fs', sR);
    const status = $('.media-status', sR);
    const ig = $('.reel-ig', sR);
    const volume = $('.vol', sR);

    function expandedVideo() {
      const player = $('.play', sR);
      openModal('[vhs]', WORKS[idx].t, '<div class="expanded-video"></div>');
      modal.classList.add('video-modal');
      $('.expanded-video', modal).appendChild(video);
      video.controls = true;
      video.play().catch(() => {});
      onModalClose = () => {
        video.controls = false;
        player.prepend(video);
      };
    }
    fs.addEventListener('click', async () => {
      try {
        const go = video.requestFullscreen || video.webkitRequestFullscreen ||
                   (video.webkitSupportsFullscreen && video.webkitEnterFullscreen);
        if (!go) { expandedVideo(); return; }
        await go.call(video);
      } catch {
        expandedVideo();
      }
    });

    let idx = 0, loadingTimer = 0;
    function select(i, play) {
      idx = Math.max(0, Math.min(WORKS.length - 1, i));
      list.style.transform = `translateY(${REST - idx*ROW}px)`;
      [...list.children].forEach((c,j) => c.classList.toggle('on', j === idx));
      const w = WORKS[idx];
      title.textContent = play ? w.t : '—';
      sR.classList.toggle('empty', !play);
      sR.classList.remove('ended');
      fs.disabled = volume.disabled = !play;
      ig.hidden = !play || !w.ig;
      if (w.ig) ig.href = w.ig;
      else ig.removeAttribute('href');
      if (!play) return;

      selected=idx;
      studio?.selectTape(w.file);
      video.loop = !w.alfred && idx!==0;
      video.poster = w.p;
      const want = smallScreen.matches && w.m ? w.m : w.src;
      if (!video.src.endsWith(want) || video.error) video.src = want;
      status.hidden = true;
      clearTimeout(loadingTimer);
      loadingTimer = setTimeout(() => {
        if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          status.textContent = 'Loading video…';
          status.hidden = false;
        }
      }, 500);
      video.play().catch(() => {});
    }
    video.addEventListener('loadeddata', () => {
      clearTimeout(loadingTimer);
      status.hidden = true;
    });
    video.addEventListener('error', () => {
      clearTimeout(loadingTimer);
      const w = WORKS[idx];
      if (w.m && video.src.endsWith(w.m)) {
        video.src = w.src;
        video.play().catch(() => {});
      } else {
        status.textContent = 'Video unavailable. Select it again to retry.';
        status.hidden = false;
      }
    });
    sL.addEventListener('keydown', e => {
      if (!['ArrowUp','ArrowDown','Enter',' '].includes(e.key)) return;
      e.preventDefault();
      if (e.key === 'Enter' || e.key === ' ') select(idx, true);
      else select(idx + (e.key === 'ArrowUp' ? -1 : 1), true);
    });
    let acc = 0;
    sL.addEventListener('wheel', e => {
      e.preventDefault(); acc += e.deltaY;
      if (Math.abs(acc) > 40) { select(idx + Math.sign(acc), true); acc = 0; }
    }, { passive: false });
    let y0 = null, moved = 0, downT = 0;
    sL.addEventListener('pointerdown', e => {
      y0 = e.clientY; moved = 0; downT = Date.now(); sL.setPointerCapture(e.pointerId);
    });
    sL.addEventListener('pointermove', e => {
      if (y0 === null) return;
      const d = e.clientY - y0; moved += Math.abs(d);
      if (Math.abs(d) > 26) { select(idx - Math.sign(d), true); y0 = e.clientY; }
    });
    sL.addEventListener('pointerup', e => {
      if (y0 !== null && moved < 8 && Date.now() - downT < 600) {
        const it = document.elementFromPoint(e.clientX, e.clientY);
        const row = it && it.closest && it.closest('.reel-item');
        if (row && row.dataset.more) openGrid();
        else if (row) select(+row.dataset.i, true);
      }
      y0 = null;
    });
    sL.addEventListener('lostpointercapture', () => { y0 = null; });
    video.addEventListener('ended', () => {
      if(idx===0) {select(0,false);studio?.selectTape('');}
      if (WORKS[idx].alfred) sR.classList.add('ended');
    });
    select(0, false);
    playWork = (i,stay=false) => {
      select(i, true);
      const [x, , width] = bboxOf(M.quads.screenR);
      if (!focusPoint && !stay) centerAt(x + width / 2);
    };
    setRoomMuted = muted => {
      vol = muted ? 0 : 3;
      paintVol();
    };
    const visibility = new IntersectionObserver(([entry]) => {
      if (!video.src || video.ended || modal.classList.contains('open')) return;
      if (entry.isIntersecting) video.play().catch(() => {});
      else if (!modal.classList.contains('video-modal') && !fsOn()) video.pause();
    }, { root: view, threshold: .08 });
    visibility.observe(sR);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) video.pause();
      else if (video.src && !video.ended && !modal.classList.contains('open')) {
        const r = sR.getBoundingClientRect();
        if (r.right > 0 && r.left < innerWidth) video.play().catch(() => {});
      }
    });

    const clock = () => {
      const d = new Date();
      $$('[data-clock]').forEach(e =>
        e.textContent = d.toLocaleTimeString('en-GB',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit'}));
    };
    clock(); setInterval(clock, 10000);
    const ctr = $('.ctr', sR);
    setInterval(() => {
      const t = (!video.src || video.paused) ? 0 : video.currentTime;
      ctr.textContent = Math.floor(t/3600) + ':' + String(Math.floor(t/60)%60).padStart(2,'0') +
                        ':' + String(Math.floor(t)%60).padStart(2,'0');
    }, 500);
  }

  /* ---- everything, at once ----------------------------------------------
     The reel is a deck: one tape at a time. This is the contact sheet. */
  let playWork = null, setRoomMuted = null;
  let selected=0;
  function openGrid() {studio?.gallery();}
  /* ---- the MIDI keyboard ------------------------------------------------
     Hit zones are not guessed: each pressed sprite was diffed against the
     resting one, so every zone is the key exactly as it was drawn. */
  const SEMI = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
  let AC = null;
  function tone(note) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
    } catch (e) { return; }
    const oct = +note.slice(1), semi = SEMI[note[0]] + (oct-1)*12;
    const f = 261.63 * Math.pow(2, semi/12), t = AC.currentTime;
    const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain();
    o.type = o2.type = 'triangle';
    o.frequency.value = f; o2.frequency.value = f * 1.004;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(g); o2.connect(g); g.connect(AC.destination);
    o.start(t); o2.start(t); o.stop(t+1.6); o2.stop(t+1.6);
  }
  function buildMidi(images, man) {
    const hit = document.createElement('div');
    hit.className = 'midihit';
    hit.style.cssText = `position:absolute;inset:0;z-index:${++z};pointer-events:none`;
    stage.appendChild(hit);
    let reset;
    const suffixes = ['', '-off'];
    const sprites = new Map();
    function loadKey(note) {
      if(sprites.has(note))return sprites.get(note);
      const pair = suffixes.map(suffix => {
        const sprite = new Image();
        sprite.src = roomArt('midi-' + note.toLowerCase() + suffix);
        return sprite;
      });
      sprites.set(note,pair);
      return pair;
    }
    const keys = man.keyOrder.filter(note => man.keys[note]);
    const centers = keys.map(note => man.keys[note][0] + man.keys[note][2] / 2);
    keys.forEach((note, i) => {
      const [x, y, width, height] = man.keys[note];
      const left = i === 0 ? x : (centers[i - 1] + centers[i]) / 2;
      const right = i === keys.length - 1 ? x + width : (centers[i] + centers[i + 1]) / 2;
      const b = document.createElement('button');
      b.className = 'key'; b.setAttribute('aria-label', note);
      b.style.position = 'absolute';
      place(b, left, y, right - left, height);
      b.addEventListener('pointerenter',()=>loadKey(note),{once:true});
      const hitKey = () => {
        if (studio?.key(note)) tone(note);
        loadKey(note).forEach((sprite, i) => {
          images[i].src = sprite.src;
        });
        clearTimeout(reset);
        reset = setTimeout(() => {
          images.forEach((img, i) => { img.src = roomArt('midi-default' + suffixes[i]); });
        }, 190);
      };
      b.addEventListener('click', hitKey);
      hit.appendChild(b);
    });
  }

  /* ---- overlays ---------------------------------------------------------- */
  const modal = $('.modal'), mBody = $('.modal .body'), mTitle = $('.modal h2'),
        mTTY = $('.modal .tty'), mFoot = $('.modal .foot');
  const chrome = $('.room-controls');
  const closeButton = $('.modal .x');
  let modalOpener = null, onModalClose = null;
  function openModal(tty, title, html, foot) {
    if (onModalClose) { onModalClose(); onModalClose=null; }
    if (!modal.classList.contains('open')) {
      modalOpener = document.activeElement;
      studio?.suspend(true);
    }
    modal.className='modal';
    mTTY.textContent = tty; mTitle.textContent = title;
    mBody.innerHTML = html; mFoot.innerHTML = foot || '';
    mBody.scrollTop = 0;
    modal.classList.add('open');
    modal.inert = false;
    modal.setAttribute('aria-hidden','false');
    closeButton.focus({ preventScroll: true });
    view.inert = chrome.inert = true;
  }
  function closeModal() {
    if(!modal.classList.contains('open'))return;
    if (onModalClose) onModalClose();
    onModalClose = null;
    modal.classList.remove('open', 'video-modal', 'bio-modal', 'art-modal');
    view.inert = chrome.inert = false;
    (modalOpener === document.body ? $('.works') : modalOpener)?.focus({ preventScroll: true });
    modal.inert = true;
    modal.setAttribute('aria-hidden','true');
    mBody.replaceChildren();mFoot.replaceChildren();
    studio?.suspend(false);
  }
  $('.modal .x').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if(fsOn())return;
    if (modal.classList.contains('open')) closeModal(); else studio?.reset();
  });
  // Full size, because the point of a drawing is the drawing.
  function openArt(art) {
    const file = art.image || art.slug + '.webp';
    openPhoto({ src: A + 'art/' + file, cap: art.title + ' — ' + art.kind });
  }
  function openPhoto(p) {
    const photo = `<div class="shot"><img src="${p.src}" alt="${esc(p.cap)}"></div>`;
    const bio = p.bio ? `<ul class="bio" aria-label="Bio">${p.bio.map(line => `<li>${esc(line)}</li>`).join('')}</ul>` : '';
    openModal('[img]', p.cap, bio ? `<div class="portrait">${photo}${bio}</div><h3 class="motto">Studying physics. Making things up.</h3><p class="intro">I'm Nathaniel Hu, a filmmaker and developer in Taipei. I draw, direct, edit and build tools. Sometimes all on the same project.</p>` : photo, bio ? '<button class="index-link" data-act="gallery">Selected work →</button><button class="index-link" data-act="contact">Contact ↗</button>' : '');
    modal.classList.toggle('bio-modal', !!bio);
    modal.classList.toggle('art-modal', !bio);
  }

  /* ---- the guestbook ----------------------------------------------------
     A real board now: a Netlify function writing to Netlify Blobs, so there
     is no third-party service and no key in the page. The last fetch is kept
     in localStorage purely so the note on the wall has something to show
     before the network answers — it is a cache, not the source of truth. */
  const CACHE = 'room-notes-cache';
  const API = location.hostname === 'nathu42.github.io'
    ? 'https://nathu05.netlify.app/api/guestbook'
    : '/api/guestbook';
  let board = [];
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE) || '[]');
    if (Array.isArray(saved)) board = saved.filter(entry => entry && typeof entry.text === 'string');
  } catch (e) {}

  const cache = list => {
    board = list;
    try { localStorage.setItem(CACHE, JSON.stringify(list.slice(-120))); } catch (e) {}
    if (window.__renderNote) window.__renderNote();
  };

  async function pullBoard() {
    try {
      const r = await fetch(API, { headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      if (d && Array.isArray(d.entries)) { cache(d.entries); return true; }
    } catch (e) { /* offline, or the function is not deployed yet */ }
    return false;
  }
  pullBoard();

  function openComments() {
    const draw = (note) => {
      if (!modal.classList.contains('open') || !log.isConnected) return;
      log.innerHTML = board.length
        ? board.slice(-60).map(m => `<div class="line"><span class="who">${esc(m.who || 'Anonymous')}</span>` +
            `<span class="txt">${esc(m.text)}</span></div>`).join('')
        : '<div class="empty">&gt; No entries yet.</div>';
      log.scrollTop = log.scrollHeight;
      const w = $('.note-warn', modal);
      if (w) w.textContent = note || '';
    };
    openModal('[tty1]', 'Guestbook', '<div class="log"></div>',
      `<form class="compose">
         <input name="who" placeholder="Name (optional)" maxlength="16" autocomplete="off"
                autocorrect="off" autocapitalize="off" spellcheck="false">
         <input name="text" placeholder="Leave a message…" maxlength="140" required autocomplete="off">
         <button type="submit">Post</button>
       </form>
       <p class="note-warn"></p>`);
    const log = $('.log', modal);
    draw('Connecting…');
    pullBoard().then(ok => draw(ok ? '' : 'Could not load the guestbook.'));

    $('.compose', modal).addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, text = f.text.value.trim();
      if (!text) return;
      const btn = $('button', f);
      btn.disabled = true; draw('Posting…');
      try {
        const r = await fetch(API, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ who: f.who.value.trim(), text })
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.ok && Array.isArray(d.entries)) {
          cache(d.entries); f.text.value = ''; draw('');
        } else if (r.status === 429) {
          draw('Wait a few seconds and try again.');
        } else {
          draw('Could not post: ' + (d.error || r.status));
        }
      } catch (err) {
        draw('Could not post. Check your connection.');
      }
      btn.disabled = false;
    });
  }

  /* ---- chrome ------------------------------------------------------------ */
  const fsBtn = $('.full');
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const root = document.documentElement;
  const enterFullscreen = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!enterFullscreen) fsBtn.hidden = true;
  fsBtn.addEventListener('click', async () => {
    try {
      if (fsOn()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await enterFullscreen.call(root);
    } catch {
      studio?.hint('Use your browser’s fullscreen control.');
    }
  });
  ['fullscreenchange','webkitfullscreenchange'].forEach(ev =>
    document.addEventListener(ev, () => {
      const roomFullscreen = (document.fullscreenElement || document.webkitFullscreenElement) === root;
      fsBtn.setAttribute('aria-pressed', String(roomFullscreen));
      fsBtn.title = roomFullscreen ? 'Exit fullscreen' : 'Fullscreen';
      requestAnimationFrame(() => fit(true));
    }));
  const snd = $('.sound');
  snd.addEventListener('click', () => {
    if (setRoomMuted) setRoomMuted(snd.getAttribute('aria-pressed') === 'true');
  });
})();
