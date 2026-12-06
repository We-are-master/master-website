/* Fixfy for Trades: abas com as telas do app, rota do job presa na rolagem, contadores, barra do celular e agendamento. */
(function () {
  const d = document;
  const root = d.documentElement;
  root.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- telas do app: cada aba troca a tela; a barra laranja da aba marca o tempo e passa sozinha
     (o fim da animacao da barra e o relogio; para com o mouse em cima, com foco, fora da tela ou depois de um clique) ---------- */
  const win = d.querySelector('.win');
  if (win) {
    const tabs = [...win.querySelectorAll('[role="tab"]')];
    const imgs = [...win.querySelectorAll('.win-screen img')];
    const panel = win.querySelector('[role="tabpanel"]');
    const pick = (i, focus) => {
      tabs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
      imgs.forEach((m, k) => { const on = k === i; m.classList.toggle('on', on); if (on) m.removeAttribute('aria-hidden'); else m.setAttribute('aria-hidden', 'true'); });
      panel.setAttribute('aria-labelledby', tabs[i].id);
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => { win.classList.add('manual'); pick(i); }));
    win.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
      const i = tabs.indexOf(d.activeElement);
      if (i < 0) return;
      const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (n === null) return;
      e.preventDefault();
      win.classList.add('manual');
      pick((n + tabs.length) % tabs.length, true);
    });
    win.addEventListener('animationend', (e) => {
      if (win.classList.contains('manual') || e.animationName !== 'tabfill') return;
      const i = tabs.indexOf(e.target);
      if (i >= 0) pick((i + 1) % tabs.length);
    });
    new IntersectionObserver(([e]) => win.classList.toggle('idle', !e.isIntersecting), { threshold: 0.3 }).observe(win);
  }

  /* ---------- rota: a secao fica presa, o dia passa e a van fica parada embaixo do passo atual ---------- */
  const route = d.querySelector('.route');
  const track = d.querySelector('.route-track');
  const view = d.querySelector('.route-view');
  const van = d.querySelector('.route-van');
  const stops = [...d.querySelectorAll('.stop')];
  if (route && track && stops.length) {
    if (calm) {
      root.classList.add('no-pin');
    } else {
      let ticking = false, last = -1;
      const place = () => {
        const f = stops[0];
        if (van) van.style.left = Math.round(f.offsetLeft + f.offsetWidth / 2 - van.offsetWidth / 2) + 'px';
      };
      const update = () => {
        ticking = false;
        const total = route.offsetHeight - innerHeight;
        const p = total > 0 ? Math.min(1, Math.max(0, -route.getBoundingClientRect().top / total)) : 0;
        const span = stops[stops.length - 1].offsetLeft - stops[0].offsetLeft;
        const x = -p * span;
        track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
        view.style.setProperty('--road', x.toFixed(1) + 'px');
        const i = Math.round(p * (stops.length - 1));
        if (i !== last) { last = i; stops.forEach((s, k) => s.classList.toggle('here', k === i)); }
      };
      const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
      addEventListener('scroll', ask, { passive: true });
      addEventListener('resize', () => { place(); ask(); });
      if (van && !van.complete) van.addEventListener('load', place);
      place(); update();
    }
  }

  /* ---------- aparecer ao rolar ---------- */
  const rio = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('seen'); rio.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  d.querySelectorAll('.reveal').forEach((el) => rio.observe(el));

  /* ---------- contador: £5,901 sobe quando aparece ---------- */
  const fmt = (n, sep) => (sep ? Math.round(n).toLocaleString('en-GB') : String(Math.round(n)));
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, pre = el.dataset.prefix || '', sep = !!el.dataset.sep;
    if (calm) return;
    const t0 = performance.now(), ms = 1400;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / ms), ease = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + fmt(to * ease, sep);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  d.querySelectorAll('[data-count]').forEach((el) => cio.observe(el));

  /* ---------- barra "Book a free demo" no celular: aparece depois da hero, some perto do #book ---------- */
  const dock = d.getElementById('dock');
  const hero = d.querySelector('.hero');
  const book = d.getElementById('book');
  if (dock && hero && book) {
    let pastHero = false, atBook = false;
    const btn = dock.querySelector('a');
    const upd = () => {
      const on = pastHero && !atBook;
      dock.classList.toggle('show', on);
      dock.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (btn) btn.tabIndex = on ? 0 : -1;
    };
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; upd(); }).observe(hero);
    new IntersectionObserver(([e]) => { atBook = e.isIntersecting; upd(); }, { threshold: 0.05 }).observe(book);
  }
})();


