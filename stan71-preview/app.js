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

  // Generate an irregular 4-to-6-vertex rock chip polygon
  function makeRockPolygon(radius) {
    const sides = 4 + Math.floor(Math.random() * 3);
    const verts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const r = radius * (0.58 + Math.random() * 0.52);
      verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return verts;
  }

  // Sample exact pixel silhouette of "STAN 71" onto offscreen canvas
  function buildRockShards(viewW, viewH) {
    const off = document.createElement('canvas');
    const sampleW = Math.min(540, Math.floor(viewW * 0.88));
    const sampleH = Math.min(200, Math.floor(viewH * 0.3));
    off.width = sampleW;
    off.height = sampleH;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, sampleW, sampleH);

    // Draw monumental "STAN 71" + architectural framing lines
    const fontSize = Math.min(96, Math.floor(sampleW * 0.21));
    octx.fillStyle = '#ffffff';
    octx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText('STAN 71', sampleW / 2, sampleH * 0.52);

    // Thin top/bottom chisel rules
    octx.fillRect(sampleW * 0.22, sampleH * 0.14, sampleW * 0.56, 3);
    octx.fillRect(sampleW * 0.18, sampleH * 0.85, sampleW * 0.64, 3);

    const data = octx.getImageData(0, 0, sampleW, sampleH).data;
    const pts = [];
    const step = viewW < 640 ? 4 : 5;
    const offsetX = (viewW - sampleW) / 2;
    const offsetY = (viewH - sampleH) / 2 - 14;

    for (let y = 0; y < sampleH; y += step) {
      for (let x = 0; x < sampleW; x += step) {
        const idx = (y * sampleW + x) * 4;
        if (data[idx + 3] > 95) {
          pts.push({ tx: offsetX + x, ty: offsetY + y });
        }
      }
    }

    // Palette of natural stone chips: basalt, slate, sandstone, travertine, antique gold vein
    const rockPalette = [
      { fill: '#47413a', hi: '#786e62' },
      { fill: '#5f564b', hi: '#9c8f7e' },
      { fill: '#8b7b66', hi: '#c9b89f' },
      { fill: '#a99880', hi: '#e3d5be' },
      { fill: '#c6a35f', hi: '#f4e4bd' } // mineral gold glint
    ];

    const maxShards = viewW < 640 ? 270 : 360;
    const stride = Math.max(1, Math.floor(pts.length / maxShards));
    const list = [];

    for (let i = 0; i < pts.length; i += stride) {
      const p = pts[i];
      const pal = rockPalette[Math.random() < 0.22 ? 4 : Math.floor(Math.random() * 4)];
      const baseSize = 3.2 + Math.random() * 5.8;

      // Independent full-viewport X and Y orbital spread so mobile 390x844 uses 100% height!
      const rx = (0.14 + Math.random() * 0.44) * viewW;
      const ry = (0.14 + Math.random() * 0.44) * viewH;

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
        spin: (Math.random() - 0.5) * 3.2,
        verts: makeRockPolygon(baseSize),
        fill: pal.fill,
        hi: pal.hi,
        delay: Math.random() * 0.26
      });
    }

    // Floating background mineral dust specks
    const dustList = [];
    for (let j = 0; j < 65; j++) {
      dustList.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        vx: (Math.random() - 0.5) * 18,
        vy: -6 - Math.random() * 14,
        r: 0.8 + Math.random() * 1.6,
        alpha: 0.14 + Math.random() * 0.28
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
    let locked = false;

    function renderFrame(now) {
      const elapsed = now - tStart;
      const tSec = elapsed / 1000;
      const cx = w / 2;
      const cy = h / 2 - 12;

      // Obsidian background with subtle warm radial center glow
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0c0a07';
      ctx.fillRect(0, 0, w, h);

      const glowGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.52);
      glowGrad.addColorStop(0, 'rgba(198, 163, 95, 0.09)');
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
        ctx.globalAlpha = d.alpha * (elapsed < 2500 ? 1 : Math.max(0.2, 1 - (elapsed - 2500) / 700));
        ctx.fill();
      }

      // Draw polygonal stone shards assembling into "STAN 71"
      const masterAlpha = elapsed < 2480 ? 1 : Math.max(0, 1 - (elapsed - 2480) / 520);
      if (masterAlpha > 0.01) {
        const entryAlpha = Math.min(1, elapsed / 420);

        for (let i = 0; i < shards.length; i++) {
          const s = shards[i];

          // Weightless orbital stone drift across full viewport
          const swirl = s.angle + tSec * s.orbitSpeed;
          const breathe = 0.78 + 0.24 * Math.sin(tSec * 1.6 + s.phase);
          const ox = cx + Math.cos(swirl * s.freqX) * s.rx * breathe;
          const oy = cy + Math.sin(swirl * s.freqY + s.phase * 0.6) * s.ry * breathe;

          // Convergence timeline: 1220ms -> 2320ms
          const convStart = 1180 + s.delay * 780;
          const convDur = 1040;
          const rawC = Math.max(0, Math.min(1, (elapsed - convStart) / convDur));
          const c = easeInOutExpo(rawC);

          const x = ox + (s.tx - ox) * c;
          const y = oy + (s.ty - oy) * c;
          const scale = 1.15 - c * 0.62; // chips tighten into fine sculptural grain
          const rot = s.rot + tSec * s.spin * (1 - c * 0.9);

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.scale(scale, scale);
          ctx.globalAlpha = entryAlpha * masterAlpha * (0.72 + 0.28 * c);

          // Main faceted stone body
          ctx.beginPath();
          ctx.moveTo(s.verts[0].x, s.verts[0].y);
          for (let v = 1; v < s.verts.length; v++) {
            ctx.lineTo(s.verts[v].x, s.verts[v].y);
          }
          ctx.closePath();
          ctx.fillStyle = s.fill;
          ctx.fill();

          // Chisel highlight edge (gives 3D rock volume)
          ctx.beginPath();
          ctx.moveTo(s.verts[0].x, s.verts[0].y);
          ctx.lineTo(s.verts[1].x, s.verts[1].y);
          if (s.verts[2]) ctx.lineTo(s.verts[2].x, s.verts[2].y);
          ctx.strokeStyle = s.hi;
          ctx.lineWidth = 0.9;
          ctx.stroke();

          ctx.restore();
        }
      }

      // Crossfade crisp gold-stone monogram lock
      if (elapsed >= 2280 && !locked) {
        locked = true;
        logoLock.classList.add('is-locked');
      }

      // Diagonal grazing architectural light beam across the assembled stone logo
      if (elapsed >= 2380 && elapsed <= 3050) {
        const sp = easeOutQuint((elapsed - 2380) / 670);
        const beamX = cx - 260 + sp * 520;
        const grad = ctx.createLinearGradient(beamX - 70, cy - 90, beamX + 70, cy + 90);
        grad.addColorStop(0, 'rgba(246, 235, 210, 0)');
        grad.addColorStop(0.5, 'rgba(246, 235, 210, 0.22)');
        grad.addColorStop(1, 'rgba(246, 235, 210, 0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = grad;
        ctx.fillRect(cx - 280, cy - 110, 560, 220);
      }

      if (elapsed < 3220) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        preloader.classList.add('is-sliding');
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
})();
