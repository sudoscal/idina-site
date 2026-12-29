(() => {
  const cfg = window.SITE_CONFIG;

  // Brand hydration
  document.querySelectorAll('[data-brand]').forEach(el => el.textContent = cfg.brand);
  const vkEl = document.getElementById('linkVk');
  const maxEl = document.getElementById('linkMax');
  const mailEl = document.getElementById('linkEmail');
  if (vkEl) vkEl.href = cfg.vkUrl;
  if (maxEl) maxEl.href = cfg.maxUrl;
  if (mailEl) {
    mailEl.href = `mailto:${cfg.email}`;
    mailEl.querySelector('span').textContent = cfg.email;
  }

  // Render packages from config
  const pkgGrid = document.getElementById('packagesGrid');
  if (pkgGrid && Array.isArray(cfg.packages)) {
    pkgGrid.innerHTML = cfg.packages.map(pkg => `
      <article class="pkg ${pkg.featured ? 'featured' : ''}">
        <div>
          <div class="pkg-badge">${pkg.badge}</div>
          <div class="pkg-title">${pkg.title}</div>
        </div>
        <div>
          <div class="pkg-price">${pkg.price}</div>
          <div class="pkg-period">${pkg.period}</div>
        </div>
        <p class="pkg-desc">${pkg.summary}</p>
        <ul class="pkg-list">
          ${pkg.features.map(f => `<li>${f}</li>`).join('')}
        </ul>
        <button class="btn ${pkg.featured ? 'btn-primary' : ''}" data-select-pkg="${pkg.title}">${pkg.cta}</button>
      </article>`).join('');

    pkgGrid.querySelectorAll('[data-select-pkg]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pkgInput = document.getElementById('fPackage');
        if (pkgInput) pkgInput.value = btn.dataset.selectPkg;
        document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // Express savings calculator (consistent with calculator.html default assumptions)
  const fmtRub = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('ru-RU') + ' ₽';
  const fmtDiff = n => (n >= 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString('ru-RU') + ' ₽';

  function updateExpressCalc() {
    const ticket = Math.max(200, parseFloat(document.getElementById('cTicket').value) || 3500);
    const mpFee = Math.max(10, Math.min(75, parseFloat(document.getElementById('cMpFee').value) || 47));
    const repeats = Math.max(0, parseFloat(document.getElementById('cRepeats').value) || 300);

    // Честное сравнение на 1 повторный заказ (доставка СДЭК 290 + поправка 8% возвратов ~47 + сборка 50 + эквайринг 1.5% + удержание 4%)
    const mpCost = ticket * (mpFee / 100);
    const ownCost = 290 + 47 + 50 + ticket * (0.015 + 0.04);
    const perOrder = mpCost - ownCost;
    const perMonth = perOrder * repeats;

    const valEl = document.getElementById('cResultVal');
    const subEl = document.getElementById('cResultSub');
    valEl.textContent = fmtDiff(perMonth) + ' / мес';
    valEl.classList.toggle('neg', perMonth < 0);
    subEl.textContent = perOrder >= 0
      ? `${fmtDiff(perOrder)} с каждого повторного заказа (СДЭК + СБП учтены)`
      : `При чеке ${fmtRub(ticket)} доставка съедает выгоду`;
  }
  ['cTicket', 'cMpFee', 'cRepeats'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', updateExpressCalc);
  });
  updateExpressCalc();

  // Contact form handling (copy / mailto / optional webhook)
  const form = document.getElementById('leadForm');
  const statusEl = document.getElementById('formStatus');
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = document.getElementById('fName').value.trim();
      const pkg = document.getElementById('fPackage').value;
      const mp = document.getElementById('fMp').value;
      const contact = document.getElementById('fContact').value.trim();
      const link = document.getElementById('fLink').value.trim();

      const text = [
        `Заявка (${cfg.brand})`,
        `Пакет: ${pkg}`,
        `Имя: ${name || '—'}`,
        `Площадка: ${mp}`,
        `Магазин / SKU: ${link || '—'}`,
        `Куда ответить: ${contact}`
      ].join('\n');

      if (cfg.webhookUrl) {
        try {
          const res = await fetch(cfg.webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, pkg, mp, contact, link, text })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          statusEl.textContent = 'Заявка отправлена. Отвечу в ближайшее время.';
          statusEl.classList.add('show');
          form.reset();
          return;
        } catch (err) {
          // Fallback to clipboard copy
        }
      }

      try {
        await navigator.clipboard.writeText(text);
        statusEl.textContent = 'Заявка скопирована в буфер — вставьте её в VK, MAX или письмо ниже.';
      } catch {
        statusEl.textContent = 'Готово! Отправьте текст на ' + cfg.email + ': ' + text.replace(/\n/g, ' | ');
      }
      statusEl.classList.add('show');
    });

    document.getElementById('btnMailSend')?.addEventListener('click', () => {
      const name = document.getElementById('fName').value.trim();
      const pkg = document.getElementById('fPackage').value;
      const mp = document.getElementById('fMp').value;
      const contact = document.getElementById('fContact').value.trim();
      const link = document.getElementById('fLink').value.trim();
      const body = `Пакет: ${pkg}\nИмя: ${name}\nПлощадка: ${mp}\nМагазин/SKU: ${link}\nКонтакт: ${contact}`;
      window.location.href = `mailto:${cfg.email}?subject=${encodeURIComponent(cfg.brand + ': ' + pkg)}&body=${encodeURIComponent(body)}`;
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
    netText.textContent = online ? 'Онлайн' : 'Офлайн-режим';
  }
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);
  updateNet();
})();
