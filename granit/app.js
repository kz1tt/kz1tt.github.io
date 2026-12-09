(function () {
  'use strict';

  /* ========================================================================
     1. PERSONALIZE PAGE FROM ?c=<slug> OR ?name=...&city=...
     ======================================================================== */
  const DEFAULT_BRAND = {
    name: 'Гранитный завод №1',
    city: 'Санкт-Петербург',
    address: 'Собственное производство и выставочный зал',
    hours: 'Ежедневно 09:00–19:00',
    phoneDisplay: '+7 (812) 627-63-06',
    phoneHref: '+78126276306',
    tg: '',
    wa: 'https://wa.me/79114002322',
    vk: '',
    email: '',
    revs: 28,
    rating: 5.0,
    branches: 2,
  };

  function resolveBrand() {
    const params = new URLSearchParams(window.location.search);
    const slug = (params.get('c') || params.get('slug') || '').trim().toLowerCase();
    const presets = window.GRANIT_PRESETS || {};
    const base = slug && presets[slug] ? Object.assign({}, DEFAULT_BRAND, presets[slug]) : Object.assign({}, DEFAULT_BRAND);

    const customName = params.get('name');
    const customCity = params.get('city');
    const customPhone = params.get('phone');
    if (customName) base.name = customName.trim().slice(0, 48);
    if (customCity) base.city = customCity.trim().slice(0, 32);
    if (customPhone) {
      base.phoneDisplay = customPhone.trim();
      base.phoneHref = '+' + customPhone.replace(/\D/g, '');
    }
    return base;
  }

  function getMonogram(name) {
    const words = (name || 'ГМ').replace(/["«»()№]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return (words[0] || 'ГМ').slice(0, 2).toUpperCase();
  }

  function pluralBranches(n) {
    if (n % 10 === 1 && n % 100 !== 11) return n + ' филиал';
    if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return n + ' филиала';
    return n + ' филиалов';
  }

  const brand = resolveBrand();
  document.title = brand.name + ' — памятники из гранита, г. ' + brand.city;

  document.querySelectorAll('[data-brand-name]').forEach(function (el) {
    el.textContent = brand.name;
  });
  document.querySelectorAll('[data-brand-monogram]').forEach(function (el) {
    el.textContent = getMonogram(brand.name);
  });
  document.querySelectorAll('[data-brand-city]').forEach(function (el) {
    el.textContent = brand.city;
  });
  document.querySelectorAll('[data-brand-hours]').forEach(function (el) {
    const h = brand.hours || DEFAULT_BRAND.hours;
    el.textContent = h.indexOf('00:00') !== -1 ? 'Круглосуточно, без выходных' : h;
  });
  document.querySelectorAll('[data-brand-phone]').forEach(function (el) {
    el.textContent = brand.phoneDisplay;
  });
  document.querySelectorAll('[data-brand-phone-link]').forEach(function (el) {
    el.setAttribute('href', 'tel:' + brand.phoneHref);
  });
  document.querySelectorAll('[data-brand-address]').forEach(function (el) {
    el.textContent = brand.address ? 'г. ' + brand.city + ', ' + brand.address : 'г. ' + brand.city;
  });

  const addrShort = document.querySelector('[data-brand-address-short]');
  if (addrShort && brand.address) {
    addrShort.textContent = brand.address;
  }

  // Email visibility
  const emailLink = document.querySelector('[data-brand-email-link]');
  const emailSep = document.querySelector('[data-email-sep]');
  if (brand.email && emailLink) {
    emailLink.setAttribute('href', 'mailto:' + brand.email);
    const span = emailLink.querySelector('[data-brand-email]');
    if (span) span.textContent = brand.email;
  } else {
    if (emailLink) emailLink.style.display = 'none';
    if (emailSep) emailSep.style.display = 'none';
  }

  // Telegram & WhatsApp direct links (fallback gracefully to consultation modal if absent)
  document.querySelectorAll('[data-brand-tg-link]').forEach(function (el) {
    if (brand.tg) {
      el.setAttribute('href', brand.tg);
    } else if (brand.wa) {
      el.setAttribute('href', brand.wa);
    } else {
      el.removeAttribute('target');
      el.setAttribute('href', '#contacts');
    }
  });
  document.querySelectorAll('[data-brand-wa-link]').forEach(function (el) {
    if (brand.wa) {
      el.setAttribute('href', brand.wa);
    } else if (brand.tg) {
      el.setAttribute('href', brand.tg);
    } else {
      el.removeAttribute('target');
      el.setAttribute('href', '#contacts');
    }
  });

  // Dynamic real stats (branches / 2GIS reviews) when available
  const heroStat = document.querySelector('[data-hero-stat]');
  if (heroStat) {
    if (brand.branches >= 2) {
      heroStat.textContent = pluralBranches(brand.branches) + ' · ' + brand.city;
    } else if (brand.revs >= 10) {
      heroStat.textContent = brand.rating.toFixed(1) + ' ★ (' + brand.revs + ' отзывов)';
    }
  }

  const kpi2 = document.querySelector('[data-kpi-2]');
  const kpi2Label = document.querySelector('[data-kpi-2-label]');
  if (kpi2 && brand.revs >= 5 && brand.rating >= 4.2) {
    kpi2.textContent = brand.rating.toFixed(1) + ' ★';
    if (kpi2Label) kpi2Label.textContent = brand.revs + ' реальных отзывов клиентов';
  }
  const kpi3 = document.querySelector('[data-kpi-3]');
  const kpi3Label = document.querySelector('[data-kpi-3-label]');
  if (kpi3 && brand.branches >= 2) {
    kpi3.textContent = String(brand.branches);
    if (kpi3Label) kpi3Label.textContent = 'офиса и выставочных зала в регионе';
  }

  const preSub = document.getElementById('preloaderSub');
  if (preSub) {
    preSub.textContent = 'Гранитная мастерская · ' + brand.city;
  }

  /* ========================================================================
     2. STAN 71 STONE-SHARD LOGO ASSEMBLY PRELOADER (DYNAMIC WORKSHOP NAME)
     ======================================================================== */
  const preloader = document.getElementById('preloader');
  const rockCanvas = document.getElementById('rockCanvas');
  const rctx = rockCanvas ? rockCanvas.getContext('2d') : null;
  const preMeta = document.getElementById('preloaderMeta');
  const skipBtn = document.getElementById('skipPreloader');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let rafId = null;
  let introTimers = [];

  function easeInOutExpo(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
  }

  function makeRockPolygon(radius) {
    const sides = 5 + Math.floor(Math.random() * 3);
    const verts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.36;
      const r = radius * (0.64 + Math.random() * 0.42);
      verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return verts;
  }

  // Split long workshop names cleanly into 1 or 2 balanced lines
  function splitBrandLines(raw) {
    const clean = (raw || 'ГРАНИТ').trim().toUpperCase();
    if (clean.length <= 16) return [clean];
    const words = clean.split(/\s+/);
    if (words.length === 1) return [clean];
    let bestSplit = 1;
    let bestDiff = 999;
    for (let i = 1; i < words.length; i++) {
      const l1 = words.slice(0, i).join(' ').length;
      const l2 = words.slice(i).join(' ').length;
      const diff = Math.abs(l1 - l2);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestSplit = i;
      }
    }
    return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
  }

  const SHARD_COLORS = [
    { fill: '#2c2925', stroke: '#b39864' },
    { fill: '#3d3832', stroke: '#c9b07d' },
    { fill: '#4e473f', stroke: '#b39864' },
    { fill: '#b39864', stroke: '#e2cba0' },
    { fill: '#6e6456', stroke: '#c9b07d' },
  ];

  function buildRockShards(viewW, viewH) {
    const isMobile = viewW < 640;
    const sampleW = Math.min(720, Math.floor(viewW * 0.92));
    const lines = splitBrandLines(brand.name);
    const sampleH = lines.length > 1 ? (isMobile ? 210 : 260) : (isMobile ? 160 : 210);

    const off = document.createElement('canvas');
    off.width = sampleW;
    off.height = sampleH;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, sampleW, sampleH);

    // Auto-fit font size cleanly inside 90% of sample width
    const longest = lines.reduce(function (a, b) { return a.length >= b.length ? a : b; }, '');
    let fontSize = isMobile ? 54 : 84;
    while (fontSize > 24) {
      octx.font = '600 ' + fontSize + 'px "Cormorant Garamond", Georgia, serif';
      if (octx.measureText(longest).width <= sampleW * 0.88) break;
      fontSize -= 3;
    }

    octx.fillStyle = '#ffffff';
    octx.strokeStyle = '#ffffff';
    octx.lineWidth = isMobile ? 1.8 : 2.4;
    octx.lineJoin = 'round';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';

    const cx = sampleW / 2;
    if (lines.length === 1) {
      octx.strokeText(lines[0], cx, sampleH * 0.45);
      octx.fillText(lines[0], cx, sampleH * 0.45);
    } else {
      octx.strokeText(lines[0], cx, sampleH * 0.3);
      octx.fillText(lines[0], cx, sampleH * 0.3);
      octx.strokeText(lines[1], cx, sampleH * 0.62);
      octx.fillText(lines[1], cx, sampleH * 0.62);
    }

    // Chiseled stone rule beneath wordmark
    const ruleW = Math.min(sampleW * 0.56, 260);
    octx.fillRect(cx - ruleW / 2, sampleH * 0.86, ruleW, isMobile ? 3 : 4);

    const data = octx.getImageData(0, 0, sampleW, sampleH).data;
    const step = isMobile ? 4 : 5;
    const rawPts = [];
    const offsetX = (viewW - sampleW) / 2;
    const offsetY = (viewH - sampleH) / 2 - (isMobile ? 22 : 26);

    for (let y = 0; y < sampleH; y += step) {
      for (let x = 0; x < sampleW; x += step) {
        const idx = (y * sampleW + x) * 4;
        if (data[idx + 3] > 90) {
          rawPts.push({ x: offsetX + x, y: offsetY + y });
        }
      }
    }

    const maxShards = isMobile ? 380 : 520;
    const stride = Math.max(1, Math.floor(rawPts.length / maxShards));
    const shards = [];

    for (let i = 0; i < rawPts.length; i += stride) {
      const pt = rawPts[i];
      const angle = Math.random() * Math.PI * 2;
      const dist = (isMobile ? Math.max(viewW, viewH) * 0.42 : Math.min(viewW, viewH) * 0.46) * (0.45 + Math.random() * 0.75);
      const sx = viewW / 2 + Math.cos(angle) * dist;
      const sy = viewH / 2 + Math.sin(angle) * dist * 0.72;
      const rad = isMobile ? (2.6 + Math.random() * 2.2) : (3.1 + Math.random() * 2.5);
      const tone = SHARD_COLORS[Math.floor(Math.random() * SHARD_COLORS.length)];

      shards.push({
        sx, sy,
        tx: pt.x + (Math.random() - 0.5) * 1.4,
        ty: pt.y + (Math.random() - 0.5) * 1.4,
        rot0: (Math.random() - 0.5) * 6,
        rot1: (Math.random() - 0.5) * 0.4,
        verts: makeRockPolygon(rad),
        fill: tone.fill,
        stroke: tone.stroke,
        delay: Math.random() * 0.22,
      });
    }
    return shards;
  }

  function finishIntro() {
    if (rafId) cancelAnimationFrame(rafId);
    introTimers.forEach(clearTimeout);
    introTimers = [];
    if (!preloader) {
      document.body.classList.add('is-revealed');
      return;
    }
    preloader.classList.add('is-sliding');
    introTimers.push(setTimeout(function () {
      document.body.classList.add('is-revealed');
    }, 240));
    introTimers.push(setTimeout(function () {
      preloader.classList.add('is-hidden');
    }, 820));
  }

  function playIntro() {
    if (!preloader || !rctx || reducedMotion) {
      if (preloader) preloader.classList.add('is-hidden');
      document.body.classList.add('is-revealed');
      return;
    }
    if (rafId) cancelAnimationFrame(rafId);
    introTimers.forEach(clearTimeout);
    introTimers = [];

    document.body.classList.remove('is-revealed');
    preloader.classList.remove('is-hidden', 'is-sliding');
    if (preMeta) preMeta.classList.remove('is-visible');

    const w = window.innerWidth;
    const h = window.innerHeight;
    rockCanvas.width = Math.floor(w * dpr);
    rockCanvas.height = Math.floor(h * dpr);
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const shards = buildRockShards(w, h);
    const tStart = performance.now();
    let metaShown = false;

    function frame(now) {
      const elapsed = now - tStart;
      rctx.fillStyle = '#11100e';
      rctx.fillRect(0, 0, w, h);

      if (!metaShown && elapsed > 1250) {
        metaShown = true;
        if (preMeta) preMeta.classList.add('is-visible');
      }

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const rawT = Math.max(0, Math.min(1, (elapsed - s.delay * 650) / 1150));
        const p = easeInOutExpo(rawT);
        const x = s.sx + (s.tx - s.sx) * p;
        const y = s.sy + (s.ty - s.sy) * p;
        const rot = s.rot0 + (s.rot1 - s.rot0) * p;

        rctx.save();
        rctx.translate(x, y);
        rctx.rotate(rot);
        rctx.beginPath();
        for (let v = 0; v < s.verts.length; v++) {
          if (v === 0) rctx.moveTo(s.verts[v].x, s.verts[v].y);
          else rctx.lineTo(s.verts[v].x, s.verts[v].y);
        }
        rctx.closePath();
        rctx.fillStyle = s.fill;
        rctx.strokeStyle = s.stroke;
        rctx.lineWidth = 0.85;
        rctx.globalAlpha = Math.min(1, 0.25 + p * 0.75);
        rctx.fill();
        rctx.stroke();
        rctx.restore();
      }

      if (elapsed < 2250) {
        rafId = requestAnimationFrame(frame);
      } else {
        finishIntro();
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  if (skipBtn) skipBtn.addEventListener('click', finishIntro);
  const replayBtn = document.getElementById('replayIntroBtn');
  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      playIntro();
    });
  }

  // Wait briefly for Cormorant Garamond before sampling stone-shard wordmark
  Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(function (res) { setTimeout(res, 280); }),
  ]).then(playIntro);

  /* ========================================================================
     3. MOBILE MENU DRAWER
     ======================================================================== */
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerClose = document.getElementById('drawerClose');

  function toggleDrawer(open) {
    if (!mobileDrawer) return;
    mobileDrawer.classList.toggle('is-open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    if (burgerBtn) burgerBtn.setAttribute('aria-expanded', String(open));
  }

  if (burgerBtn) burgerBtn.addEventListener('click', function () { toggleDrawer(true); });
  if (drawerClose) drawerClose.addEventListener('click', function () { toggleDrawer(false); });
  document.querySelectorAll('.drawer-link').forEach(function (a) {
    a.addEventListener('click', function () { toggleDrawer(false); });
  });

  /* ========================================================================
     4. WORKS FILTER + CATEGORY TILE JUMP
     ======================================================================== */
  const filterTabs = Array.from(document.querySelectorAll('.filter-tab'));
  const workCards = Array.from(document.querySelectorAll('.work-card'));

  function applyFilter(cat) {
    filterTabs.forEach(function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-filter') === cat);
    });
    workCards.forEach(function (card) {
      const show = cat === 'all' || card.getAttribute('data-cat') === cat;
      card.classList.toggle('is-hidden', !show);
    });
  }

  filterTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      applyFilter(tab.getAttribute('data-filter') || 'all');
    });
  });

  document.querySelectorAll('[data-jump-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const cat = btn.getAttribute('data-jump-filter') || 'all';
      applyFilter(cat);
      const sec = document.getElementById('works');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ========================================================================
     5. INTERACTIVE ESTIMATE CALCULATOR
     ======================================================================== */
  const calcType = document.getElementById('calcType');
  const calcStone = document.getElementById('calcStone');
  const calcSize = document.getElementById('calcSize');
  const optEngrave = document.getElementById('optEngrave');
  const optInstall = document.getElementById('optInstall');
  const optTile = document.getElementById('optTile');
  const calcTotal = document.getElementById('calcTotal');
  const calcSubmitBtn = document.getElementById('calcSubmitBtn');

  function formatRub(n) {
    return 'от ' + Math.round(n / 1000) * 1000 + ' ₽';
  }

  function formatRubPretty(n) {
    const rounded = Math.round(n / 1000) * 1000;
    return 'от ' + rounded.toLocaleString('ru-RU') + ' ₽';
  }

  function recalc() {
    if (!calcType || !calcStone || !calcSize || !calcTotal) return;
    let sum = Number(calcType.value) * Number(calcStone.value) * Number(calcSize.value);
    if (optEngrave && optEngrave.checked) sum += 9000;
    if (optInstall && optInstall.checked) sum += 14000;
    if (optTile && optTile.checked) sum += 32000;
    calcTotal.textContent = formatRubPretty(sum);
    calcTotal.classList.remove('is-updated');
    void calcTotal.offsetWidth;
    calcTotal.classList.add('is-updated');
    return sum;
  }

  [calcType, calcStone, calcSize, optEngrave, optInstall, optTile].forEach(function (el) {
    if (el) el.addEventListener('change', recalc);
  });
  recalc();

  /* ========================================================================
     6. CONSULTATION MODAL & WORK LIGHTBOX
     ======================================================================== */
  const consultModal = document.getElementById('consultModal');
  const consultContext = document.getElementById('consultContext');
  const consultForm = document.getElementById('consultForm');
  const consultStatus = document.getElementById('consultStatus');
  const cComment = document.getElementById('cComment');

  function openConsult(topic) {
    toggleDrawer(false);
    closeModals();
    if (consultContext) consultContext.textContent = topic || 'Подготовим варианты моделей и расчёт стоимости.';
    if (cComment && topic && topic.indexOf('Расчёт') === 0) {
      cComment.value = topic;
    }
    if (consultStatus) consultStatus.classList.remove('is-visible');
    if (consultModal) consultModal.classList.add('is-open');
  }

  function closeModals() {
    document.querySelectorAll('.modal-overlay').forEach(function (m) {
      m.classList.remove('is-open');
    });
  }

  document.querySelectorAll('[data-open-modal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openConsult(btn.getAttribute('data-open-modal') || '');
    });
  });

  if (calcSubmitBtn) {
    calcSubmitBtn.addEventListener('click', function () {
      const typeLabel = calcType ? calcType.options[calcType.selectedIndex].text : '';
      const stoneLabel = calcStone ? calcStone.options[calcStone.selectedIndex].text : '';
      const totalStr = calcTotal ? calcTotal.textContent : '';
      openConsult('Расчёт по калькулятору: ' + typeLabel + ', ' + stoneLabel + ' (' + totalStr + ')');
    });
  }

  document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
    btn.addEventListener('click', closeModals);
  });
  document.querySelectorAll('.modal-overlay').forEach(function (overlay) {
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModals();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModals();
      toggleDrawer(false);
    }
  });

  if (consultForm) {
    consultForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const nameVal = (document.getElementById('cName').value || '').trim();
      const phoneVal = (document.getElementById('cPhone').value || '').trim();
      if (consultStatus) {
        consultStatus.textContent =
          'Спасибо, ' + nameVal + '! Заявка принята, специалист мастерской «' + brand.name + '» свяжется с вами по номеру ' + phoneVal + '.';
        consultStatus.classList.add('is-visible');
      }
      consultForm.reset();
    });
  }

  // Work Lightbox Data
  const WORKS_DATA = [
    {
      img: './img/cat-classic.jpg',
      tag: 'Габбро-диабаз (Карелия) · 100 × 50 × 8 см',
      title: 'Классическая стела с волной',
      desc: 'Цельный карельский габбро-диабаз высшей категории с 5-сторонней зеркальной полировкой. В комплект входят стела, тумба и цветник. Возможна гравировка портрета, фотокерамика или бронзовые буквы.',
      price: 'от 34 000 ₽',
    },
    {
      img: './img/cat-double.jpg',
      tag: 'Габбро + Дымовский · 120 × 70 × 8 см',
      title: 'Двойной семейный памятник',
      desc: 'Горизонтальный семейный памятник в сочетании чёрного карельского габбро-диабаза и тёплого коричневого Дымовского гранита. Подготавливаем бесплатный макет расположения портретов и надписей.',
      price: 'от 76 000 ₽',
    },
    {
      img: './img/cat-complex.jpg',
      tag: 'Комплекс под ключ · 200 × 220 см',
      title: 'Семейный мемориальный комплекс',
      desc: 'Полное благоустройство участка: армированный бетонный фундамент, облицовка противоскользящей гранитной плиткой, гранитный цоколь, ваза, лампада и основная стела. Гарантия до 30 лет.',
      price: 'от 165 000 ₽',
    },
    {
      img: './img/cat-cross.jpg',
      tag: 'Габбро-диабаз · 120 × 60 × 8 см',
      title: 'Монумент с резным крестом',
      desc: 'Модель ручной резьбы по камню со строгим рельефным крестом и полированными фасками. Доступна в размерах от 100 до 140 см.',
      price: 'от 52 000 ₽',
    },
    {
      img: './img/hero-complex.jpg',
      tag: 'Индивидуальный 3D-проект · 240 × 240 см',
      title: 'Архитектурный комплекс из гранита',
      desc: 'Индивидуальный проект мемориального ансамбля с предварительной 3D-визуализацией, подбором пород гранита и авторским надзором на монтаже.',
      price: 'от 240 000 ₽',
    },
    {
      img: './img/cat-classic.jpg',
      tag: 'Дымовский гранит · 110 × 55 × 8 см',
      title: 'Фигурная стела «Арка»',
      desc: 'Благородный коричневый Дымовский гранит в сочетании с контрастной чёрной накладкой под портрет и надпись.',
      price: 'от 48 000 ₽',
    },
  ];

  const workLightbox = document.getElementById('workLightbox');
  const lbImg = document.getElementById('lbImg');
  const lbTag = document.getElementById('lbTag');
  const lbTitle = document.getElementById('lbTitle');
  const lbDesc = document.getElementById('lbDesc');
  const lbPrice = document.getElementById('lbPrice');
  const lbCalcBtn = document.getElementById('lbCalcBtn');

  document.querySelectorAll('[data-open-work]').forEach(function (el) {
    el.addEventListener('click', function () {
      const idx = Number(el.getAttribute('data-open-work')) || 0;
      const item = WORKS_DATA[idx] || WORKS_DATA[0];
      if (lbImg) lbImg.src = item.img;
      if (lbTag) lbTag.textContent = item.tag;
      if (lbTitle) lbTitle.textContent = item.title;
      if (lbDesc) lbDesc.textContent = item.desc;
      if (lbPrice) lbPrice.textContent = item.price;
      if (lbCalcBtn) {
        lbCalcBtn.onclick = function () {
          openConsult('Расчёт: ' + item.title + ' (' + item.price + ')');
        };
      }
      if (workLightbox) workLightbox.classList.add('is-open');
    });
  });

  /* ========================================================================
     7. FAQ ACCORDION
     ======================================================================== */
  document.querySelectorAll('.faq-q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ========================================================================
     8. SCROLL PROGRESS BAR, MOBILE QUICK BAR & STAGGERED REVEAL ANIMATIONS
     ======================================================================== */
  const progressBar = document.getElementById('scrollProgress');
  const mobileQuickBar = document.getElementById('mobileQuickBar');
  if (progressBar || mobileQuickBar) {
    let ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        if (progressBar) {
          const docH = document.documentElement.scrollHeight - window.innerHeight;
          const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
          progressBar.style.width = pct.toFixed(1) + '%';
        }
        if (mobileQuickBar) {
          mobileQuickBar.classList.toggle('is-visible', window.scrollY > 320);
        }
        ticking = false;
      });
    }, { passive: true });
  }

  function setupScrollAnimations() {
    const isMobile = window.innerWidth <= 720;
    const groups = [
      { sel: '.section-light .eyebrow, .section-dark .eyebrow, .section-sand .eyebrow, .section-h2, .section-sub', cls: 'anim-up', stagger: 55 },
      { sel: '.cat-tile', cls: 'anim-scale', stagger: 60 },
      { sel: '.price-card', cls: 'anim-up', stagger: 85 },
      { sel: '.prod-grid > div:first-child', cls: 'anim-left', stagger: 0 },
      { sel: '.prod-photo', cls: 'anim-right', stagger: 90 },
      { sel: '.stone-card', cls: 'anim-scale', stagger: 70 },
      { sel: '.adv-item', cls: 'anim-up', stagger: 65 },
      { sel: '.about-card', cls: 'anim-left', stagger: 0 },
      { sel: '.calc-card', cls: 'anim-right', stagger: 80 },
      { sel: '.faq-item', cls: 'anim-up', stagger: 50 },
    ];

    // On desktop animate each work card individually; on mobile animate the whole swipe strip together so off-screen cards are never invisible when swiping!
    if (isMobile) {
      groups.push({ sel: '.works-grid', cls: 'anim-up', stagger: 0 });
    } else {
      groups.push({ sel: '.work-card', cls: 'anim-up', stagger: 85 });
    }

    const targets = [];
    groups.forEach(function (g) {
      const els = Array.from(document.querySelectorAll(g.sel));
      els.forEach(function (el, idx) {
        if (el.closest('.modal-overlay') || el.closest('.hero')) return;
        el.classList.add(g.cls);
        if (g.stagger > 0) {
          const delay = (idx % (isMobile ? 4 : 6)) * g.stagger;
          el.style.transitionDelay = delay + 'ms';
        }
        targets.push(el);
      });
    });

    if (reducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          const el = entry.target;
          el.classList.add('is-in');
          setTimeout(function () { el.style.transitionDelay = ''; }, 950);
          io.unobserve(el);
        }
      });
    }, { threshold: isMobile ? 0.05 : 0.1, rootMargin: isMobile ? '0px 0px -12px 0px' : '0px 0px -36px 0px' });

    targets.forEach(function (el) { io.observe(el); });
  }

  setupScrollAnimations();
})();
