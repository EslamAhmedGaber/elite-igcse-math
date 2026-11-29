(() => {
  const root = document.querySelector("[data-classified-root]");
  const catalog = window.ELITE_CLASSIFIED_2026;
  if (!root || !catalog) return;
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const query = new URLSearchParams(location.search);
  const unit = (query.get("unit") || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const selected = catalog.courses[query.get("course")] ? query.get("course")
    : ["unit1", "4wm1"].includes(unit) ? "unit1" : ["unit2", "4wm2"].includes(unit) ? "unit2" : "linear";
  const current = window.ELITE_MODULAR_V7?.[selected];   // one edition (2027) for Linear and Modular since 29 Nov 2026
  const course = current || catalog.courses[selected];
  const params = (id) => id === "linear" ? "pathway=linear" : `pathway=modular&unit=Unit+${id === "unit1" ? "1" : "2"}`;
  /* Modular V7: three versions of every book, each a student book with NO answers + a separate answers book. */
  const VERSIONS = {
    classified: { label: "Practice + past papers", tag: "Start here", pick: (b) => b, blurb: "For learning a lesson. Warm-ups and practice questions skill by skill, easy to hard, then every past-paper question of the lesson. No answers inside; the worked answers are a separate book." },
    pastpapers: { label: "Past papers only", tag: "For revision", pick: (b) => b.pastPapers, blurb: "Only the real past-paper questions of each lesson (Linear 4MA1 and Modular unit papers), grouped by question type, easy to hard. Worked answers in a separate book." },
    expertise: { label: "Expertise", tag: "For top grades", pick: (b) => b.expertise, blurb: "The hardest past-paper questions of each lesson: the late questions of a Higher paper (Q20 onwards) and every question worth 5 marks or more. Do them after the past papers." }
  };
  const hasVersions = Boolean(current && current.complete && current.complete.pastPapers);
  const version = hasVersions && VERSIONS[query.get("version")] ? query.get("version") : "classified";
  const pick = (book) => (hasVersions ? VERSIONS[version].pick(book) : book) || book;
  const size = (book) => `${book.pages.toLocaleString("en-GB")} pages &middot; ${book.mb} MB`;
  const download = (book, title) => `<a class="lib-btn lib-btn-dl" href="${esc(book.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(`Download ${title} PDF`)}">Open PDF</a>`;
  const row = (entry, title, num = "", attrs = "") => {
    const book = pick(entry);
    const none = hasVersions && version !== "classified" && !VERSIONS[version].pick(entry);
    return `<li class="lib-row" ${attrs}>
    <span class="lib-row-title">${num ? `<b class="lib-num">${esc(num)}</b>` : ""}<strong>${esc(title)}</strong><small>${none ? "No Higher past-paper question on this lesson alone yet &middot; Open PDF gives its practice book" : `${size(book)}${hasVersions ? " &middot; no answers inside" : ""}`}</small></span>
    <span class="lib-actions">${entry.notes && entry.id ? `<a class="lib-btn" href="${esc(entry.notes.href)}" target="_blank" rel="noopener">${hasVersions ? "Lesson notes" : "Notes"}</a> ` : ""}${download(book, title)}${book.solutions ? ` <a class="lib-btn" href="${esc(book.solutions.href)}" target="_blank" rel="noopener">Worked answers</a>` : ""}</span></li>`;
  };
  const versionNav = hasVersions ? `<nav class="lib-courses classified-versions" aria-label="Choose book version">${Object.entries(VERSIONS).map(([key, v]) => {
    const q = new URLSearchParams(location.search);
    q.set("version", key);
    return `<a href="classified-books.html?${esc(q.toString())}" ${key === version ? 'class="is-active" aria-current="page"' : ""}><small class="classified-version-tag">${esc(v.tag)}</small><strong>${esc(v.label)}</strong><small>${esc(v.blurb)}</small></a>`;
  }).join("")}</nav>` : "";
  document.title = hasVersions ? `${course.name} | Classified 2027 edition | Elite Mathematics` : `${course.name} | 2026 Classified + Practice | Elite Mathematics`;
  root.innerHTML = `
    <section class="lib-hero"><div><span class="lib-eyebrow">${esc(course.code)} &middot; ${hasVersions ? "2027 edition &middot; updated November 2026" : "Student edition &middot; 2026"}</span>
    <h1>${esc(course.name)} ${hasVersions ? "Classified &middot; 2027 edition" : "Classified + Practice"}</h1><p>${current ? (hasVersions ? "Every lesson: a lesson deck for class, then the classified book in three versions. Student books have no answers inside; the worked answers are a separate book." : "Every lesson: notes, practice by skill and case, then every past-paper question (Unit papers and Linear questions that fit the unit), with worked answers.") : "Practice questions, past-paper questions and topic answer keys."}</p></div></section>
    <nav class="lib-courses" aria-label="Choose course">${Object.values(catalog.courses).map((c) => `<a href="classified-books.html?${params(c.id)}" ${c.id === selected ? 'class="is-active" aria-current="page"' : ""}><strong>${esc(c.name)}</strong><small>${esc(c.code)}</small></a>`).join("")}</nav>
    <p class="lib-foot"><a href="downloads.html?${params(selected)}">All books</a> &middot; <a href="library.html?${params(selected)}#notes">Notes</a></p>
    ${current ? `<p class="lib-foot"><a href="${esc(course.notes.href)}">${hasVersions ? "All lesson decks of the unit" : "Complete unit notes"}</a></p>` : selected !== "linear" ? '<p class="lib-note">Linear topic books matched to this Modular unit.</p>' : ""}
    ${versionNav}
    <section class="lib-section" id="complete"><div class="lib-section-head"><h2>Complete book</h2></div>
      <ul class="lib-list">${row(course.complete, `${course.name} - all ${course.topics.length} topics`)}</ul></section>
    <section class="lib-section" id="chapters"><div class="lib-section-head"><h2>By chapter</h2></div>
      <ul class="lib-list">${course.chapters.map((ch) => row(ch.book, ch.title, ch.number)).join("")}</ul></section>
    <section class="lib-section" id="topics"><div class="lib-section-head"><h2>By topic</h2></div>
      <div class="classified-filters"><label>Search topics<input type="search" data-topic-search placeholder="Topic name or OL-T code" autocomplete="off"></label>
      <label>Chapter<select data-chapter-filter><option value="">All chapters</option>${course.chapters.map((ch) => `<option value="${ch.number}">${ch.number}. ${esc(ch.title)}</option>`).join("")}</select></label></div>
      <p class="classified-count" data-topic-count aria-live="polite"></p>
      ${course.chapters.map((ch) => `<details open data-topic-group="${ch.number}"><summary>Chapter ${ch.number} &middot; ${esc(ch.title)}</summary>
      <ul class="lib-list">${ch.topics.map((t) => row(t, t.title, t.num, `data-topic-row data-chapter="${ch.number}" data-search="${esc(`${t.id} ${t.title}`.toLowerCase())}"`)).join("")}</ul></details>`).join("")}
      <p data-topic-empty hidden>No matching topics.</p>
    </section>`;
  const search = root.querySelector("[data-topic-search]");
  const chapter = root.querySelector("[data-chapter-filter]");
  const filter = () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let count = 0;
    root.querySelectorAll("[data-topic-row]").forEach((item) => {
      item.hidden = !terms.every((term) => item.dataset.search.includes(term)) || (chapter.value && item.dataset.chapter !== chapter.value);
      if (!item.hidden) count++;
    });
    root.querySelectorAll("[data-topic-group]").forEach((group) => {
      group.hidden = ![...group.querySelectorAll("[data-topic-row]")].some((item) => !item.hidden);
    });
    root.querySelector("[data-topic-count]").textContent = `${count} of ${course.topics.length} topics`;
    root.querySelector("[data-topic-empty]").hidden = count !== 0;
  };
  search.addEventListener("input", filter);
  chapter.addEventListener("change", filter);
  filter();
})();
