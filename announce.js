/* announce.js - one dismissible "what's new" bar at the top of the public pages, with an optional
   launch week look (gold bar + a thin moving gold line at the top of every page).
   Everything switches itself off after `until` - nothing to remove by hand.
   For the next release: change ANNOUNCEMENT (a new id shows again to everyone who closed the old one). */
(function () {
  "use strict";
  const ANNOUNCEMENT = {
    id: "edition-2027-launch-linear-modular",
    until: "2026-12-06T23:59:59+02:00",          // one launch week, then it disappears by itself
    launch: true,                                  // gold launch look for the week
    tag: "2027 edition is out",
    text: "Linear (4MA1) and Modular Unit 1 & Unit 2: a lesson deck for every lesson, and classified books in three versions (practice + past papers, past papers only, expertise), answers in a separate book.",
    next: "Coming next: Pure 1 · Pure 2 · Pure 3 · Mechanics 1",
    link: "classified-books.html?pathway=linear",
    linkText: "See the new books"
  };
  if (typeof document === "undefined") return;
  if (new Date() > new Date(ANNOUNCEMENT.until)) return;
  const key = `elite-announce-${ANNOUNCEMENT.id}`;
  let closed = false;
  try { closed = localStorage.getItem(key) === "closed"; } catch (e) { /* private mode: show it */ }

  function show() {
    if (document.querySelector(".elite-announce")) return;
    const css = document.createElement("style");
    css.textContent = `
.elite-announce{display:flex;gap:10px 14px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px 46px 10px 16px;background:#0b2545;color:#fff;font:500 14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;position:relative;z-index:50;border-bottom:3px solid #d4a017}
.elite-announce b{background:#d4a017;color:#0b2545;border-radius:4px;padding:2px 9px;font-weight:800;letter-spacing:.3px;white-space:nowrap}
.elite-announce span{max-width:860px}
.elite-announce em{font-style:normal;font-weight:700;white-space:nowrap}
.elite-announce a{color:#f5d76e;font-weight:700;white-space:nowrap}
.elite-announce button{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:0;color:inherit;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}
.elite-announce button:focus-visible,.elite-announce a:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.elite-announce.is-launch{flex-direction:column;gap:10px;padding:26px 56px 24px;text-align:center;background:linear-gradient(100deg,#7d5a0b 0%,#d4a017 30%,#f5d76e 50%,#d4a017 70%,#7d5a0b 100%);background-size:220% 100%;color:#0b2545;border-bottom:4px solid #0b2545;animation:eliteLaunchShine 7s linear infinite;font-size:17px}
.elite-announce.is-launch b{background:#0b2545;color:#f5d76e;font-size:clamp(20px,3.2vw,30px);padding:6px 18px;border-radius:8px;letter-spacing:.5px}
.elite-announce.is-launch span{font-size:clamp(15px,1.8vw,18px);font-weight:600;max-width:900px}
.elite-announce.is-launch em{color:#0b2545;font-size:clamp(15px,1.7vw,17px);background:rgba(255,255,255,.45);padding:4px 14px;border-radius:999px;white-space:normal}
.elite-announce.is-launch a{color:#f5d76e;background:#0b2545;text-decoration:none;padding:10px 22px;border-radius:8px;font-size:16px;margin-top:2px}
.elite-announce.is-launch a:hover{background:#13315e}
.elite-announce.is-launch button{top:14px;transform:none;font-size:28px}
.elite-launch-line{position:fixed;top:0;left:0;right:0;height:4px;z-index:9999;pointer-events:none;background:linear-gradient(90deg,#0b2545,#d4a017,#f5d76e,#d4a017,#0b2545);background-size:200% 100%;animation:eliteLaunchShine 5s linear infinite}
@keyframes eliteLaunchShine{from{background-position:0% 0}to{background-position:-220% 0}}
@media (prefers-reduced-motion:reduce){.elite-announce.is-launch,.elite-launch-line{animation:none}}`;
    document.head.appendChild(css);
    if (ANNOUNCEMENT.launch) {                     // the thin gold line stays all week, even after the bar is closed
      const line = document.createElement("div");
      line.className = "elite-launch-line";
      line.setAttribute("aria-hidden", "true");
      document.body.appendChild(line);
    }
    if (closed) return;
    const bar = document.createElement("div");
    bar.className = "elite-announce" + (ANNOUNCEMENT.launch ? " is-launch" : "");
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "What's new");
    bar.innerHTML = `<b></b><span></span><em></em><a></a><button type="button" aria-label="Close this message">&times;</button>`;
    bar.querySelector("b").textContent = ANNOUNCEMENT.tag;
    bar.querySelector("span").textContent = ANNOUNCEMENT.text;
    bar.querySelector("em").textContent = ANNOUNCEMENT.next || "";
    const a = bar.querySelector("a");
    a.textContent = ANNOUNCEMENT.linkText;
    a.href = ANNOUNCEMENT.link;
    bar.querySelector("button").addEventListener("click", () => {
      bar.remove();
      try { localStorage.setItem(key, "closed"); } catch (e) { /* ignore */ }
    });
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show);
  else show();
})();
