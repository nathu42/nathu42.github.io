/* Lazy autoplay for showcase videos with per-video load progress. */
(function () {
  const vids = document.querySelectorAll('video[data-src]');
  const mobileQuery = window.matchMedia('(max-width: 700px)');
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const HAVE_ENOUGH_DATA = 4;
  const visibleVideos = new Set();
  const CLOUDINARY_CLOUD = 'a5oqfzne';
  const CLOUDINARY_VIDEOS = {
    'alfred-features': ['1783452203', 'alfred-features_bdtrcs'],
    'alfred-logo': ['1783452202', 'alfred-logo_a3rebo'],
    'alfred-notify': ['1783452203', 'alfred-notify_a6qltm'],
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
  const shouldUseMobileVideo = () => {
    const slowConnection = connection && (
      connection.saveData ||
      /(^|-)2g$/.test(connection.effectiveType || '') ||
      connection.effectiveType === '3g'
    );
    return mobileQuery.matches || slowConnection;
  };
  const mobilePathFor = src => src.replace(/(^|\/)media\//, '$1media/mobile/');
  const videoKeyFor = src => {
    const filename = src.split('/').pop() || '';
    return filename.replace(/\.[^.]+$/, '');
  };
  const cloudinaryPathFor = (src, mobile) => {
    const videoInfo = CLOUDINARY_VIDEOS[videoKeyFor(src)];
    if (!videoInfo) return '';

    const [version, publicId] = videoInfo;
    const transform = mobile ? 'w_420,q_auto:low' : 'w_960,q_auto:good';
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD}/video/upload/${transform}/v${version}/${publicId}.mp4`;
  };
  const setupProgress = video => {
    const media = video.closest('.media');
    if (!media || media.querySelector('.video-load')) return;

    const loader = document.createElement('div');
    loader.className = 'video-load';
    loader.setAttribute('aria-hidden', 'true');

    const track = document.createElement('div');
    track.className = 'video-load-track';

    const bar = document.createElement('div');
    bar.className = 'video-load-bar';

    track.appendChild(bar);
    loader.appendChild(track);
    media.appendChild(loader);
    video._loadBar = bar;
    video._loadWrap = loader;
    media.addEventListener('click', () => {
      if (video.src && video.paused) {
        media.classList.remove('needs-video-tap');
        playVideo(video);
      }
    });
  };
  const bufferedRatio = video => {
    if (!Number.isFinite(video.duration) || video.duration <= 0 || video.buffered.length === 0) return 0;

    let end = 0;
    for (let i = 0; i < video.buffered.length; i += 1) {
      end = Math.max(end, video.buffered.end(i));
    }
    return Math.min(end / video.duration, 1);
  };
  const setProgress = (video, ratio, done) => {
    if (!video._loadBar || !video._loadWrap) return;

    video._loadWrap.classList.remove('done');
    video._loadBar.style.width = `${Math.round(Math.min(Math.max(ratio, 0), 1) * 100)}%`;

    if (done) {
      video._loadBar.style.width = '100%';
      video._loadWrap.classList.add('done');
    }
  };
  const updateProgress = video => {
    const buffered = bufferedRatio(video);
    const readyBonus = video.readyState >= 3 ? 0.92 : video.readyState >= 2 ? 0.72 : 0.28;
    const isPlaying = !video.paused && !video.ended && video.readyState >= 3;
    const isLoaded = buffered >= 0.98 || video.readyState >= HAVE_ENOUGH_DATA;
    const done = isLoaded && isPlaying;

    setProgress(video, done ? 1 : Math.max(buffered * 0.95, readyBonus), done);
  };
  const watchProgress = video => {
    if (video._progressReady) return;
    video._progressReady = true;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    setupProgress(video);
    ['loadstart', 'loadedmetadata', 'progress', 'canplay', 'canplaythrough', 'playing', 'timeupdate', 'waiting', 'stalled'].forEach(eventName => {
      video.addEventListener(eventName, () => updateProgress(video));
    });
  };
  const playVideo = video => {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    const attempt = video.play();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => {
        video._playBlocked = true;
        video.closest('.media')?.classList.add('needs-video-tap');
      });
    }
  };
  const retryVisibleVideos = () => {
    visibleVideos.forEach(video => {
      if (video.src && video.paused) {
        video.closest('.media')?.classList.remove('needs-video-tap');
        playVideo(video);
      }
    });
  };
  const attachSource = video => {
    watchProgress(video);
    if (video.src) return;
    const desktopSrc = video.dataset.src;
    const useMobileVideo = shouldUseMobileVideo();
    const fallbackSrc = useMobileVideo ? video.dataset.mobileSrc || mobilePathFor(desktopSrc) : desktopSrc;
    video._fallbackSrc = fallbackSrc;
    video.src = cloudinaryPathFor(desktopSrc, useMobileVideo) || fallbackSrc;
    video.preload = 'auto';
    video.load();
    setProgress(video, 0.08, false);
    video.addEventListener('error', () => {
      if (video._fallbackSrc && video.src !== video._fallbackSrc) {
        video.src = video._fallbackSrc;
        video.load();
        playVideo(video);
      }
    }, { once: true });
  };

  ['touchstart', 'pointerdown', 'scroll'].forEach(eventName => {
    window.addEventListener(eventName, retryVisibleVideos, { passive: true });
  });

  if (!('IntersectionObserver' in window)) {
    vids.forEach(v => { attachSource(v); visibleVideos.add(v); playVideo(v); });
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) {
        visibleVideos.add(v);
        attachSource(v);
        playVideo(v);
      } else {
        visibleVideos.delete(v);
        v.pause();
      }
    });
  }, { rootMargin: '40px 0px', threshold: 0.12 });
  vids.forEach(v => io.observe(v));
})();

/* Scroll reveal */
(function () {
  const els = document.querySelectorAll('.rv');
  if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.06 });
  els.forEach(el => io.observe(el));
})();
