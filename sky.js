// My Maths Sky (Dec 2026; design and audit in ../_motion_polish_20261217/FEATURE_MATHS_SKY.md).
// Every topic of the open course is a star, every chapter a constellation. A star is dim until questions
// in that topic are marked Solved, then glows brighter, and at 75% (the Progress page's "strong") it
// becomes a bright gold star. Numbers come from progress.js (window.EliteSky), the same as the Topic
// progress tab on progress.html; on course.html, course.js passes the Topics-list numbers and a slot in
// the hero (window.EliteSky.slot) and loads this file only once that data is in. Self-contained: it
// injects its own CSS.
// - Progress page: preview card on the Practice tab. Course page: a strip of stars at the bottom of the
//   navy hero. Both open the full-screen sky (#sky in the address opens it directly).
// - Stars lit since the last visit ignite once (memory: eliteSkySeenV1). Nothing loops forever, and
//   everything is static under prefers-reduced-motion.
// - "Save image": a branded 1080x1350 PNG, shared through the phone's share sheet where possible.
// - A fixed layer (z-index 75), not a top-layer <dialog>: the locked sign-in card must stay above it.
(function () {
  "use strict";
  const SEEN_KEY = "eliteSkySeenV1";
  const NS = "http://www.w3.org/2000/svg";
  const GOLD = "#e2b84f";
  const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const CSS = `
.sky-card{position:relative;margin:0 0 18px;border-radius:20px;overflow:hidden;background:radial-gradient(120% 140% at 85% -10%,#1d3a6b 0,#0f2140 45%,#081428 100%);color:#fff;box-shadow:0 18px 40px rgba(8,20,40,.22)}
.sky-card-hit{all:unset;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);align-items:center;gap:18px;width:100%;padding:20px 24px;cursor:pointer}
.sky-card-hit:focus-visible{outline:3px solid ${GOLD};outline-offset:-6px;border-radius:20px}
.sky-card-art{height:170px;border-radius:14px;overflow:hidden;background:rgba(255,255,255,.03)}
.sky-card-art svg{display:block;width:100%;height:100%}
.sky-kicker{display:block;font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${GOLD}}
.sky-card-text strong{display:block;margin:6px 0 4px;font-size:clamp(22px,2.6vw,30px);line-height:1.15;color:#fff}
.sky-card-text .sky-card-sub{display:block;color:#c9d4e6;font-size:14.5px;line-height:1.5}
.sky-card-new{display:inline-flex;align-items:center;gap:6px;margin-top:10px;padding:5px 11px;border-radius:999px;background:rgba(226,184,79,.16);border:1px solid rgba(226,184,79,.5);color:#f4d77f;font-size:13px;font-weight:700}
.sky-card-go{display:inline-flex;align-items:center;gap:8px;margin-top:14px;padding:10px 16px;border-radius:10px;background:${GOLD};color:#0f2140;font-weight:800;font-size:15px}
.sky-card-hit:hover .sky-card-go{background:#ecc767}
.sky-card-hit:active{scale:.995}
@media (max-width:640px){.sky-card-hit{grid-template-columns:1fr;padding:16px}.sky-card-art{height:130px;order:-1}}

.sky-strip{all:unset;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:18px;width:100%;margin-top:16px;padding:10px 18px 10px 10px;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:linear-gradient(90deg,rgba(5,13,28,.55),rgba(5,13,28,.25));cursor:pointer;color:#fff}
.sky-strip:hover{border-color:rgba(226,184,79,.55)}
.sky-strip:focus-visible{outline:3px solid ${GOLD};outline-offset:3px}
.sky-strip:active{scale:.995}
.sky-strip-art{height:92px;min-width:0}
.sky-strip-art svg{display:block;width:100%;height:100%}
.sky-strip-text{display:grid;gap:2px;justify-items:start;text-align:left}
.sky-strip-text strong{font-size:18px;line-height:1.2;color:#fff}
.sky-strip-text .sky-strip-sub{font-size:13px;color:#c9d4e6}
.sky-strip-go{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:7px 13px;border-radius:9px;background:${GOLD};color:#0f2140;font-weight:800;font-size:14px}
.sky-strip:hover .sky-strip-go{background:#ecc767}
.sky-strip .sky-card-new{margin-top:4px}
@media (max-width:640px){.sky-strip{grid-template-columns:1fr;gap:6px;padding:10px 14px 14px}.sky-strip-art{height:74px}}
@media (prefers-reduced-motion:no-preference){.sky-strip-art .sky-in{animation:sky-pop .6s cubic-bezier(.16,1,.3,1) var(--d,0ms) both}}

html.sky-open{overflow:hidden}
.sky-overlay{position:fixed;inset:0;z-index:75;display:flex;flex-direction:column;background:radial-gradient(140% 90% at 80% -10%,#1b3766 0,#0c1c38 40%,#050d1c 100%);color:#fff;font-family:inherit}
.sky-overlay[hidden]{display:none}
.sky-top{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:18px clamp(16px,3vw,32px) 10px}
.sky-top h2{margin:4px 0 2px;font-size:clamp(22px,3vw,32px);line-height:1.15;color:#fff}
.sky-stats{margin:0;color:#c9d4e6;font-size:14.5px}
.sky-actions{display:flex;gap:8px;flex:none}
.sky-btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(226,184,79,.6);background:rgba(226,184,79,.12);color:#f4d77f;font:inherit;font-weight:700;font-size:14.5px;cursor:pointer}
.sky-btn:hover{background:rgba(226,184,79,.22)}
.sky-x{width:44px;height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;font-size:24px;line-height:1;cursor:pointer}
.sky-x:hover{background:rgba(255,255,255,.1)}
.sky-btn:focus-visible,.sky-x:focus-visible,.sky-hit:focus-visible,.sky-info a:focus-visible,.sky-info button:focus-visible{outline:3px solid ${GOLD};outline-offset:3px}
.sky-body{flex:1;overflow-x:hidden;overflow-y:auto;padding:4px clamp(12px,3vw,32px) 12px;overscroll-behavior:contain}
.sky-canvas{position:relative;margin:0 auto}
.sky-canvas svg{display:block;overflow:visible}
.sky-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 22px;padding:10px 16px 16px;color:#aebbd0;font-size:13px;border-top:1px solid rgba(255,255,255,.07)}
.sky-legend span{display:inline-flex;align-items:center;gap:8px}
.sky-legend i{display:inline-block;width:10px;height:10px;border-radius:50%}
.sky-hit{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer}
.sky-hit::after{content:attr(data-name);position:absolute;left:50%;top:100%;translate:-50% 2px;white-space:nowrap;padding:3px 8px;border-radius:6px;background:rgba(5,13,28,.92);border:1px solid rgba(226,184,79,.35);color:#fff;font-size:12px;font-weight:600;pointer-events:none;z-index:2;display:none}
.sky-hit:hover::after,.sky-hit:focus-visible::after{display:block}
@media (hover:none){.sky-hit:hover::after{display:none}}
.sky-info{position:absolute;z-index:3;width:min(300px,calc(100vw - 32px));padding:16px 16px 14px;border-radius:14px;background:#0f2140;border:1px solid rgba(226,184,79,.55);box-shadow:0 20px 50px rgba(0,0,0,.45);color:#fff}
.sky-info[hidden]{display:none}
.sky-info small{display:block;color:${GOLD};font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.sky-info h3{margin:4px 30px 8px 0;font-size:18px;line-height:1.25;color:#fff}
.sky-info p{margin:0 0 10px;color:#c9d4e6;font-size:14px;line-height:1.45}
.sky-info .sky-bar{height:8px;margin:0 0 10px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden}
.sky-info .sky-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#c99a2e,#f4d77f)}
.sky-info a{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:10px;background:${GOLD};color:#0f2140;font-weight:800;text-decoration:none}
.sky-info a:hover{background:#ecc767;color:#0f2140}
.sky-info .sky-info-x{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;border-radius:8px;background:transparent;color:#aebbd0;font-size:20px;cursor:pointer}
@media (max-width:600px){.sky-info{position:fixed;left:12px!important;right:12px;top:auto!important;bottom:12px;width:auto}.sky-top>div:first-child{min-width:0}.sky-stats{font-size:13.5px}.sky-btn{padding:0 12px}.sky-btn span{display:none}}
.sky-toast{position:absolute;left:50%;bottom:64px;translate:-50% 0;max-width:calc(100vw - 32px);text-align:center;z-index:4;padding:10px 18px;border-radius:999px;background:rgba(15,33,64,.95);border:1px solid rgba(226,184,79,.7);color:#f4d77f;font-weight:700;font-size:14.5px;box-shadow:0 12px 30px rgba(0,0,0,.4);pointer-events:none;opacity:0;transition:opacity .3s ease}
.sky-toast.is-on{opacity:1}

.sky-label{fill:${GOLD};font-size:11.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}
.sky-count{fill:#8ea0ba;font-size:11.5px;font-weight:600}
.sky-name{fill:#8ea0ba;font-size:11.5px;font-weight:600}
.sky-name.is-lit{fill:#f4d77f}
.sky-line{stroke:rgba(150,170,205,.22);stroke-width:1.2}
.sky-line.is-lit{stroke:rgba(226,184,79,.6);stroke-width:1.6}
.sky-in{transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:no-preference){
.sky-overlay.is-intro .sky-in{animation:sky-pop .55s cubic-bezier(.16,1,.3,1) var(--d,0ms) both}
.sky-overlay.is-intro .sky-line{stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:sky-draw .7s ease-out calc(var(--d,0ms) + 200ms) forwards}
.sky-overlay .is-star .sky-halo{animation:sky-twinkle 2.6s ease-in-out calc(var(--d,0ms) + 700ms) 3}
.sky-overlay .is-new .sky-burst{animation:sky-burst 1.1s ease-out calc(var(--d,0ms) + 900ms) both}
.sky-overlay{animation:sky-fade .3s ease-out both}
.sky-card-hit:hover .sky-card-art svg{scale:1.03;transition:scale .6s cubic-bezier(.16,1,.3,1)}
}
.sky-burst{opacity:0}
@keyframes sky-pop{from{opacity:0;transform:scale(.2)}}
@keyframes sky-draw{to{stroke-dashoffset:0}}
@keyframes sky-twinkle{50%{opacity:.45}}
@keyframes sky-burst{0%{opacity:.95;transform:scale(.3)}100%{opacity:0;transform:scale(2.6)}}
@keyframes sky-fade{from{opacity:0}}
@media print{.sky-card,.sky-overlay{display:none!important}}`;

  // ---------- data ----------
  function seededRandom(seedText) {
    let h = 2166136261;
    for (let i = 0; i < seedText.length; i += 1) { h ^= seedText.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const keyOf = (row) => `${row.unit}|||${row.topicSlug || row.topic}`;
  const levelOf = (row) => { const pct = row.total ? row.solved / row.total : 0; return pct >= 0.75 ? 2 : row.solved > 0 ? 1 : 0; };
  const STATE = ["dim", "glow", "star"];

  function readRows() {
    const api = window.EliteSky;
    if (!api) return [];
    return api.topicRows().filter((row) => row.total > 0);
  }

  function readSeen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}") || {}; } catch (err) { return {}; } }
  function writeSeen(map) { try { localStorage.setItem(SEEN_KEY, JSON.stringify(map)); } catch (err) { /* private mode */ } }

  // Topics that moved up since the last time the sky was opened (none on the very first visit).
  function newSinceLastVisit(rows) {
    const seen = readSeen()[window.EliteSky.courseKey];
    if (!seen) return new Set();
    return new Set(rows.filter((row) => levelOf(row) > Number(seen[keyOf(row)] || 0)).map(keyOf));
  }
  function rememberNow(rows) {
    const all = readSeen();
    all[window.EliteSky.courseKey] = Object.fromEntries(rows.map((row) => [keyOf(row), levelOf(row)]));
    writeSeen(all);
  }

  function summary(rows) {
    const lit = rows.filter((row) => row.solved > 0).length;
    const stars = rows.filter((row) => levelOf(row) === 2).length;
    const solved = rows.reduce((sum, row) => sum + row.solved, 0);
    const total = rows.reduce((sum, row) => sum + row.total, 0);
    return { lit, stars, topics: rows.length, solved, total };
  }

  // ---------- layout: constellations in a grid, stars snaking through each one ----------
  function layout(rows, width, compact = false, strip = false) {
    const groups = [];
    const byUnit = new Map();
    rows.forEach((row) => {
      if (!byUnit.has(row.unit)) { byUnit.set(row.unit, { label: row.unit, rows: [] }); groups.push(byUnit.get(row.unit)); }
      byUnit.get(row.unit).rows.push(row);
    });
    const maxTotal = Math.max(1, ...rows.map((row) => row.total));
    // One constellation only (the IAL courses): a roomier, centred shape with every star named.
    const solo = groups.length === 1 && !compact && rows.length <= 18;
    const cols = strip ? groups.length : groups.length === 1 ? 1 : width >= 980 ? 3 : width >= 620 ? 2 : 1;
    const gap = compact ? 10 : 22;
    const cellW = solo ? Math.min(width, 860) : (width - gap * (cols - 1)) / cols;
    const shift = solo ? (width - cellW) / 2 : 0;
    const head = strip ? 4 : compact ? 8 : 40;
    const rowH = strip ? 40 : compact ? 46 : solo ? 124 : 74;
    const step = compact ? 44 : solo ? 120 : 66;
    let y = 0;
    const cells = [];
    for (let start = 0; start < groups.length; start += cols) {
      const line = groups.slice(start, start + cols);
      let lineH = 0;
      line.forEach((group, index) => {
        const n = group.rows.length;
        const fit = Math.max(3, Math.floor((cellW - 30) / step));
        const perRow = strip ? Math.max(2, Math.ceil(n / (n > 10 ? 2 : 1)))
          : solo ? Math.max(3, Math.min(fit, Math.round(Math.sqrt(n * 1.7)))) : Math.max(3, Math.min(n, fit));
        const bands = Math.ceil(n / perRow);
        const h = head + bands * rowH + (compact ? 4 : 16);
        const x0 = shift + index * (cellW + gap);
        const usable = cellW - 30;
        const stars = group.rows.map((row, i) => {
          const band = Math.floor(i / perRow);
          let col = i % perRow;
          if (band % 2 === 1) col = perRow - 1 - col; // snake: the next row starts under the last star
          const rnd = seededRandom(keyOf(row));
          const spread = usable / perRow;
          const x = x0 + 15 + spread * (col + 0.5) + (rnd() - 0.5) * spread * 0.45;
          const wave = Math.sin((col / Math.max(1, perRow - 1)) * Math.PI * 1.4 + band) * (rowH * 0.16);
          const yy = y + head + band * rowH + rowH * 0.5 + wave + (rnd() - 0.5) * rowH * 0.3;
          const r = ((compact ? 3.4 : 3.4) + (compact ? 4.2 : 5.6) * Math.sqrt(row.total / maxTotal)) * (solo ? 1.3 : 1);
          return { row, x, y: yy, r, level: levelOf(row), pct: row.total ? row.solved / row.total : 0, named: solo };
        });
        cells.push({ label: group.label, x: x0, y, w: cellW, stars, lit: group.rows.filter((row) => row.solved > 0).length, n });
        lineH = Math.max(lineH, h);
      });
      y += lineH + gap;
    }
    return { width, height: Math.max(80, y - gap), cells };
  }

  // ---------- SVG ----------
  function el(name, attrs = {}, parent) {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (parent) parent.appendChild(node);
    return node;
  }
  function sparklePath(R) {
    return `M0 ${-R} Q0 0 ${R} 0 Q0 0 0 ${R} Q0 0 ${-R} 0 Q0 0 0 ${-R}Z`;
  }

  function drawSky(svg, plan, { fresh = new Set(), compact = false, idPrefix = "sky" } = {}) {
    const defs = el("defs", {}, svg);
    const glow = el("radialGradient", { id: `${idPrefix}Glow` }, defs);
    el("stop", { offset: "0", "stop-color": "#fff1bf", "stop-opacity": ".95" }, glow);
    el("stop", { offset: ".3", "stop-color": GOLD, "stop-opacity": ".45" }, glow);
    el("stop", { offset: "1", "stop-color": GOLD, "stop-opacity": "0" }, glow);
    // faint background stars
    const rnd = seededRandom(`bg${plan.width}x${Math.round(plan.height)}`);
    const dust = el("g", { opacity: ".9" }, svg);
    const count = Math.min(compact ? 60 : 170, Math.round((plan.width * plan.height) / (compact ? 2500 : 7000)));
    for (let i = 0; i < count; i += 1) {
      el("circle", { cx: (rnd() * plan.width).toFixed(1), cy: (rnd() * plan.height).toFixed(1), r: (0.4 + rnd() * 0.9).toFixed(2), fill: "#fff", "fill-opacity": (0.12 + rnd() * 0.35).toFixed(2) }, dust);
    }
    let order = 0;
    plan.cells.forEach((cell) => {
      const g = el("g", { class: "sky-group" }, svg);
      if (!compact) {
        const label = el("text", { x: cell.x + 15, y: cell.y + 18, class: "sky-label" }, g);
        const room = Math.max(8, Math.floor((cell.w - 78) / 8.4));
        label.textContent = cell.label.length > room ? `${cell.label.slice(0, room - 1).trim()}…` : cell.label;
        const countText = el("text", { x: cell.x + cell.w - 15, y: cell.y + 18, class: "sky-count", "text-anchor": "end" }, g);
        countText.textContent = `${cell.lit}/${cell.n}`;
      }
      for (let i = 1; i < cell.stars.length; i += 1) {
        const a = cell.stars[i - 1];
        const b = cell.stars[i];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const line = el("line", { x1: a.x.toFixed(1), y1: a.y.toFixed(1), x2: b.x.toFixed(1), y2: b.y.toFixed(1), class: `sky-line${a.level && b.level ? " is-lit" : ""}` }, g);
        line.style.setProperty("--len", len.toFixed(1));
        line.style.setProperty("--d", `${order * 22}ms`);
      }
      cell.stars.forEach((star) => {
        const isNew = fresh.has(keyOf(star.row));
        const wrap = el("g", { class: `sky-star is-${STATE[star.level]}${isNew ? " is-new" : ""}`, transform: `translate(${star.x.toFixed(1)} ${star.y.toFixed(1)})` }, g);
        wrap.style.setProperty("--d", `${order * 22}ms`);
        const inner = el("g", { class: "sky-in" }, wrap);
        if (star.level === 0) {
          el("circle", { r: (star.r * 1.15).toFixed(2), fill: "none", stroke: "#6f80a3", "stroke-opacity": ".35" }, inner);
          el("circle", { r: (star.r * 0.5).toFixed(2), fill: "#7d8db0", "fill-opacity": ".75" }, inner);
        } else if (star.level === 1) {
          el("circle", { class: "sky-halo", r: (star.r * 3).toFixed(2), fill: `url(#${idPrefix}Glow)`, opacity: (0.35 + 0.55 * star.pct).toFixed(2) }, inner);
          el("circle", { r: (star.r * 0.75).toFixed(2), fill: "#f4d77f", "fill-opacity": (0.6 + 0.4 * star.pct).toFixed(2) }, inner);
        } else {
          el("circle", { class: "sky-halo", r: (star.r * 4.2).toFixed(2), fill: `url(#${idPrefix}Glow)` }, inner);
          el("path", { d: sparklePath(star.r * 2.3), fill: "#fff3c4" }, inner);
          el("circle", { r: (star.r * 0.55).toFixed(2), fill: "#fff" }, inner);
        }
        if (star.named) {
          const name = el("text", { y: (star.r * 2.6 + 14).toFixed(1), class: `sky-name${star.level ? " is-lit" : ""}`, "text-anchor": "middle" }, wrap);
          name.textContent = shortName(star.row.topic);
        }
        if (isNew) el("circle", { class: "sky-burst sky-in", r: (star.r * 2).toFixed(2), fill: "none", stroke: "#fff1bf", "stroke-width": "2" }, wrap);
        order += 1;
      });
    });
  }

  function shortName(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    return clean.length > 22 ? `${clean.slice(0, 21).trim()}…` : clean;
  }

  function svgFor(plan, options) {
    const svg = el("svg", { viewBox: `0 0 ${plan.width} ${Math.ceil(plan.height)}`, "aria-hidden": "true", focusable: "false" });
    drawSky(svg, plan, options);
    return svg;
  }

  // ---------- preview card on the Practice tab ----------
  let card = null;
  function renderCard() {
    const rows = readRows();
    if (!rows.length) { if (card) card.hidden = true; return; }
    const anchor = document.querySelector('.qp-overview[data-tab="dashboard"]');
    if (!anchor) return;
    if (!card) {
      card = document.createElement("section");
      card.className = "sky-card";
      card.dataset.tab = "dashboard";
      card.setAttribute("aria-label", "My Maths Sky");
      anchor.parentNode.insertBefore(card, anchor);
      if (document.body.dataset.activeTab && document.body.dataset.activeTab !== "dashboard") card.hidden = true;
    }
    const s = summary(rows);
    const fresh = newSinceLastVisit(rows);
    const plan = layout(rows, 900, true);
    card.innerHTML = `<button type="button" class="sky-card-hit">
      <span class="sky-card-art"></span>
      <span class="sky-card-text">
        <span class="sky-kicker">My Maths Sky · ${escapeHtml(window.EliteSky.label)}</span>
        <strong>${s.lit} of ${s.topics} stars lit</strong>
        <span class="sky-card-sub">${s.stars ? `${s.stars} bright star${s.stars === 1 ? "" : "s"} so far. ` : ""}Every question you mark Solved adds light; solve 75% of a topic and it becomes a bright star.</span>
        ${fresh.size ? `<span class="sky-card-new">&#10024; ${fresh.size} new since your last look</span>` : ""}
        <span class="sky-card-go">Open my sky <span aria-hidden="true">&rarr;</span></span>
      </span>
    </button>`;
    const svg = svgFor(plan, { compact: true, idPrefix: "skyMini" });
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    card.querySelector(".sky-card-art").appendChild(svg);
    card.querySelector(".sky-card-hit").addEventListener("click", (event) => openSky(event.currentTarget));
  }

  // ---------- hero strip on the course page ----------
  function renderStrip(slot) {
    const rows = readRows();
    if (!rows.length) { slot.innerHTML = ""; return; }
    const s = summary(rows);
    const fresh = newSinceLastVisit(rows);
    const groups = new Set(rows.map((row) => row.unit)).size;
    const plan = layout(rows, Math.max(700, groups * 170), true, true);
    slot.innerHTML = `<button type="button" class="sky-strip" aria-label="My Maths Sky: ${s.lit} of ${s.topics} stars lit. Open my sky">
      <span class="sky-strip-art"></span>
      <span class="sky-strip-text">
        <span class="sky-kicker">My Maths Sky</span>
        <strong>${s.lit} of ${s.topics} stars lit</strong>
        <span class="sky-strip-sub">${s.lit ? `${s.stars} bright &middot; every Solved question adds light` : "Every question you mark Solved lights a star"}</span>
        ${fresh.size ? `<span class="sky-card-new">&#10024; ${fresh.size} new since your last look</span>` : ""}
        <span class="sky-strip-go">Open my sky <span aria-hidden="true">&rarr;</span></span>
      </span>
    </button>`;
    const svg = svgFor(plan, { compact: true, idPrefix: "skyStrip" });
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    slot.querySelector(".sky-strip-art").appendChild(svg);
    slot.querySelector(".sky-strip").addEventListener("click", (event) => openSky(event.currentTarget));
  }

  function renderEntry() {
    const slot = window.EliteSky?.slot;
    if (slot && document.contains(slot)) renderStrip(slot);
    else renderCard();
  }

  // ---------- full-screen sky ----------
  let overlay = null;
  let opener = null;
  let lastRows = [];
  let resizeTimer = 0;

  function buildOverlay() {
    overlay = document.createElement("div");
    overlay.className = "sky-overlay";
    overlay.hidden = true;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "skyTitle");
    overlay.innerHTML = `<div class="sky-top">
        <div><span class="sky-kicker">My Maths Sky</span><h2 id="skyTitle"></h2><p class="sky-stats"></p></div>
        <div class="sky-actions">
          <button type="button" class="sky-btn" data-sky-save><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Save image</span></button>
          <button type="button" class="sky-x" data-sky-close aria-label="Close my sky">&times;</button>
        </div>
      </div>
      <div class="sky-body"><div class="sky-canvas"></div></div>
      <div class="sky-legend" aria-hidden="true">
        <span><i style="background:#7d8db0;opacity:.75"></i>Not started</span>
        <span><i style="background:#f4d77f;box-shadow:0 0 10px #e2b84f"></i>Glowing: some solved</span>
        <span><i style="background:#fff3c4;box-shadow:0 0 14px 3px #e2b84f"></i>Bright star: 75% solved</span>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector("[data-sky-close]").addEventListener("click", closeSky);
    overlay.querySelector("[data-sky-save]").addEventListener("click", saveImage);
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        const info = overlay.querySelector(".sky-info:not([hidden])");
        if (info) hideInfo(true); else closeSky();
      } else if (event.key === "Tab") {
        const items = [...overlay.querySelectorAll("button, a[href]")].filter((node) => node.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    overlay.querySelector(".sky-body").addEventListener("click", (event) => {
      if (!event.target.closest(".sky-hit, .sky-info")) hideInfo(false);
    });
    window.addEventListener("resize", () => {
      if (overlay.hidden) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => drawOverlay(new Set(), false), 160);
    });
  }

  function drawOverlay(fresh, intro) {
    const rows = readRows();
    lastRows = rows;
    const s = summary(rows);
    const name = window.EliteSky.studentName?.() || "";
    overlay.querySelector("#skyTitle").textContent = name ? `${name}'s sky · ${window.EliteSky.label}` : window.EliteSky.label;
    overlay.querySelector(".sky-stats").textContent = `${s.lit} of ${s.topics} stars lit · ${s.stars} bright · ${s.solved.toLocaleString("en-GB")} of ${s.total.toLocaleString("en-GB")} questions solved`;
    const body = overlay.querySelector(".sky-body");
    const pad = parseFloat(getComputedStyle(body).paddingLeft) + parseFloat(getComputedStyle(body).paddingRight);
    const width = Math.max(280, Math.min(1180, body.clientWidth - pad - 16));
    const plan = layout(rows, width);
    const canvas = overlay.querySelector(".sky-canvas");
    canvas.innerHTML = "";
    canvas.style.width = `${plan.width}px`;
    canvas.style.height = `${Math.ceil(plan.height) + 30}px`;
    const svg = svgFor(plan, { fresh, idPrefix: "skyBig" });
    svg.setAttribute("width", plan.width);
    svg.setAttribute("height", Math.ceil(plan.height));
    canvas.appendChild(svg);
    overlay.classList.toggle("is-intro", intro && !reduce());
    plan.cells.forEach((cell) => cell.stars.forEach((star) => {
      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "sky-hit";
      hit.style.left = `${star.x}px`;
      hit.style.top = `${star.y}px`;
      hit.dataset.name = star.row.topic;
      const state = star.level === 2 ? "bright star" : star.level === 1 ? "glowing" : "not started";
      hit.setAttribute("aria-label", `${star.row.topic}: ${star.row.solved} of ${star.row.total} solved, ${state}`);
      hit.addEventListener("click", () => showInfo(star, hit));
      canvas.appendChild(hit);
    }));
    const info = document.createElement("div");
    info.className = "sky-info";
    info.hidden = true;
    info.setAttribute("role", "group");
    canvas.appendChild(info);
  }

  function showInfo(star, hit) {
    const info = overlay.querySelector(".sky-info");
    const row = star.row;
    const pct = Math.round(star.pct * 100);
    const need = Math.max(0, Math.ceil(row.total * 0.75) - row.solved);
    const message = star.level === 2
      ? (row.solved < row.total ? `A bright star. ${row.total - row.solved} question${row.total - row.solved === 1 ? "" : "s"} left to complete the whole topic.` : "Every question solved. A perfect star.")
      : `Solve ${need} more question${need === 1 ? "" : "s"} to make this a bright star.`;
    info.innerHTML = `<button type="button" class="sky-info-x" aria-label="Close">&times;</button>
      <small>${escapeHtml(row.unit)}</small>
      <h3>${escapeHtml(row.topic)}</h3>
      <div class="sky-bar"><i style="width:${pct}%"></i></div>
      <p><strong>${row.solved} of ${row.total}</strong> solved (${pct}%). ${message}</p>
      <a href="${escapeHtml(window.EliteSky.practiceLink(row))}">${star.level === 0 ? "Start this topic" : "Practise this topic"} &rarr;</a>`;
    const canvas = overlay.querySelector(".sky-canvas");
    const left = Math.min(Math.max(8, star.x - 150), canvas.clientWidth - 308);
    info.style.left = `${Math.max(0, left)}px`;
    info.style.top = `${star.y + 22}px`;
    info.hidden = false;
    info.dataset.opener = "";
    info._opener = hit;
    info.querySelector(".sky-info-x").addEventListener("click", () => hideInfo(true));
    info.querySelector("a").focus({ preventScroll: true });
    if (window.innerWidth > 600) info.scrollIntoView({ block: "nearest", behavior: reduce() ? "auto" : "smooth" });
  }

  function hideInfo(returnFocus) {
    const info = overlay?.querySelector(".sky-info");
    if (!info || info.hidden) return;
    info.hidden = true;
    if (returnFocus && info._opener) info._opener.focus({ preventScroll: true });
  }

  function toast(text) {
    const note = document.createElement("div");
    note.className = "sky-toast";
    note.setAttribute("role", "status");
    note.textContent = text;
    overlay.appendChild(note);
    setTimeout(() => note.classList.add("is-on"), reduce() ? 0 : 1100);
    setTimeout(() => { note.classList.remove("is-on"); setTimeout(() => note.remove(), 400); }, reduce() ? 4000 : 5200);
  }

  function openSky(from) {
    if (!window.EliteSky) return;
    if (!overlay) buildOverlay();
    opener = from || document.activeElement;
    const rows = readRows();
    const fresh = newSinceLastVisit(rows);
    overlay.hidden = false;
    document.documentElement.classList.add("sky-open");
    drawOverlay(fresh, true);
    overlay.querySelector("[data-sky-close]").focus({ preventScroll: true });
    if (fresh.size) {
      const names = rows.filter((row) => fresh.has(keyOf(row))).map((row) => row.topic);
      toast(names.length === 1 ? `✨ New light: ${names[0]}` : `✨ ${names.length} topics lit up since your last look`);
    }
    rememberNow(rows);
    renderEntry();
  }

  function closeSky() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    overlay.classList.remove("is-intro");
    document.documentElement.classList.remove("sky-open");
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    else document.querySelector(".sky-card-hit, .sky-strip")?.focus({ preventScroll: true });
  }

  // ---------- shareable image ----------
  async function saveImage() {
    const button = overlay.querySelector("[data-sky-save]");
    button.disabled = true;
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const blob = await renderImage(lastRows);
      const file = new File([blob], "my-maths-sky.png", { type: "image/png" });
      // Phones: the share sheet (WhatsApp, Instagram). Computers: a plain download.
      if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "My Maths Sky", text: "My maths sky on eliteigcse.com" });
          return;
        } catch (err) { if (err && err.name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "my-maths-sky.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      button.disabled = false;
    }
  }

  function renderImage(rows) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const font = getComputedStyle(document.body).fontFamily || "Sora, sans-serif";
    const bg = ctx.createRadialGradient(W * 0.8, -H * 0.1, 50, W * 0.6, H * 0.4, H * 1.1);
    bg.addColorStop(0, "#1d3a6b");
    bg.addColorStop(0.45, "#0c1c38");
    bg.addColorStop(1, "#050d1c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const rnd = seededRandom("share");
    for (let i = 0; i < 260; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${(0.1 + rnd() * 0.4).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(rnd() * W, rnd() * H, 0.6 + rnd() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const s = summary(rows);
    const name = window.EliteSky.studentName?.() || "";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = GOLD;
    ctx.font = `800 30px ${font}`;
    ctx.fillText("MY MATHS SKY", 70, 110);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 64px ${font}`;
    ctx.fillText(fitText(ctx, name ? `${name}'s sky` : window.EliteSky.label, 940), 70, 186);
    ctx.fillStyle = "#c9d4e6";
    ctx.font = `600 32px ${font}`;
    ctx.fillText(`${s.lit} of ${s.topics} stars lit  ·  ${s.stars} bright  ·  ${s.solved.toLocaleString("en-GB")} questions solved${name ? `  ·  ${window.EliteSky.label}` : ""}`, 70, 240);

    const plan = layout(rows, 940);
    const top = 300;
    const room = 860;
    const scale = Math.min(1, room / plan.height);
    const offsetX = 70 + (940 - 940 * scale) / 2;
    ctx.save();
    ctx.translate(offsetX, top + (room - plan.height * scale) / 2);
    ctx.scale(scale, scale);
    plan.cells.forEach((cell) => {
      ctx.fillStyle = GOLD;
      ctx.font = `800 13px ${font}`;
      ctx.fillText(cell.label.toUpperCase().slice(0, 40), cell.x + 15, cell.y + 18);
      for (let i = 1; i < cell.stars.length; i += 1) {
        const a = cell.stars[i - 1];
        const b = cell.stars[i];
        ctx.strokeStyle = a.level && b.level ? "rgba(226,184,79,.6)" : "rgba(150,170,205,.22)";
        ctx.lineWidth = a.level && b.level ? 1.6 : 1.2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      cell.stars.forEach((star) => {
        if (star.named) {
          ctx.fillStyle = star.level ? "#f4d77f" : "#8ea0ba";
          ctx.font = `600 13px ${font}`;
          ctx.textAlign = "center";
          ctx.fillText(shortName(star.row.topic), star.x, star.y + star.r * 2.6 + 16);
          ctx.textAlign = "left";
        }
        if (star.level === 0) {
          ctx.fillStyle = "rgba(125,141,176,.75)";
          ctx.beginPath(); ctx.arc(star.x, star.y, star.r * 0.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(111,128,163,.35)";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(star.x, star.y, star.r * 1.15, 0, Math.PI * 2); ctx.stroke();
          return;
        }
        const haloR = star.r * (star.level === 2 ? 4.2 : 3);
        const halo = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, haloR);
        const strength = star.level === 2 ? 1 : 0.35 + 0.55 * star.pct;
        halo.addColorStop(0, `rgba(255,241,191,${0.95 * strength})`);
        halo.addColorStop(0.3, `rgba(226,184,79,${0.45 * strength})`);
        halo.addColorStop(1, "rgba(226,184,79,0)");
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(star.x, star.y, haloR, 0, Math.PI * 2); ctx.fill();
        if (star.level === 2) {
          const R = star.r * 2.3;
          ctx.fillStyle = "#fff3c4";
          ctx.beginPath();
          ctx.moveTo(star.x, star.y - R);
          ctx.quadraticCurveTo(star.x, star.y, star.x + R, star.y);
          ctx.quadraticCurveTo(star.x, star.y, star.x, star.y + R);
          ctx.quadraticCurveTo(star.x, star.y, star.x - R, star.y);
          ctx.quadraticCurveTo(star.x, star.y, star.x, star.y - R);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(star.x, star.y, star.r * 0.55, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = `rgba(244,215,127,${0.6 + 0.4 * star.pct})`;
          ctx.beginPath(); ctx.arc(star.x, star.y, star.r * 0.75, 0, Math.PI * 2); ctx.fill();
        }
      });
    });
    ctx.restore();

    ctx.strokeStyle = "rgba(226,184,79,.45)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(70, 1200); ctx.lineTo(W - 70, 1200); ctx.stroke();
    ctx.fillStyle = "#f4d77f";
    ctx.font = `700 30px ${font}`;
    ctx.fillText("Dr Eslam Ahmed · eliteigcse.com", 70, 1252);
    ctx.fillStyle = "#c9d4e6";
    ctx.font = `600 26px ${font}`;
    ctx.fillText("WhatsApp 011 2000 9622 · free notes, past papers and mocks", 70, 1296);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  function fitText(ctx, text, max) {
    let out = text;
    while (ctx.measureText(out).width > max && out.length > 4) out = `${out.slice(0, -2)}…`;
    return out;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  // ---------- start ----------
  let started = false;
  function start() {
    if (!window.EliteSky || started) return;
    started = true;
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    const openNow = window.location.hash === "#sky";
    renderEntry();
    // Another tab marked questions solved: refresh (progress.js reloads its own numbers first).
    window.addEventListener("storage", () => setTimeout(renderEntry, 50));
    window.EliteSkyUI = { refresh: renderEntry, open: () => openSky(document.querySelector(".sky-card-hit, .sky-strip")) };
    if (openNow) setTimeout(() => openSky(document.querySelector(".sky-card-hit, .sky-strip")), 300);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