/* agendamento pelo Cal.com: evento "Fixfy for Trades demo" (20 min, seg a sex 8h a 12h UK, 6 horários por dia).
   O embed escolhe o dia e depois mostra os horários; detalhes do evento (nome, descrição) ficam escondidos. */
const CAL_LINK = 'victor-braz-ecpidj/fixfy-for-trades-demo';
function calBoot() {
  if (window.Cal) return;
  (function (C, A, L) { const p = (a, ar) => a.q.push(ar); const d = C.document;
    C.Cal = C.Cal || function () { const cal = C.Cal; const ar = arguments;
      if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement('script')).src = A; cal.loaded = true; }
      if (ar[0] === L) { const api = function () { p(api, arguments); }; const ns = ar[1]; api.q = api.q || [];
        if (typeof ns === 'string') { cal.ns[ns] = cal.ns[ns] || api; p(cal.ns[ns], ar); p(cal, ['initNamespace', ns]); } else p(cal, ar); return; }
      p(cal, ar); };
  })(window, 'https://app.cal.com/embed/embed.js', 'init');
}
function calMount(ns, el) {
  calBoot();
  Cal('init', ns, { origin: 'https://app.cal.com' });
  Cal.ns[ns]('inline', { elementOrSelector: el, calLink: CAL_LINK, config: { layout: 'month_view', theme: 'light' } });
  Cal.ns[ns]('ui', { theme: 'light', hideEventTypeDetails: true, layout: 'month_view',
    cssVarsPerTheme: { light: { 'cal-brand': '#ED4B00', 'cal-brand-emphasis': '#F26527', 'cal-brand-text': '#FFFFFF' } } });
  Cal.ns[ns]('on', { action: 'linkReady', callback: () => { const l = el.querySelector('.cal-load'); if (l) l.remove(); } });
  Cal.ns[ns]('on', { action: 'bookingSuccessfulV2', callback: (e) => trackBooked(e && e.detail && e.detail.data && e.detail.data.uid) });
}

/* Meta: Schedule no navegador e no servidor com o mesmo event id (Schedule-<uid da reserva>),
   para a Meta contar uma vez só. Só com o sim de marketing; sem ele a reserva não leva nada da Meta. */
function adConsent() { const c = window.fixfyConsent && window.fixfyConsent.saved(); return !!(c && c.marketing); }
function cookie(name) { const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
function adMeta() {
  if (!adConsent()) return {};
  const out = { mc: '1', cua: navigator.userAgent.slice(0, 490) };
  const fbp = cookie('_fbp'); let fbc = cookie('_fbc');
  if (!fbc) { const id = new URLSearchParams(location.search).get('fbclid'); if (id) fbc = 'fb.1.' + Date.now() + '.' + id.slice(0, 180); }
  if (fbp) out.fbp = fbp.slice(0, 200);
  if (fbc) out.fbc = fbc.slice(0, 200);
  return out;
}
function trackBooked(uid) {
  if (window.gtag) gtag('event', 'demo_booked');
  if (window.fbq && adConsent()) fbq('track', 'Schedule', { content_name: 'Fixfy for Trades demo' }, uid ? { eventID: 'Schedule-' + uid } : undefined);
}
(function cookieChoice() {
  const box = document.getElementById('ck');
  if (!box || !window.fixfyConsent || window.fixfyConsent.saved()) return;
  box.hidden = false;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ck]'); if (!b) return;
    const yes = b.dataset.ck === '1';
    const prefs = { necessary: true, analytics: yes, marketing: yes, functional: yes };
    try { localStorage.setItem('cookieConsent', JSON.stringify(prefs)); localStorage.setItem('cookieConsentDate', new Date().toISOString()); } catch (_) {}
    window.fixfyConsent.apply(prefs);
    box.hidden = true;
  });
})();

