// Россия–Африка 2026 — интерфейс тач-панели 1920×1080.
// Без зависимостей: состояние в объекте st, разметка собирается строками, события — делегированием.
(function () {
  'use strict';

  // ---- Настройки -------------------------------------------------------------
  const CONFIG = {
    idleSeconds: 60,   // автовозврат на стартовый экран (0 — выключить)
    warnSeconds: 10,   // за сколько секунд показывать предупреждение
    corner: 'bottom',  // фирменный уголок на стартовом экране: 'bottom' | 'top'
    defaultLang: 'ru'
  };

  const LOGO = '4dd783663a72456cea180029f40b4297';
  const SHARD = '268e4e7e02d53d3f0f5f82f1da73be0f';
  const BAND = '23bfe14fd01e5b2014f6393957147408';
  const STRIP = '216339c5243574ea08b95c5dd2c28570';

  const A = (id) => ASSET[id] || '';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const st = { screen: 'start', lang: CONFIG.defaultLang, ci: 0, ti: 1, dd: false, warn: 0 };
  let last = Date.now();

  const app = document.getElementById('app');
  const scr = document.getElementById('scr');
  const ov = document.getElementById('ov');
  const toast = document.getElementById('toast');

  // ---- Иконки ----------------------------------------------------------------
  const svg = (d, size, sw) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    home: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>', 26, 2.2),
    up: svg('<path d="m6 15 6-6 6 6"/>', 24, 2.6),
    right: svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>', 22, 2.6),
    left: svg('<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>', 26, 2.6)
  };

  // ---- Общие части -----------------------------------------------------------
  const t = () => STR[st.lang];
  const cur = () => C[st.ci] || C[0];

  function langs(cls) {
    return `<div class="${cls}" role="group" aria-label="Язык / Language / Langue">` +
      ['ru', 'en', 'fr'].map((c) => `<button class="ra-lang${c === st.lang ? ' on' : ''}" aria-pressed="${c === st.lang}" data-act="lang" data-v="${c}">${c.toUpperCase()}</button>`).join('') +
      '</div>';
  }
  const homeBtn = () => `<button class="ra-home" data-act="home">${I.home}${esc(t().home)}</button>`;
  const logoRight = () => `<span class="ra-vdiv" aria-hidden="true"></span><img class="ra-barlogo" src="${A(LOGO)}" alt="Россия — Африка. Москва 2026">`;
  const band = () => `<img class="ra-band" src="${A(BAND)}" alt="" aria-hidden="true">`;
  const blk = (cls, b, src, iw) =>
    `<div class="${cls}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;animation-delay:${b.d}ms"><img src="${src}" alt="" style="left:-${b.ix}px;top:-${b.iy}px;width:${iw}px"></div>`;

  // ---- Стартовый экран -------------------------------------------------------
  function startScreen() {
    const L = st.lang;
    const bottom = CONFIG.corner !== 'top';
    const plq = C.map((c, i) =>
      `<button class="ra-plq" style="animation-delay:${Math.floor(i / 6) * 45 + (i % 6) * 18}ms" data-act="country" data-v="${i}">` +
      `<span class="ra-fl"><img src="${A(c.f)}" alt=""></span><span class="nm">${esc(c[L])}</span></button>`).join('');
    return `<div class="ra-screen ra-blue">
      <img class="${bottom ? 'ra-shardbot' : 'ra-shardtop'}" src="${A(SHARD)}" alt="" aria-hidden="true">
      <img src="${A(LOGO)}" alt="Россия — Африка. Москва 2026, 28–29 октября" style="position:absolute;left:64px;top:52px;height:52px;width:auto;display:block">
      <h1 class="ra-sr">${esc(t().choose)}</h1>
      <div class="ra-grid">${plq}</div>
      <footer class="ra-bar" style="top:968px;height:112px;padding:0 64px">
        <span class="ra-hint">${esc(t().startHint)}</span><span style="flex:1"></span>${langs(bottom ? 'ra-langs solid' : 'ra-langs')}
      </footer>
    </div>`;
  }

  // ---- Страновой экран -------------------------------------------------------
  function countryScreen() {
    const L = st.lang, c0 = cur(), T = t();
    let stage;
    if (c0.s) {
      const sn = SN.indexOf(c0.s) + 1;
      const perRow = [0, 0, 0];
      const blocks = CB[sn].map((b) => {
        const j = perRow[b[6]]++;
        return blk('ra-blk wipe', { x: b[0], y: b[1], w: b[2], h: b[3], ix: b[4], iy: b[5], d: 260 + b[6] * 380 + j * 120 }, A(c0.s), 1410);
      }).join('');
      const seps = SEPY.map((y, i) => `<div class="ra-sep" style="left:40px;top:${y - 1}px;width:1410px;animation-delay:${120 + i * 380}ms"></div>`).join('');
      stage = `<div class="ra-ctitle"><img src="${A(c0.f)}" alt=""><h1>${esc(c0[L])}</h1></div>${seps}${blocks}`;
    } else {
      stage = `<div class="ra-nodata"><img src="${A(c0.f)}" alt=""><h2>${esc(c0[L])}</h2><p>${esc(T.soon)}</p></div>`;
    }
    const dirs = (c0.d || []).map((id, k) =>
      `<button class="ra-dir" style="animation-delay:${250 + k * 130}ms" data-act="theme" data-v="${id}">
        <span class="ra-dimg"><img src="${A(TH[id].th)}" alt=""></span>
        <span class="ra-dtxt"><span class="ra-dlab"><span class="ra-dnum">0${k + 1}</span><span class="ra-dtitle">${esc(TH[id][L])}</span></span><span class="ra-darr">${I.right}</span></span>
      </button>`).join('');
    return `<div class="ra-screen" style="background:#FFFFFF">
      <main class="ra-cbody">
        <div class="ra-stage">${stage}</div>
        <aside class="ra-dirs">
          <div><div class="ra-dirlabel">${esc(T.dirs)}</div><div class="ra-dirhint">${esc(T.dirsHint)}</div></div>
          ${dirs}
          ${c0.s ? '' : `<p class="ra-dirnone">${esc(T.soonDirs)}</p>`}
          <img class="ra-dirshard" src="${A(SHARD)}" alt="" aria-hidden="true">
        </aside>
      </main>
      <footer class="ra-bar ra-blue">
        ${band()}${homeBtn()}
        <button class="ra-sel" id="sel" aria-expanded="${st.dd}" aria-haspopup="dialog" data-act="dd">
          <img class="ra-selflag" src="${A(c0.f)}" alt=""><span class="ra-selname">${esc(c0[L])}</span><span class="ra-chev">${I.up}</span>
        </button>
        <span style="flex:1"></span>${langs('ra-langs')}${logoRight()}
      </footer>
    </div>`;
  }

  // ---- Тематический экран ----------------------------------------------------
  function themeScreen() {
    const th = TH[st.ti] || TH[1], tl = TL[st.ti] || TL[1], c0 = cur(), T = t();
    const src = A(th.img);
    const mk = (iw) => (b) => blk(KIND[b[7]] || 'ra-blk rise', { x: b[0], y: b[1], w: b[2], h: b[3], ix: b[4], iy: b[5], d: b[6] }, src, iw);
    return `<div class="ra-screen" style="background:#FFFFFF">
      <main class="ra-tbody">
        <h1 class="ra-sr">${esc(th[st.lang])}</h1>
        <div class="ra-tl" style="width:${tl.lw}px;background:${tl.bg}">${tl.L.map(mk(tl.iwL)).join('')}</div>
        <img class="ra-strip" src="${A(STRIP)}" alt="" aria-hidden="true" style="left:${tl.lw}px">
        ${tl.R.map(mk(tl.iwR)).join('')}
      </main>
      <footer class="ra-bar ra-blue">
        ${band()}${homeBtn()}
        <button class="ra-back" data-act="back">${I.left}<span>${esc(T.back)}</span>
          <span class="ra-backchip"><img src="${A(c0.f)}" alt=""><span>${esc(c0[st.lang])}</span></span></button>
        <span style="flex:1"></span>${langs('ra-langs')}${logoRight()}
      </footer>
    </div>`;
  }

  // ---- Выпадающий список стран -----------------------------------------------
  function overlay() {
    if (!(st.screen === 'country' && st.dd)) return '';
    const L = st.lang, T = t();
    const items = C.map((c, i) =>
      `<button class="ra-ddi${i === st.ci ? ' on' : ''}" data-act="country" data-v="${i}"><span class="ra-fl"><img src="${A(c.f)}" alt=""></span><span class="nm">${esc(c[L])}</span></button>`).join('');
    return `<button class="ra-scrim" aria-label="${esc(T.close)}" data-act="close"></button>
      <div class="ra-dd" role="dialog" aria-label="${esc(T.all)}">
        <div class="ra-ddhead"><span>${esc(T.all)}</span><span style="color:#4A5B70">${C.length}</span></div>
        <div class="ra-ddgrid">${items}</div>
      </div>`;
  }

  // ---- Рендер ----------------------------------------------------------------
  function renderScreen(animate) {
    scr.innerHTML = st.screen === 'country' ? countryScreen() : st.screen === 'theme' ? themeScreen() : startScreen();
    scr.classList.toggle('ra-noanim', !animate);
    document.documentElement.lang = st.lang;
  }
  function renderOverlay() {
    ov.innerHTML = overlay();
    const sel = document.getElementById('sel');
    if (sel) sel.setAttribute('aria-expanded', String(st.dd));
  }
  function renderToast() {
    toast.innerHTML = st.warn > 0
      ? `<div class="ra-toast" role="status"><span>${esc(t().idle)} ${st.warn} ${esc(t().sec)}</span><button class="ra-stay" data-act="stay">${esc(t().stay)}</button></div>`
      : '';
  }
  function go(patch, animate) {
    Object.assign(st, patch);
    renderScreen(animate !== false);
    renderOverlay();
    renderToast();
  }

  // ---- События ---------------------------------------------------------------
  app.addEventListener('pointerdown', () => {
    last = Date.now();
    if (st.warn) { st.warn = 0; renderToast(); }
  });
  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const v = el.dataset.v;
    switch (el.dataset.act) {
      case 'country': go({ screen: 'country', ci: +v, dd: false }); break;
      case 'theme': go({ screen: 'theme', ti: +v, dd: false }); break;
      case 'back': go({ screen: 'country', dd: false }); break;
      case 'home': go({ screen: 'start', dd: false }); break;
      case 'lang': go({ lang: v }, false); break; // смена языка без повторной анимации
      case 'dd': st.dd = !st.dd; renderOverlay(); break;
      case 'close': st.dd = false; renderOverlay(); break;
      case 'stay': last = Date.now(); st.warn = 0; renderToast(); break;
    }
  });

  // ---- Автовозврат -----------------------------------------------------------
  setInterval(() => {
    if (!CONFIG.idleSeconds) return;
    const away = st.screen !== 'start' || st.lang !== CONFIG.defaultLang || st.dd;
    if (!away) { last = Date.now(); if (st.warn) { st.warn = 0; renderToast(); } return; }
    const rem = CONFIG.idleSeconds - (Date.now() - last) / 1000;
    if (rem <= 0) {
      last = Date.now();
      go({ screen: 'start', lang: CONFIG.defaultLang, dd: false, warn: 0 });
    } else if (rem <= CONFIG.warnSeconds) {
      const w = Math.ceil(rem);
      if (w !== st.warn) { st.warn = w; renderToast(); }
    } else if (st.warn) { st.warn = 0; renderToast(); }
  }, 500);

  // ---- Масштаб под окно (на панели 1920×1080 — 1:1) --------------------------
  function fit() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    app.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener('resize', fit);
  fit();

  // ---- Предзагрузка картинок, чтобы анимации не ждали сети ---------------------
  Object.values(ASSET).forEach((src) => { const im = new Image(); im.src = src; });

  renderScreen(true);
})();
