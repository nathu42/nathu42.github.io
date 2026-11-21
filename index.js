/* ==========================================================================
   Nathaniel Hu — index behaviour
   One mechanic: a row opens, and its work grows out of the list. The same on
   a laptop and on a phone, which is the whole reason it is a disclosure and
   not a hover preview.
   ========================================================================== */
(function () {
  'use strict';
  const $  = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const light = (() => {
    const c = navigator.connection;
    return matchMedia('(max-width: 700px)').matches ||
           !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '') || c.effectiveType === '3g'));
  })();

  /* ---- power-on ------------------------------------------------------- */
  (function boot(){
    const el = $('.boot');
    if (!el) return;
    let seen = false;
    try { seen = sessionStorage.getItem('crt') === '1'; } catch (e) {}
    // Charming once, tiresome on every navigation back to the index.
    if (seen || reduced) { el.classList.add('done'); return; }
    try { sessionStorage.setItem('crt', '1'); } catch (e) {}
    // The shutters are opaque, so a animation that never runs — throttled
    // background tab, stylesheet that failed — would leave the page black for
    // good. This timer does not depend on the animation firing at all.
    setTimeout(() => el.classList.add('done'), 1800);
  })();

  /* Age is computed, never written down: a hard-coded number is wrong from
     the next birthday onward, on a page whose whole claim is precision. */
  (function age(){
    const el = $('[data-age]');
    if (!el) return;
    const b = new Date(2005, 7, 19), n = new Date();
    let a = n.getFullYear() - b.getFullYear();
    const m = n.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--;
    el.textContent = a;
  })();

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  const index = $('.index');
  const rows  = $$('.row', index);

  /* ---- media -------------------------------------------------------- */
  const mobilePath = p => p.replace(/(^|\/)media\//, '$1media/mobile/');

  function wake(panel){
    $$('video[data-src]', panel).forEach(v => {
      if (!v.src) {
        const local = light ? (v.dataset.mobileSrc || mobilePath(v.dataset.src)) : v.dataset.src;
        // A CDN copy when one exists: Cloudinary's 1080p transform of the
        // Alfred promos is 2.1MB against 6MB for the file in the repo.
        const cloud = light ? v.dataset.cloudMobileSrc : v.dataset.cloudSrc;
        // The desktop local file is the last resort because it always exists:
        // a blocked CDN and a missing light variant both land here.
        v.src = cloud || local;
        // A blocked CDN or missing light variant must never leave an empty box.
        v.addEventListener('error', () => {
          if (v.src !== new URL(v.dataset.src, document.baseURI).href) {
            v.src = v.dataset.src;
            if (panel.closest('.row.open') && !document.hidden) v.play().catch(() => {});
          }
        }, { once: true });
      }
      v.play().catch(() => {});
    });
  }
  function sleep(panel){ $$('video', panel).forEach(v => v.pause()); }

  /* ---- open / close -------------------------------------------------- */
  function setOpen(row, on){
    row.classList.toggle('open', on);
    $('.bar', row).setAttribute('aria-expanded', String(on));
    const panel = $('.panel', row);
    panel.inert = !on;
    if (on) wake(panel); else sleep(panel);
  }

  function toggle(row){
    const willOpen = !row.classList.contains('open');
    rows.forEach(r => { if (r !== row && r.classList.contains('open')) setOpen(r, false); });
    setOpen(row, willOpen);
    index.classList.toggle('busy', willOpen);

    // Bring the row to the top of the view, but only when it would otherwise
    // be pushed off — scrolling someone who can already see it is rude.
    if (willOpen) {
      const settle = reduced ? 0 : 160;
      setTimeout(() => {
        if (!row.classList.contains('open')) return;
        const r = row.getBoundingClientRect();
        if (r.top < 0 || r.top > innerHeight * 0.55) {
          row.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
      }, settle);
    }
  }

  rows.forEach(row => {
    $('.panel', row).inert = true;
    $('.bar', row).addEventListener('click', () => toggle(row));
  });

  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = rows.find(r => r.classList.contains('open'));
    if (open) { setOpen(open, false); index.classList.remove('busy'); }
  });

  /* Stop every video when the tab is hidden — a list of autoplaying clips
     left decoding in a background tab is just a battery drain. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) $$('video').forEach(v => v.pause());
    else { const open = rows.find(r => r.classList.contains('open')); if (open) wake($('.panel', open)); }
  });

  /* ---- the one control line ------------------------------------------ */
  const mmss = t => (isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '0:00');

  const quieten = except => {
    $$('video').forEach(o => { if (o !== except) o.muted = true; });
    $$('.snd').forEach(b => {
      const own = b.closest('figure, .work');
      if (own && $('video', own) === except) return;
      b.setAttribute('aria-pressed', 'false');
      b.textContent = b.dataset.off || 'Sound';
    });
  };

  /* Bound by the control line rather than by `.work`: the Alfred row's two
     promos sit in the product layout and never carried that class, so a sound
     button there had nothing to attach to. */
  $$('.ctl').forEach(ctl => {
    const host = ctl.closest('figure, .work');
    const v    = host && $('video', host);
    if (!v) return;
    const snd  = $('.snd', ctl);
    const seek = $('.seek', ctl);
    const fill = $('i', seek);
    const time = $('.time', ctl);

    // Muted is not a preference, it is the price of autoplay. The toggle is
    // there so the choice goes back to the viewer straight away.
    if (snd) snd.addEventListener('click', e => {
      e.stopPropagation();
      const turningOn = v.muted;
      // Two clips autoplay side by side in the Alfred row; both carrying
      // sound at once is just noise, so sound is exclusive to one clip.
      if (turningOn) quieten(v);
      v.muted = !turningOn;
      snd.setAttribute('aria-pressed', String(turningOn));
      snd.textContent = turningOn ? (snd.dataset.on || 'Sound on') : (snd.dataset.off || 'Sound');
      if (turningOn) v.play().catch(() => {});
    });

    const paint = () => {
      const p = v.duration ? (v.currentTime / v.duration) * 100 : 0;
      fill.style.setProperty('--p', p.toFixed(2) + '%');
      time.textContent = mmss(v.currentTime) + ' / ' + mmss(v.duration);
    };
    ['timeupdate', 'loadedmetadata', 'durationchange'].forEach(ev => v.addEventListener(ev, paint));

    seek.addEventListener('click', e => {
      e.stopPropagation();
      if (!v.duration) return;
      const r = seek.getBoundingClientRect();
      v.currentTime = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * v.duration;
      paint();
    });
  });
})();
