/* Дополнительные эффекты: прогресс-полоса, параллакс, наклон карточек, волны между разделами, шторка-заставка.
   Чтобы отключить всё разом, уберите <script src="fx.js"> из index.html. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hd = $('#hd'), menu = $('#menu'), hero = $('.hero');

  /* полоса прогресса чтения и кнопка «наверх» */
  const sp = Object.assign(document.createElement('div'), {id: 'sp'});
  const btt = Object.assign(document.createElement('button'), {className: 'btt', type: 'button', innerHTML: '<span>↑</span>'});
  btt.setAttribute('aria-label', 'Наверх');
  btt.onclick = () => scrollTo({top: 0, behavior: RM ? 'auto' : 'smooth'});
  document.body.append(sp, btt);

  /* слова заголовков появляются по очереди */
  if (!RM) $$('h2.rv, .sub.rv').forEach(h => {
    const words = h.textContent.trim().split(/\s+/); h.textContent = '';
    words.forEach((w, i) => {
      const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i); s.textContent = w;
      h.append(s, i < words.length - 1 ? ' ' : '');
    });
  });

  /* задержки для «лесенки» внутри блоков */
  ['.feat', '.stats', '.chips', '.cities5', '.tl'].forEach(sel => $$(sel).forEach(box =>
    [...box.children].forEach((c, i) => c.style.setProperty('--i', i))));

  /* волны на стыках разделов: цвет берётся у предыдущего раздела */
  const secs = $$('main > section');
  secs.forEach((s, i) => {
    if (i < 2) return;
    const w = document.createElement('i'); w.className = 'wv'; w.setAttribute('aria-hidden', 'true');
    w.style.setProperty('--wc', getComputedStyle(secs[i - 1]).backgroundColor);
    s.prepend(w);
  });

  /* бегущая строка: размножаем набор, чтобы хватило на широкий экран */
  const mt = $('.mt'); if (mt) { const set = mt.innerHTML; mt.innerHTML = set + set + set + set; }

  /* подсветка пункта меню текущего раздела */
  const links = new Map($$('#menu a').map(a => [a.getAttribute('href').slice(1), a]));
  const nio = new IntersectionObserver(es => es.forEach(e => {
    const a = links.get(e.target.id); if (!a || !e.isIntersecting) return;
    links.forEach(l => l.classList.remove('on')); a.classList.add('on');
  }), {rootMargin: '-45% 0px -50% 0px'});
  links.forEach((_, id) => { const el = document.getElementById(id); if (el) nio.observe(el); });

  /* прокрутка: прогресс, шапка, параллакс (один кадр на событие) */
  let lastY = 0, busy = false;
  const flag = $('.fimg'), flagImg = $('.fimg img');
  const update = () => {
    busy = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? y / max : 0;
    sp.style.transform = `scaleX(${p})`;
    btt.classList.toggle('on', y > 800); btt.style.setProperty('--p', (p * 100).toFixed(1));
    if (!menu.classList.contains('o')) {
      if (y > lastY + 6 && y > 420) hd.classList.add('hide'); else if (y < lastY - 6 || y < 420) hd.classList.remove('hide');
    }
    lastY = y;
    if (RM) return;
    if (hero) hero.style.setProperty('--sy', Math.min(y, innerHeight));
    secs.forEach(s => {
      const r = s.getBoundingClientRect(); if (r.bottom < -300 || r.top > innerHeight + 300) return;
      s.style.setProperty('--py', ((r.top + r.height / 2 - innerHeight / 2) * -.07).toFixed(1));
    });
    if (flag) {
      const r = flag.getBoundingClientRect(), t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      flagImg.style.setProperty('--r', clamp(t * -9, -9, 9).toFixed(2));
      flagImg.style.setProperty('--ty', clamp(t * -40, -40, 40).toFixed(1) + 'px');
    }
  };
  addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(update); } }, {passive: true});
  addEventListener('resize', update); update();

  /* эффекты от мыши (только на компьютерах) */
  if (fine && !RM) {
    const art = $('.art');
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      hero.style.setProperty('--hx', e.clientX - r.left + 'px'); hero.style.setProperty('--hy', e.clientY - r.top + 'px');
      if (art) { art.style.setProperty('--ay', ((x - .5) * 12).toFixed(2) + 'deg'); art.style.setProperty('--ax', ((.5 - y) * 9).toFixed(2) + 'deg'); }
    });
    hero.addEventListener('pointerleave', () => { if (art) { art.style.setProperty('--ay', '0deg'); art.style.setProperty('--ax', '0deg'); } });

    let magEl = null;
    const resetMag = el => { el.style.setProperty('--bx', '0px'); el.style.setProperty('--by', '0px'); };
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target.closest ? e.target : null; if (!t) return;
      const card = t.closest('.card'); if (card) { const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', e.clientX - r.left + 'px'); card.style.setProperty('--my', e.clientY - r.top + 'px'); }
      const b = t.closest('.btn');
      if (magEl && magEl !== b) resetMag(magEl);
      magEl = b && !b.disabled ? b : null;
      if (magEl) { const r = b.getBoundingClientRect();
        b.style.setProperty('--bx', clamp((e.clientX - r.left - r.width / 2) * .18, -10, 10).toFixed(1) + 'px');
        b.style.setProperty('--by', clamp((e.clientY - r.top - r.height / 2) * .3, -8, 8).toFixed(1) + 'px'); }
    }, {passive: true});
    document.addEventListener('pointerleave', () => { if (magEl) resetMag(magEl); });
  }

  /* шторка-заставка при первом заходе в сессии */
  let seen = false; try { seen = sessionStorage.getItem('fxIntro'); sessionStorage.setItem('fxIntro', '1'); } catch {}
  if (!RM && !seen) {
    const d = document.createElement('div'); d.id = 'intro'; const lg = new Image(); lg.src = IMG.logo; lg.alt = 'Карабуэль'; d.append(lg);
    document.body.append(d);
    setTimeout(() => d.classList.add('out'), 950);
    setTimeout(() => d.remove(), 2000);
  }
})();
