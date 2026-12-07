(function () {
  'use strict';

  const STORAGE_KEY = 'vv_estetik_config_v2';
  const LEADS_KEY = 'vv_estetik_leads_v1';
  const NOK_KEY = 'vv_estetik_nok_v1';
  const A11Y_KEY = 'vv_estetik_a11y_v1';
  const COOKIE_KEY = 'vv_estetik_cookie_ok';

  function loadData() {
    const base = JSON.parse(JSON.stringify(window.VV_DEFAULT_DATA));
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        if (saved.clinic) Object.assign(base.clinic, saved.clinic);
        if (saved.integrations) {
          Object.keys(saved.integrations).forEach((k) => {
            if (saved.integrations[k] !== '' && saved.integrations[k] != null) {
              base.integrations[k] = saved.integrations[k];
            }
          });
        }
        if (Array.isArray(saved.doctors) && saved.doctors.length) base.doctors = saved.doctors;
        if (Array.isArray(saved.priceTabs) && saved.priceTabs.length) base.priceTabs = saved.priceTabs;
        if (Array.isArray(saved.faq) && saved.faq.length) base.faq = saved.faq;
      }
    } catch (e) {
      // ignore corrupted localStorage
    }
    return base;
  }

  const DATA = loadData();

  // 6 карточек направлений с запеченными в #F1F1F1 3D-рендерами (0% квадрата на iOS Safari)
  const DIRECTION_CARDS = [
    {
      id: 'therapy',
      cat: 'therapy',
      title: 'Лечение зубов',
      items: ['Лечение кариеса', 'Эндодонтия каналов', 'Лечение под микроскопом', 'Эстетическая реставрация'],
      from: 'от 600 ₽',
      img: './img/3d-therapy.jpg?v=chrome2',
      filter: (tab) => tab.id === 'therapy',
    },
    {
      id: 'implant',
      cat: 'surgery',
      title: 'Имплантация',
      items: ['MIS / Alpha-Bio', 'Osstem и SuperLine', 'Синус-лифтинг', 'Костная пластика'],
      from: 'от 27 000 ₽',
      img: './img/3d-implant.jpg?v=chrome2',
      filter: (tab, grp) => (tab.id === 'surgery' && /имплант/i.test(grp.title)) || (tab.id === 'ortho_p' && /имплант/i.test(grp.title)),
    },
    {
      id: 'ortho_p',
      cat: 'ortho_p',
      title: 'Протезирование и виниры',
      items: ['Виниры E.max', 'Диоксид циркония', 'Коронки на имплантатах', 'Съемные протезы'],
      from: 'от 14 000 ₽',
      img: './img/3d-veneers.jpg?v=chrome2',
      filter: (tab) => tab.id === 'ortho_p',
    },
    {
      id: 'surgery',
      cat: 'surgery',
      title: 'Хирургия',
      items: ['Бережное удаление зуба', 'Удаление зуба мудрости', 'Резекция верхушки корня', 'Пластика мягких тканей'],
      from: 'от 3 500 ₽',
      img: './img/3d-surgery.jpg?v=chrome2',
      filter: (tab, grp) => tab.id === 'surgery' && !/имплант/i.test(grp.title),
    },
    {
      id: 'hygiene',
      cat: 'hygiene',
      title: 'Гигиена и отбеливание',
      items: ['Профгигиена AirFlow', 'Ультразвуковая чистка', 'Отбеливание Fläsh', 'Фторирование эмали'],
      from: 'от 6 000 ₽',
      img: './img/3d-hygiene.jpg?v=chrome2',
      filter: (tab) => tab.id === 'hygiene',
    },
    {
      id: 'ortho',
      cat: 'braces',
      title: 'Ортодонтия и КТ',
      items: ['Брекет-системы', 'Элайнеры и 3D-план', 'Компьютерная томография', 'Ортопантомография'],
      from: 'от 1 400 ₽',
      img: './img/3d-ortho.jpg?v=chrome2',
      filter: (tab, grp) => tab.id === 'braces' || (tab.id === 'consult' && /рентген|кт|консультац/i.test(grp.title)),
    },
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================
  // 1. Привязка реквизитов и контактов клиники
  // =========================================================
  function hydrateClinic() {
    const c = DATA.clinic;
    document.querySelectorAll('[data-bind="brand"]').forEach((el) => (el.textContent = c.brand));
    document.querySelectorAll('[data-bind="cityHours"]').forEach((el) => (el.textContent = `${c.city} · ${c.hoursShort}`));
    document.querySelectorAll('[data-bind="hours"]').forEach((el) => (el.textContent = c.hours));
    document.querySelectorAll('[data-bind="addressShort"]').forEach((el) => (el.textContent = c.addressShort));
    document.querySelectorAll('[data-bind-phone]').forEach((el) => {
      el.textContent = c.phone;
      if (el.tagName === 'A') el.href = `tel:${c.phoneHref}`;
    });
    document.querySelectorAll('[data-bind-email]').forEach((el) => {
      el.textContent = c.email;
      if (el.tagName === 'A') el.href = `mailto:${c.email}`;
    });
    const mapFrame = document.getElementById('yandexMapFrame');
    if (mapFrame && c.mapEmbed) mapFrame.src = c.mapEmbed;
    const mapExt = document.getElementById('openMapExtLink');
    if (mapExt && c.mapUrl) mapExt.href = c.mapUrl;

    const photoCount = DATA.photos.length;
    const lbl = document.getElementById('photoCountLabel');
    if (lbl) lbl.textContent = `Фотографии клиники (${photoCount})`;

    // Ссылка на iDent если задана в админке
    if (DATA.integrations && DATA.integrations.identBookingUrl) {
      const wrap = document.getElementById('identExternalWrap');
      const link = document.getElementById('identExternalLink');
      if (wrap && link) {
        link.href = DATA.integrations.identBookingUrl;
        wrap.style.display = 'block';
      }
    }

    // Динамическое подключение кода Mango Office (если указан в админке)
    if (DATA.integrations && DATA.integrations.mangoWidgetCode) {
      const code = DATA.integrations.mangoWidgetCode.trim();
      if (code && !document.getElementById('vvMangoInjected')) {
        const marker = document.createElement('div');
        marker.id = 'vvMangoInjected';
        marker.style.display = 'none';
        document.body.appendChild(marker);
        const tmp = document.createElement('div');
        tmp.innerHTML = code;
        tmp.querySelectorAll('script').forEach((s) => {
          const ns = document.createElement('script');
          if (s.src) ns.src = s.src;
          else ns.textContent = s.textContent;
          ns.async = true;
          document.body.appendChild(ns);
        });
      }
    }
  }

  // =========================================================
  // 2. Плавная скролл-анимация стартового экрана (60 FPS + lerp)
  // =========================================================
  function initHeroScroll() {
    const section = document.getElementById('top');
    const titleWrap = document.getElementById('heroTitleWrap');
    const sloganWrap = document.getElementById('heroSloganWrap');
    const progressBar = document.getElementById('heroProgress');
    const cueText = document.getElementById('heroCueText');
    const movers = Array.from(document.querySelectorAll('[data-inst]'));
    if (!section || !titleWrap || !sloganWrap) return;

    const specs = [
      { rot: 28, op: 0.86, vx: -1, vy: -0.35 },
      { rot: 28, op: 0.90, vx: 1, vy: -0.25 },
      { rot: -18, op: 1.00, vx: -0.8, vy: 0.9 },
      { rot: -24, op: 0.90, vx: -0.6, vy: -0.8 },
      { rot: 22, op: 1.00, vx: 0.9, vy: 0.85 },
    ];

    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    let cachedTotal = 1;
    let cachedDistX = 320;
    let cachedDistY = 220;
    let cachedTop = 0;
    let lastWidth = 0;

    function measure(force) {
      const w = window.innerWidth;
      if (!force && Math.abs(w - lastWidth) < 2) return;
      lastWidth = w;
      cachedTop = section.offsetTop;
      cachedTotal = Math.max(1, section.offsetHeight - window.innerHeight);
      cachedDistX = Math.min(w * 0.42, 480);
      cachedDistY = Math.min(window.innerHeight * 0.34, 290);
    }

    let targetP = 0;
    let smoothP = 0;
    let rafId = 0;

    function applyProgress(p) {
      const instP = clamp(p / 0.72, 0, 1);
      const ease = 1 - Math.pow(1 - instP, 3);
      const instOpFade = 1 - clamp((p - 0.15) / 0.65, 0, 1);

      for (let idx = 0; idx < movers.length; idx++) {
        const s = specs[idx];
        const tx = s.vx * cachedDistX * ease;
        const ty = s.vy * cachedDistY * ease;
        const rot = s.rot + s.vx * 16 * ease;
        const sc = 1 + 0.06 * ease;
        const el = movers[idx];
        el.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
        el.style.opacity = (s.op * instOpFade).toFixed(3);
      }

      const titleFade = clamp(p / 0.42, 0, 1);
      titleWrap.style.opacity = (1 - titleFade).toFixed(3);
      titleWrap.style.transform = `translate3d(0,${(-28 * titleFade).toFixed(1)}px,0) scale(${(1 - 0.07 * titleFade).toFixed(3)})`;

      const sloganIn = clamp((p - 0.34) / 0.38, 0, 1);
      sloganWrap.style.opacity = sloganIn.toFixed(3);
      sloganWrap.style.visibility = sloganIn > 0.02 ? 'visible' : 'hidden';
      sloganWrap.style.pointerEvents = sloganIn > 0.4 ? 'auto' : 'none';
      sloganWrap.style.transform = `translate3d(0,${(24 * (1 - sloganIn)).toFixed(1)}px,0)`;

      if (progressBar) progressBar.style.transform = `scaleX(${p.toFixed(4)})`;
      if (cueText) cueText.textContent = p > 0.55 ? 'К направлениям и ценам' : 'Листайте. Улыбайтесь.';
    }

    function tick() {
      const diff = targetP - smoothP;
      if (Math.abs(diff) < 0.0008) {
        smoothP = targetP;
        applyProgress(smoothP);
        rafId = 0;
        return;
      }
      smoothP += diff * 0.22;
      applyProgress(smoothP);
      rafId = requestAnimationFrame(tick);
    }

    function onScroll() {
      targetP = clamp((window.scrollY - cachedTop) / cachedTotal, 0, 1);
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    measure(true);
    targetP = clamp((window.scrollY - cachedTop) / cachedTotal, 0, 1);
    smoothP = targetP;
    applyProgress(smoothP);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { measure(false); onScroll(); }, { passive: true });
  }

  // =========================================================
  // 3. Карточки 6 направлений (открывают Glass-окно цен по разделу)
  // =========================================================
  function renderDirections() {
    const grid = document.getElementById('directionsGrid');
    if (!grid) return;
    grid.innerHTML = DIRECTION_CARDS.map((d) => `
      <div class="quick-card" data-open-dir="${esc(d.id)}">
        <div class="quick-body">
          <div>
            <h3>${esc(d.title)}</h3>
            <ul class="quick-list">
              ${d.items.map((it) => `<li>${esc(it)}</li>`).join('')}
            </ul>
          </div>
          <div class="quick-bottom">
            <span class="quick-price">${esc(d.from)}</span>
            <span class="quick-more">Цены →</span>
          </div>
        </div>
        <div class="quick-art">
          <img src="${esc(d.img)}" alt="${esc(d.title)}" loading="lazy" />
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('[data-open-dir]').forEach((card) => {
      card.addEventListener('click', () => {
        openPricesModal({ mode: 'dir', dirId: card.dataset.openDir });
      });
    });
  }

  // =========================================================
  // 4. Модальный прайс-лист Liquid Glass (по блоку + все 292 услуги 804н)
  // =========================================================
  let priceModalMode = 'all'; // 'dir' | 'all'
  let activeDirectionId = DIRECTION_CARDS[0].id;
  let activePriceTab = DATA.priceTabs[0] ? DATA.priceTabs[0].id : 'consult';
  let showAllInTab = false;
  const INITIAL_ROWS_LIMIT = 40;

  function getTotalServicesCount() {
    return DATA.priceTabs.reduce((acc, t) => acc + t.groups.reduce((gAcc, g) => gAcc + g.items.length, 0), 0);
  }

  function openPricesModal(opts) {
    closeAllModals();
    const o = opts || {};
    priceModalMode = o.mode === 'dir' ? 'dir' : 'all';
    if (o.dirId) activeDirectionId = o.dirId;
    if (o.tabId) activePriceTab = o.tabId;
    else if (priceModalMode === 'all' && !o.keepTab) activePriceTab = 'all';
    showAllInTab = Boolean(o.highlightCode || priceModalMode === 'dir');

    const searchEl = document.getElementById('priceSearch');
    if (searchEl) searchEl.value = '';

    renderPriceModalChrome();
    renderPriceTabs();
    renderPriceRows(o.highlightCode);

    document.getElementById('pricesModal').classList.add('open');

    const scrollBox = document.getElementById('priceScrollBox');
    if (scrollBox) {
      if (o.highlightCode) {
        const targetRow = scrollBox.querySelector(`[data-code="${CSS.escape(o.highlightCode)}"]`);
        if (targetRow) setTimeout(() => targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      } else {
        scrollBox.scrollTop = 0;
      }
    }
  }

  function renderPriceModalChrome() {
    const dir = DIRECTION_CARDS.find((d) => d.id === activeDirectionId) || DIRECTION_CARDS[0];
    const dirBtn = document.getElementById('priceModeDirBtn');
    const allBtn = document.getElementById('priceModeAllBtn');
    const heading = document.getElementById('priceModalHeading');
    const catsWrap = document.getElementById('priceTabs');

    if (dirBtn) {
      dirBtn.textContent = dir.title;
      dirBtn.classList.toggle('active', priceModalMode === 'dir');
    }
    if (allBtn) {
      allBtn.textContent = `Весь прайс (${getTotalServicesCount()})`;
      allBtn.classList.toggle('active', priceModalMode === 'all');
    }
    if (heading) {
      heading.textContent = priceModalMode === 'dir' ? dir.title : 'Прайс-лист';
    }
    if (catsWrap) {
      catsWrap.classList.toggle('hidden', priceModalMode === 'dir');
    }
  }

  function renderPriceTabs() {
    const box = document.getElementById('priceTabs');
    if (!box) return;
    const total = getTotalServicesCount();
    const pills = [
      `<button class="glass-cat-btn ${activePriceTab === 'all' ? 'active' : ''}" data-cat="all" type="button">Все услуги <span class="tab-cnt">${total}</span></button>`,
    ];
    DATA.priceTabs.forEach((t) => {
      const cnt = t.groups.reduce((a, g) => a + g.items.length, 0);
      pills.push(`<button class="glass-cat-btn ${activePriceTab === t.id ? 'active' : ''}" data-cat="${esc(t.id)}" type="button">${esc(t.short || t.label)} <span class="tab-cnt">${cnt}</span></button>`);
    });
    box.innerHTML = pills.join('');

    box.querySelectorAll('.glass-cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activePriceTab = btn.dataset.cat;
        showAllInTab = false;
        const searchEl = document.getElementById('priceSearch');
        if (searchEl) searchEl.value = '';
        renderPriceTabs();
        renderPriceRows();
        const scrollBox = document.getElementById('priceScrollBox');
        if (scrollBox) scrollBox.scrollTop = 0;
      });
    });
  }

  function renderPriceRows(highlightCode) {
    const q = (document.getElementById('priceSearch').value || '').trim().toLowerCase();
    const rowsBox = document.getElementById('priceRows');
    const statsEl = document.getElementById('priceStats');
    const moreBar = document.getElementById('priceMoreBar');
    const moreText = document.getElementById('priceMoreText');

    const flatGroups = [];
    let totalMatched = 0;

    if (q) {
      DATA.priceTabs.forEach((t) => {
        t.groups.forEach((g) => {
          const items = g.items.filter((it) => (it.name + ' ' + it.code + ' ' + g.title).toLowerCase().includes(q));
          if (items.length) {
            flatGroups.push({ title: g.title, items });
            totalMatched += items.length;
          }
        });
      });
    } else if (priceModalMode === 'dir') {
      const dir = DIRECTION_CARDS.find((d) => d.id === activeDirectionId) || DIRECTION_CARDS[0];
      DATA.priceTabs.forEach((t) => {
        t.groups.forEach((g) => {
          if (dir.filter(t, g) && g.items.length) {
            flatGroups.push({ title: g.title, items: g.items });
            totalMatched += g.items.length;
          }
        });
      });
    } else {
      const tabsToScan = activePriceTab === 'all'
        ? DATA.priceTabs
        : DATA.priceTabs.filter((t) => t.id === activePriceTab);
      tabsToScan.forEach((t) => {
        t.groups.forEach((g) => {
          if (g.items.length) {
            flatGroups.push({ title: g.title, items: g.items });
            totalMatched += g.items.length;
          }
        });
      });
    }

    if (statsEl) {
      statsEl.textContent = q
        ? `Найдено услуг: ${totalMatched} из ${getTotalServicesCount()} · Приказ № 804н`
        : `Позиций: ${totalMatched} · Приказ Минздрава РФ № 804н`;
    }

    if (!totalMatched) {
      rowsBox.innerHTML = '<div style="padding:26px 10px;color:rgba(235,240,248,0.75);font-size:14px;">Ничего не нашлось. Попробуйте другой запрос или очистите поиск.</div>';
      moreBar.style.display = 'none';
      return;
    }

    const limit = (q || showAllInTab || highlightCode || priceModalMode === 'dir') ? Infinity : INITIAL_ROWS_LIMIT;
    let rendered = 0;
    let html = '';

    for (const grp of flatGroups) {
      if (rendered >= limit) break;
      const slice = grp.items.slice(0, limit - rendered);
      html += `<div class="glass-group-head"><span>${esc(grp.title)}</span><span>${grp.items.length} поз.</span></div>`;
      html += slice.map((r) => {
        const isHi = highlightCode && r.code === highlightCode;
        return `
          <div class="glass-price-row ${isHi ? 'highlight' : ''}" data-code="${esc(r.code)}">
            <div class="glass-p-info">
              <span class="glass-p-name">${esc(r.name)}</span>
              <span class="glass-p-code">${esc(r.code || '804н')}</span>
            </div>
            <span class="glass-p-val">${esc(r.price)}</span>
            <button class="glass-p-book" type="button" data-book-service="${esc(r.name)}">Записаться</button>
          </div>
        `;
      }).join('');
      rendered += slice.length;
    }

    rowsBox.innerHTML = html;

    if (rendered < totalMatched) {
      moreBar.style.display = 'flex';
      moreText.textContent = `Показано ${rendered} из ${totalMatched} позиций`;
    } else {
      moreBar.style.display = 'none';
    }

    rowsBox.querySelectorAll('[data-book-service]').forEach((btn) => {
      btn.addEventListener('click', () => openBookingModal({ service: btn.dataset.bookService }));
    });
  }

  // =========================================================
  // 5. Врачи клиники (сведения по закону РФ)
  // =========================================================
  function renderDoctors() {
    const grid = document.getElementById('doctorsGrid');
    const select = document.getElementById('bkDoctor');
    if (!grid) return;

    grid.innerHTML = DATA.doctors.map((d) => {
      const initials = d.name.split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
      const avatarHtml = d.photo
        ? `<img src="${esc(d.photo)}" alt="${esc(d.name)}" />`
        : esc(initials);
      return `
        <article class="doc-card">
          <div class="doc-top">
            <div class="doc-avatar">${avatarHtml}</div>
            <div>
              <div class="doc-role">${esc(d.role)}</div>
              <h3 class="doc-name">${esc(d.name)}</h3>
              <div class="doc-exp">${esc(d.experience || '')}</div>
            </div>
          </div>
          <p class="doc-meta">${esc(d.bio)}</p>
          <div class="doc-cred">
            <button class="doc-cred-btn" type="button" aria-expanded="false">
              <span>Образование и аккредитация</span>
              <svg class="doc-cred-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9l6 6 6-6"/></svg>
            </button>
            <div class="doc-details">
              <div><b>Образование:</b> ${esc(d.education)}</div>
              <div><b>Аккредитация:</b> ${esc(d.accreditation)}</div>
            </div>
          </div>
          <div class="doc-foot">
            <span>${esc(d.schedule)}</span>
            <button class="tab-btn" type="button" style="padding:7px 14px;font-size:12.5px;" data-book-doctor="${esc(d.name)}">Записаться к врачу</button>
          </div>
        </article>
      `;
    }).join('');

    if (select) {
      select.innerHTML = '<option value="">Любой врач</option>' +
        DATA.doctors.map((d) => `<option value="${esc(d.name)}">${esc(d.name)} (${esc(d.role)})</option>`).join('');
    }

    grid.querySelectorAll('[data-book-doctor]').forEach((btn) => {
      btn.addEventListener('click', () => openBookingModal({ doctor: btn.dataset.bookDoctor }));
    });
    grid.querySelectorAll('.doc-cred-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const box = btn.closest('.doc-cred');
        if (!box) return;
        const isOpen = box.classList.toggle('open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    });
  }

  // =========================================================
  // 6. FAQ аккордеон
  // =========================================================
  function renderFaq() {
    const box = document.getElementById('faqList');
    if (!box) return;
    box.innerHTML = DATA.faq.map((item, idx) => `
      <div class="faq-item ${idx === 0 ? 'open' : ''}">
        <button class="faq-q" type="button" aria-expanded="${idx === 0 ? 'true' : 'false'}">
          <span>${esc(item.q)}</span>
          <span class="faq-plus">+</span>
        </button>
        <div class="faq-a">${esc(item.a)}</div>
      </div>
    `).join('');

    box.querySelectorAll('.faq-q').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parent = btn.parentElement;
        const isOpen = parent.classList.toggle('open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    });
  }

  // =========================================================
  // 7. Юридические сведения, лицензия и полные документы
  // =========================================================
  function renderLegal() {
    const c = DATA.clinic;
    const orgList = document.getElementById('orgLegalList');
    if (orgList) {
      orgList.innerHTML = `
        <li><span>Полное наименование</span><b>${esc(c.legalNameFull)}</b></li>
        <li><span>Сокращённое наименование</span><b>${esc(c.legalNameShort)}</b></li>
        <li><span>ИНН / ОГРН</span><b>${esc(c.inn)} / ${esc(c.ogrn)}</b></li>
        <li><span>Дата госрегистрации</span><b>${esc(c.regDate)}</b></li>
        <li><span>Руководитель (директор)</span><b>${esc(c.director)}</b></li>
        <li><span>Учредители</span><b>${esc(c.founders)}</b></li>
        <li><span>Структура организации</span><b>${esc(c.structure)}</b></li>
        <li><span>Адрес места нахождения</span><b>${esc(c.addressFull)}</b></li>
        <li><span>Режим работы</span><b>${esc(c.hours)}</b></li>
        <li><span>Участие в ОМС</span><b>${esc(c.omsStatus)}</b></li>
      `;
    }

    const licList = document.getElementById('licenseShortList');
    if (licList) {
      licList.innerHTML = `
        <li><span>Регистрационный номер</span><b>${esc(c.licenseNumber)}</b></li>
        <li><span>Дата предоставления</span><b>${esc(c.licenseDate)} <span style="color:#E2E7F0;font-weight:600;">(действует)</span></b></li>
        <li><span>Основание</span><b>${esc(c.licenseOrder)}</b></li>
        <li><span>Лицензирующий орган</span><b>${esc(c.licenseAuthority)}</b></li>
      `;
    }
  }

  function getInfoDocuments() {
    const c = DATA.clinic;
    return {
      licensePdf: {
        title: 'Цифровая выписка из реестра лицензий с QR-кодом',
        html: `
          <p><b>${esc(c.legalNameFull)}</b> · Регистрационный номер: <b>${esc(c.licenseNumber)}</b> от ${esc(c.licenseDate)} (${esc(c.licenseOrder)}, статус: действует).</p>
          <p>Документ подписан электронной подписью: ${esc(c.licenseSigner)}.</p>
          <p><a href="${esc(c.licensePdf)}" target="_blank" rel="noopener" style="color:var(--black);font-weight:700;">Открыть или скачать оригинал PDF-выписки с QR-кодом →</a></p>
          <iframe class="doc-pdf-frame" src="${esc(c.licensePdf)}" title="Выписка из реестра лицензий ООО ЦКС ВВ Дент"></iframe>
        `,
      },
      license: {
        title: 'Сведения о медицинской лицензии и видах работ (Приказ № 866н)',
        html: `
          <p><b>${esc(c.legalNameFull)}</b> (ИНН ${esc(c.inn)}, ОГРН ${esc(c.ogrn)}) осуществляет медицинскую деятельность на основании бессрочной лицензии <b>${esc(c.licenseNumber)}</b> от ${esc(c.licenseDate)} (${esc(c.licenseOrder)} ${esc(c.licenseAuthority)}).</p>
          <h4>Адрес места осуществления деятельности</h4>
          <p>${esc(c.addressFull)}</p>
          <h4>Разрешённые виды работ и услуг (Приказ Минздрава РФ № 866н)</h4>
          <p><b>Первичная доврачебная медико-санитарная помощь в амбулаторных условиях по:</b></p>
          <ul><li>сестринскому делу;</li><li>стоматологии.</li></ul>
          <p><b>Первичная специализированная медико-санитарная помощь в амбулаторных условиях по:</b></p>
          <ul><li>ортодонтии;</li><li>стоматологии общей практики;</li><li>стоматологии ортопедической;</li><li>стоматологии терапевтической;</li><li>стоматологии хирургической.</li></ul>
          <p><b>Медицинские экспертизы:</b></p>
          <ul><li>экспертиза временной нетрудоспособности.</li></ul>
        `,
      },
      p736: {
        title: 'Правила предоставления платных медицинских услуг (ПП РФ № 736)',
        html: `
          <p>Платные медицинские услуги в ${esc(c.legalNameShort)} предоставляются в соответствии с Федеральным законом № 323-ФЗ «Об основах охраны здоровья граждан в РФ», Законом РФ «О защите прав потребителей» и Постановлением Правительства РФ от 11.05.2023 № 736.</p>
          <h4>1. Порядок заключения договора и оплаты</h4>
          <ul>
            <li>Услуги оказываются на основании письменного договора на оказание платных медицинских услуг и информированного добровольного согласия пациента.</li>
            <li>Перед началом лечения врач проводит осмотр, диагностику и согласует с пациентом предварительный план лечения и смету согласно действующему прейскуранту (Приказ № 804н).</li>
            <li>Оплата производится наличным или безналичным способом с выдачей кассового чека.</li>
          </ul>
          <h4>2. Права пациента и гарантии</h4>
          <ul>
            <li>Пациент вправе получать полную и достоверную информацию о состоянии полости рта, методах лечения, рисках и альтернативах.</li>
            <li>На выполненные стоматологические работы устанавливаются гарантийные сроки в соответствии с Положением о гарантиях клиники и договором.</li>
            <li>Клиника оформляет пакет документов (договор, чеки, справка) для получения социального налогового вычета 13%.</li>
          </ul>
          <h4>3. Порядок обращения граждан</h4>
          <p>По всем вопросам качества обслуживания и лечения вы можете обратиться напрямую к директору клиники (${esc(c.director)}) по телефону ${esc(c.phone)} или электронной почте ${esc(c.email)}.</p>
        `,
      },
      oms: {
        title: 'Информация об участии в программе государственных гарантий (ОМС)',
        html: `
          <p><b>${esc(c.legalNameFull)} не участвует в программе государственных гарантий бесплатного оказания гражданам медицинской помощи и территориальной программе обязательного медицинского страхования (ОМС).</b></p>
          <p>Медицинские стоматологические услуги в клинике оказываются исключительно на платной основе в соответствии с договором и действующим прейскурантом.</p>
          <p>Право на получение бесплатной медицинской помощи в рамках программы ОМС граждане РФ могут реализовать в государственных медицинских организациях Ярославской области, участвующих в территориальной программе госгарантий (информация размещена на официальном портале Министерства здравоохранения Ярославской области и ТФОМС Ярославской области).</p>
        `,
      },
      regulators: {
        title: 'Адреса и телефоны контролирующих и надзорных органов',
        html: `
          <h4>Министерство здравоохранения Ярославской области</h4>
          <p>Адрес: 150000, г. Ярославль, ул. Советская, д. 11/9<br />Телефон приёмной: +7 (4852) 40-18-91, +7 (4852) 30-37-58<br />E-mail: dzf@yarregion.ru</p>
          <h4>Территориальный орган Росздравнадзора по Ярославской области</h4>
          <p>Адрес: 150049, г. Ярославль, ул. Свободы, д. 93-а<br />Телефон: +7 (4852) 45-71-07, +7 (4852) 45-70-95<br />E-mail: info@reg76.roszdravnadzor.gov.ru</p>
          <h4>Управление Роспотребнадзора по Ярославской области</h4>
          <p>Адрес: 150003, г. Ярославль, ул. Воинова, д. 1<br />Телефон приёмной: +7 (4852) 73-26-92 · Горячая линия: 8-800-100-10-76<br />E-mail: mail@76.rospotrebnadzor.ru</p>
        `,
      },
      pdn: {
        title: 'Политика обработки персональных данных (152-ФЗ)',
        html: `
          <p><b>Оператор персональных данных:</b> ${esc(c.legalNameFull)} (ИНН ${esc(c.inn)}, ОГРН ${esc(c.ogrn)}), адрес: ${esc(c.addressFull)}, e-mail: ${esc(c.email)}.</p>
          <h4>1. Цели обработки персональных данных</h4>
          <p>Персональные данные (имя, номер телефона, сведения об интересующей услуге и враче) обрабатываются исключительно в целях записи на приём, обратной связи с пациентом и оценки качества обслуживания на основании Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных».</p>
          <h4>2. Принципы и порядок обработки</h4>
          <ul>
            <li>Согласие на обработку ПДн предоставляется пользователем добровольно путём самостоятельной установки флажка (галочки) в каждой форме обратной связи.</li>
            <li>Оператор не передаёт персональные данные третьим лицам, за исключением случаев, предусмотренных законодательством РФ.</li>
            <li>Сведения хранятся с соблюдением требований локализации и защиты информации на территории Российской Федерации.</li>
          </ul>
          <h4>3. Отзыв согласия</h4>
          <p>Субъект персональных данных вправе в любой момент отозвать согласие, направив письменное обращение на адрес ${esc(c.addressFull)} или по электронной почте ${esc(c.email)}.</p>
        `,
      },
    };
  }

  // =========================================================
  // 8. Галерея клиники (10 реальных фото)
  // =========================================================
  let photoIdx = 0;

  function renderGallery() {
    const photos = DATA.photos;
    const item = photos[photoIdx] || photos[0];
    document.getElementById('galleryMainImg').src = item.src;
    document.getElementById('galleryMainImg').alt = item.title;
    document.getElementById('galleryCaptionText').textContent = item.title;
    document.getElementById('galleryCounter').textContent = `${photoIdx + 1} / ${photos.length}`;
    const thumbs = document.getElementById('galleryThumbs');
    thumbs.innerHTML = photos.map((p, i) => `
      <button class="thumb-btn ${i === photoIdx ? 'active' : ''}" data-thumb="${i}" type="button" aria-label="${esc(p.title)}">
        <img src="${esc(p.src)}" alt="${esc(p.title)}" loading="lazy" />
      </button>
    `).join('');
    thumbs.querySelectorAll('[data-thumb]').forEach((b) => {
      b.addEventListener('click', () => {
        photoIdx = Number(b.dataset.thumb);
        renderGallery();
      });
    });
  }

  // =========================================================
  // 9. Модальные окна, Glass Calendar записи, обратный звонок, Анкета НОК
  // =========================================================
  const MONTHS_RU = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MONTHS_GEN_RU = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const DOW_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const TIME_SLOTS = ['10:00', '12:00', '15:00', '18:00', 'Любое'];

  const todayMidnight = (() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  })();

  let bkMode = 'date'; // 'date' | 'fast'
  let bkWeekOffset = 0;
  let bkSelectedDate = new Date(todayMidnight);
  let bkSelectedTime = '12:00';

  function getMondayOfWeek(baseDate, weekOffset) {
    const d = new Date(baseDate);
    const day = (d.getDay() + 6) % 7; // 0 = Пн .. 6 = Вс
    d.setDate(d.getDate() - day + weekOffset * 7);
    return d;
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function formatPickedSummary() {
    if (bkMode === 'fast') return 'Ближайшее свободное время';
    const d = bkSelectedDate;
    return `${d.getDate()} ${MONTHS_GEN_RU[d.getMonth()]}, ${bkSelectedTime}`;
  }

  function renderBookingCalendar() {
    const calWrap = document.getElementById('bkCalendarWrap');
    const fastHead = document.getElementById('bkFastHead');
    const dateBtn = document.getElementById('bkModeDateBtn');
    const fastBtn = document.getElementById('bkModeFastBtn');
    const summaryEl = document.getElementById('bkPickedSummary');

    if (dateBtn) dateBtn.classList.toggle('active', bkMode === 'date');
    if (fastBtn) fastBtn.classList.toggle('active', bkMode === 'fast');
    if (calWrap) calWrap.style.display = bkMode === 'date' ? 'block' : 'none';
    if (fastHead) fastHead.style.display = bkMode === 'fast' ? 'block' : 'none';
    if (summaryEl) summaryEl.textContent = bkMode === 'date' ? `Выбрано: ${formatPickedSummary()}` : 'Перезвоним за 10-15 минут';

    if (bkMode !== 'date') return;

    const monday = getMondayOfWeek(todayMidnight, bkWeekOffset);
    const midWeek = new Date(monday);
    midWeek.setDate(monday.getDate() + 3);
    const monthEl = document.getElementById('bkMonthLabel');
    if (monthEl) monthEl.textContent = MONTHS_RU[midWeek.getMonth()];

    const prevBtn = document.getElementById('bkPrevWeek');
    if (prevBtn) prevBtn.disabled = bkWeekOffset <= 0;

    const grid = document.getElementById('bkWeekGrid');
    if (grid) {
      let html = '';
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const isPast = d < todayMidnight;
        const isSel = sameDay(d, bkSelectedDate);
        html += `
          <div class="glass-day-col">
            <span class="glass-dow">${DOW_RU[i]}</span>
            <button type="button" class="glass-day-btn ${isSel ? 'active' : ''}" data-day-ts="${d.getTime()}" ${isPast ? 'disabled' : ''}>${d.getDate()}</button>
          </div>
        `;
      }
      grid.innerHTML = html;
      grid.querySelectorAll('[data-day-ts]').forEach((btn) => {
        btn.addEventListener('click', () => {
          bkSelectedDate = new Date(Number(btn.dataset.dayTs));
          renderBookingCalendar();
        });
      });
    }

    const timeRow = document.getElementById('bkTimeRow');
    if (timeRow) {
      timeRow.innerHTML = TIME_SLOTS.map((t) =>
        `<button type="button" class="glass-time-btn ${bkSelectedTime === t ? 'active' : ''}" data-slot="${esc(t)}">${esc(t)}</button>`
      ).join('');
      timeRow.querySelectorAll('[data-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          bkSelectedTime = btn.dataset.slot;
          renderBookingCalendar();
        });
      });
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-bg').forEach((m) => m.classList.remove('open'));
  }

  function openBookingModal(prefill) {
    closeAllModals();
    document.getElementById('bookingOk').style.display = 'none';
    const docSel = document.getElementById('bkDoctor');
    const svcInput = document.getElementById('bkService');
    if (prefill && prefill.doctor && docSel) docSel.value = prefill.doctor;
    if (prefill && prefill.service && svcInput) svcInput.value = prefill.service;
    renderBookingCalendar();
    document.getElementById('bookingModal').classList.add('open');
  }

  function sendPayloadToServer(payload) {
    const ep = DATA.integrations && DATA.integrations.sendEndpoint;
    if (!ep) return;
    fetch(ep, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {
      // На статическом хостинге GitHub Pages send.php не выполняется - заявка сохранена локально
    });
  }

  function saveLeadLocal(lead) {
    try {
      const list = JSON.parse(localStorage.getItem(LEADS_KEY) || '[]');
      list.unshift(lead);
      localStorage.setItem(LEADS_KEY, JSON.stringify(list.slice(0, 200)));
    } catch (e) {}
  }

  // Анкета НОК (5 критериев Минздрава)
  const NOK_CRITERIA = [
    'Открытость и доступность информации о клинике и услугах',
    'Комфортность условий пребывания и оснащение кабинетов',
    'Доброжелательность и вежливость персонала',
    'Удобство записи и соблюдение времени приёма',
    'Общая удовлетворённость качеством медицинской помощи',
  ];
  const nokScores = [5, 5, 5, 5, 5];

  function renderNokCriteria() {
    const box = document.getElementById('nokCriteriaBox');
    if (!box) return;
    box.innerHTML = NOK_CRITERIA.map((label, idx) => `
      <div class="nok-row">
        <span>${esc(label)}</span>
        <div class="nok-stars" data-nok-idx="${idx}">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="nok-star ${nokScores[idx] === n ? 'active' : ''}" data-val="${n}">${n}</button>`).join('')}
        </div>
      </div>
    `).join('');

    box.querySelectorAll('.nok-stars').forEach((grp) => {
      const idx = Number(grp.dataset.nokIdx);
      grp.querySelectorAll('.nok-star').forEach((btn) => {
        btn.addEventListener('click', () => {
          nokScores[idx] = Number(btn.dataset.val);
          renderNokCriteria();
        });
      });
    });
  }

  // =========================================================
  // 10. Глобальный поиск по всему сайту (292 услуги + врачи + документы)
  // =========================================================
  function buildGlobalSearchIndex() {
    const items = [];
    DATA.priceTabs.forEach((t) => {
      t.groups.forEach((g) => {
        g.items.forEach((it) => {
          items.push({
            title: it.name,
            meta: `${it.code || '804н'} · ${g.title}`,
            right: it.price,
            type: 'price',
            tabId: t.id,
            code: it.code,
          });
        });
      });
    });
    DATA.doctors.forEach((d) => {
      items.push({ title: `${d.name} (${d.role})`, meta: 'Специалисты клиники', right: 'Врач', type: 'anchor', target: '#doctors' });
    });
    items.push(
      { title: 'Выписка из реестра лицензий Л041-01132-76/06778740 (PDF с QR)', meta: 'Документы', right: 'PDF', type: 'info', infoKey: 'licensePdf' },
      { title: 'Правила предоставления платных медицинских услуг (ПП РФ № 736)', meta: 'Документы', right: 'ПП № 736', type: 'info', infoKey: 'p736' },
      { title: 'Политика обработки персональных данных (152-ФЗ)', meta: 'Документы', right: '152-ФЗ', type: 'info', infoKey: 'pdn' },
      { title: 'Контролирующие и надзорные органы Ярославской области', meta: 'Документы', right: 'Контакты', type: 'info', infoKey: 'regulators' },
      { title: 'Анкета независимой оценки качества услуг (НОК)', meta: 'Оценка качества', right: 'Анкета', type: 'nok' }
    );
    return items;
  }

  // =========================================================
  // 11. Версия для слабовидящих (ГОСТ Р 52872-2019) с сохранением
  // =========================================================
  function initA11y() {
    const panel = document.getElementById('a11yPanel');
    const state = { font: 'normal', scheme: 'default', ls: 'normal', serif: false, noimg: false, open: false };
    try {
      Object.assign(state, JSON.parse(localStorage.getItem(A11Y_KEY) || '{}'));
    } catch (e) {}

    function applyA11y() {
      document.body.classList.remove('a11y-lg', 'a11y-xl', 'a11y-bw', 'a11y-wb', 'a11y-blue', 'a11y-beige', 'a11y-ls-md', 'a11y-ls-lg', 'a11y-serif', 'a11y-noimg');
      if (state.font === 'lg') document.body.classList.add('a11y-lg');
      if (state.font === 'xl') document.body.classList.add('a11y-xl');
      if (state.scheme !== 'default') document.body.classList.add('a11y-' + state.scheme);
      if (state.ls === 'md') document.body.classList.add('a11y-ls-md');
      if (state.ls === 'lg') document.body.classList.add('a11y-ls-lg');
      if (state.serif) document.body.classList.add('a11y-serif');
      if (state.noimg) document.body.classList.add('a11y-noimg');
      panel.classList.toggle('open', Boolean(state.open));

      document.querySelectorAll('[data-font]').forEach((b) => b.classList.toggle('active', b.dataset.font === state.font));
      document.querySelectorAll('[data-scheme]').forEach((b) => b.classList.toggle('active', b.dataset.scheme === state.scheme));
      document.querySelectorAll('[data-ls]').forEach((b) => b.classList.toggle('active', b.dataset.ls === state.ls));
      document.getElementById('toggleSerif').textContent = state.serif ? 'Шрифт: с засечками' : 'Шрифт: без засечек';
      document.getElementById('toggleNoImg').textContent = state.noimg ? 'Изображения: выкл' : 'Изображения: вкл';
      try { localStorage.setItem(A11Y_KEY, JSON.stringify(state)); } catch (e) {}
    }

    document.getElementById('openA11yBtn').addEventListener('click', () => { state.open = !state.open; applyA11y(); });
    document.getElementById('closeA11y').addEventListener('click', () => {
      Object.assign(state, { font: 'normal', scheme: 'default', ls: 'normal', serif: false, noimg: false, open: false });
      applyA11y();
    });
    document.querySelectorAll('[data-font]').forEach((b) => b.addEventListener('click', () => { state.font = b.dataset.font; applyA11y(); }));
    document.querySelectorAll('[data-scheme]').forEach((b) => b.addEventListener('click', () => { state.scheme = b.dataset.scheme; applyA11y(); }));
    document.querySelectorAll('[data-ls]').forEach((b) => b.addEventListener('click', () => { state.ls = b.dataset.ls; applyA11y(); }));
    document.getElementById('toggleSerif').addEventListener('click', () => { state.serif = !state.serif; applyA11y(); });
    document.getElementById('toggleNoImg').addEventListener('click', () => { state.noimg = !state.noimg; applyA11y(); });

    applyA11y();
  }

  // =========================================================
  // Инициализация всех событий
  // =========================================================
  hydrateClinic();
  initHeroScroll();
  renderDirections();
  renderPriceTabs();
  renderPriceRows();
  renderDoctors();
  renderFaq();
  renderLegal();
  renderNokCriteria();
  initA11y();

  const SEARCH_INDEX = buildGlobalSearchIndex();

  // Кнопки открытия и переключения прайс-листа (Liquid Glass)
  document.querySelectorAll('[data-open-prices]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const target = el.dataset.openPrices;
      if (target && target !== 'all') {
        openPricesModal({ mode: 'dir', dirId: target });
      } else {
        openPricesModal({ mode: 'all', tabId: 'all' });
      }
    });
  });

  document.getElementById('priceModeDirBtn').addEventListener('click', () => {
    priceModalMode = 'dir';
    showAllInTab = true;
    document.getElementById('priceSearch').value = '';
    renderPriceModalChrome();
    renderPriceRows();
    const scrollBox = document.getElementById('priceScrollBox');
    if (scrollBox) scrollBox.scrollTop = 0;
  });
  document.getElementById('priceModeAllBtn').addEventListener('click', () => {
    priceModalMode = 'all';
    activePriceTab = 'all';
    showAllInTab = false;
    document.getElementById('priceSearch').value = '';
    renderPriceModalChrome();
    renderPriceTabs();
    renderPriceRows();
    const scrollBox = document.getElementById('priceScrollBox');
    if (scrollBox) scrollBox.scrollTop = 0;
  });

  document.getElementById('priceSearch').addEventListener('input', () => {
    showAllInTab = false;
    renderPriceRows();
  });
  document.getElementById('priceShowAllBtn').addEventListener('click', () => {
    showAllInTab = true;
    renderPriceRows();
  });
  document.getElementById('printPriceBtn').addEventListener('click', () => {
    showAllInTab = true;
    renderPriceRows();
    window.print();
  });

  // Мобильное меню
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  if (burgerBtn && mobileMenu) {
    burgerBtn.addEventListener('click', () => {
      const open = mobileMenu.classList.toggle('open');
      burgerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileMenu.querySelectorAll('[data-close-mobile]').forEach((el) => {
      el.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        burgerBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Галерея
  document.querySelectorAll('[data-open-gallery]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeAllModals();
      photoIdx = Math.min(DATA.photos.length - 1, Math.max(0, Number(btn.dataset.openGallery) || 0));
      renderGallery();
      document.getElementById('galleryModal').classList.add('open');
    });
  });
  document.getElementById('galleryPrev').addEventListener('click', () => {
    photoIdx = (photoIdx - 1 + DATA.photos.length) % DATA.photos.length;
    renderGallery();
  });
  document.getElementById('galleryNext').addEventListener('click', () => {
    photoIdx = (photoIdx + 1) % DATA.photos.length;
    renderGallery();
  });

  // Закрытие модалок
  document.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeAllModals));
  document.querySelectorAll('.modal-bg').forEach((bg) => {
    bg.addEventListener('click', (e) => { if (e.target === bg) closeAllModals(); });
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
    if (document.getElementById('galleryModal').classList.contains('open')) {
      if (e.key === 'ArrowLeft') document.getElementById('galleryPrev').click();
      if (e.key === 'ArrowRight') document.getElementById('galleryNext').click();
    }
  });

  // Запись на приём (Glass Calendar + незаполненная галочка 152-ФЗ)
  document.querySelectorAll('[data-open-booking]').forEach((b) => b.addEventListener('click', () => openBookingModal()));
  document.getElementById('bkModeDateBtn').addEventListener('click', () => { bkMode = 'date'; renderBookingCalendar(); });
  document.getElementById('bkModeFastBtn').addEventListener('click', () => { bkMode = 'fast'; renderBookingCalendar(); });
  document.getElementById('bkPrevWeek').addEventListener('click', () => {
    if (bkWeekOffset > 0) { bkWeekOffset -= 1; renderBookingCalendar(); }
  });
  document.getElementById('bkNextWeek').addEventListener('click', () => {
    if (bkWeekOffset < 8) { bkWeekOffset += 1; renderBookingCalendar(); }
  });

  const pdnCheck = document.getElementById('pdnCheckbox');
  const bookingSubmit = document.getElementById('bookingSubmit');
  pdnCheck.addEventListener('change', () => { bookingSubmit.disabled = !pdnCheck.checked; });
  document.getElementById('bookingForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pdnCheck.checked) return;
    const rawSvc = document.getElementById('bkService').value.trim();
    const slotNote = formatPickedSummary();
    const lead = {
      id: Date.now(),
      type: 'booking',
      createdAt: new Date().toLocaleString('ru-RU'),
      name: document.getElementById('bkName').value.trim(),
      phone: document.getElementById('bkPhone').value.trim(),
      doctor: document.getElementById('bkDoctor').value,
      service: rawSvc ? `${rawSvc} (${slotNote})` : `Запись (${slotNote})`,
      preferredDate: slotNote,
      status: 'Новая',
    };
    saveLeadLocal(lead);
    sendPayloadToServer(lead);
    document.getElementById('bookingOk').style.display = 'block';
    e.target.reset();
    bookingSubmit.disabled = true;
  });

  // Обратный звонок (форма 2 с собственной незаполненной галочкой 152-ФЗ)
  const cbCheck = document.getElementById('cbPdnCheck');
  const cbSubmit = document.getElementById('cbSubmit');
  cbCheck.addEventListener('change', () => { cbSubmit.disabled = !cbCheck.checked; });
  document.getElementById('callbackForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!cbCheck.checked) return;
    const lead = {
      id: Date.now(),
      type: 'callback',
      createdAt: new Date().toLocaleString('ru-RU'),
      name: document.getElementById('cbName').value.trim(),
      phone: document.getElementById('cbPhone').value.trim(),
      doctor: '',
      service: 'Обратный звонок',
      status: 'Новая',
    };
    saveLeadLocal(lead);
    sendPayloadToServer(lead);
    document.getElementById('cbOk').style.display = 'block';
    e.target.reset();
    cbSubmit.disabled = true;
  });

  // Анкета НОК (форма 3 с собственной незаполненной галочкой 152-ФЗ)
  function openNokModal() {
    closeAllModals();
    document.getElementById('nokOk').style.display = 'none';
    document.getElementById('nokModal').classList.add('open');
  }
  document.getElementById('openNokBtn').addEventListener('click', openNokModal);
  document.getElementById('footerNokBtn').addEventListener('click', openNokModal);
  const nokCheck = document.getElementById('nokPdnCheck');
  const nokSubmit = document.getElementById('nokSubmit');
  nokCheck.addEventListener('change', () => { nokSubmit.disabled = !nokCheck.checked; });
  document.getElementById('nokForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!nokCheck.checked) return;
    const avg = (nokScores.reduce((a, b) => a + b, 0) / nokScores.length).toFixed(1);
    const entry = {
      id: Date.now(),
      type: 'nok',
      createdAt: new Date().toLocaleString('ru-RU'),
      scores: [...nokScores],
      average: avg,
      comment: document.getElementById('nokComment').value.trim(),
    };
    try {
      const list = JSON.parse(localStorage.getItem(NOK_KEY) || '[]');
      list.unshift(entry);
      localStorage.setItem(NOK_KEY, JSON.stringify(list.slice(0, 200)));
    } catch (err) {}
    sendPayloadToServer(entry);
    document.getElementById('nokOk').style.display = 'block';
    document.getElementById('nokComment').value = '';
    nokCheck.checked = false;
    nokSubmit.disabled = true;
  });

  // Модалка документов
  function openInfoModal(key) {
    const docs = getInfoDocuments();
    const item = docs[key];
    if (!item) return;
    closeAllModals();
    document.getElementById('infoModalTitle').textContent = item.title;
    document.getElementById('infoModalBody').innerHTML = item.html;
    document.getElementById('infoModal').classList.add('open');
  }
  document.querySelectorAll('[data-info]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openInfoModal(el.dataset.info);
    });
  });

  // Глобальный поиск
  const searchInput = document.getElementById('globalSearchInput');
  const searchResults = document.getElementById('globalSearchResults');
  const searchMeta = document.getElementById('globalSearchMeta');
  function renderGlobalSearch() {
    const q = searchInput.value.trim().toLowerCase();
    const hits = q
      ? SEARCH_INDEX.filter((x) => (x.title + ' ' + x.meta).toLowerCase().includes(q))
      : SEARCH_INDEX.slice(0, 8);
    searchMeta.textContent = q
      ? `Найдено совпадений: ${hits.length}`
      : `Быстрый поиск по ${getTotalServicesCount()} услугам 804н, врачам и документам`;
    searchResults.innerHTML = hits.slice(0, 30).map((h, i) => `
      <div class="search-result-item" data-hit-idx="${i}">
        <div>
          <div style="font-weight:500;">${esc(h.title)}</div>
          <div style="font-size:11.5px;color:var(--slate);">${esc(h.meta)}</div>
        </div>
        <b style="white-space:nowrap;">${esc(h.right)}</b>
      </div>
    `).join('') || '<div style="padding:14px;color:var(--slate);">Ничего не найдено</div>';

    searchResults.querySelectorAll('[data-hit-idx]').forEach((row) => {
      row.addEventListener('click', () => {
        const h = hits[Number(row.dataset.hitIdx)];
        closeAllModals();
        if (h.type === 'price') {
          openPricesModal({ mode: 'all', tabId: h.tabId, highlightCode: h.code });
        } else if (h.type === 'info') {
          openInfoModal(h.infoKey);
        } else if (h.type === 'nok') {
          openNokModal();
        } else if (h.target) {
          document.querySelector(h.target)?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }
  document.getElementById('openSearchBtn').addEventListener('click', () => {
    closeAllModals();
    document.getElementById('searchModal').classList.add('open');
    renderGlobalSearch();
    setTimeout(() => searchInput.focus(), 50);
  });
  searchInput.addEventListener('input', renderGlobalSearch);

  // Уведомление о cookie
  const cookieBar = document.getElementById('cookieBar');
  if (cookieBar && !localStorage.getItem(COOKIE_KEY)) {
    setTimeout(() => cookieBar.classList.add('open'), 1200);
  }
  document.getElementById('cookieAccept').addEventListener('click', () => {
    localStorage.setItem(COOKIE_KEY, '1');
    cookieBar.classList.remove('open');
  });
})();
