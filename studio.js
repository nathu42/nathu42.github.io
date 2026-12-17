'use strict';
function buildStudio(ctx) {
  const {
    stage,
    view,
    man,
    L,
    WORKS,
    addHotspot,
    addLightingLayer: layer,
    place,
    camera,
    centerAt,
    getFocus,
    openModal,
    closeModal,
    openPhoto,
    openArt,
    openComments,
    modal,
    BIO,
    reduced,
    play,
    onClose,
    current,
    muted,
  } = ctx;
  const $ = (s, r = document) => r.querySelector(s);
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const art = (slug) => $('[data-layer="' + slug + '"]');
  const display = $('#sR'),
    monitor = $('#sR video'),
    notice = $('.toast');
  const small = () => innerWidth < 821 || innerHeight < 510;
  const byFile = (file) => projects.find((p) => p.cuts?.some(([id]) => id === file));
  const screen = [2707, 893, 850, 795],
    desk = [2448, 1160, 1760, 1130],
    wall = [4080, 319, 1660, 990];
  const open = (type, id, name, body, foot = '') => {
    openModal(id, name, body, foot);
    modal.classList.add(type);
  };
  const action = (id, label) => '<button data-act="' + id + '">' + label + '</button>';
  const link = (url, label) =>
    '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + ' ↗</a>';
  const back = () => action('gallery', '← Work') + action('contact', 'Contact ↗');
  let hintTimer,
    sky = 0,
    lastFile = '',
    restore = false;
  function hint(text, ms = 2600) {
    notice.textContent = text;
    notice.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => notice.classList.remove('show'), ms);
  }
  function suspend(on) {
    if (on) {
      restore = !monitor.paused;
      monitor.pause();
      notice.classList.remove('show');
    } else if (restore && !document.hidden) {
      restore = false;
      monitor.play().catch(() => {});
    }
    if (mix) mix.gain.setTargetAtTime(on ? 0.12 : 1, ac.currentTime, 0.12);
  }
  function reset() {
    if (modal.classList.contains('open')) closeModal();
    if (stage.classList.contains('drawing')) breakdown(false);
    if (gravityActive) gravity(false);
    camera(null);
  }
  function gallery(filter = 'Selected') {
    const categories = [
      'Selected',
      'All',
      'Production',
      'Film',
      'Motion',
      'VFX',
      'Development',
      'Illustration',
      'Experiments',
    ];
    const cards = projects.filter((p, i) =>
      filter === 'Selected'
        ? i < 6
        : filter === 'All' ||
          p.field === filter ||
          (filter === 'Motion' && p.id === 'alfred') ||
          (filter === 'VFX' && ['peeta', 'green', 'frank'].includes(p.id)),
    );
    const images = ['Illustration', 'All'].includes(filter) ? man.art : [];
    const grid =
      cards
        .map(
          (p) =>
            '<button class="project" data-project="' +
            p.id +
            '">' +
            (p.cuts
              ? '<img src="' +
                (p.cover ? 'posters/selected/' + p.cover : 'posters/' + p.cuts[0][0]) +
                '.jpg" alt="">'
              : '<span class="str-poster"><span>STR NETWORK<br>PRODUCTION</span><strong>12</strong></span>') +
            '<b>' +
            p.title +
            ' ↗</b><small>' +
            p.role +
            '</small></button>',
        )
        .join('') +
      images
        .map(
          (a) =>
            '<button class="project drawing-card" data-piece="' +
            a.slug +
            '"><img loading="lazy" src="img/room2/art/wall/' +
            a.slug +
            '.webp" alt=""><b>' +
            a.title +
            '</b><small>' +
            a.kind +
            '</small></button>',
        )
        .join('');
    const archive = {
      Film: 'video',
      Motion: 'motion',
      VFX: 'motion',
      Development: 'dev',
      Illustration: 'art',
      Production: 'production',
    };
    const more = Object.entries(archive)
      .filter(([k]) => filter === k || (filter === 'All' && k !== 'VFX'))
      .map(
        ([k, v]) => '<a href="' + v + '.html">' + (k === 'Motion' ? 'Motion & VFX' : k) + ' archive ↗</a>',
      )
      .join('');
    open(
      'gallery-modal',
      '[01]',
      'Work',
      '<div class="sheet-title"><h3>' +
        (filter === 'Selected' ? 'Selected work' : 'Archive') +
        '</h3>' +
        action('watch', '▶ Showreel &nbsp; 00:26') +
        '</div>' +
        '<div class="filters">' +
        categories
          .map(
            (k) =>
              '<button aria-pressed="' + (filter === k) + '" data-filter="' + k + '">' + k + '</button>',
          )
          .join('') +
        '</div>' +
        '<div class="projects">' +
        grid +
        '</div><div class="more-links">' +
        more +
        (filter === 'All' ? action('lab', 'Experiments ↗') : '') +
        '</div>',
      '<a href="list.html">Work index ↗</a>' + action('contact', 'Contact ↗'),
    );
    $('.body', modal).onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.filter) b.dataset.filter === 'Experiments' ? lab() : gallery(b.dataset.filter);
      if (b.dataset.project) project(projects.find((p) => p.id === b.dataset.project));
      if (b.dataset.piece) {
        openArt(man.art.find((a) => a.slug === b.dataset.piece));
        $('.foot', modal).innerHTML = action('art', '← Illustrations');
      }
    };
    onClose(() => {
      $('.body', modal).onclick = null;
    });
  }
  const media = (file) => {
    const tape = WORKS.find((w) => w.file === file);
    return small() && tape?.m ? tape.m : 'media/' + file + '.mp4';
  };
  function project(p, first = 0, fromRoom = false) {
    if (p.id === 'production') {
      location.assign('production.html');
      return;
    }
    const [file] = p.cuts[first],
      tape = WORKS.find((w) => w.file === file);
    const ext = p.link ? link(...p.link) : tape?.ig ? link(tape.ig, 'Instagram') : '';
    const buttons =
      p.cuts
        .map(
          ([, name], i) =>
            '<button data-cut="' + i + '" aria-pressed="' + (i === first) + '">' + name + '</button>',
        )
        .join('') + (p.id === 'water' ? '<button data-cut="compare">Compare</button>' : '');
    open(
      'case-modal',
      '[play]',
      p.title,
      '<div class="case-grid"><div class="case-film"><div class="player"></div><div class="cuts">' +
        buttons +
        '</div></div>' +
        '<div class="story"><span>' +
        p.field +
        '</span><h3>' +
        p.title +
        '</h3><b>' +
        p.role +
        '</b>' +
        '<h4>Brief</h4><p>' +
        p.brief +
        '</p><h4>Process</h4><p>' +
        p.process +
        '</p><h4>Result</h4><p>' +
        p.result +
        '</p>' +
        '<div class="more-links">' +
        ext +
        (p.id === 'alfred' ? '<a href="dev.html">Development ↗</a>' : '') +
        '</div></div></div>',
      back() + (tape ? '<button data-room="' + file + '">Play in room ↗</button>' : ''),
    );
    const player = $('.player', modal);
    function clear() {
      all('video', player).forEach((v) => {
        v.onerror = null;
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
      player.replaceChildren();
    }
    function cut(index) {
      clear();
      const compare = index === 'compare',
        key = compare ? 'water-final' : p.cuts[index][0];
      player.className = 'player' + (compare ? ' compare' : '');
      const v = document.createElement('video');
      v.controls = !compare;
      v.playsInline = true;
      v.loop = compare || !['greenlantern', 'frank', 'okinawa', 'showreel'].includes(key);
      v.poster = 'posters/' + key + '.jpg';
      v.muted = muted() || compare;
      v.src = media(key);
      v.onloadedmetadata = () => {
        if (fromRoom && key === lastFile && monitor.currentTime < v.duration)
          v.currentTime = monitor.currentTime;
        fromRoom = false;
      };
      v.onerror = () => {
        if (v.src.includes('/mobile/')) {
          v.src = 'media/' + key + '.mp4';
          v.play().catch(() => {});
        } else if (v.isConnected) {
          const msg = document.createElement('p');
          msg.textContent = 'Video unavailable.';
          msg.append(' ');
          const retry = document.createElement('button');
          retry.textContent = 'Retry ↻';
          retry.onclick = () => cut(index);
          msg.append(retry);
          player.append(msg);
        }
      };
      player.append(v);
      v.play().catch(() => {});
      if (compare) {
        // Use a common, held plate. The simulation tests have different durations.
        const plate = document.createElement('img');
        plate.src = 'posters/water-01.jpg';
        plate.alt = 'Original lighter plate';
        player.append(plate);
        const slider = document.createElement('input');
        slider.type = 'range';
        slider.value = 50;
        slider.setAttribute('aria-label', 'Plate / final split');
        slider.oninput = () => player.style.setProperty('--split', slider.value + '%');
        slider.oninput();
        player.append(slider);
      }
      all('[data-cut]', modal).forEach((b) =>
        b.setAttribute('aria-pressed', String(index) === b.dataset.cut),
      );
      const send = $('[data-room]', modal);
      if (send) send.dataset.room = WORKS.some((w) => w.file === key) ? key : file;
    }
    $('.cuts', modal).onclick = (e) => {
      if (e.target.dataset.cut != null) cut(e.target.dataset.cut);
    };
    cut(first);
    onClose(clear);
  }
  function watch(index = 0, inRoom = false) {
    const w = WORKS[index],
      p = byFile(w.file);
    if (p)
      return project(
        p,
        p.cuts.findIndex(([k]) => k === w.file),
        inRoom,
      );
    open(
      'cinema',
      '[00]',
      'Showreel 2026',
      '<video controls playsinline poster="posters/showreel.jpg"></video>',
      back() + action('tape', 'Play in room ↗'),
    );
    const v = $('video', modal);
    v.muted = muted();
    v.src = media('showreel');
    v.onerror = () => {
      if (v.src.includes('/mobile/')) {
        v.src = 'media/showreel.mp4';
        v.play().catch(() => {});
      }
    };
    if (inRoom) v.currentTime = monitor.currentTime;
    v.play().catch(() => {});
    onClose(() => {
      v.onerror = null;
      v.pause();
      v.removeAttribute('src');
      v.load();
    });
  }
  function roomPlay(file) {
    const i = WORKS.findIndex((w) => w.file === file);
    if (i < 0) return;
    restore = false;
    closeModal();
    camera(null);
    play(i);
  }
  function contact() {
    open(
      'contact-modal',
      '[mail]',
      'Contact',
      '<h3>Let’s make something.</h3><p>Taipei, Taiwan</p><div class="contacts">' +
        '<a href="mailto:nathanielcoop3.14159@gmail.com">nathanielcoop3.14159@gmail.com ↗</a>' +
        link('https://www.instagram.com/neil_e_mc2/', 'Instagram · @neil_e_mc2') +
        link('https://www.instagram.com/neil_art_art/', 'Drawings · @neil_art_art') +
        link('https://www.instagram.com/ntnu_strong/', 'Club · @ntnu_strong') +
        '</div>',
      action('notes', 'Guestbook ↗') + action('gallery', 'Selected work ↗'),
    );
  }
  function guide() {
    open(
      'guide-modal',
      '[?]',
      'Inside the room',
      '<h3>Look around.</h3><p>Drag sideways to explore. Tap objects or choose a view. Double-tap an empty spot to pull back.</p><div class="commands">' +
        [
          ['door', 'Door'],
          ['desk', 'Desk & MIDI'],
          ['screen', 'Monitors'],
          ['wall', 'Art wall'],
          ['box', 'Box'],
          ['notes', 'Guestbook'],
          ['break', 'B · Breakdown'],
          ['gravity', 'G · Gravity'],
          ['time', 'Light · ' + ['Taipei', 'Night', 'Dawn', 'Day', 'Dusk'][sky]],
          ['bin', 'Trash'],
        ]
          .map(([a, b]) => action(a, b))
          .join('') +
        '</div><p>Try C – E – G – C on the little keyboard.</p>',
      action('home', '← Room') + action('lab', 'The Lab ↗'),
    );
  }
  function bin() {
    open(
      'guide-modal',
      '[bin]',
      'Trash',
      '<h3>Final. Probably.</h3><p>Five passes from the workbench.</p><div class="contacts">' +
        ['final', 'final_final', 'final_final_v7', 'final_REAL', 'final_REAL_use_this_one']
          .map((t, i) => '<button data-test="' + i + '">' + t + '.mp4 ↗</button>')
          .join('') +
        '</div>',
      action('lab', 'The Lab ↗'),
    );
  }
  function experiment(i) {
    const files = [
      'water-01',
      'water-02',
      'water-03',
      'ironman-breakdown',
      'water-final',
      'neon',
      'logo-replace',
      'cemetery-02',
    ];
    const titles = [
      'Lighter plate',
      'Fluid mesh',
      'Particles',
      'Suit breakdown',
      'Water test',
      'Neon study',
      'Tracking study',
      'Cemetery',
    ];
    const v = files[i];
    open(
      'cinema',
      '[test]',
      titles[i],
      '<video muted autoplay controls loop playsinline src="media/' + v + '.mp4"></video>',
      action('bin', '← Trash') + action('lab', 'The Lab ↗'),
    );
    const video = $('video', modal);
    onClose(() => video.pause());
  }
  function lab() {
    open(
      'lab-modal',
      '[02]',
      'The Lab',
      '<h3>Gravity studies</h3><p>Drag the bob and let go. Change gravity mid-swing.</p><canvas width="920" height="380" aria-label="Interactive pendulum"></canvas>' +
        '<label>Gravity <input type="range" min="0" max="25" step=".1" value="9.8"><output>9.8 m/s²</output></label>' +
        '<div class="commands">' +
        action('gravity', 'Zero G in the room ↗') +
        action('break', 'Room breakdown ↗') +
        '<button data-test="1">Fluid mesh ↗</button><button data-test="5">Neon study ↗</button><button data-test="6">Tracking ↗</button><button data-test="7">Cemetery ↗</button>' +
        '<a href="dev.html#tools">FrameVault · WIP ↗</a>' +
        action('bin', 'Trash ↗') +
        '</div>',
      back(),
    );
    const c = $('canvas', modal),
      g = c.getContext('2d'),
      slider = $('input', modal),
      out = $('output', modal);
    let a = 0.98,
      v = 0,
      drag = false,
      prev = performance.now(),
      frame,
      trail = [];
    slider.oninput = () => (out.value = (+slider.value).toFixed(1) + ' m/s²');
    const move = (e) => {
      const b = c.getBoundingClientRect();
      a = Math.atan2(
        ((e.clientX - b.left) * 920) / b.width - 460,
        ((e.clientY - b.top) * 380) / b.height - 49,
      );
      v = 0;
      trail = [];
    };
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      drag = true;
      move(e);
    };
    c.onpointermove = (e) => {
      if (drag) move(e);
    };
    c.onlostpointercapture = () => (drag = false);
    function tick(now) {
      const dt = Math.min(0.035, (now - prev) / 1000);
      prev = now;
      if (!drag) {
        v += (-Number(slider.value) * Math.sin(a) * dt) / 1.8;
        v *= Math.exp(-0.052 * dt);
        a += v * dt;
      }
      const x = 460 + 258 * Math.sin(a),
        y = 49 + 258 * Math.cos(a);
      g.clearRect(0, 0, 920, 380);
      g.strokeStyle = '#bcd2f2';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(460, 49);
      g.lineTo(x, y);
      g.stroke();
      trail.push([x, y]);
      if (trail.length > 45) trail.shift();
      g.fillStyle = '#ffca67';
      trail.forEach(([u, w], i) => {
        g.globalAlpha = i / 65;
        g.fillRect(u, w, 4, 4);
      });
      g.globalAlpha = 1;
      for (const [u, w, r] of [
        [460, 49, 6],
        [x, y, 23],
      ]) {
        g.beginPath();
        g.arc(u, w, r, 0, Math.PI * 2);
        g.fill();
      }
      frame = requestAnimationFrame(tick);
    }
    tick(prev);
    onClose(() => cancelAnimationFrame(frame));
  }
  // A three-channel room mix. No audio context or ambient loops before opt-in.
  let ac, mix, noise, air;
  function audio(on) {
    if (!on) {
      if (ac) ac.suspend().catch(() => {});
      return;
    }
    if (ac) {
      ac.resume().catch(() => {});
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ac = new Audio();
    mix = ac.createGain();
    mix.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    air = ac.createStereoPanner?.() || ac.createGain();
    air.connect(mix);
    const bg = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain();
    bg.buffer = noise;
    bg.loop = true;
    filter.frequency.value = 350;
    gain.gain.value = 0.047;
    bg.connect(filter).connect(gain).connect(air);
    bg.start();
    const fan = ac.createOscillator(),
      hum = ac.createGain();
    fan.frequency.value = 73;
    hum.gain.value = 0.007;
    fan.connect(hum).connect(air);
    fan.start();
    const lfo = ac.createOscillator(),
      depth = ac.createGain();
    lfo.frequency.value = 0.075;
    depth.gain.value = 155;
    lfo.connect(depth).connect(filter.frequency);
    lfo.start();
    sound('start');
  }
  function sound(kind, pan = 0) {
    if (!ac || muted() || document.hidden) return;
    const [hz, duration, amp] = {
      door: [540, 0.74, 0.08],
      paper: [2600, 0.22, 0.044],
      switch: [1300, 0.058, 0.115],
      tape: [880, 0.24, 0.08],
      start: [650, 0.29, 0.039],
      tap: [1620, 0.065, 0.034],
    }[kind];
    const t = ac.currentTime,
      g = ac.createGain(),
      p = ac.createStereoPanner?.() || ac.createGain();
    if (p.pan) p.pan.value = pan;
    g.connect(p).connect(mix);
    const src = kind === 'start' ? ac.createOscillator() : ac.createBufferSource();
    if (src.buffer !== undefined) src.buffer = noise;
    else src.frequency.value = hz;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.frequency.exponentialRampToValueAtTime(hz * 0.39, t + duration);
    src.connect(filter).connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.start();
    src.stop(t + duration);
  }
  let phrase = '';
  function key(note) {
    phrase = (phrase + note[0]).slice(-4);
    if (phrase === 'CEGC') {
      phrase = '';
      breakdown(!stage.classList.contains('drawing'));
    }
    if (muted()) {
      $('.sound').click();
    }
    return !muted();
  }
  function notes(entries) {
    const block = $('.sticky');
    if (!block) return;
    block.replaceChildren();
    for (const n of entries.slice(-3)) {
      const msg = document.createElement('span');
      msg.textContent = String(n.text).slice(0, 30);
      const days = (Date.now() - Number(n.at || Date.now())) / 86400000;
      msg.style.background = 'hsl(' + Math.max(36, 55 - days / 3) + ' 74% 77%)';
      block.append(msg);
    }
  }
  function time() {
    const now = new Date().toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Taipei',
      hour: '2-digit',
      minute: '2-digit',
    });
    const hr = Number(now.slice(0, 2));
    stage.dataset.sky =
      ['', 'night', 'dawn', 'day', 'dusk'][sky] ||
      (hr < 5 || hr >= 19 ? 'night' : hr < 8 ? 'dawn' : hr < 16 ? 'day' : 'dusk');
    $('.time time').textContent = sky ? stage.dataset.sky : now;
    $('.time').setAttribute('aria-label', 'Taipei ' + now + ' · ' + stage.dataset.sky + ' · Change light');
  }
  function skyline() {
    let city =
      '<svg class="skyline" viewBox="0 0 746 445" aria-hidden="true"><path fill="#21315a" opacity=".58" d="M0 281 60 237 105 255 177 204 215 228 263 215 380 282 450 247 530 265 680 210 746 239V445H0Z"/>';
    let seed = 92;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2; i++) {
      for (let x = 0; x < 746;) {
        const w = 20 + Math.floor(rnd() * 50),
          y = 235 + Math.round(rnd() * 102) + i * 70;
        city +=
          '<path fill="' +
          (i ? '#0a1227' : '#142241') +
          '" d="M' +
          x +
          ' ' +
          y +
          'h' +
          w +
          'V445H' +
          x +
          'Z"/>';
        for (let a = x + 6; a < x + w - 3; a += 10)
          for (let b = y + 8; b < 428; b += 14)
            if (rnd() > 0.78)
              city +=
                '<rect x="' +
                a +
                '" y="' +
                b +
                '" width="4" height="6" fill="' +
                (rnd() > 0.25 ? '#ffdd96' : '#b6d5ed') +
                '" opacity="' +
                (0.35 + rnd() * 0.62) +
                '"/>';
        x += w;
      }
    }
    city +=
      '<g transform="translate(542 144)" stroke="#091325" fill="#122641" stroke-width="3"><path d="M-17 202 -12 73H12L17 202Z"/><path d="M0 0V-56"/>';
    for (let j = 0; j < 8; j++)
      city +=
        '<path transform="translate(0 ' +
        j * 15 +
        ')" d="M-13 0H13L9 15H-9Z"/><path stroke="#67b2ae" stroke-width="2" d="M-10 ' +
        j * 15 +
        'h20"/>';
    $('#win').insertAdjacentHTML(
      'beforeend',
      city + '<circle cy="-56" r="3" fill="#ff8478" stroke="none"/></g></svg>',
    );
  }
  function panSound() {
    if (air?.pan && ac.state === 'running') {
      const r = display.getBoundingClientRect();
      air.pan.setTargetAtTime(
        Math.max(-1, Math.min(1, ((r.x + r.width / 2) / innerWidth) * 2 - 1)),
        ac.currentTime,
        0.15,
      );
    }
  }
  function selectTape(file) {
    lastFile = file;
  }
  function props() {
    const phone = addHotspot('button', 'Alfred on iPhone', [2986, 1183, 172, 82]);
    phone.classList.add('iphone');
    phone.dataset.act = 'alfred';
    layer('dust', [1650, 355, 780, 951]).innerHTML = Array.from(
      { length: 12 },
      (_, i) =>
        '<i style="left:' +
        ((i * 41) % 94) +
        '%;top:' +
        ((i * 17) % 99) +
        '%;animation-delay:-' +
        i * 0.79 +
        's"></i>',
    ).join('');
    const sticky = addHotspot('button', 'Read the notes', [2575, 474, 245, 156]);
    sticky.classList.add('sticky');
    sticky.dataset.act = 'notes';
    for (const [act, name, box] of [
      ['bin', 'Trash', [1285, 1675, 320, 431]],
      ['lab', 'The Lab', [3138, 1554, 160, 558]],
      ['desk', 'Focus on desk', [2340, 1269, 666, 130]],
      ['wall', 'Look at the paintings', [3510, 606, 806, 179]],
    ]) {
      addHotspot('button', name, box).dataset.act = act;
    }
    const zoomLabel = layer('desk-label', [2378, 1430, 430, 88]);
    zoomLabel.textContent = '[ B ] BREAKDOWN';
    zoomLabel.dataset.act = 'break';
    const openScreen = () => {
      if (getFocus() === screen || small() || lastFile) watch(current(), true);
      else {
        camera(screen);
        if (!lastFile) play(0);
      }
    };
    display.addEventListener('click', (e) => {
      if (!e.target.closest('button,a')) openScreen();
    });
    display.tabIndex = 0;
    display.setAttribute('role', 'group');
    display.setAttribute('aria-label', 'Watch current tape');
    display.addEventListener('keydown', (e) => {
      if (e.target === display && e.key === 'Enter') openScreen();
    });
    const win = addHotspot('button', 'Change time of day', [1570, 120, 786, 144]);
    win.dataset.act = 'time';
  }
  // Derive graphite contours from the actual room layers, on demand, once.
  let drawing;
  function blueprint() {
    const canvas = document.createElement('canvas');
    canvas.width = 1956;
    canvas.height = 944;
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 1956, 944);
    for (const img of all('img.layer', stage)) {
      const spec = L[img.dataset.layer] || (img.dataset.layer === 'midi-default' ? man.midiPos : null);
      if (!spec || !img.naturalWidth || ['boxopen', 'room'].includes(spec.slug)) continue;
      g.drawImage(img, spec.x * 0.4, spec.y * 0.4, spec.w * 0.4, spec.h * 0.4);
    }
    const px = g.getImageData(0, 0, 1956, 944),
      d = px.data;
    for (let i = 0; i < d.length; i += 4) {
      const edge = Math.min(1, (Math.abs(d[i] - d[i + 4] || 0) + Math.abs(d[i] - d[i + 7824] || 0)) * 0.021);
      const shadow = 0.15 * (1 - d[i] / 255);
      d[i] = 243 - 182 * (edge + shadow);
      d[i + 1] = 237 - 167 * (edge + shadow);
      d[i + 2] = 217 - 119 * (edge + shadow);
    }
    g.putImageData(px, 0, 0);
    drawing.prepend(canvas);
  }
  function breakdown(on) {
    if (on && gravityActive) gravity(false);
    if (on && !drawing.firstElementChild.matches('canvas')) {
      if (all('.layer', stage).some((img) => !img.complete)) {
        hint('Loading the room. Try again in a moment.');
        return;
      }
      blueprint();
    }
    stage.classList.toggle('drawing', on);
    if (on) {
      drawing.removeAttribute('aria-hidden');
      drawing.setAttribute('aria-label', 'Room breakdown');
    } else {
      drawing.tabIndex = -1;
      notice.classList.remove('show');
    }
    $('.tools [data-act="break"]').setAttribute('aria-pressed', String(on));
    if (on) hint('Room study   /   Drag to explore   ·   B to return');
  }
  function drawSpecs() {
    drawing = layer('blueprint', [0, 0, 4892, 2360]);
    drawing.innerHTML =
      '<svg viewBox="0 0 4892 2360" preserveAspectRatio="none"><defs><pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0 80V0H80" stroke="#5272a5" stroke-opacity=".25" stroke-width="2" fill="none"/></pattern></defs><rect width="4892" height="2360" fill="url(#grid)"/>' +
      '<g fill="none" stroke="#b95a3b" stroke-width="5" stroke-dasharray="16 10"><path d="M0 1859H4892 M2006 355 1530 1390H2520Z M0 2150 2450 200 4892 2140 M0 350 2450 1000 4892 325"/>' +
      ['screenL', 'screenR', 'doorway', 'window']
        .map((k) => '<polygon points="' + man.quads[k].map((p) => p.join(',')).join(' ') + '"/>')
        .join('') +
      '<path d="M4140 1217 4478 1353 4550 1520 4870 1458"/></g>' +
      '<g fill="#264b78" font-family="monospace" font-size="44">' +
      [
        [525, 542, '01  /  ALPHA VIDEO'],
        [525, 608, 'DOOR OCCLUSION'],
        [1730, 220, '02 /  WARM KEY'],
        [2415, 845, '03 /  LIVE VIDEO'],
        [2415, 914, 'x 2340   y 651'],
        [2378, 1590, '04 /  15 MIDI KEYS'],
        [2160, 2115, '4892 × 2360  /  ROOM STUDY'],
        [3730, 302, '05 /  ART WALL'],
        [4100, 1622, '06 /  MASK EDGE'],
      ]
        .map(([x, y, t]) => '<text x="' + x + '" y="' + y + '">' + t + '</text>')
        .join('') +
      '</g></svg>';
  }
  // Positions and collision radii follow the painted objects (in artwork pixels).
  // Their transparent image bounds are often much larger than the objects.
  let gravityActive = false,
    gravityFrame = 0,
    bodies = [];
  function gravity(on) {
    if (on === gravityActive) return;
    gravityActive = on;
    cancelAnimationFrame(gravityFrame);
    const control = $('[data-act="gravity"]', $('.tools'));
    control.setAttribute('aria-pressed', String(on));
    if (!on) {
      for (const b of bodies) {
        b.node.remove();
        b.sources.forEach((s) => s.classList.remove('lifted'));
      }
      bodies = [];
      stage.classList.remove('floating');
      notice.classList.remove('show');
      return;
    }
    if (stage.classList.contains('drawing')) breakdown(false);
    camera(null);
    stage.classList.add('floating');
    const sizes = [
      ['whey', 2079, 1689, 133],
      ['slipperA', 3481, 2118, 114],
      ['slipperB', 3583, 2295, 100],
      ['paper', 2743, 277, 151],
      ['headphones', 1951, 558, 98],
      ['dish', 2410, 1242, 56],
      ['superman', 2260, 1153, 114],
      ['mouse', 3082, 1330, 66],
      ['switch', 2435, 1700, 108],
      ['keys', 2713, 1334, 188],
      ['backpack', 4394, 980, 307],
      ['basket', 1441, 1887, 155],
    ];
    hint('Zero G · Grab and throw objects. Tap G to reset.', 3400);
    let prev = performance.now();
    const bound = (v, l, h) => Math.max(l, Math.min(h, v));
    const local = (e) => {
      const r = stage.getBoundingClientRect();
      return [(e.clientX - r.x) / ctx.scale(), (e.clientY - r.y) / ctx.scale()];
    };
    bodies = sizes.map(([id, x, y, r], i) => {
      const sources = [art(id), art(id + '-off')].filter(Boolean);
      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'drifter';
      node.dataset.prop = id;
      node.setAttribute('aria-label', 'Toss ' + id);
      const b = {
        x,
        y,
        r,
        node,
        sources,
        vx: Math.sin(i * 4.2 + 1) * 124,
        vy: -78 - i * 9,
        angle: 0,
        spin: (i % 2 ? -1 : 1) * (12 + i),
        held: null,
        inv: 10000 / (r * r),
      };
      const spec = L[id];
      node.style.width = (2 * r) / 48.92 + '%';
      node.style.height = (2 * r) / 23.6 + '%';
      for (const original of sources) {
        const img = original.cloneNode(false);
        img.removeAttribute('data-layer');
        img.removeAttribute('style');
        img.className = original.classList.contains('lighting-off')
          ? 'lighting-off'
          : sources.length === 2
            ? 'lighting-on'
            : '';
        Object.assign(img.style, {
          left: ((spec.x - x + r) * 50) / r + '%',
          top: ((spec.y - y + r) * 50) / r + '%',
          width: (spec.w * 50) / r + '%',
          height: (spec.h * 50) / r + '%',
        });
        node.append(img);
        original.classList.add('lifted');
      }
      stage.append(node);
      node.onpointerdown = (e) => {
        if (b.held || e.button !== 0) return;
        e.preventDefault();
        node.setPointerCapture(e.pointerId);
        const [u, w] = local(e);
        b.held = { id: e.pointerId, dx: u - b.x, dy: w - b.y, t: e.timeStamp };
        node.classList.add('held');
        b.vx = b.vy = b.spin = 0;
      };
      node.onpointermove = (e) => {
        if (b.held?.id !== e.pointerId) return;
        const [u, w] = local(e),
          h = b.held,
          dt = Math.max(8, e.timeStamp - h.t) / 1000;
        const nx = bound(u - h.dx, r, 4892 - r),
          ny = bound(w - h.dy, r, 2360 - r);
        b.vx = bound(0.28 * b.vx + (0.72 * (nx - b.x)) / dt, -1800, 1800);
        b.vy = bound(0.28 * b.vy + (0.72 * (ny - b.y)) / dt, -1800, 1800);
        b.x = nx;
        b.y = ny;
        h.t = e.timeStamp;
      };
      node.onlostpointercapture = (e) => {
        if (e.pointerId !== b.held?.id) return;
        if (e.timeStamp - b.held.t > 95 || reduced) b.vx = b.vy = 0;
        b.held = null;
        b.spin = bound(b.vx * 0.1, -150, 150);
        node.classList.remove('held');
      };
      node.onclick = (e) => {
        if (!e.detail) {
          b.vx = -230;
          b.vy = -420;
          b.spin = 65;
        }
      };
      return b;
    });
    function move(now) {
      const dt = Math.min(0.033, (now - prev) / 1000);
      prev = now;
      if (!modal.classList.contains('open') && !document.hidden) {
        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          if (!b.held && !reduced) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.angle += b.spin * dt;
            const damping = Math.exp(-0.19 * dt);
            b.vx *= damping;
            b.vy *= damping;
            b.spin *= damping;
            if (Math.hypot(b.vx, b.vy) < 50) {
              b.vx += Math.cos(i + now / 3600) * dt * 16;
              b.vy -= dt * 10;
            }
          }
          for (const c of bodies.slice(0, i)) {
            const dx = c.x - b.x,
              dy = c.y - b.y,
              d = Math.hypot(dx, dy) || 0.01;
            const gap = b.r + c.r - d;
            if (gap <= 0) continue;
            const u = b.held ? 0 : b.inv,
              v = c.held ? 0 : c.inv;
            if (!(u + v)) continue;
            const nx = dx / d,
              ny = dy / d;
            const force = (Math.min(0, (c.vx - b.vx) * nx + (c.vy - b.vy) * ny) * -1.77) / (u + v);
            const shift = gap / (u + v);
            b.x -= nx * shift * u;
            b.y -= ny * shift * u;
            c.x += nx * shift * v;
            c.y += ny * shift * v;
            b.vx -= nx * force * u;
            b.vy -= ny * force * u;
            c.vx += nx * force * v;
            c.vy += ny * force * v;
          }
        }
        const scale = ctx.scale();
        for (const b of bodies) {
          const r = b.r;
          if (b.x < r || b.x > 4892 - r) b.vx *= -0.84;
          if (b.y < r || b.y > 2360 - r) b.vy *= -0.84;
          b.x = bound(b.x, r, 4892 - r);
          b.y = bound(b.y, r, 2360 - r);
          b.vx = bound(b.vx, -1800, 1800);
          b.vy = bound(b.vy, -1800, 1800);
          b.node.style.transform =
            'translate3d(' +
            (b.x - r) * scale +
            'px,' +
            (b.y - r) * scale +
            'px,0) rotate(' +
            b.angle +
            'deg)';
        }
      }
      gravityFrame = requestAnimationFrame(move);
    }
    move(prev);
  }
  function act(a) {
    const inScene = [
      'left',
      'right',
      'desk',
      'screen',
      'wall',
      'door',
      'box',
      'time',
      'break',
      'gravity',
      'home',
      'tape',
    ];
    if (inScene.includes(a) && modal.classList.contains('open')) closeModal();
    switch (a) {
      case 'home':
        reset();
        break;
      case 'watch':
        watch();
        break;
      case 'tape':
        roomPlay('showreel');
        break;
      case 'enlarge':
        watch(current(), true);
        break;
      case 'prev':
      case 'next':
        play((current() + WORKS.length + (a === 'prev' ? -1 : 1)) % WORKS.length);
        break;
      case 'lab':
        lab();
        break;
      case 'bin':
        bin();
        break;
      case 'help':
        guide();
        break;
      case 'gallery':
        gallery();
        break;
      case 'art':
        gallery('Illustration');
        break;
      case 'alfred':
        project(projects.find((p) => p.id === 'alfred'));
        break;
      case 'about':
        openPhoto({ src: 'img/room2/nap.webp', cap: 'IMG_5.jpg', bio: BIO });
        break;
      case 'contact':
        contact();
        break;
      case 'notes':
        openComments();
        break;
      case 'break':
        breakdown(!stage.classList.contains('drawing'));
        break;
      case 'gravity':
        gravity(!gravityActive);
        break;
      case 'time':
        sky = (sky + 1) % 5;
        time();
        hint((sky ? 'Light · ' : 'Live in Taipei · ') + stage.dataset.sky);
        break;
      case 'desk':
      case 'screen':
      case 'wall':
        camera({ desk: innerWidth / innerHeight < 0.85 ? [2105, 1350, 660, 710] : desk, screen, wall }[a]);
        break;
      case 'door':
      case 'box':
      case 'left':
      case 'right': {
        const west = a === 'left' || a === 'door';
        camera(null);
        centerAt(west ? 866 : 4410);
        if (a === 'door' || a === 'box') $('[aria-label="' + (west ? 'DO NOT OPEN' : 'Box') + '"]').click();
        break;
      }
    }
  }
  function init() {
    skyline();
    props();
    drawSpecs();
    time();
    setInterval(time, 30000);
    setInterval(panSound, 650);
    document.addEventListener('click', (e) => {
      const el = e.target.closest('button,[data-act]');
      if (!el) return;
      if (el.dataset.act) act(el.dataset.act);
      else if (el.dataset.room) roomPlay(el.dataset.room);
      else if (el.dataset.test != null) experiment(+el.dataset.test);
      if (el.closest('.room-controls,.modal')) sound('tap');
    });
    let lastTap = 0;
    view.addEventListener('click', (e) => {
      if (e.target !== stage && e.target !== view) return;
      if (e.timeStamp - lastTap < 310) reset();
      lastTap = e.timeStamp;
    });
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey || e.repeat || modal.classList.contains('open')) return;
      const a = { b: 'break', g: 'gravity', '?': 'help' }[e.key.toLowerCase()];
      if (a) act(a);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ac?.suspend().catch(() => {});
      else if (!muted()) ac?.resume().catch(() => {});
    });
    // Delay the idle preview. Never replace a visitor's selection or start audio automatically.
    let untouched = true;
    for (const event of ['pointerdown', 'keydown', 'wheel'])
      addEventListener(
        event,
        () => {
          untouched = false;
        },
        { once: true, passive: true },
      );
    const route = () => {
      const id = location.hash.slice(1);
      if (id === 'work') gallery();
      else if (['about', 'contact', 'lab'].includes(id)) act(id);
    };
    route();
    addEventListener('hashchange', route);
    if (!reduced && !navigator.connection?.saveData && !/2g|3g/.test(navigator.connection?.effectiveType))
      setTimeout(() => {
        if (untouched && !lastFile && !document.hidden && muted() && !modal.classList.contains('open'))
          play(0, true);
      }, 3600);
  }
  return { init, gallery, audio, sound, key, notes, suspend, hint, reset, selectTape };
}
