(function () {
  'use strict';

  /* ========================================================================
     1. STONE-SHARD LOGO ASSEMBLY PRELOADER (STAN 71)
     ======================================================================== */
  const preloader = document.getElementById('preloader');
  const canvas = document.getElementById('rockCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const logoLock = document.getElementById('logoLock');
  const skipBtn = document.getElementById('skipPreloader');
  const preLabels = Array.from(document.querySelectorAll('#preloaderLabels span'));

  let rafId = null;
  let introTimers = [];
  let shards = [];
  let dust = [];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function easeInOutExpo(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
  }

  function easeOutQuint(t) {
    return 1 - Math.pow(1 - t, 5);
  }

  // Generate an irregular 5-to-7-vertex natural pebble/rock polygon
  function makeRockPolygon(radius) {
    const sides = 5 + Math.floor(Math.random() * 3);
    const verts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.38;
      const r = radius * (0.64 + Math.random() * 0.44);
      verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return verts;
  }

  // Sample dense pixel silhouette of "STAN 71" so the final letters stay 100% sculpted from pebbles
  function buildRockShards(viewW, viewH) {
    const off = document.createElement('canvas');
    const isMobile = viewW < 640;
    const sampleW = Math.min(680, Math.floor(viewW * 0.92));
    const sampleH = isMobile ? 160 : 210;
    off.width = sampleW;
    off.height = sampleH;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, sampleW, sampleH);

    // Draw bold monumental "STAN 71" with slightly thickened stroke so stones pack cleanly into solid letters
    const fontSize = isMobile ? Math.floor(sampleW * 0.23) : Math.min(126, Math.floor(sampleW * 0.21));
    octx.fillStyle = '#ffffff';
    octx.strokeStyle = '#ffffff';
    octx.lineWidth = isMobile ? 2.4 : 3.2;
    octx.lineJoin = 'round';
    octx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';

    // Draw spaced characters for unmistakable legibility as a stone mosaic
    const label = 'STAN 71';
    const cxMask = sampleW / 2;
    const cyMask = sampleH * 0.52;
    octx.strokeText(label, cxMask, cyMask);
    octx.fillText(label, cxMask, cyMask);

    // Subtle stone underline bar below STAN 71
    const ruleW = sampleW * (isMobile ? 0.68 : 0.58);
    octx.fillRect(cxMask - ruleW / 2, sampleH * 0.86, ruleW, isMobile ? 4 : 5);

    const data = octx.getImageData(0, 0, sampleW, sampleH).data;
    const pts = [];
    const step = isMobile ? 4 : 5;
    const offsetX = (viewW - sampleW) / 2;
    const offsetY = (viewH - sampleH) / 2 - (isMobile ? 28 : 34);

    for (let y = 0; y < sampleH; y += step) {
      for (let x = 0; x < sampleW; x += step) {
        const idx = (y * sampleW + x) * 4;
        if (data[idx + 3] > 85) {
          // Small organic jitter so locked stones look hand-laid rather than a rigid pixel grid
          const jx = (Math.random() - 0.5) * (step * 0.45);
          const jy = (Math.random() - 0.5) * (step * 0.45);
          pts.push({ tx: offsetX + x + jx, ty: offsetY + y + jy });
        }
      }
    }

    // Natural mineral stone tones: basalt, warm slate, sandstone, travertine, antique gold vein
    const rockPalette = [
      { fill: '#574f46', hi: '#8d8173' },
      { fill: '#75695b', hi: '#b4a591' },
      { fill: '#9c8c76', hi: '#dacbb5' },
      { fill: '#bca98e', hi: '#efe4d0' },
      { fill: '#c6a35f', hi: '#f6e8c2' }
    ];

    const maxShards = isMobile ? 760 : 1150;
    const stride = Math.max(1, Math.floor(pts.length / maxShards));
    const list = [];

    for (let i = 0; i < pts.length; i += stride) {
      const p = pts[i];
      const isGoldVein = Math.random() < 0.26;
      const pal = rockPalette[isGoldVein ? 4 : Math.floor(Math.random() * 4)];
      const baseSize = isMobile ? (2.5 + Math.random() * 2.2) : (3.1 + Math.random() * 2.9);

      // Independent full-viewport X and Y orbital spread so mobile 390x844 uses 100% height
      const rx = (0.14 + Math.random() * 0.45) * viewW;
      const ry = (0.14 + Math.random() * 0.45) * viewH;

      list.push({
        tx: p.tx,
        ty: p.ty,
        angle: Math.random() * Math.PI * 2,
        rx,
        ry,
        orbitSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.65 + Math.random() * 1.15),
        freqX: 0.8 + Math.random() * 1.1,
        freqY: 0.75 + Math.random() * 1.15,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 3.0,
        verts: makeRockPolygon(baseSize),
        fill: pal.fill,
        hi: pal.hi,
        delay: Math.random() * 0.24
      });
    }

    // Floating background mineral dust specks
    const dustList = [];
    for (let j = 0; j < 70; j++) {
      dustList.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        vx: (Math.random() - 0.5) * 18,
        vy: -6 - Math.random() * 14,
        r: 0.8 + Math.random() * 1.6,
        alpha: 0.14 + Math.random() * 0.26
      });
    }
    dust = dustList;
    return list;
  }

  function resizePreloaderCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function clearIntroTimers() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    introTimers.forEach(clearTimeout);
    introTimers = [];
  }

  function dismissPreloaderImmediately() {
    clearIntroTimers();
    if (!preloader) return;
    preloader.classList.add('is-sliding');
    triggerAfterIntroFrames();
    introTimers.push(
      setTimeout(() => {
        preloader.classList.add('is-hidden');
      }, 900)
    );
  }

  function playStoneIntro() {
    if (!preloader || !ctx) return;
    if (reducedMotion) {
      preloader.classList.add('is-hidden');
      return;
    }

    clearIntroTimers();
    const { w, h } = resizePreloaderCanvas();
    shards = buildRockShards(w, h);

    preloader.classList.remove('is-hidden', 'is-sliding');
    logoLock.classList.remove('is-locked');
    preLabels.forEach((el) => el.classList.remove('is-in'));

    introTimers.push(setTimeout(() => preLabels[0] && preLabels[0].classList.add('is-in'), 360));
    introTimers.push(setTimeout(() => preLabels[1] && preLabels[1].classList.add('is-in'), 760));
    introTimers.push(setTimeout(() => preLabels[2] && preLabels[2].classList.add('is-in'), 1160));

    const tStart = performance.now();
    let subShown = false;

    function renderFrame(now) {
      const elapsed = now - tStart;
      const tSec = elapsed / 1000;
      const cx = w / 2;
      const cy = h / 2 - 12;

      // Obsidian background with warm ambient radial stone light
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0c0a07';
      ctx.fillRect(0, 0, w, h);

      const glowGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.54);
      glowGrad.addColorStop(0, 'rgba(198, 163, 95, 0.11)');
      glowGrad.addColorStop(1, 'rgba(12, 10, 7, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, w, h);

      // Ambient drifting stone dust
      for (let j = 0; j < dust.length; j++) {
        const d = dust[j];
        const dx = (d.x + d.vx * tSec + w) % w;
        const dy = (d.y + d.vy * tSec + h) % h;
        ctx.beginPath();
        ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
        ctx.fillStyle = '#dec177';
        ctx.globalAlpha = d.alpha;
        ctx.fill();
      }

      // Compute sweeping architectural light wave across locked pebbles (2350ms..3900ms)
      let beamX = -9999;
      const beamActive = elapsed >= 2350 && elapsed <= 3900;
      if (beamActive) {
        const sp = easeOutQuint((elapsed - 2350) / 1550);
        beamX = cx - Math.min(380, w * 0.48) + sp * Math.min(760, w * 0.96);
      }

      // Render every stone — stays 100% pure stone mosaic all the way until curtain slides away!
      const entryAlpha = Math.min(1, elapsed / 420);
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];

        const swirl = s.angle + tSec * s.orbitSpeed;
        const breathe = 0.78 + 0.24 * Math.sin(tSec * 1.6 + s.phase);
        const ox = cx + Math.cos(swirl * s.freqX) * s.rx * breathe;
        const oy = cy + Math.sin(swirl * s.freqY + s.phase * 0.6) * s.ry * breathe;

        const convStart = 1120 + s.delay * 720;
        const convDur = 1020;
        const rawC = Math.max(0, Math.min(1, (elapsed - convStart) / convDur));
        const c = easeInOutExpo(rawC);

        const x = ox + (s.tx - ox) * c;
        const y = oy + (s.ty - oy) * c;
        // Larger tumbling rocks during flight, crisp tight pebbles when locked in the letters
        const scale = 1.48 - c * 0.46;
        const rot = s.rot + tSec * s.spin * (1 - c);

        // Dynamic light-beam glint on each stone as the architectural light sweeps over STAN 71
        let glint = 0;
        if (beamActive && c > 0.92) {
          const dist = Math.abs(x - beamX);
          if (dist < 78) {
            glint = 1 - dist / 78;
          }
        }

        const cosR = Math.cos(rot) * scale;
        const sinR = Math.sin(rot) * scale;
        const verts = s.verts;

        ctx.globalAlpha = entryAlpha * (0.76 + 0.24 * c);
        ctx.beginPath();
        ctx.moveTo(x + verts[0].x * cosR - verts[0].y * sinR, y + verts[0].x * sinR + verts[0].y * cosR);
        for (let v = 1; v < verts.length; v++) {
          ctx.lineTo(x + verts[v].x * cosR - verts[v].y * sinR, y + verts[v].x * sinR + verts[v].y * cosR);
        }
        ctx.closePath();
        ctx.fillStyle = glint > 0.42 ? '#e6c983' : s.fill;
        ctx.fill();

        // Chisel facet highlight catches the sweeping spotlight
        ctx.beginPath();
        ctx.moveTo(x + verts[0].x * cosR - verts[0].y * sinR, y + verts[0].x * sinR + verts[0].y * cosR);
        ctx.lineTo(x + verts[1].x * cosR - verts[1].y * sinR, y + verts[1].x * sinR + verts[1].y * cosR);
        if (verts[2]) {
          ctx.lineTo(x + verts[2].x * cosR - verts[2].y * sinR, y + verts[2].x * sinR + verts[2].y * cosR);
        }
        ctx.strokeStyle = glint > 0.25 ? '#fff3d6' : s.hi;
        ctx.lineWidth = glint > 0.25 ? 1.35 : 0.85;
        ctx.stroke();
      }

      // Reveal subtle artist subtitle well below the pebble lettering once stones lock
      if (elapsed >= 2350 && !subShown) {
        subShown = true;
        logoLock.classList.add('is-locked');
      }

      // Hold the sculpted stone STAN 71 lettering clearly on screen for ~2.4s before curtain slides away
      if (elapsed < 4700) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        preloader.classList.add('is-sliding');
        triggerAfterIntroFrames();
        introTimers.push(
          setTimeout(() => {
            preloader.classList.add('is-hidden');
          }, 1100)
        );
      }
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', dismissPreloaderImmediately);
  }

  document.querySelectorAll('[data-replay-intro]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeMobileMenu();
      window.scrollTo({ top: 0, behavior: 'instant' });
      playStoneIntro();
    });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(playStoneIntro);
  } else {
    playStoneIntro();
  }

  /* ========================================================================
     2. STICKY HEADER, SCROLL PROGRESS & MOBILE MENU
     ======================================================================== */
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scrollProgress');
  const menuToggle = document.getElementById('menuToggle');
  const menuClose = document.getElementById('menuClose');
  const mobileMenu = document.getElementById('mobileMenu');

  function onScroll() {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 36);
    if (progressBar) {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function openMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.add('is-open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (menuToggle) menuToggle.addEventListener('click', openMobileMenu);
  if (menuClose) menuClose.addEventListener('click', closeMobileMenu);
  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', closeMobileMenu);
  });

  /* ========================================================================
     3. ZAVORÉ-STYLE INTERACTIVE FINISH DRAWER
     ======================================================================== */
  const finishesData = [
    {
      title: 'Рельеф «Скала» и дикий камень',
      calcName: 'Рельеф Скала',
      img: './img/mikhail_rock_cliff.jpg',
      desc: 'Авторская ручная лепка горной породы прямо на стене. Глубокие сколы, природная слоистость и многослойная роспись идеально раскрываются под скрытой линейной подсветкой.',
      rooms: ['Акцентная стена в гостиной', 'ТВ-зона', 'Спальня за изголовьем', 'Каминная зона'],
      swatches: ['#2b2825', '#5a5248', '#8c7e6a', '#c9bcab'],
      days: '3–5 дней',
      price: 'от 110 BYN / м²'
    },
    {
      title: 'Декоративная штукатурка и мазанка',
      calcName: 'Декоративная штукатурка',
      img: './img/mikhail_plaster_warm.jpg',
      desc: 'Бесшовные минеральные покрытия с живой тактильной поверхностью: мягкий травертин, известковая мазанка, тёплый арт-бетон. Покрывается воском или лаком для лёгкой уборки.',
      rooms: ['Прихожая и коридор', 'Гостиная', 'Кухня-столовая', 'Коммерческие пространства'],
      swatches: ['#dfd5c5', '#c5b49b', '#9e8c74', '#5c554c'],
      days: '2–4 дня',
      price: 'от 45 BYN / м²'
    },
    {
      title: 'Имитация кирпича и старой доски',
      calcName: 'Имитация кирпича и дерева',
      img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Old_brickwork._Red_brick.jpg/1280px-Old_brickwork._Red_brick.jpg',
      desc: 'Ручная формовка каждого кирпича или рельефа доски из прочной смеси. В отличие от дешёвой гипсовой плитки, нет повторяющегося рисунка, а оттенок тонируется точно под ваш интерьер.',
      rooms: ['Лофт-гостиная', 'Прихожая', 'Колонны и арки', 'Балкон и зона отдыха'],
      swatches: ['#8d4d38', '#b89f87', '#d8cec0', '#48433e'],
      days: '2–4 дня',
      price: 'от 60 BYN / м²'
    },
    {
      title: 'Барельефы и настенная скульптура',
      calcName: 'Барельеф и скульптура',
      img: './img/mikhail_hands_relief.jpg',
      desc: 'Объёмная художественная лепка по индивидуальному сюжету: пластика, природные мотивы, абстракция или каменные фрагменты. Создаётся в единственном экземпляре.',
      rooms: ['Центральная стена гостиной', 'Лестничный пролёт', 'Спальня', 'Холл и ресепшен'],
      swatches: ['#ebe4d8', '#c8bba7', '#8f7f6b', '#3a352f'],
      days: '4–8 дней',
      price: 'от 160 BYN / м²'
    },
    {
      title: 'Интерьерные картины и живопись',
      calcName: 'Интерьерная картина',
      img: './img/mikhail_rock_face.jpg',
      desc: 'Фактурные интерьерные картины мастихином, текстурной пастой, поталью или классическим маслом. Подбираю формат и колорит под оттенок стен и освещение комнаты.',
      rooms: ['Над диваном в гостиной', 'Кабинет', 'Спальня', 'Подарок на новоселье'],
      swatches: ['#c6a35f', '#7a5837', '#262320', '#ece4d5'],
      days: '5–10 дней',
      price: 'от 280 BYN за работу'
    },
    {
      title: 'Печатный бетон и реставрация',
      calcName: 'Печатный бетон',
      img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Polygonal_sandstone_and_limestone_wall.jpg/1280px-Polygonal_sandstone_and_limestone_wall.jpg',
      desc: 'Декоративный штампованный бетон с фактурой натурального камня для террас, цоколей и дорожек, а также художественная реставрация декоративных покрытий.',
      rooms: ['Террасы и крыльцо', 'Садовые дорожки', 'Цоколи и фасады', 'Реставрация декора'],
      swatches: ['#736c62', '#9c9384', '#b9ad99', '#3d3935'],
      days: '3–6 дней',
      price: 'от 75 BYN / м²'
    }
  ];

  const drawer = document.getElementById('finishDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const drawerStep = document.getElementById('drawerStep');
  const drawerImg = document.getElementById('drawerImg');
  const drawerTitle = document.getElementById('drawerTitle');
  const drawerDesc = document.getElementById('drawerDesc');
  const drawerTags = document.getElementById('drawerTags');
  const drawerSwatches = document.getElementById('drawerSwatches');
  const drawerDays = document.getElementById('drawerDays');
  const drawerPrice = document.getElementById('drawerPrice');
  const drawerClose = document.getElementById('drawerClose');
  const drawerPrev = document.getElementById('drawerPrev');
  const drawerNext = document.getElementById('drawerNext');
  const drawerCalcBtn = document.getElementById('drawerCalcBtn');

  let activeFinishIdx = 0;

  function renderDrawer(idx) {
    activeFinishIdx = (idx + finishesData.length) % finishesData.length;
    const item = finishesData[activeFinishIdx];
    drawerStep.textContent = `Техника 0${activeFinishIdx + 1} из 0${finishesData.length}`;
    drawerImg.src = item.img;
    drawerImg.alt = item.title;
    drawerTitle.textContent = item.title;
    drawerDesc.textContent = item.desc;
    drawerDays.textContent = item.days;
    drawerPrice.textContent = item.price;

    drawerTags.innerHTML = item.rooms.map((r) => `<span class="drawer-tag">${r}</span>`).join('');
    drawerSwatches.innerHTML = item.swatches
      .map((c) => `<span class="swatch-dot" style="background-color:${c}" title="${c}"></span>`)
      .join('');
  }

  function openDrawer(idx) {
    renderDrawer(idx);
    drawer.classList.add('is-open');
    drawerBackdrop.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    drawer.classList.remove('is-open');
    drawerBackdrop.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-finish]').forEach((el) => {
    const handler = () => openDrawer(Number(el.getAttribute('data-open-finish')) || 0);
    el.addEventListener('click', handler);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler();
      }
    });
  });

  if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);
  if (drawerPrev) drawerPrev.addEventListener('click', () => renderDrawer(activeFinishIdx - 1));
  if (drawerNext) drawerNext.addEventListener('click', () => renderDrawer(activeFinishIdx + 1));

  if (drawerCalcBtn) {
    drawerCalcBtn.addEventListener('click', () => {
      const targetTech = finishesData[activeFinishIdx].calcName;
      selectCalculatorTech(targetTech);
      closeDrawer();
      const calcEl = document.getElementById('calculator');
      if (calcEl) calcEl.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ========================================================================
     4. PORTFOLIO GALLERY FILTERS & LIGHTBOX
     ======================================================================== */
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const galleryCards = Array.from(document.querySelectorAll('.gallery-card'));

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-filter');
      filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      galleryCards.forEach((card) => {
        const match = cat === 'all' || card.getAttribute('data-cat') === cat;
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxSub = document.getElementById('lightboxSub');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');
  const lbClose = document.getElementById('lbClose');
  let activeLbIndex = 0;

  function showLightbox(idx) {
    activeLbIndex = (idx + galleryCards.length) % galleryCards.length;
    const card = galleryCards[activeLbIndex];
    const img = card.querySelector('img');
    const title = card.querySelector('.gallery-title');
    const cat = card.querySelector('.gallery-cat');

    lightboxImg.src = img ? img.src : '';
    lightboxImg.alt = img ? img.alt : '';
    lightboxTitle.textContent = title ? title.textContent : '';
    lightboxSub.textContent = cat ? cat.textContent : '';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  galleryCards.forEach((card, i) => {
    card.addEventListener('click', () => showLightbox(i));
  });

  if (lbPrev) lbPrev.addEventListener('click', () => showLightbox(activeLbIndex - 1));
  if (lbNext) lbNext.addEventListener('click', () => showLightbox(activeLbIndex + 1));
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawer();
      closeLightbox();
      closeMobileMenu();
    }
    if (lightbox && lightbox.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') showLightbox(activeLbIndex - 1);
      if (e.key === 'ArrowRight') showLightbox(activeLbIndex + 1);
    }
  });

  /* ========================================================================
     5. INTERACTIVE ESTIMATE CALCULATOR
     ======================================================================== */
  const techBtns = Array.from(document.querySelectorAll('#calcTechOptions .calc-opt'));
  const locBtns = Array.from(document.querySelectorAll('#calcLocations .calc-loc'));
  const areaSlider = document.getElementById('areaSlider');
  const areaOutput = document.getElementById('areaOutput');
  const areaGroup = document.getElementById('areaGroup');
  const resDays = document.getElementById('resDays');
  const resPrice = document.getElementById('resPrice');
  const calcForm = document.getElementById('calcForm');
  const calcFeedback = document.getElementById('calcFeedback');

  let selectedTechBtn = techBtns[0];
  let selectedLoc = 'ЖК «Минск Мир»';

  function updateCalculator() {
    if (!selectedTechBtn) return;
    const area = Number(areaSlider ? areaSlider.value : 12);
    const minRate = Number(selectedTechBtn.getAttribute('data-min') || 100);
    const days = selectedTechBtn.getAttribute('data-days') || '3–5 дней';
    const isFlat = selectedTechBtn.getAttribute('data-flat') === '1';

    if (areaGroup) areaGroup.style.display = isFlat ? 'none' : 'block';
    if (areaOutput) areaOutput.textContent = `${area} м²`;
    if (resDays) resDays.textContent = days;

    const total = isFlat ? minRate : Math.round((minRate * area) / 10) * 10;
    if (resPrice) {
      resPrice.textContent = `от ${total.toLocaleString('ru-RU')} BYN`;
    }
  }

  function selectCalculatorTech(techName) {
    const found = techBtns.find((b) => b.getAttribute('data-tech') === techName);
    if (!found) return;
    selectedTechBtn = found;
    techBtns.forEach((b) => b.classList.toggle('is-selected', b === found));
    updateCalculator();
  }

  techBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTechBtn = btn;
      techBtns.forEach((b) => b.classList.toggle('is-selected', b === btn));
      updateCalculator();
    });
  });

  locBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedLoc = btn.getAttribute('data-loc') || 'Минск';
      locBtns.forEach((b) => b.classList.toggle('is-selected', b === btn));
    });
  });

  if (areaSlider) {
    areaSlider.addEventListener('input', updateCalculator);
  }
  updateCalculator();

  if (calcForm) {
    calcForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('clientName').value || '').trim();
      const phone = (document.getElementById('clientPhone').value || '').trim();
      const tech = selectedTechBtn ? selectedTechBtn.getAttribute('data-tech') : 'Декор стен';
      const isFlat = selectedTechBtn && selectedTechBtn.getAttribute('data-flat') === '1';
      const areaText = isFlat ? 'индивидуальный размер' : `${areaSlider.value} м²`;

      if (!phone) {
        calcFeedback.textContent = 'Укажите номер телефона или Telegram, чтобы мастер мог прислать расчёт.';
        return;
      }

      calcFeedback.textContent = `Заявка сформирована (${tech}, ${areaText}, ${selectedLoc}). В рабочем сайте она мгновенно улетает Михаилу в Telegram.`;
      calcForm.reset();
      updateCalculator();
    });
  }

  /* ========================================================================
     6. FAQ ACCORDION & SCROLL REVEALS
     ======================================================================== */
  document.querySelectorAll('.faq-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.faq-item');
      const isOpen = item.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  });

  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
  /* ========================================================================
     7. STONE-PEBBLE ASSEMBLING FRAMES FOR KEY BLOCKS
     ======================================================================== */
  const stoneFrameControllers = [];

  function initStoneFrame(el) {
    const mode = el.getAttribute('data-stone-frame') || 'dark';
    const triggerMode = el.getAttribute('data-stone-trigger') || 'scroll';
    const pad = 14; // matches CSS inset: -14px
    const fCanvas = document.createElement('canvas');
    fCanvas.className = 'stone-frame-canvas';
    fCanvas.setAttribute('aria-hidden', 'true');
    el.appendChild(fCanvas);
    const fCtx = fCanvas.getContext('2d');

    const palettes = {
      dark: [
        { fill: '#4e473f', hi: '#8b8072' },
        { fill: '#6d6255', hi: '#b1a18c' },
        { fill: '#94836c', hi: '#d6c6ae' },
        { fill: '#c6a35f', hi: '#f7e9c4' }
      ],
      light: [
        { fill: '#6c6257', hi: '#a39685' },
        { fill: '#8e806f', hi: '#c7b8a3' },
        { fill: '#b3a189', hi: '#e3d7c3' },
        { fill: '#b9934d', hi: '#f2deab' }
      ]
    };

    const palList = palettes[mode] || palettes.dark;
    let pebbles = [];
    let w = 0;
    let h = 0;
    let animated = false;
    let settled = false;
    let frameRaf = null;

    function buildPerimeterPebbles() {
      const rect = el.getBoundingClientRect();
      w = Math.max(40, Math.round(rect.width));
      h = Math.max(40, Math.round(rect.height));
      const cw = w + pad * 2;
      const ch = h + pad * 2;

      fCanvas.width = Math.floor(cw * dpr);
      fCanvas.height = Math.floor(ch * dpr);
      fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const step = 11;
      const list = [];
      const totalPerim = (w + h) * 2;
      let dist = 0;

      function pushPebble(tx, ty, nx, ny, cornerBoost) {
        const isGold = Math.random() < (cornerBoost ? 0.42 : 0.24);
        const pal = palList[isGold ? 3 : Math.floor(Math.random() * 3)];
        const radius = cornerBoost ? (3.4 + Math.random() * 2.2) : (2.3 + Math.random() * 1.9);
        const scatter = 34 + Math.random() * 54;
        const tangentJitter = (Math.random() - 0.5) * 32;

        list.push({
          tx: tx + pad + (Math.random() - 0.5) * 2.4,
          ty: ty + pad + (Math.random() - 0.5) * 2.4,
          sx: tx + pad + nx * scatter + (-ny) * tangentJitter,
          sy: ty + pad + ny * scatter + nx * tangentJitter,
          rot: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 4.5,
          verts: makeRockPolygon(radius),
          fill: pal.fill,
          hi: pal.hi,
          order: dist / totalPerim
        });
      }

      // Top edge
      for (let x = 0; x <= w; x += step) {
        pushPebble(x, 0, 0, -1, x < 24 || x > w - 24);
        dist += step;
      }
      // Right edge
      for (let y = step; y <= h; y += step) {
        pushPebble(w, y, 1, 0, y < 24 || y > h - 24);
        dist += step;
      }
      // Bottom edge
      for (let x = w - step; x >= 0; x -= step) {
        pushPebble(x, h, 0, 1, x < 24 || x > w - 24);
        dist += step;
      }
      // Left edge
      for (let y = h - step; y > 0; y -= step) {
        pushPebble(0, y, -1, 0, y < 24 || y > h - 24);
        dist += step;
      }

      pebbles = list;
    }

    function drawFrameAt(progressElapsed, instant) {
      const cw = w + pad * 2;
      const ch = h + pad * 2;
      fCtx.clearRect(0, 0, cw, ch);

      for (let i = 0; i < pebbles.length; i++) {
        const p = pebbles[i];
        let c = 1;
        let glint = 0;

        if (!instant) {
          const delay = p.order * 480;
          const dur = 760;
          const raw = Math.max(0, Math.min(1, (progressElapsed - delay) / dur));
          c = easeOutQuint(raw);
          if (raw > 0.72 && raw < 1) {
            glint = Math.sin(((raw - 0.72) / 0.28) * Math.PI);
          }
        }

        if (c <= 0.01) continue;

        const x = p.sx + (p.tx - p.sx) * c;
        const y = p.sy + (p.ty - p.sy) * c;
        const rot = p.rot + (1 - c) * p.spin;
        const scale = 1.35 - c * 0.35;
        const cosR = Math.cos(rot) * scale;
        const sinR = Math.sin(rot) * scale;
        const verts = p.verts;

        fCtx.globalAlpha = Math.min(1, c * 1.25);
        fCtx.beginPath();
        fCtx.moveTo(x + verts[0].x * cosR - verts[0].y * sinR, y + verts[0].x * sinR + verts[0].y * cosR);
        for (let v = 1; v < verts.length; v++) {
          fCtx.lineTo(x + verts[v].x * cosR - verts[v].y * sinR, y + verts[v].x * sinR + verts[v].y * cosR);
        }
        fCtx.closePath();
        fCtx.fillStyle = glint > 0.55 ? '#e4c780' : p.fill;
        fCtx.fill();

        fCtx.beginPath();
        fCtx.moveTo(x + verts[0].x * cosR - verts[0].y * sinR, y + verts[0].x * sinR + verts[0].y * cosR);
        fCtx.lineTo(x + verts[1].x * cosR - verts[1].y * sinR, y + verts[1].x * sinR + verts[1].y * cosR);
        fCtx.strokeStyle = glint > 0.35 ? '#fff3d6' : p.hi;
        fCtx.lineWidth = 0.85;
        fCtx.stroke();
      }
      fCtx.globalAlpha = 1;
    }

    function playAssemble(force) {
      if (animated && !force) return;
      animated = true;
      if (frameRaf) cancelAnimationFrame(frameRaf);
      buildPerimeterPebbles();

      if (reducedMotion) {
        settled = true;
        drawFrameAt(2000, true);
        return;
      }

      const start = performance.now();
      function stepAnim(now) {
        const elap = now - start;
        drawFrameAt(elap, false);
        if (elap < 1320) {
          frameRaf = requestAnimationFrame(stepAnim);
        } else {
          settled = true;
          drawFrameAt(2000, true);
        }
      }
      frameRaf = requestAnimationFrame(stepAnim);
    }

    function onResize() {
      if (settled) {
        buildPerimeterPebbles();
        drawFrameAt(2000, true);
      }
    }

    const ctrl = { el, triggerMode, playAssemble, onResize };
    stoneFrameControllers.push(ctrl);

    if (triggerMode === 'scroll') {
      if ('IntersectionObserver' in window && !reducedMotion) {
        const fio = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                playAssemble(false);
                fio.unobserve(el);
              }
            });
          },
          { threshold: 0.16 }
        );
        fio.observe(el);
      } else {
        playAssemble(false);
      }
    }
  }

  function triggerAfterIntroFrames() {
    stoneFrameControllers.forEach((c) => {
      if (c.triggerMode === 'after-intro') {
        setTimeout(() => c.playAssemble(true), 420);
      }
    });
  }

  document.querySelectorAll('[data-stone-frame]').forEach(initStoneFrame);

  if (reducedMotion) {
    triggerAfterIntroFrames();
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      stoneFrameControllers.forEach((c) => c.onResize());
    }, 180);
  });
})();