/* booking em 3 passos (dia, horário, detalhes) direto na API pública do Cal.com.
   Sem chave: lê os horários livres e cria a reserva do evento público. Se a API falhar, cai no embed do Cal. */
const CAL_API = 'https://api.cal.com/v2';
const CAL_EVENT = { id: 8046185, slug: 'fixfy-for-trades-demo', user: 'victor-braz-ecpidj' };
function booker(el, ns) {
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'Europe/London';
  const tzLabel = tz === 'Europe/London' ? 'UK time' : tz.replace(/_/g, ' ').split('/').pop() + ' time';
  const st = { days: [], day: null, slot: null };
  const fDay = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: tz });
  const fNum = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: tz });
  const fMon = (d) => d.toLocaleDateString('en-GB', { month: 'short', timeZone: tz });
  const fLong = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz });
  const fTime = (d) => d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz }).replace(' ', '').toLowerCase();
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const steps = (n) => `<ol class="bk-steps" aria-label="Step ${n} of 3">${['Day', 'Time', 'Details'].map((t, i) =>
    `<li class="${i + 1 < n ? 'done' : i + 1 === n ? 'on' : ''}"><span>${i + 1}</span>${t}</li>`).join('')}</ol>`;
  const render = (html) => { el.innerHTML = `<div class="bk">${html}</div>`; const f = el.querySelector('[data-focus]'); if (f && el.offsetParent) f.focus({ preventScroll: true }); };

  async function load() {
    el.innerHTML = '<div class="cal-load">Loading times…</div>';
    const start = new Date(); const end = new Date(Date.now() + 30 * 864e5);
    const q = new URLSearchParams({ eventTypeSlug: CAL_EVENT.slug, username: CAL_EVENT.user, start: start.toISOString(), end: end.toISOString(), timeZone: tz });
    const r = await fetch(`${CAL_API}/slots?${q}`, { headers: { 'cal-api-version': '2024-09-04' } });
    if (!r.ok) throw new Error('slots ' + r.status);
    const j = await r.json();
    st.days = Object.keys(j.data || {}).sort().map((k) => ({ key: k, slots: j.data[k].map((x) => new Date(x.start)) })).filter((d) => d.slots.length).slice(0, 8);
    if (!st.days.length) throw new Error('no slots');
    stepDay();
  }
  function stepDay() {
    render(`${steps(1)}<h4 class="bk-h">Pick a day</h4><p class="bk-sub">Times in ${esc(tzLabel)}.</p>
      <div class="bk-days">${st.days.map((d, i) => { const t = d.slots[0]; return `<button type="button" class="bk-day" data-i="${i}" ${i === 0 ? 'data-focus' : ''}>
        <span>${fDay(t)}</span><b>${fNum(t)}</b><span>${fMon(t)}</span><em>${d.slots.length} left</em></button>`; }).join('')}</div>`);
    el.querySelectorAll('.bk-day').forEach((b) => b.addEventListener('click', () => { st.day = st.days[+b.dataset.i]; stepTime(); }));
  }
  function stepTime() {
    const d = st.day.slots[0];
    render(`${steps(2)}<button type="button" class="bk-back">← ${esc(fLong(d))}</button><h4 class="bk-h">Pick a time</h4><p class="bk-sub">Times in ${esc(tzLabel)}.</p>
      <div class="bk-times">${st.day.slots.map((t, i) => `<button type="button" class="bk-time" data-i="${i}" ${i === 0 ? 'data-focus' : ''}>${fTime(t)}</button>`).join('')}</div>`);
    el.querySelector('.bk-back').addEventListener('click', stepDay);
    el.querySelectorAll('.bk-time').forEach((b) => b.addEventListener('click', () => { st.slot = st.day.slots[+b.dataset.i]; stepDetails(); }));
  }
  function stepDetails(err) {
    const t = st.slot;
    render(`${steps(3)}<button type="button" class="bk-back">← ${esc(fLong(t))}, ${fTime(t)}</button><h4 class="bk-h">Your details</h4>
      <form class="bk-form" novalidate>
        <label>Your name<input name="name" autocomplete="name" required data-focus/></label>
        <label>Email<input name="email" type="email" autocomplete="email" required/></label>
        <label>WhatsApp number<input name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="07123 456789" required/></label>
        <label><span>Your trade <small>optional</small></span><input name="trade" placeholder="e.g. plumber, electrician"/></label>
        ${err ? `<p class="bk-err" role="alert">${esc(err)}</p>` : ''}
        <button class="btn btn-primary bk-go" type="submit">Book my demo <span class="arr">→</span></button>
        <p class="bk-note">You get the Google Meet link by email straight away.</p>
      </form>`);
    el.querySelector('.bk-back').addEventListener('click', stepTime);
    const form = el.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(form));
      let ph = String(v.phone || '').replace(/[^\d+]/g, '');
      if (ph.startsWith('00')) ph = '+' + ph.slice(2);
      else if (ph.startsWith('0')) ph = '+44' + ph.slice(1);
      else if (ph.startsWith('44')) ph = '+' + ph;
      const bad = !String(v.name || '').trim() ? 'Please add your name.'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v.email || '').trim()) ? 'Please check your email.'
        : !/^\+\d{9,15}$/.test(ph) ? 'Please check your WhatsApp number.' : '';
      if (bad) { const p = form.querySelector('.bk-err') || form.insertBefore(document.createElement('p'), form.querySelector('.bk-go')); p.className = 'bk-err'; p.setAttribute('role', 'alert'); p.textContent = bad; return; }
      const go = form.querySelector('.bk-go'); go.disabled = true; go.textContent = 'Booking…';
      try {
        const r = await fetch(`${CAL_API}/bookings`, { method: 'POST', headers: { 'cal-api-version': '2024-08-13', 'Content-Type': 'application/json' },
          body: JSON.stringify({ start: t.toISOString(), eventTypeId: CAL_EVENT.id,
            attendee: { name: String(v.name).trim(), email: String(v.email).trim(), timeZone: tz, phoneNumber: ph, language: 'en' },
            bookingFieldsResponses: { attendeePhoneNumber: ph, trade: String(v.trade || '').trim() },
            metadata: { source: 'for-trades', ns, ...adMeta() } }) });
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json().catch(() => ({}));
        trackBooked(j && j.data && j.data.uid);
        done(String(v.email).trim());
      } catch (_) {
        stepDetails('That time was just taken or something went wrong. Please pick another time.');
        load().catch(() => {});
      }
    });
  }
  function done(email) {
    const t = st.slot;
    render(`<div class="bk-ok"><span class="bk-tick">✓</span><h4 class="bk-h">You're booked</h4>
      <p><b>${esc(fLong(t))}, ${fTime(t)}</b> (${esc(tzLabel)})<br/>20 minutes on Google Meet.</p>
      <p class="bk-sub">The Meet link is on its way to ${esc(email)}. See you there.</p></div>`);
  }
  load().catch(() => { el.innerHTML = '<div class="cal-load">Loading times…</div>'; calMount(ns, el); });
}

/* calendário da seção #book: monta quando chega perto da tela */
(function () {
  const el = document.getElementById('book-cal');
  if (!el) return;
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); booker(el, 'demoInline'); } }, { rootMargin: '600px 0px' });
  io.observe(el);
})();

/* modal de agendamento: todo botão que leva a #book abre o calendário por cima da página */
(function () {
  const m = document.getElementById('book-modal');
  const el = document.getElementById('bm-cal');
  if (!m || !el) return;
  let last = null, mounted = false;
  function open(e) {
    e.preventDefault();
    last = document.activeElement;
    if (!mounted) { mounted = true; booker(el, 'demo'); }
    m.hidden = false;
    document.body.classList.add('bm-lock');
    requestAnimationFrame(() => requestAnimationFrame(() => m.classList.add('open')));
    m.querySelector('.bm-x').focus();
    if (window.gtag) gtag('event', 'demo_modal_open');
  }
  function close() {
    m.classList.remove('open');
    document.body.classList.remove('bm-lock');
    setTimeout(() => { m.hidden = true; }, 260);
    if (last) last.focus();
  }
  document.querySelectorAll('a[href="#book"]').forEach((a) => a.addEventListener('click', open));
  m.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) close(); });
})();
