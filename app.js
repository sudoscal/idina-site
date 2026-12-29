(() => {
  const cfg = window.SITE_CONFIG || {};

  // Brand & direct contact links (сами пакеты лежат статикой в HTML — для SEO и AI-ботов)
  if (cfg.brand) {
    document.querySelectorAll('[data-brand]').forEach(el => el.textContent = cfg.brand);
  }
  const vkEl = document.getElementById('linkVk');
  const maxEl = document.getElementById('linkMax');
  const mailEl = document.getElementById('linkEmail');
  const chGrid = document.getElementById('channelsGrid');
  if (vkEl && cfg.vkUrl) {
    vkEl.href = cfg.vkUrl;
    const span = vkEl.querySelector('span');
    if (span) span.textContent = cfg.vkUrl.replace(/^https?:\/\//, '');
  }
  if (maxEl) {
    if (cfg.maxUrl) {
      maxEl.href = cfg.maxUrl;
      maxEl.hidden = false;
      chGrid?.classList.remove('channels-2');
    } else {
      maxEl.hidden = true;
      chGrid?.classList.add('channels-2');
    }
  }
  if (mailEl && cfg.email) {
    mailEl.href = `mailto:${cfg.email}`;
    const span = mailEl.querySelector('span');
    if (span) span.textContent = cfg.email;
  }

  // Express savings calculator (default: 3 500 ₽ / 47% / 40 повторов — реалистично)
  const fmtRub = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('ru-RU') + ' ₽';
  const fmtDiff = n => (n >= 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString('ru-RU') + ' ₽';

  function updateExpressCalc() {
    const ticket = Math.max(200, parseFloat(document.getElementById('cTicket')?.value) || 3500);
    const mpFee = Math.max(10, Math.min(75, parseFloat(document.getElementById('cMpFee')?.value) || 47));
    const repeats = Math.max(0, parseFloat(document.getElementById('cRepeats')?.value) || 40);

    // Сравнение на 1 повторный заказ: доставка 290 + поправка на 8% возвратов ~47 + сборка 50 + эквайринг 1,5% + рассылка 4%
    const mpCost = ticket * (mpFee / 100);
    const ownCost = 290 + 47 + 50 + ticket * (0.015 + 0.04);
    const perOrder = mpCost - ownCost;
    const perMonth = perOrder * repeats;

    const valEl = document.getElementById('cResultVal');
    const subEl = document.getElementById('cResultSub');
    if (!valEl || !subEl) return;

    valEl.textContent = fmtDiff(perMonth) + ' / мес';
    valEl.classList.toggle('neg', perMonth < 0);
    subEl.textContent = perOrder >= 0
      ? `${fmtDiff(perOrder)} с каждого повторного заказа`
      : `При чеке ${fmtRub(ticket)} доставка съедает выгоду`;
  }

  ['cTicket', 'cMpFee', 'cRepeats'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', updateExpressCalc);
  });
  updateExpressCalc();

  // Copy quick message template (никакого сбора ПД на сайте!)
  const copyBtn = document.getElementById('copyTemplateBtn');
  const copyStatus = document.getElementById('copyStatus');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const tpl = 'Привет! Хочу проверить экономику переноса магазина с WB/Ozon.\nСсылка на магазин:\nПримерно товаров:\nСредний чек:\nИнтересует пакет: Старт (33 000 ₽) / Под ключ (55 000 ₽)';
      try {
        await navigator.clipboard.writeText(tpl);
        copyStatus?.classList.add('show');
        setTimeout(() => copyStatus?.classList.remove('show'), 3000);
      } catch {}
    });
  }

  // PWA Install prompt
  let deferredPrompt = null;
  const installBtn = document.getElementById('installBtn');
  const iosHint = document.getElementById('iosHint');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn && !isStandalone) installBtn.hidden = false;
  });

  if (installBtn) {
    if (isIos && !isStandalone) {
      installBtn.hidden = false;
      installBtn.textContent = 'На экран iPhone';
    }
    installBtn.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        installBtn.hidden = true;
      } else if (isIos && iosHint) {
        iosHint.classList.toggle('show');
      }
    });
  }

  window.addEventListener('appinstalled', () => {
    if (installBtn) installBtn.hidden = true;
  });

  // Service worker + online/offline status
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  const netPill = document.getElementById('netPill');
  const netText = document.getElementById('netText');
  function updateNet() {
    if (!netPill || !netText) return;
    const online = navigator.onLine;
    netPill.classList.toggle('offline', !online);
    netText.textContent = online ? 'Онлайн' : 'Офлайн';
  }
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);
  updateNet();
})();
