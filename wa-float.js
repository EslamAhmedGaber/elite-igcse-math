// Floating help buttons, bottom right on every page:
//   "Sign in free" (Google) pill, shown only while signed out, and the WhatsApp button (as on Elite IG Lab).
// Self-contained (injects its own styles) so it works on app pages and the static topic/course pages.
// App pages: the pill is a [data-cloud-login] button, so cloud-progress.js opens Google sign-in.
// Static pages (no Firebase): the pill opens the home page with ?signin=1, which shows the sign-in card at once.
// Sits above the phone shortcut bar, hides while a mock exam is being sat, never prints.
(function () {
  if (document.querySelector('.elite-fabs')) return;
  const PHONE = '201120009622';
  const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>';
  const G_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const CSS = `.elite-fabs{position:fixed;right:18px;bottom:calc(18px + var(--wa-lift,0px));z-index:65;display:flex;flex-direction:column;align-items:flex-end;gap:10px;pointer-events:none}
.elite-fabs>*{pointer-events:auto}
.wa-float{width:56px;height:56px;border-radius:50%;background:#25d366;color:#fff;display:grid;place-items:center;box-shadow:0 8px 22px rgba(0,0,0,.22);text-decoration:none;transition:transform .15s ease,box-shadow .15s ease}
.wa-float:hover{transform:scale(1.07);box-shadow:0 10px 28px rgba(0,0,0,.28);color:#fff}
.wa-float svg{width:30px;height:30px}
.signin-float{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 16px 8px 10px;border:1.5px solid #e2c36d;border-radius:999px;background:#0f2140;color:#fff;font:600 14px/1.2 inherit;font-family:inherit;box-shadow:0 8px 22px rgba(15,33,64,.28);cursor:pointer;text-decoration:none;transition:transform .15s ease,box-shadow .15s ease}
.signin-float:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(15,33,64,.34);color:#fff}
.signin-float .g{width:26px;height:26px;border-radius:50%;background:#fff;display:grid;place-items:center;flex:none}
.signin-float .g svg{width:17px;height:17px}
.signin-float[hidden]{display:none}
.elite-fabs a:focus-visible,.elite-fabs button:focus-visible{outline:3px solid #e2c36d;outline-offset:3px}
body.exam-sitting .elite-fabs{display:none}
@media (max-width:640px){.elite-fabs{right:14px}.wa-float{width:52px;height:52px}.wa-float svg{width:28px;height:28px}.signin-float{min-height:40px;font-size:13px;padding:6px 14px 6px 8px}}
@media print{.elite-fabs{display:none!important}}
.signin-card{position:fixed;right:18px;bottom:var(--elite-fab-space,150px);z-index:80;width:min(360px,calc(100vw - 32px));box-sizing:border-box;padding:18px 18px 14px;border-radius:16px;background:#0f2140;color:#fff;border:1px solid rgba(226,184,79,.55);box-shadow:0 18px 50px rgba(8,18,38,.4);font-family:inherit;transform:translateY(16px);opacity:0;transition:transform .25s ease,opacity .25s ease}
.signin-card.is-on{transform:none;opacity:1}
.signin-card small{display:block;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#e2b84f}
.signin-card strong{display:block;margin:6px 26px 6px 0;font-size:18px;line-height:1.3;color:#fff}
.signin-card p{margin:0 0 14px;font-size:14px;line-height:1.5;color:#c9d3e3}
.signin-card div{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.signin-card .go{display:inline-flex;align-items:center;gap:9px;min-height:42px;padding:8px 14px;border-radius:10px;background:#fff;color:#1f2937;font-size:14.5px;font-weight:700;text-decoration:none}
.signin-card .go:hover{background:#f1f5f9;color:#1f2937}
.signin-card .go .g{display:grid;place-items:center}
.signin-card .go svg{width:18px;height:18px}
.signin-card .later{min-height:42px;padding:8px 12px;border:0;background:transparent;color:#c9d3e3;font:inherit;font-size:14px;cursor:pointer}
.signin-card .later:hover{color:#fff;text-decoration:underline}
.signin-card .x{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;border-radius:8px;background:transparent;color:#aebbd0;font-size:20px;line-height:1;cursor:pointer}
.signin-card .x:hover{background:rgba(255,255,255,.1);color:#fff}
.signin-card em{display:block;margin-top:10px;font-style:normal;font-size:12px;line-height:1.4;color:#8ea0ba}
.signin-card a:focus-visible,.signin-card button:focus-visible{outline:3px solid #e2c36d;outline-offset:2px}
@media (max-width:640px){.signin-card{right:16px;left:16px;width:auto}}
@media (prefers-reduced-motion:reduce){.signin-card{transition:none}}
@media print{.signin-card{display:none!important}}`;
  const REMINDER_KEY = 'eliteSignInReminderV2'; // shared with cloud-progress.js
  // After signing in on the home page the student is sent back to the page they were reading.
  const SIGNIN_URL = `/?signin=1&next=${encodeURIComponent(location.pathname)}`;
  function hasAccount() {
    try { return localStorage.getItem('eliteSignedInV1') === '1'; } catch (err) { return false; }
  }

  function add() {
    if (document.querySelector('.elite-fabs')) return;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const box = document.createElement('div');
    box.className = 'elite-fabs';

    // Sign-in pill. With cloud-progress.js on the page it signs in directly; otherwise it goes to the home page.
    const hasCloud = Boolean(document.querySelector('script[src*="cloud-progress.js"]'));
    const signin = document.createElement(hasCloud ? 'button' : 'a');
    signin.className = 'signin-float';
    if (hasCloud) { signin.type = 'button'; signin.setAttribute('data-cloud-login', ''); signin.setAttribute('data-cloud-label', 'Sign in free'); }
    else signin.href = SIGNIN_URL;
    signin.innerHTML = `<span class="g">${G_SVG}</span><span>Sign in free</span>`;
    signin.title = 'Sign in free with Google: save your progress on every device';
    // App pages: wait until we know the student is signed out. Static pages: cloud-progress.js leaves a flag.
    signin.hidden = hasCloud || hasAccount();
    box.appendChild(signin);

    const title = document.title.replace(/\s*[|–-]\s*Elite.*$/, '').trim();
    const text = `Hello Dr Eslam, I have a question about Elite Mathematics${title ? ` (${title})` : ''}.`;
    const wa = document.createElement('a');
    wa.className = 'wa-float';
    wa.href = `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.setAttribute('aria-label', 'WhatsApp Dr Eslam');
    wa.title = 'WhatsApp Dr Eslam';
    wa.innerHTML = WA_SVG;
    box.appendChild(wa);
    document.body.appendChild(box);

    const layout = () => {
      // Keep clear of the phone shortcut bar, and tell the sign-in card how much room the buttons take.
      const bar = document.querySelector('.mobile-bottom-nav');
      const visible = bar && getComputedStyle(bar).display !== 'none' && getComputedStyle(bar).position === 'fixed';
      const lift = visible ? bar.getBoundingClientRect().height : 0;
      box.style.setProperty('--wa-lift', `${lift}px`);
      document.documentElement.style.setProperty('--elite-fab-space', `${Math.round(lift + box.getBoundingClientRect().height + 30)}px`);
    };
    const showFor = (user) => { signin.hidden = Boolean(user); layout(); };
    window.addEventListener('elite-cloud-state', (event) => {
      const detail = event.detail || {};
      if (detail.configured && detail.ready !== false) showFor(detail.user);
    });
    if (hasCloud) {
      const now = window.EliteCloud?.state?.();
      if (now?.configured && now.ready) showFor(now.user);
    }
    layout();
    window.addEventListener('resize', layout);
    new MutationObserver(layout).observe(document.body, {childList: true});
    if (!hasCloud) remind();
  }

  // Static pages (topic pages from Google): the same free sign-in reminder as the rest of the site, but kept
  // closable on purpose (Dec 2026): these are the search landing pages, and Google demotes mobile pages whose
  // pop-up covers the content and cannot be dismissed. "Continue with Google" leads to the app pages, where
  // the sign-in card cannot be closed (cloud-progress.js).
  // It shares the reminder memory with cloud-progress.js, so a student is not asked twice in a row.
  function remind() {
    if (hasAccount() || navigator.webdriver) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(REMINDER_KEY) || 'null') || {}; } catch (err) { return; } // storage blocked: do not nag
    const today = new Date().toISOString().slice(0, 10);
    const pages = Number(saved.pages || 0) + 1;
    const save = (next) => { try { localStorage.setItem(REMINDER_KEY, JSON.stringify(next)); } catch (err) { /* private mode */ } };
    save({...saved, pages});
    const due = !saved.shown || pages >= 3 || saved.staticDay !== today;
    if (!due || Date.now() - Number(saved.lastAt || 0) < 90000) return;
    setTimeout(() => {
      if (hasAccount() || document.querySelector('.signin-card')) return;
      const card = document.createElement('aside');
      card.className = 'signin-card';
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-labelledby', 'signinCardTitle');
      card.innerHTML = `<button class="x" type="button" aria-label="Close">&times;</button>
        <small>Free student account</small>
        <strong id="signinCardTitle">Sign in with Google, free forever</strong>
        <p>Mark the questions you solve, build your Mistake Box and keep your progress on every device. No password, no payment.</p>
        <div><a class="go" href="${SIGNIN_URL}"><span class="g">${G_SVG}</span>Continue with Google</a><button class="later" type="button">Not now</button></div>
        <em>Free and optional. We keep your name, email and progress; Dr Eslam can see who signed in and how much they study.</em>`;
      document.body.appendChild(card);
      const now = JSON.parse(localStorage.getItem(REMINDER_KEY) || 'null') || {};
      save({...now, shown: Number(now.shown || 0) + 1, lastAt: Date.now(), staticDay: today, pages: 0});
      const close = () => {
        card.classList.remove('is-on');
        setTimeout(() => card.remove(), 260);
        const then = JSON.parse(localStorage.getItem(REMINDER_KEY) || 'null') || {};
        save({...then, dismissed: Number(then.dismissed || 0) + 1});
      };
      card.querySelector('.x').addEventListener('click', close);
      card.querySelector('.later').addEventListener('click', close);
      card.addEventListener('keydown', (event) => { if (event.key === 'Escape') close(); });
      void card.offsetHeight;
      card.classList.add('is-on');
    }, 8000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add, {once: true});
  else add();
})();

// Page polish (Dec 2026; study and plan in ../_motion_polish_20261217):
// 1. Scroll reveals: a few below-the-fold blocks (course cards, about panels, resource cards) fade up
//    once as they enter the screen. Only blocks that start off-screen are touched, so nothing on the
//    first screen flickers; nothing at all happens under prefers-reduced-motion or without
//    IntersectionObserver, and print always shows everything. Each block reveals once only.
// 2. Phones: the sticky header hides while reading down and returns on scroll up.
// 3. Reading aids on long pages: a thin gold reading-progress line along the top edge and a
//    back-to-top button at bottom left (the bottom right belongs to the sign-in and WhatsApp buttons).
//    Only on pages at least 3 screens tall. The line is a pure CSS scroll timeline, skipped where the
// browser has none; the button shows after 1.5 screens of scrolling, sits above the phone shortcut
// bar, moves keyboard focus back to the top, and hides while a mock exam is sat and in print.
(function () {
  if (document.querySelector('.elite-top')) return;
  const CSS = `.elite-progress{position:fixed;top:0;left:0;right:0;height:3px;z-index:70;pointer-events:none;background:linear-gradient(90deg,#e2b84f,#f4d77f);transform-origin:0 50%;transform:scaleX(0);animation:elite-progress linear both;animation-timeline:scroll(root block)}
@keyframes elite-progress{to{transform:scaleX(1)}}
.elite-top{position:fixed;left:18px;bottom:calc(18px + var(--top-lift,0px));z-index:65;width:44px;height:44px;padding:0;border-radius:50%;border:1.5px solid rgba(226,184,79,.8);background:#0f2140;color:#e2b84f;display:grid;place-items:center;box-shadow:0 8px 22px rgba(15,33,64,.28);cursor:pointer;opacity:0;translate:0 12px;visibility:hidden;transition:opacity .2s ease,translate .28s cubic-bezier(.16,1,.3,1),visibility 0s linear .28s}
.elite-top.is-on{opacity:1;translate:0 0;visibility:visible;transition-delay:0s}
.elite-top:hover{background:#16305c;color:#f4d77f}
.elite-top:active{scale:.94}
.elite-top svg{width:20px;height:20px}
.elite-top:focus-visible{outline:3px solid #e2c36d;outline-offset:3px}
body.exam-sitting .elite-top,body.exam-sitting .elite-progress{display:none}
@media (max-width:640px){.elite-top{left:14px}}
@media (prefers-reduced-motion:reduce){.elite-top{transition:none}}
@media print{.elite-top,.elite-progress{display:none!important}}
.em-pending{animation:none!important;opacity:0;translate:0 14px}
.em-in{transition:opacity .5s ease,translate .6s cubic-bezier(.16,1,.3,1)!important}
@media print{.em-pending{opacity:1!important;translate:none!important}}`;
  const REVEAL = '.e27-courses>.e27-course,.e27-home>.e27-wrap>.e27-block+.e27-block,.hub-footer .footer-grid>div,'
    + '.page>.trust-panel,.page>.faq-panel,.page>.final-cta,.pricing-card,.resource-card,.tp-stats>div';
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timelines = Boolean(window.CSS && window.CSS.supports && window.CSS.supports('animation-timeline: scroll()'));

  function reveal() {
    if (reduce() || !('IntersectionObserver' in window)) return;
    const fold = window.innerHeight;
    const wide = window.innerWidth;
    // Below the first screen, and not parked sideways in a swipe strip (phone pricing cards).
    const items = [...document.querySelectorAll(REVEAL)].filter((el) => {
      const box = el.getBoundingClientRect();
      return box.top > fold && box.left < wide && box.right > 0;
    });
    if (!items.length) return;
    const show = (el, delay) => {
      el.style.transitionDelay = `${delay}ms`;
      el.classList.add('em-in');
      el.classList.remove('em-pending');
      setTimeout(() => { el.classList.remove('em-in'); el.style.transitionDelay = ''; }, delay + 700);
    };
    const io = new IntersectionObserver((entries) => {
      const shown = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
      shown.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
      shown.forEach((el, i) => { io.unobserve(el); show(el, Math.min(i, 3) * 70); });
    }, {rootMargin: '0px 0px -8% 0px'});
    items.forEach((el) => { el.classList.add('em-pending'); io.observe(el); });
    window.addEventListener('beforeprint', () => items.forEach((el) => { io.unobserve(el); el.classList.remove('em-pending'); }), {once: true});
  }

  // Phones: hide the sticky site header while reading down, bring it back on the first scroll up or near
  // the top. CSS (elite-ux.css) keeps it shown while the menu is open, while it has focus and during a mock.
  function headerAway() {
    if (!document.querySelector('.site-header')) return;
    const phone = window.matchMedia('(max-width: 760px)');
    const root = document.documentElement;
    let last = window.scrollY;
    let tick = 0;
    window.addEventListener('scroll', () => {
      if (tick) return;
      tick = requestAnimationFrame(() => {
        tick = 0;
        const y = window.scrollY;
        const delta = y - last;
        if (!phone.matches || y < 140) root.classList.remove('em-head-away');
        else if (delta > 6) root.classList.add('em-head-away');
        else if (delta < -6) root.classList.remove('em-head-away');
        if (Math.abs(delta) > 6 || y < 140) last = y;
      });
    }, {passive: true});
  }

  function add() {
    if (document.querySelector('.elite-top')) return;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const top = document.createElement('button');
    top.type = 'button';
    top.className = 'elite-top';
    top.setAttribute('aria-label', 'Back to top');
    top.title = 'Back to top';
    top.tabIndex = -1;
    top.innerHTML = ARROW;
    document.body.appendChild(top);

    let bar = null;
    let long = false;
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      long = doc.scrollHeight >= window.innerHeight * 3;
      if (long && timelines && !bar) {
        bar = document.createElement('div');
        bar.className = 'elite-progress';
        bar.setAttribute('aria-hidden', 'true');
        document.body.appendChild(bar);
      } else if (!long && bar) { bar.remove(); bar = null; }
      const on = long && window.scrollY > window.innerHeight * 1.5;
      if (on !== top.classList.contains('is-on')) {
        top.classList.toggle('is-on', on);
        top.tabIndex = on ? 0 : -1;
        top.setAttribute('aria-hidden', on ? 'false' : 'true');
      }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    const lift = () => {
      const nav = document.querySelector('.mobile-bottom-nav');
      const shown = nav && getComputedStyle(nav).display !== 'none' && getComputedStyle(nav).position === 'fixed';
      top.style.setProperty('--top-lift', `${shown ? nav.getBoundingClientRect().height : 0}px`);
      schedule();
    };

    top.addEventListener('click', () => {
      window.scrollTo({top: 0, behavior: reduce() ? 'auto' : 'smooth'});
      const first = document.querySelector('.ux-skip-link, .resource-skip, .site-brand, .resource-brand');
      if (first) first.focus({preventScroll: true});
    });
    reveal();
    headerAway();
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', lift);
    window.addEventListener('load', lift);
    if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
    lift();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add, {once: true});
  else add();
})();

// Maths Sky moments (Dec 2026): when a Solved tick lights a topic's first star or makes it a bright star
// (75% solved), a short gold note with a link to that course's sky (course.html#sky). Fed by the
// "elite-solved" event from cloud-progress.js; the small topic index (data/topic-index/<course>.js) is
// loaded on the first tick only. Quiet for every other tick, under a mock, and in print.
(function () {
  const COURSE_BY_KEY = { eliteWMA11SolvedV1: 'wma11', eliteWMA12SolvedV1: 'wma12', eliteWMA13SolvedV1: 'wma13', eliteWME01SolvedV1: 'wme01' };
  const BANKS = { wma11: 'WMA11_QUESTIONS', wma12: 'WMA12_QUESTIONS', wma13: 'WMA13_QUESTIONS', wme01: 'WME01_QUESTIONS' };
  const CSS = `.sky-moment{position:fixed;left:50%;top:var(--moment-top,12px);z-index:70;display:flex;align-items:center;gap:12px;width:max-content;max-width:min(520px,calc(100vw - 28px));padding:12px 14px 12px 16px;border-radius:14px;background:#0f2140;border:1px solid rgba(226,184,79,.75);box-shadow:0 16px 40px rgba(8,18,38,.4);color:#fff;font-family:inherit;translate:-50% -16px;opacity:0;transition:opacity .25s ease,translate .35s cubic-bezier(.16,1,.3,1)}
.sky-moment.is-on{opacity:1;translate:-50% 0}
@media (max-width:520px){.sky-moment{left:12px;right:12px;width:auto;max-width:none;translate:0 -16px}.sky-moment.is-on{translate:0 0}.sky-moment span{flex:1;min-width:0}}
.sky-moment .sm-star{flex:none;width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle,#fff1bf 0,#e2b84f 45%,rgba(226,184,79,0) 72%)}
.sky-moment .sm-star svg{width:20px;height:20px}
.sky-moment span{display:grid;gap:1px;font-size:14px;line-height:1.35}
.sky-moment small{color:#e2b84f;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.sky-moment a{flex:none;padding:8px 12px;border-radius:9px;background:#e2b84f;color:#0f2140;font-weight:800;font-size:13.5px;text-decoration:none;white-space:nowrap}
.sky-moment a:hover{background:#ecc767;color:#0f2140}
.sky-moment a:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media (prefers-reduced-motion:no-preference){.sky-moment.is-on .sm-star{animation:sm-pop .7s cubic-bezier(.16,1,.3,1) both}}
@keyframes sm-pop{0%{scale:.2;rotate:-40deg}60%{scale:1.15}100%{scale:1;rotate:0deg}}
@media (prefers-reduced-motion:reduce){.sky-moment{transition:none}}
body.exam-sitting .sky-moment{display:none}
@media print{.sky-moment{display:none!important}}`;
  const STAR = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0 -11 Q0 0 11 0 Q0 0 0 11 Q0 0 -11 0 Q0 0 0 -11Z" fill="#fff8de"/></svg>';
  const loading = {};
  let styled = false;
  let timer = 0;

  function loadIndex(id) {
    if (window.ELITE_TOPIC_INDEX?.[id]) return Promise.resolve(window.ELITE_TOPIC_INDEX[id]);
    if (loading[id]) return loading[id];
    loading[id] = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = `/data/topic-index/${id}.js?v=20261129L`;
      script.async = true;
      script.onload = () => resolve(window.ELITE_TOPIC_INDEX?.[id] || null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
    return loading[id];
  }

  function coursesFor(key) {
    if (COURSE_BY_KEY[key]) return [COURSE_BY_KEY[key]];
    let last = '';
    try { last = localStorage.getItem('eliteLastCourse') || ''; } catch (err) { /* private mode */ }
    const mode = String(window.ELITE_PATHWAY?.mode || '').toLowerCase();
    if (mode === 'modular' || last === 'unit1' || last === 'unit2') return last === 'unit2' ? ['unit2', 'unit1'] : ['unit1', 'unit2'];
    return ['linear'];
  }

  function topicName(id, qid, entry) {
    const bank = window[BANKS[id]] || window.QUESTION_DATA || [];
    const question = Array.isArray(bank) ? bank.find((q) => q.id === qid) : null;
    const name = question && (question.primaryTopicName || question.topicName || question.topic);
    if (name) return String(name);
    try { return new URL(entry.practice, location.href).searchParams.get('topic').replace(/^\d+_/, '').replace(/_/g, ' '); } catch (err) { return 'a new topic'; }
  }

  function show(level, name, id, count, total) {
    if (document.body.classList.contains('exam-sitting')) return;
    if (!styled) { const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style); styled = true; }
    document.querySelector('.sky-moment')?.remove();
    const note = document.createElement('div');
    note.className = 'sky-moment';
    note.setAttribute('role', 'status');
    const head = level === 2 ? 'A bright star!' : 'New light in your sky';
    const text = level === 2 ? `${name} is now a bright star (${count} of ${total} solved)` : `${name} is glowing: ${count} of ${total} solved`;
    note.innerHTML = `<i class="sm-star">${STAR}</i><span><small></small><b></b></span><a href="/course.html?course=${id}#sky">See my sky</a>`;
    note.querySelector('small').textContent = head;
    note.querySelector('b').textContent = text;
    // At the top, under the header when it is on screen: the bottom already holds the bank's own
    // "Marked solved / Undo" toast, the sign-in and WhatsApp buttons and the phone shortcut bar.
    const header = document.querySelector('.site-header');
    const edge = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    note.style.setProperty('--moment-top', `${Math.round(edge + 12)}px`);
    document.body.appendChild(note);
    void note.offsetHeight;
    note.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(() => { note.classList.remove('is-on'); setTimeout(() => note.remove(), 400); }, 6500);
  }

  async function onSolved(detail) {
    if (!detail || !Array.isArray(detail.added) || !detail.added.length) return;
    let solved;
    try { solved = new Set(JSON.parse(detail.value || '[]')); } catch (err) { return; }
    for (const id of coursesFor(detail.key)) {
      const index = await loadIndex(id);
      if (!index) continue;
      for (const qid of detail.added) {
        const bare = index.prefix && qid.startsWith(index.prefix) ? qid.slice(index.prefix.length) : qid;
        const entry = Object.values(index.topics).find((t) => t.ids.includes(bare));
        if (!entry) continue;
        const total = entry.ids.length;
        const count = entry.ids.filter((x) => solved.has(index.prefix + x) || solved.has(x)).length;
        const addedHere = detail.added.filter((a) => entry.ids.includes(index.prefix && a.startsWith(index.prefix) ? a.slice(index.prefix.length) : a)).length;
        const level = (n) => (n / total >= 0.75 ? 2 : n > 0 ? 1 : 0);
        if (level(count) > level(count - addedHere)) show(level(count), topicName(id, qid, entry), id, count, total);
        return;
      }
    }
  }

  window.addEventListener('elite-solved', (event) => { onSolved(event.detail).catch(() => {}); });
})();
