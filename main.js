/* ==========================================================================
   Nathaniel Hu — Portfolio motion engine
   Vanilla JS, no dependencies. Everything degrades gracefully.

   Design note: scroll is NEVER hijacked. All motion is driven from the native
   scroll position inside a single rAF loop, so trackpad/wheel/keyboard feel
   stays exactly as the OS intends while the page still moves a lot.
   ========================================================================== */
(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const $  = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const lerp  = (a, b, t) => a + (b - a) * t;


  /* ---- Cloudinary ----------------------------------------------------
     Serving from Cloudinary rather than the repo means the viewer gets a
     transcode sized for their device off a video CDN, so playback starts
     almost immediately instead of pulling a full-resolution file.

     Resolution order per video:
       1. data-cloud-src / data-cloud-mobile-src  (explicit, wins)
       2. CLOUD_MAP lookup by filename            (the uploaded library)
       3. the local file under media/             (always works)
     Anything not yet uploaded simply serves locally, and a failed CDN
     request falls back to the local file too — so this can never take the
     site down, and each upload just makes one more video faster.
     ------------------------------------------------------------------ */
  const CLOUD = 'a5oqfzne';
  const CLOUD_MAP = {
    'alfred-logo': ['1783452202', 'alfred-logo_a3rebo'],
    'breaking-bad': ['1783452203', 'breaking-bad_g8ovgo'],
    'cemetery-01': ['1783452203', 'cemetery-01_tw0fip'],
    'cemetery-02': ['1783452204', 'cemetery-02_ufuhhz'],
    'cemetery-03': ['1783452203', 'cemetery-03_ofd4ut'],
    'dodge': ['1783452204', 'dodge_zz6eso'],
    'explosion': ['1783452204', 'explosion_ovmrft'],
    'ironman-breakdown': ['1783452205', 'ironman-breakdown_ja0go9'],
    'ironman-final': ['1783452204', 'ironman-final_ao2nrx'],
    'logo-replace': ['1783452205', 'logo-replace_f4s1k2'],
    'mjolnir': ['1783452206', 'mjolnir_rjllxq'],
    'neon': ['1783452206', 'neon_g9rsr4'],
    'ofa-activate': ['1783452207', 'ofa-activate_tfcqls'],
    'water-01': ['1783452207', 'water-01_olmbhb'],
    'water-02': ['1783452208', 'water-02_tsxqly'],
    'water-03': ['1783452208', 'water-03_wjdblr'],
    'water-final': ['1783452209', 'water-final_to0xld']
  };

  const cloudURL = (src, light) => {
    const key = (src.split('/').pop() || '').replace(/\.[^.]+$/, '');
    const info = CLOUD_MAP[key];
    if (!info) return '';
    const t = light ? 'w_480,q_auto:low' : 'w_960,q_auto:good';
    return 'https://res.cloudinary.com/' + CLOUD + '/video/upload/' + t + '/v' + info[0] + '/' + info[1] + '.mp4';
  };

  /* ======================================================================
     0. Real viewport height (mobile browsers lie about 100vh)
     ====================================================================== */
  const setVH = () => document.documentElement.style.setProperty('--vh', window.innerHeight + 'px');
  setVH();
  window.addEventListener('resize', setVH);
  window.addEventListener('orientationchange', () => setTimeout(setVH, 120));

  /* ======================================================================
     1. PRELOADER
     Counts real asset progress where possible, then hands over to the page.
     ====================================================================== */
  function preloader() {
    const el = $('.preload');
    if (!el) return Promise.resolve();
    if (reduced) { el.remove(); return Promise.resolve(); }

    const num = $('.preload-num', el);
    const bar = $('.preload-bar', el);

    // Split the name into characters so they can cascade in
    const nameEl = $('.preload-name', el);
    if (nameEl && !nameEl.dataset.split) {
      nameEl.dataset.split = '1';
      nameEl.innerHTML = nameEl.textContent.split('').map((c, i) =>
        `<i style="animation-delay:${i * 0.03}s">${c === ' ' ? '&nbsp;' : c}</i>`).join('');
    }

    // Deliberately short and purely time-based. A preloader that waits on real
    // asset progress is the fastest way to make a portfolio feel broken: the
    // heavy assets here are lazy videos that are not wanted up front anyway.
    const DUR = 900;

    return new Promise(resolve => {
      let done = false;

      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(deadline);
        el.classList.add('gone');
        setTimeout(() => el.remove(), 650);
        resolve();
      };

      // Does NOT depend on requestAnimationFrame: rAF is throttled or halted
      // in background tabs, and a stalled rAF would leave the whole page
      // covered by an opaque overlay. This guarantees the curtain lifts.
      const deadline = setTimeout(finish, DUR + 500);

      const started = performance.now();
      (function tick() {
        if (done) return;
        const p = Math.min(1, (performance.now() - started) / DUR);
        const shown = Math.round(p * 100);
        if (num) num.textContent = String(shown).padStart(3, '0');
        if (bar) bar.style.width = shown + '%';
        if (p >= 1) { finish(); return; }
        requestAnimationFrame(tick);
      })();
    });
  }

  /* ======================================================================
     2. CUSTOM CURSOR
     ====================================================================== */
  function cursor() {
    if (isTouch || reduced) return;

    const ring = document.createElement('div'); ring.className = 'cursor';
    const dot  = document.createElement('div'); dot.className  = 'cursor-dot';
    const lab  = document.createElement('div'); lab.className  = 'cursor-label';
    document.body.append(ring, dot, lab);

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my;

    window.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      lab.style.left = mx + 'px';
      lab.style.top  = my + 'px';
    }, { passive: true });

    (function loop() {
      rx = lerp(rx, mx, 0.16);
      ry = lerp(ry, my, 0.16);
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      requestAnimationFrame(loop);
    })();

    // Hover states. data-cursor="VIEW" puts a word inside the ring.
    const hot = 'a, button, [data-cursor], input, textarea, summary';
    document.addEventListener('mouseover', e => {
      const t = e.target.closest(hot);
      if (!t) return;
      const label = t.getAttribute('data-cursor');
      if (label) {
        ring.classList.add('media');
        lab.textContent = label;
        lab.classList.add('on');
      } else {
        ring.classList.add('hot');
      }
    });
    document.addEventListener('mouseout', e => {
      const t = e.target.closest(hot);
      if (!t) return;
      ring.classList.remove('hot', 'media');
      lab.classList.remove('on');
    });
    document.addEventListener('mouseleave', () => { ring.style.opacity = '0'; dot.style.opacity = '0'; });
    document.addEventListener('mouseenter', () => { ring.style.opacity = ''; dot.style.opacity = ''; });
  }

  /* ======================================================================
     3. NAV — sticky behaviour + mobile panel
     ====================================================================== */
  function nav() {
    const bar = $('.nav-bar');
    const toggle = $('.nav-toggle');
    const panel = $('.nav-panel');

    if (toggle && panel) {
      const close = () => {
        toggle.classList.remove('open');
        panel.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      };
      toggle.addEventListener('click', () => {
        const open = !panel.classList.contains('open');
        toggle.classList.toggle('open', open);
        panel.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
      });
      $$('a', panel).forEach(a => a.addEventListener('click', close));
      window.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    }

    if (!bar) return;
    let last = window.scrollY;
    return function onScroll(y) {
      bar.classList.toggle('solid', y > 40);
      // Hide on the way down, reveal on the way up — but never over the hero.
      if (y > 220 && y > last + 4) bar.classList.add('hide');
      else if (y < last - 4) bar.classList.remove('hide');
      last = y;
    };
  }

  /* ======================================================================
     4. REVEALS
     ====================================================================== */
  function reveals() {
    // Split .rv-words into per-word spans so they can stagger up
    $$('.rv-words').forEach(el => {
      if (el.dataset.split) return;
      el.dataset.split = '1';
      const build = node => {
        const out = document.createDocumentFragment();
        node.childNodes.forEach(child => {
          if (child.nodeType === 3) {
            const words = child.textContent.split(/(\s+)/);
            words.forEach(w => {
              if (!w.trim()) { out.appendChild(document.createTextNode(w)); return; }
              const wrap = document.createElement('span');
              wrap.className = 'wd';
              const inner = document.createElement('i');
              inner.textContent = w;
              wrap.appendChild(inner);
              out.appendChild(wrap);
            });
          } else if (child.nodeType === 1) {
            const clone = child.cloneNode(false);
            clone.appendChild(build(child));
            out.appendChild(clone);
          }
        });
        return out;
      };
      const frag = build(el);
      el.innerHTML = '';
      el.appendChild(frag);
      // Stagger via inline delay so any word count works
      $$('.wd > i', el).forEach((i, n) => { i.style.transitionDelay = (n * 0.035) + 's'; });
    });

    const targets = $$('.rv, .rv-words, .rv-text, .rv-wipe, .stag');
    if (!('IntersectionObserver' in window) || reduced) {
      targets.forEach(el => el.classList.add('in', 'revealed'));
      return;
    }
    // The wipe curtain is an OPAQUE overlay, so anything that stops its
    // transition mid-way (a backgrounded tab freezing transitions, an
    // interrupted animation) would leave the media permanently covered. Once an
    // element has been revealed we take the curtain out of the picture on a
    // timer, independent of whether the transition actually ran.
    const retire = el => {
      if (!el.classList.contains('rv-wipe')) return;
      setTimeout(() => el.classList.add('revealed'), 1300);
    };

    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        retire(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(el => io.observe(el));
  }

  /* ======================================================================
     5. PARALLAX + SCROLL PROGRESS (single rAF, transform-only)
     ====================================================================== */
  function scrollFX() {
    const items = $$('[data-parallax]').map(el => ({
      el,
      amt: parseFloat(el.getAttribute('data-parallax')) || 0.12,
      y: 0
    }));
    const prog = $('.prog');
    const navScroll = nav();

    let ticking = false;
    let vh = window.innerHeight;
    window.addEventListener('resize', () => { vh = window.innerHeight; });

    const frame = () => {
      const y = window.scrollY || window.pageYOffset;
      let settling = false;

      if (prog) {
        const max = document.documentElement.scrollHeight - vh;
        prog.style.width = (max > 0 ? clamp(y / max, 0, 1) * 100 : 0) + '%';
      }
      if (navScroll) navScroll(y);

      if (!reduced) {
        const visible = items.map(it => [it, it.el.getBoundingClientRect()])
          .filter(([, r]) => r.bottom >= -200 && r.top <= vh + 200);
        for (const [it, r] of visible) {
          const centre = (r.top - it.y + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
          const target = -centre * it.amt * 100;
          const moving = Math.abs(target - it.y) > 0.15;
          const next = moving ? lerp(it.y, target, 0.15) : target;
          if (Math.abs(next - it.y) > 0.01) {
            it.y = next;
            it.el.style.transform = `translateY(${it.y.toFixed(2)}px)`;
          }
          settling ||= moving;
        }
      }

      ticking = settling;
      if (settling) requestAnimationFrame(frame);
    };

    const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    request();
  }

  /* ======================================================================
     6. MAGNETIC HOVER
     ====================================================================== */
  function magnetic() {
    if (isTouch || reduced) return;
    $$('[data-magnetic]').forEach(el => {
      const strength = parseFloat(el.getAttribute('data-magnetic')) || 0.3;
      let raf = null, cx = 0, cy = 0, tx = 0, ty = 0;

      const run = () => {
        cx = lerp(cx, tx, 0.18);
        cy = lerp(cy, ty, 0.18);
        el.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
        if (Math.abs(cx - tx) > 0.1 || Math.abs(cy - ty) > 0.1) raf = requestAnimationFrame(run);
        else raf = null;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(run); };

      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        tx = (e.clientX - (r.left + r.width / 2)) * strength;
        ty = (e.clientY - (r.top + r.height / 2)) * strength;
        kick();
      });
      el.addEventListener('mouseleave', () => { tx = 0; ty = 0; kick(); });
    });
  }

  /* ======================================================================
     7. HERO BACKGROUND WALL
     A drifting wall of work behind the name. Entries are either
     "video.mp4|poster.jpg" or a bare image path (drawings stay still).

     Two things this deliberately does NOT do:
     - It does not duplicate the list to fake a seamless loop. Duplicating
       means every video gets a second decoder, and a wall of ~20 clips would
       become ~40 simultaneously decoding videos. Instead each column holds
       its tiles once and drifts back and forth (`alternate`), which needs no
       copies at all.
     - It does not build columns that CSS is about to hide. A display:none
       column still downloads and decodes its videos, which is pure waste on
       a phone, so the column count is decided here rather than in a media
       query.
     ====================================================================== */
  function heroWall() {
    const host = $('.hero-bg');
    if (!host) return;

    const entries = (host.getAttribute('data-stills') || '')
      .split(',').map(s => s.trim()).filter(Boolean)
      .map(e => {
        const [a, b] = e.split('|').map(x => x.trim());
        return b ? { video: a, poster: b } : { poster: a };
      });
    if (!entries.length) return;

    // The wall is sized for the viewport it is built in. A window that changes
    // size afterwards — rotation, a resized window, or simply a viewport that
    // is not final when the script first runs — would otherwise be stuck with
    // the wrong column count AND the wrong resolution tier for the rest of the
    // session, which is exactly how a wall ends up looking soft on a big
    // screen. Rebuild when either of those tiers actually changes.
    const colsFor = w => (w <= 620 ? 4 : w <= 900 ? 5 : 5);
    const tierFor = w => (w <= 620 ? 'sm' : 'lg');
    let built = null;
    let teardown = null;
    let resizeTimer = 0;

    const onViewportChange = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const w = window.innerWidth;
        if (!built || colsFor(w) !== built.cols || tierFor(w) !== built.tier) build();
      }, 220);
    };
    window.addEventListener('resize', onViewportChange);
    // Rotating a phone is the case this exists for; some browsers report the
    // new size late, so re-check after orientationchange too.
    window.addEventListener('orientationchange', () => setTimeout(onViewportChange, 160));

    build();

    function build() {
    const w = window.innerWidth;
    if (teardown) teardown();
    host.querySelectorAll('.hero-col').forEach(c => c.remove());
    // More, narrower tiles on a phone: small tiles hide compression artefacts
    // in the older clips, and the wall reads as a mosaic rather than a few
    // big blurry panels.
    const cols = colsFor(w);

    // Budget for simultaneous decoders. Anything past the cap renders as its
    // poster, so the wall still looks full without melting a phone.
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const thrifty = reduced || (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '') || conn.effectiveType === '3g'));
    const videoBudget = thrifty ? 0 : (w <= 620 ? 6 : w <= 900 ? 10 : 14);

    const buckets = Array.from({ length: cols }, () => []);
    entries.forEach((e, i) => buckets[i % cols].push(e));

    // Each column must be TALLER than the hero or there is nothing to drift
    // through — with more columns the tiles get shorter, so the entry list on
    // its own can easily come up short. Columns are filled by cycling their
    // entries; anything past its first appearance renders as a still so a
    // repeat never costs a second video decoder.
    const gap = w <= 620 ? 8 : 14;
    host.style.gap = gap + 'px';
    const colW = (host.clientWidth - gap * (cols - 1) - 28) / cols;
    const tileH = colW * 5 / 4;                      // figures start at 4/5
    const heroH = ($('.hero') || host).clientHeight || window.innerHeight;

    // Never build from a degenerate measurement. A container that is not laid
    // out yet (zero width, hidden, a viewport still settling) makes tileH ~0,
    // and "fill the column" then resolves to thousands of tiles — enough DOM
    // to lock up the tab. Wait for a real measurement instead.
    if (!(colW > 20) || !(heroH > 80)) {
      requestAnimationFrame(() => { if (!built) build(); });
      return;
    }
    // Belt and braces: even with sane inputs, cap the tile count.
    built = { cols, tier: tierFor(w) };
    const perCol = Math.min(40, Math.max(4, Math.ceil((heroH * 2.0) / (tileH + gap))));

    let spent = 0;
    const wallVideos = [];

    buckets.forEach((bucket, ci) => {
      const col = document.createElement('div');
      col.className = 'hero-col';
      const inner = document.createElement('div');
      inner.className = 'hero-col-inner';

      const seen = new Set();
      const fill = Array.from({ length: perCol }, (_, n) => {
        const e = bucket[n % bucket.length];
        const first = !seen.has(e);
        seen.add(e);
        return first ? e : { poster: e.poster };   // repeat → still
      });

      fill.forEach(e => {
        const fig = document.createElement('figure');
        if (e.video && spent < videoBudget) {
          spent += 1;
          const v = document.createElement('video');
          // Phones get the half-size encode of the same clip.
          const srcFor = p => (tierFor(w) === 'sm' ? p.replace(/(^|\/)media\/wall\//, '$1media/mobile/wall/') : p);
          v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
          v.setAttribute('muted', ''); v.setAttribute('loop', '');
          v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
          v.preload = 'auto';
          v.poster = e.poster;
          v.src = srcFor(e.video);
          // Let the tile take the clip's own shape. Forcing 16:9 footage into a
          // 4:5 box means object-fit:cover upscales it ~1.35x AND throws away
          // half its width — which is what made the wall look soft. Matching
          // the aspect means the source is downscaled instead of stretched.
          v.addEventListener('loadedmetadata', () => {
            if (v.videoWidth && v.videoHeight) {
              fig.style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight;
              scheduleDrift();
            }
          }, { once: true });
          // A clip that will not load quietly leaves its poster showing.
          v.addEventListener('error', () => {
            const img = document.createElement('img');
            img.src = e.poster; img.alt = ''; img.decoding = 'async';
            v.replaceWith(img);
          }, { once: true });
          fig.appendChild(v);
          wallVideos.push(v);
        } else {
          const img = document.createElement('img');
          img.src = e.poster; img.alt = '';
          img.loading = ci < 2 ? 'eager' : 'lazy';
          img.decoding = 'async';
          img.addEventListener('load', () => {
            if (img.naturalWidth && img.naturalHeight) {
              fig.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight;
              scheduleDrift();
            }
          }, { once: true });
          fig.appendChild(img);
        }
        inner.appendChild(fig);
      });

      col.appendChild(inner);
      host.appendChild(col);
    });

    // Drift: measure how far each column can travel, then animate between the
    // two ends. Columns get different durations and a negative delay so they
    // never move in lockstep.
    // Every column drifts at the SAME speed. Giving each column a fixed
    // duration instead would make them move at different speeds, because they
    // do not all travel the same distance — so the duration is derived from
    // the distance. Columns are desynchronised with a negative delay, which
    // shifts their phase without touching their speed.
    const PX_PER_SEC = 15;
    let driftPending = 0;
    const scheduleDrift = () => {
      clearTimeout(driftPending);
      driftPending = setTimeout(() => setDrift(), 120);
    };
    const setDrift = () => {
      const columns = $$('.hero-col', host);
      columns.forEach((col, i) => {
        const inner = $('.hero-col-inner', col);
        const travel = Math.max(0, inner.scrollHeight - col.clientHeight);
        if (travel < 12) { inner.style.animationName = 'none'; return; }
        const dur = travel / PX_PER_SEC;
        inner.style.animationName = 'drift';
        inner.style.setProperty('--shift', (-travel) + 'px');
        inner.style.animationDuration = dur.toFixed(2) + 's';
        // Golden-ratio stagger. An even spread over the cycle would make pairs
        // of columns mirror each other (same position, opposite direction),
        // because `alternate` runs out-and-back; this spreads the phases with
        // no such symmetry.
        const phase = ((i * 0.6180339887) % 1) * dur * 2;
        inner.style.animationDelay = (-phase).toFixed(2) + 's';
      });
    };
    // Wait for layout, and again once images have arrived and changed heights.
    requestAnimationFrame(setDrift);
    window.addEventListener('load', setDrift);
    window.addEventListener('resize', setDrift);
    const dropDriftHooks = () => {
      window.removeEventListener('load', setDrift);
      window.removeEventListener('resize', setDrift);
      clearTimeout(driftPending);
    };

    if (!wallVideos.length) { teardown = dropDriftHooks; return; }

    const playAll  = () => wallVideos.forEach(v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); });
    const pauseAll = () => wallVideos.forEach(v => v.pause());

    // The wall only exists on the first screen. Once the hero is scrolled
    // past there is nothing to see, so stop decoding entirely.
    const hero = $('.hero');
    let io = null;
    if (hero && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(es => {
        es.forEach(e => (e.isIntersecting ? playAll() : pauseAll()));
      }, { threshold: 0.01 });
      io.observe(hero);
    } else {
      playAll();
    }
    const onVis = () => (document.hidden ? pauseAll() : playAll());
    document.addEventListener('visibilitychange', onVis);
    ['touchstart', 'pointerdown'].forEach(ev => window.addEventListener(ev, playAll, { passive: true, once: true }));

    // Releasing the old wall matters: without this a rebuild would leave the
    // previous set of videos decoding forever, off-screen.
    teardown = () => {
      dropDriftHooks();
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      wallVideos.forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
      teardown = null;
    };
    }
  }

  /* ======================================================================
     8. TICKER — duplicate content so the -50% loop is seamless
     ====================================================================== */
  function tickers() {
    $$('.ticker-row').forEach(row => {
      if (row.dataset.doubled) return;
      row.dataset.doubled = '1';
      row.innerHTML = row.innerHTML + row.innerHTML;
    });
  }

  /* ======================================================================
     9. LAZY VIDEO AUTOPLAY
     Loads only when visible, pauses when not, falls back to a tap-to-play
     affordance when the browser refuses autoplay (iOS Low Power Mode).
     ====================================================================== */
  function videos() {
    const vids = $$('video[data-src]');
    if (!vids.length) return;

    const mobileQ = window.matchMedia('(max-width: 700px)');
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const visible = new Set();

    const wantsLight = () => {
      const slow = conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '') || conn.effectiveType === '3g');
      return mobileQ.matches || !!slow;
    };
    const mobilePath = src => src.replace(/(^|\/)media\//, '$1media/mobile/');

    const makeBar = video => {
      const host = video.closest('.film-media, .card-media, .shot, .door-media, .featured-media');
      if (!host || host.querySelector('.vbar')) return;
      const bar = document.createElement('div');
      bar.className = 'vbar';
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<i></i>';
      host.appendChild(bar);
      video._bar = bar.firstElementChild;
      video._barWrap = bar;
    };

    const buffered = v => {
      if (!isFinite(v.duration) || v.duration <= 0 || !v.buffered.length) return 0;
      let end = 0;
      for (let i = 0; i < v.buffered.length; i++) end = Math.max(end, v.buffered.end(i));
      return Math.min(end / v.duration, 1);
    };

    const paint = v => {
      if (!v._bar) return;
      const b = buffered(v);
      const ready = v.readyState >= 3 ? 0.9 : v.readyState >= 2 ? 0.65 : 0.2;
      const playing = !v.paused && !v.ended && v.readyState >= 3;
      const full = (b >= 0.98 || v.readyState >= 4) && playing;
      v._bar.style.width = (full ? 100 : Math.round(Math.max(b * 0.95, ready) * 100)) + '%';
      v._barWrap.classList.toggle('done', full);
    };

    const play = v => {
      v.muted = true; v.defaultMuted = true; v.playsInline = true;
      const p = v.play();
      if (p && p.catch) p.catch(() => v.closest('.film-media, .card-media, .shot, .door-media')?.classList.add('needs-tap'));
    };

    const load = v => {
      if (!v._wired) {
        v._wired = true;
        v.muted = true; v.defaultMuted = true; v.playsInline = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
        makeBar(v);
        ['loadedmetadata', 'progress', 'canplay', 'canplaythrough', 'playing', 'timeupdate', 'waiting']
          .forEach(ev => v.addEventListener(ev, () => paint(v)));
      }
      if (v.src) return;
      const desktop = v.dataset.src;
      const light = wantsLight();
      const local = light ? (v.dataset.mobileSrc || mobilePath(desktop)) : desktop;
      const cloud = (light ? v.dataset.cloudMobileSrc : v.dataset.cloudSrc) || cloudURL(desktop, light);

      const candidates = [...new Set([cloud, local, desktop].filter(Boolean))];
      v.preload = 'metadata';
      v.src = candidates.shift();
      v.addEventListener('error', () => {
        if (!candidates.length) return;
        v.src = candidates.shift();
        if (visible.has(v) && !document.hidden) play(v);
      });
    };

    // Some browsers only allow playback after a user gesture — retry on any.
    const retry = () => visible.forEach(v => { if (v.src && v.paused) { v.closest('.film-media, .card-media, .shot, .door-media')?.classList.remove('needs-tap'); play(v); } });
    window.addEventListener('pointerdown', retry, { passive: true });

    if (!('IntersectionObserver' in window)) {
      vids.forEach(v => { load(v); visible.add(v); play(v); });
      return;
    }

    // Anything marked data-eager starts fetching straight away instead of
    // waiting to scroll into view, so the hero pieces are already moving by
    // the time you reach them — a still poster is not what we want people to
    // land on.
    vids.filter(v => v.hasAttribute('data-eager')).forEach(v => { load(v); play(v); });

    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        const v = e.target;
        if (e.isIntersecting) { visible.add(v); load(v); play(v); }
        else { visible.delete(v); v.pause(); }
      });
    }, { rootMargin: '120px 0px', threshold: 0.1 });
    vids.forEach(v => io.observe(v));

    // Stop everything while the tab is hidden — saves battery.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) vids.forEach(v => v.pause());
      else retry();
    });
  }

  /* ======================================================================
     10. LIGHTBOX PLAYER
     Any [data-play] element opens its video full-screen, with sound.
     ====================================================================== */
  function lightbox() {
    const triggers = $$('[data-play]');
    if (!triggers.length) return;

    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Video player');
    lb.innerHTML = `
      <button class="lb-close" aria-label="Close player"></button>
      <div class="lb-stage">
        <video controls playsinline preload="none"></video>
        <div class="lb-cap"><h4></h4><p></p></div>
        <a class="lb-ext" target="_blank" rel="noopener">View on Instagram ↗</a>
      </div>`;
    document.body.appendChild(lb);

    const stage = $('.lb-stage', lb);
    const video = $('video', lb);
    const capT  = $('.lb-cap h4', lb);
    const capP  = $('.lb-cap p', lb);
    const ext   = $('.lb-ext', lb);
    let lastFocus = null;

    const open = trigger => {
      lastFocus = trigger;
      const localSrc = trigger.getAttribute('data-play');
      // Full-length pieces benefit most from the CDN — they are the big files.
      const src = trigger.getAttribute('data-cloud-play') || cloudURL(localSrc, false) || localSrc;
      const title = trigger.getAttribute('data-title') || '';
      const meta  = trigger.getAttribute('data-meta') || '';
      const link  = trigger.getAttribute('data-link') || '';
      const wide  = trigger.getAttribute('data-wide') === '1';

      stage.classList.toggle('wide', wide);
      video.src = src;
      video.currentTime = 0;
      video.onerror = () => { if (video.src !== new URL(localSrc, document.baseURI).href) { video.src = localSrc; video.play().catch(() => {}); } };
      capT.textContent = title;
      capP.textContent = meta;
      if (link) { ext.href = link; ext.style.display = ''; } else { ext.style.display = 'none'; }

      lb.classList.add('open');
      document.body.classList.add('lb-lock');
      video.play().catch(() => {});
      $('.lb-close', lb).focus();
    };

    const close = () => {
      lb.classList.remove('open');
      document.body.classList.remove('lb-lock');
      video.pause();
      // Release the file after the fade so the network request stops
      setTimeout(() => { if (!lb.classList.contains('open')) { video.removeAttribute('src'); video.load(); } }, 500);
      if (lastFocus) lastFocus.focus();
    };

    triggers.forEach(t => {
      t.addEventListener('click', e => { e.preventDefault(); open(t); });
      // Anchors are already keyboard-activatable; non-anchors need help.
      if (t.tagName !== 'A' && t.tagName !== 'BUTTON') {
        t.setAttribute('tabindex', '0');
        t.setAttribute('role', 'button');
        t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(t); } });
      }
    });
    $('.lb-close', lb).addEventListener('click', close);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && lb.classList.contains('open')) close(); });
  }

  /* ======================================================================
     11. CURRENT YEAR
     ====================================================================== */
  function year() {
    $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
  }

  /* ======================================================================
     BOOT
     ====================================================================== */
  function boot() {
    heroWall();
    tickers();
    year();
    cursor();
    magnetic();
    lightbox();
    videos();
    reveals();
    scrollFX();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { preloader(); boot(); });
  } else {
    preloader(); boot();
  }
})();
