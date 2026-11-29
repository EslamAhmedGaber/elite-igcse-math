/* announce.js - one dismissible "what's new" bar at the top of the public pages.
   Change ANNOUNCEMENT (id, text, link, until) for the next release; a new id shows again to everyone. */
(function () {
  "use strict";
  const ANNOUNCEMENT = {
    id: "modular-v2-20261129",
    until: "2027-01-31",
    tag: "New version",
    text: "Modular Unit 1 & 2 are rebuilt: a lesson deck for every lesson (I do, we do, you do, with a memory word), and classified books in three versions: practice + past papers, past papers only, and expertise. Answers come in a separate book.",
    link: "classified-books.html?pathway=modular&unit=Unit+1",
    linkText: "Open the new books"
  };
  if (typeof document === "undefined") return;
  const key = `elite-announce-${ANNOUNCEMENT.id}`;
  try {
    if (localStorage.getItem(key) === "closed") return;
  } catch (e) { /* private mode: show it */ }
  if (new Date() > new Date(`${ANNOUNCEMENT.until}T23:59:59`)) return;
  function show() {
    if (document.querySelector(".elite-announce")) return;
    const css = document.createElement("style");
    css.textContent = `.elite-announce{display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px 44px 10px 16px;background:#0b2545;color:#fff;font:500 14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;position:relative;z-index:50;border-bottom:3px solid #d4a017}
.elite-announce b{background:#d4a017;color:#0b2545;border-radius:4px;padding:2px 8px;font-weight:800;letter-spacing:.3px;white-space:nowrap}
.elite-announce span{max-width:820px}
.elite-announce a{color:#f5d76e;font-weight:700;white-space:nowrap}
.elite-announce button{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}
.elite-announce button:focus-visible,.elite-announce a:focus-visible{outline:2px solid #f5d76e;outline-offset:2px}`;
    document.head.appendChild(css);
    const bar = document.createElement("div");
    bar.className = "elite-announce";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "What's new");
    bar.innerHTML = `<b></b><span></span><a></a><button type="button" aria-label="Close this message">&times;</button>`;
    bar.querySelector("b").textContent = ANNOUNCEMENT.tag;
    bar.querySelector("span").textContent = ANNOUNCEMENT.text;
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
