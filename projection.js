// The monitor supplies the only video stream. Each plane gets a different
// projection of that frame, cut to the visible parts of the original art.
function mountProjection({ stage, monitor, man, L, reduced }) {
  if (reduced) return;

  const [roomWidth, roomHeight] = man.canvas;
  const width = matchMedia('(max-width: 820px)').matches ? 800 : 1120;
  const scale = width / roomWidth;
  const height = Math.round(roomHeight * scale);
  const floor = Math.round(1860 * scale);
  const makeCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const output = makeCanvas(width, height);
  const light = output.getContext('2d');
  const frame = makeCanvas(416, 228);
  const film = frame.getContext('2d');
  const scratch = makeCanvas(width, height);
  const paint = scratch.getContext('2d');
  if (!light || !film || !paint) return;

  output.className = 'projected-light';
  output.setAttribute('aria-hidden', 'true');
  stage.append(output);

  const midground = new Set(['board', 'paper', 'photo1', 'photo2', 'photo3', 'tower', 'bed', 'wallink']);
  const surfaces = {
    sL: 'screenL',
    sR: 'screenR',
    win: 'window',
    note: 'paper',
    ph0: 'photo1',
    ph1: 'photo2',
    ph2: 'photo3',
    dance: 'doorway',
  };
  // Calibrated in room coordinates. Higher values make nearby imagery larger
  // and shift it away from the corresponding patch on the back wall.
  const planes = [
    { opacity: 0.59, zoom: 1, dx: 0, dy: 0, skew: -0.05 },
    { opacity: 0.34, zoom: 1.26, dx: -0.06, dy: -0.29, skew: -0.23 },
    { opacity: 0.49, zoom: 1.07, dx: 0.018, dy: -0.032, skew: -0.062 },
    { opacity: 0.42, zoom: 1.2, dx: 0.057, dy: -0.09, skew: -0.12 },
  ].map((plane) => {
    const mask = makeCanvas(width, height);
    return { ...plane, mask, ctx: mask.getContext('2d') };
  });

  function drawShape(node, context, scene) {
    if (node instanceof HTMLImageElement) {
      if (!node.naturalWidth) return;
      const bounds = node.getBoundingClientRect();
      context.drawImage(
        node,
        ((bounds.x - scene.x) / scene.width) * width,
        ((bounds.y - scene.y) / scene.height) * height,
        (bounds.width / scene.width) * width,
        (bounds.height / scene.height) * height,
      );
    } else if (surfaces[node.id]) {
      const quad = man.quads[surfaces[node.id]];
      context.beginPath();
      quad.forEach(([x, y], index) =>
        index === 0 ? context.moveTo(x * scale, y * scale) : context.lineTo(x * scale, y * scale),
      );
      context.closePath();
      context.fill();
    } else {
      const bounds = node.getBoundingClientRect();
      context.fillRect(
        ((bounds.x - scene.x) / scene.width) * width,
        ((bounds.y - scene.y) / scene.height) * height,
        (bounds.width / scene.width) * width,
        (bounds.height / scene.height) * height,
      );
    }
  }

  function buildMasks() {
    for (const { ctx } of planes) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);
    }
    planes[0].ctx.fillRect(0, 0, width, floor);
    planes[1].ctx.fillRect(0, floor, width, height - floor);

    const scene = stage.getBoundingClientRect();
    for (const element of stage.children) {
      const slug = element.dataset.layer?.replace(/-off$/, '');
      let painters;
      let depth;
      if (slug && slug !== 'room') {
        if (!L[slug] && slug !== 'midi-default') continue;
        painters = [element];
        depth = slug === 'door' || midground.has(slug) ? 2 : 3;
      } else if (surfaces[element.id]) {
        painters = [element];
        depth = ['sL', 'sR', 'win'].includes(element.id) ? -1 : 2;
      } else if (element.matches('.wall, .iphone, .drifter')) {
        painters = element.matches('.wall, .drifter') ? [...element.children] : [element];
        depth = element.matches('.wall') ? 2 : element.matches('.iphone') ? -1 : 3;
      } else {
        continue;
      }
      for (const node of painters) {
        if (getComputedStyle(node).visibility === 'hidden') continue;
        // Punch the silhouette out of the wall and every other plane first.
        for (const [index, { ctx }] of planes.entries()) {
          ctx.globalCompositeOperation = index === depth ? 'source-over' : 'destination-out';
          drawShape(node, ctx, scene);
        }
      }
    }
  }

  const texture = makeCanvas(width, height);
  const grain = texture.getContext('2d');
  const falloff = grain.createRadialGradient(
    width * 0.49,
    height * 0.39,
    width * 0.13,
    width * 0.49,
    height * 0.42,
    width * 0.63,
  );
  falloff.addColorStop(0, '#fff');
  falloff.addColorStop(0.75, '#ffffffe0');
  falloff.addColorStop(1, '#ffffff20');
  grain.fillStyle = falloff;
  grain.fillRect(0, 0, width, height);
  grain.globalCompositeOperation = 'destination-out';
  const edge = grain.createLinearGradient(0, 0, 0, height * 0.14);
  edge.addColorStop(0, '#0009');
  edge.addColorStop(1, '#0000');
  grain.fillStyle = edge;
  grain.fillRect(0, 0, width, height * 0.14);
  let seed = 5242;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < height; y += 3) {
    grain.fillStyle = '#0002';
    grain.fillRect(0, y, width, 1);
  }
  for (let i = 0; i < (width * height) / 14; i++) {
    grain.globalAlpha = random() * 0.36;
    grain.fillStyle = '#000';
    grain.fillRect(random() * width, random() * height, 1.6, 1.6);
  }

  let dirty = true;
  let request = 0;
  let lastRender = 0;
  let lastMediaTime = -1;
  const invalidate = () => {
    dirty = true;
  };
  stage.addEventListener('load', invalidate, true);
  new ResizeObserver(invalidate).observe(stage);
  new MutationObserver((changes) => {
    if (
      changes.some(({ target }) => target === stage || target.matches?.('.layer, .wall, .surface, .drifter'))
    )
      invalidate();
  }).observe(stage, {
    attributes: true,
    attributeFilter: ['class'],
    childList: true,
    subtree: true,
  });
  const door = stage.querySelector('[data-layer=door]');
  const active = () =>
    !monitor.paused &&
    !monitor.ended &&
    !document.hidden &&
    !stage.classList.contains('drawing') &&
    stage.contains(monitor) &&
    !document.fullscreenElement?.matches('video');
  function drawVideo() {
    const aspect = monitor.videoWidth / monitor.videoHeight;
    if (aspect < 1) {
      // Keep the portrait recognisable. Only its diffuse light reaches the sides.
      const crop = Math.min(monitor.videoHeight, (monitor.videoWidth * frame.height) / frame.width);
      film.fillStyle = '#18171d';
      film.fillRect(0, 0, frame.width, frame.height);
      film.globalAlpha = 0.36;
      film.filter = 'blur(18px)';
      film.drawImage(
        monitor,
        0,
        (monitor.videoHeight - crop) * 0.45,
        monitor.videoWidth,
        crop,
        -45,
        -25,
        frame.width + 90,
        frame.height + 50,
      );
      film.globalAlpha = 1;
      film.filter = 'none';
      const strip = frame.height * aspect;
      film.drawImage(monitor, (frame.width - strip) / 2, 0, strip, frame.height);
    } else {
      film.drawImage(monitor, 0, 0, frame.width, frame.height);
    }
  }

  function render(now) {
    request = 0;
    if (!active()) {
      output.classList.remove('on');
      return;
    }
    request = requestAnimationFrame(render);
    if (monitor.readyState < 2 || !monitor.videoWidth || now - lastRender < 49) return;
    const moving = door.getAnimations().length > 0 || stage.classList.contains('floating');
    if (!dirty && !moving && lastMediaTime === monitor.currentTime) return;
    lastRender = now;
    if (dirty || moving) buildMasks();
    dirty = moving;
    lastMediaTime = monitor.currentTime;
    drawVideo();

    light.clearRect(0, 0, width, height);
    for (const plane of planes) {
      paint.globalCompositeOperation = 'source-over';
      paint.clearRect(0, 0, width, height);
      paint.save();
      paint.transform(1, plane.skew / 2, plane.skew, 1, 0, height * 0.034);
      paint.drawImage(
        frame,
        ((1 - plane.zoom) * width) / 2 + plane.dx * width - 12,
        plane.dy * height - 12,
        (width + 24) * plane.zoom,
        height * 1.16 * plane.zoom,
      );
      paint.restore();
      paint.globalCompositeOperation = 'destination-in';
      paint.drawImage(plane.mask, 0, 0);
      light.globalAlpha = plane.opacity;
      light.drawImage(scratch, 0, 0);
    }
    light.globalAlpha = 1;
    light.globalCompositeOperation = 'destination-in';
    light.drawImage(texture, 0, 0);
    light.globalCompositeOperation = 'source-over';
    output.classList.add('on');
  }

  function sync() {
    if (active()) {
      if (!request) request = requestAnimationFrame(render);
    } else {
      cancelAnimationFrame(request);
      request = 0;
      output.classList.remove('on');
    }
  }
  for (const event of ['playing', 'pause', 'ended', 'emptied', 'seeking', 'seeked']) {
    monitor.addEventListener(event, () => {
      if (event === 'emptied') light.clearRect(0, 0, width, height);
      sync();
    });
  }
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('fullscreenchange', sync);
  // Returning from Breakdown while a tape is already running.
  new MutationObserver(sync).observe(stage, { attributes: true, attributeFilter: ['class'] });
}
