/* ==========================================================================
   tracker-insights.js - per-student insights for the Teacher Lesson
   Tracker (owner request 2026-12-18: "impress me").

   Everything here derives from data the tracker already holds - the
   ticks, the assignment records and their follow-up - so nothing is
   fetched and nothing new is stored except two small fields the data
   layer owns (lesson-tracker.js): the exam date per enrolment and the
   per-question marking of a checked paper.

     attendance  - a calendar of session days (last 18 weeks)
     pace        - lessons per week, finish forecast, exam countdown
     homework    - checked scores over time, return rate and speed
     lessons     - accuracy per lesson from per-question marking, and
                   the weak lessons a revision homework should target
     groupMates  - who else in the student's group still needs a lesson

   window.EliteTrackerInsights.core is pure (headless-testable);
   the rest builds HTML/SVG strings that teacher-tracker-ui.js mounts.
   ========================================================================== */
(function (root) {
  "use strict";

  const DAY_MS = 86400000;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const WEAK_BELOW = 70; // a lesson under 70% right is worth another look

  /* ------------------------------------------------------------ dates */

  function parseDay(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function fmt(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function addDays(value, days) {
    const date = parseDay(value);
    if (!date) return "";
    date.setDate(date.getDate() + days);
    return fmt(date);
  }

  function diffDays(from, to) {
    const a = parseDay(from);
    const b = parseDay(to);
    if (!a || !b) return null;
    return Math.round((b - a) / DAY_MS);
  }

  /* "2026-12-09" -> "Wed 9 Dec" (withYear: "9 Dec 2026"). */
  function niceDate(value, { withYear = false, weekday = false, lang = "en" } = {}) {
    const date = parseDay(value);
    if (!date) return "";
    if (lang === "ar") return `${date.getDate()} ${MONTHS_AR[date.getMonth()]}${withYear ? ` ${date.getFullYear()}` : ""}`;
    return `${weekday ? `${DAYS[date.getDay()]} ` : ""}${date.getDate()} ${MONTHS[date.getMonth()]}${withYear ? ` ${date.getFullYear()}` : ""}`;
  }

  function round1(value) {
    return Math.round(value * 10) / 10;
  }

  function mean(list) {
    return list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : 0;
  }

  /* ------------------------------------------------------- attendance */

  /* Session days of one enrolment over the last `weeks` weeks, as
     Monday-first columns (the tracker's own week, see weekRange).
     A "session" is a day with at least one ticked lesson. */
  function attendance(ticks, today, weeks = 18) {
    if (!parseDay(today)) return null;
    const counts = {};
    Object.values(ticks || {}).forEach((tick) => {
      const date = tick && tick.date;
      if (parseDay(date)) counts[date] = (counts[date] || 0) + 1;
    });
    const dow = (parseDay(today).getDay() + 6) % 7; // Monday = 0
    const firstMonday = addDays(addDays(today, -dow), -7 * (weeks - 1));
    const columns = [];
    for (let w = 0; w < weeks; w++) {
      const column = [];
      for (let d = 0; d < 7; d++) {
        const date = addDays(firstMonday, w * 7 + d);
        column.push({ date, count: counts[date] || 0, future: date > today, today: date === today });
      }
      columns.push(column);
    }
    const days = Object.keys(counts).filter((date) => date <= today).sort();
    const inRange = days.filter((date) => date >= firstMonday);
    const month = today.slice(0, 7);
    const lastMonth = addDays(`${month}-01`, -1).slice(0, 7);
    let longestGap = 0;
    for (let i = 1; i < inRange.length; i++) longestGap = Math.max(longestGap, diffDays(inRange[i - 1], inRange[i]));
    return {
      columns,
      from: firstMonday,
      to: today,
      sessions: inRange.length,
      lessons: inRange.reduce((sum, date) => sum + counts[date], 0),
      sessionsThisMonth: days.filter((date) => date.slice(0, 7) === month).length,
      sessionsLastMonth: days.filter((date) => date.slice(0, 7) === lastMonth).length,
      lastDate: days.length ? days[days.length - 1] : "",
      longestGap
    };
  }

  /* ------------------------------------------------------------- pace */

  /* Lessons per week (last 4 weeks; the whole course so far when the
     last 4 weeks were empty), the finish forecast at that pace, and -
     with an exam date - the countdown, the pace the exam needs and a
     status: complete | on-track | tight | behind | no-pace | past | none. */
  function pace({ topics, ticks, today, examDate = "" }) {
    const names = (topics || []).map((topic) => (typeof topic === "string" ? topic : topic && topic.name)).filter(Boolean);
    const done = names.filter((name) => ticks && ticks[name]);
    const total = names.length;
    const left = Math.max(0, total - done.length);
    const dates = done.map((name) => ticks[name].date).filter((date) => parseDay(date) && date <= today).sort();
    const recent = dates.filter((date) => date >= addDays(today, -27)).length;
    const recentPerWeek = recent / 4;
    const span = dates.length ? Math.max(7, diffDays(dates[0], today) + 1) : 0;
    const overallPerWeek = dates.length ? dates.length / (span / 7) : 0;
    const rate = recentPerWeek > 0 ? recentPerWeek : overallPerWeek;
    const finishDate = left === 0 || rate <= 0 ? "" : addDays(today, Math.ceil((left / rate) * 7));
    const exam = parseDay(examDate) ? examDate : "";
    const daysToExam = exam ? diffDays(today, exam) : null;
    let needPerWeek = null;
    let status = "none";
    if (total && left === 0) status = "complete";
    else if (exam) {
      if (daysToExam < 0) status = "past";
      else {
        needPerWeek = left / Math.max(daysToExam / 7, 1 / 7);
        status = rate <= 0 || recent === 0 ? "no-pace" : rate >= needPerWeek ? "on-track" : rate >= needPerWeek * 0.75 ? "tight" : "behind";
      }
    }
    /* Time used: share of the road from the first lesson to the exam
       already behind us - set against the share of the syllabus done. */
    const start = dates.length ? dates[0] : "";
    const road = start && exam ? diffDays(start, exam) : null;
    const timePct = road && road > 0 ? Math.max(0, Math.min(100, Math.round((100 * diffDays(start, today)) / road))) : null;
    return {
      today,
      total,
      done: done.length,
      left,
      pct: total ? Math.round((100 * done.length) / total) : 0,
      recent,
      recentPerWeek: round1(recentPerWeek),
      overallPerWeek: round1(overallPerWeek),
      rate: round1(rate),
      finishDate,
      examDate: exam,
      daysToExam,
      needPerWeek: needPerWeek === null ? null : round1(needPerWeek),
      status,
      start,
      timePct,
      revisionWeeks: exam && finishDate && finishDate <= exam ? Math.floor(diffDays(finishDate, exam) / 7) : null
    };
  }

  /* --------------------------------------------------------- homework */

  /* Results of the student's own papers in one course. TC is the
     tracker core (followUpState / scoredHomework); scored is oldest
     first for the chart, at most the last 10. */
  function homework(doc, TC) {
    const records = Object.values((doc && doc.assignments) || {});
    const states = records.map((record) => ({ record, state: TC.followUpState(record) }));
    const scored = TC.scoredHomework(doc); // newest first
    const sent = states.filter(({ state }) => state.sentDate);
    const returned = sent.filter(({ state }) => state.returnedDate);
    const waits = returned.map(({ state }) => diffDays(state.sentDate, state.returnedDate)).filter((n) => n !== null && n >= 0);
    const pcts = scored.map((row) => row.pct);
    const last3 = pcts.slice(0, 3);
    const prev3 = pcts.slice(3, 6);
    const trend = last3.length >= 2 && prev3.length >= 2
      ? (mean(last3) - mean(prev3) >= 5 ? "up" : mean(prev3) - mean(last3) >= 5 ? "down" : "flat")
      : null;
    return {
      papers: records.length,
      scored: scored.slice(0, 10).reverse().map(({ record, state, pct }) => ({
        id: record.id,
        date: state.checkedDate || record.date || "",
        pct,
        score: state.score,
        totalMarks: state.totalMarks,
        topics: record.topics || []
      })),
      scoredCount: scored.length,
      avgPct: pcts.length ? Math.round(mean(pcts)) : null,
      latestPct: pcts.length ? pcts[0] : null,
      trend,
      sent: sent.length,
      returned: returned.length,
      returnRate: sent.length ? Math.round((100 * returned.length) / sent.length) : null,
      avgReturnDays: waits.length ? round1(mean(waits)) : null
    };
  }

  /* ---------------------------------------------- lessons (marking) */

  /* Accuracy per lesson across the papers whose questions were marked.
     Questions per lesson come from the record's plan (how many each
     lesson got); wrong ones from the marking. Weakest first. */
  function lessonAccuracy(doc, TC) {
    const per = {};
    let marked = 0;
    Object.values((doc && doc.assignments) || {}).forEach((record) => {
      const missed = TC.followUpState(record).missed;
      if (!missed || !record || !record.plan || typeof record.plan !== "object") return;
      marked += 1;
      Object.entries(record.plan).forEach(([topic, n]) => {
        const row = per[topic] || (per[topic] = { topic, attempted: 0, missed: 0, papers: 0 });
        row.attempted += Math.max(0, Math.floor(Number(n) || 0));
        row.papers += 1;
      });
      missed.forEach((entry) => {
        if (!entry || !entry.t) return;
        const row = per[entry.t] || (per[entry.t] = { topic: entry.t, attempted: 0, missed: 0, papers: 0 });
        row.missed += 1;
      });
    });
    const rows = Object.values(per)
      .filter((row) => row.attempted > 0)
      .map((row) => {
        const wrong = Math.min(row.missed, row.attempted);
        return { topic: row.topic, attempted: row.attempted, missed: wrong, right: row.attempted - wrong, papers: row.papers, pct: Math.round((100 * (row.attempted - wrong)) / row.attempted) };
      })
      .sort((a, b) => (a.pct - b.pct) || (b.attempted - a.attempted) || a.topic.localeCompare(b.topic));
    return { marked, rows, weak: rows.filter((row) => row.pct < WEAK_BELOW && row.missed > 0) };
  }

  /* ------------------------------------------------------ group ticks */

  /* Other active members of the student's group who are enrolled in
     the course and have NOT got this lesson ticked. normName is the
     tracker's own name normaliser. */
  function groupMates(dataset, studentId, courseId, topic, normName) {
    const students = (dataset && dataset.students) || {};
    const me = students[studentId];
    const key = me ? normName(me.groupName || "") : "";
    if (!key) return { groupName: "", members: [] };
    const members = Object.values(students)
      .filter((s) => s.id !== studentId && !s.archived && normName(s.groupName || "") === key)
      .filter((s) => {
        const doc = ((dataset.courses || {})[s.id] || {})[courseId];
        return doc && !(doc.ticks || {})[topic];
      })
      .map((s) => ({ id: s.id, name: s.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { groupName: me.groupName, members };
  }

  function examDateOf(student, courseId) {
    const value = student && student.examDates ? student.examDates[courseId] : "";
    return parseDay(value) ? value : "";
  }

  const core = {
    parseDay, addDays, diffDays, niceDate, attendance, pace, homework, lessonAccuracy,
    groupMates, examDateOf, WEAK_BELOW
  };

  /* =========================================================== render */

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }

  function pctBand(pct) {
    return pct >= 75 ? "good" : pct >= 50 ? "mid" : "low";
  }

  const STATUS = {
    complete: { label: "Syllabus done", tone: "good" },
    "on-track": { label: "On track", tone: "good" },
    tight: { label: "Tight", tone: "mid" },
    behind: { label: "Behind", tone: "low" },
    "no-pace": { label: "No lessons lately", tone: "mid" },
    past: { label: "Exam date passed", tone: "muted" },
    none: { label: "", tone: "muted" }
  };

  /* Session calendar: 7 rows (Mon..Sun) x N weeks, gold by lessons/day. */
  function heatmapSvg(att) {
    const cell = 13;
    const step = 16;
    const left = 30;
    const top = 16;
    const weeks = att.columns.length;
    const width = left + weeks * step;
    const height = top + 7 * step;
    const fill = (count) => (count >= 3 ? "#b8892a" : count === 2 ? "#e2b84f" : count === 1 ? "#f1d58a" : "#eef2f8");
    let lastLabelAt = -3;
    const monthLabels = att.columns.map((column, w) => {
      const month = column[0].date.slice(0, 7);
      const prev = w ? att.columns[w - 1][0].date.slice(0, 7) : "";
      if (month === prev || w - lastLabelAt < 3) return "";
      lastLabelAt = w;
      const date = parseDay(column[0].date);
      return `<text x="${left + w * step}" y="10" class="lti-hm-label">${MONTHS[date.getMonth()]}</text>`;
    }).join("");
    const dayLabels = [[0, "Mon"], [2, "Wed"], [4, "Fri"]]
      .map(([row, label]) => `<text x="0" y="${top + row * step + 10}" class="lti-hm-label">${label}</text>`).join("");
    const cells = att.columns.map((column, w) => column.map((day, d) => {
      if (day.future) return "";
      const title = `${niceDate(day.date, { withYear: true, weekday: true })} · ${day.count ? `${day.count} lesson${day.count === 1 ? "" : "s"}` : "no lesson"}`;
      return `<rect x="${left + w * step}" y="${top + d * step}" width="${cell}" height="${cell}" rx="3" fill="${fill(day.count)}"${day.today ? ` stroke="#16305c" stroke-width="1.6"` : ""}><title>${esc(title)}</title></rect>`;
    }).join("")).join("");
    return `<svg class="lti-heatmap" viewBox="0 0 ${width} ${height}" role="img" aria-label="Sessions in the last ${weeks} weeks: ${att.sessions}">${monthLabels}${dayLabels}${cells}</svg>`;
  }

  /* Checked-homework scores, oldest to newest, with the average line. */
  function scoresSvg(hw) {
    const list = hw.scored;
    const width = 320;
    const height = 132;
    const base = 108;
    const top = 16;
    const slot = width / Math.max(list.length, 4);
    const barW = Math.min(30, slot * 0.62);
    const y = (pct) => base - ((base - top) * pct) / 100;
    const bars = list.map((row, i) => {
      const x = i * slot + (slot - barW) / 2;
      const h = Math.max(2, base - y(row.pct));
      const title = `${niceDate(row.date, { withYear: true })} · ${row.score}/${row.totalMarks} (${row.pct}%)${row.topics.length ? ` · ${row.topics.join(", ")}` : ""}`;
      return `<g><rect x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" class="lti-bar is-${pctBand(row.pct)}"><title>${esc(title)}</title></rect>
        <text x="${(x + barW / 2).toFixed(1)}" y="${(base - h - 4).toFixed(1)}" class="lti-bar-val">${row.pct}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${base + 14}" class="lti-bar-date">${esc(niceDate(row.date))}</text></g>`;
    }).join("");
    const avgLine = hw.avgPct === null ? "" : `<line x1="0" x2="${width}" y1="${y(hw.avgPct).toFixed(1)}" y2="${y(hw.avgPct).toFixed(1)}" class="lti-avg-line"><title>Average ${hw.avgPct}%</title></line>`;
    return `<svg class="lti-scores" viewBox="0 0 ${width} ${height}" role="img" aria-label="Homework scores: average ${hw.avgPct}%">
      <line x1="0" x2="${width}" y1="${base}" y2="${base}" class="lti-axis"/>${avgLine}${bars}</svg>`;
  }

  /* Two rings: syllabus done (navy, outer) against time used on the
     road to the exam (gold, inner). Inner only with an exam date. */
  function ringsSvg(p) {
    const ring = (r, pct, cls) => {
      const c = 2 * Math.PI * r;
      const on = (c * Math.max(0, Math.min(100, pct))) / 100;
      return `<circle cx="60" cy="60" r="${r}" class="lti-ring-track"/>
        <circle cx="60" cy="60" r="${r}" class="${cls}" stroke-dasharray="${on.toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 60 60)"/>`;
    };
    return `<svg class="lti-rings" viewBox="0 0 120 120" role="img" aria-label="Syllabus ${p.pct}% done${p.timePct !== null ? `, ${p.timePct}% of the time to the exam used` : ""}">
      ${ring(52, p.pct, "lti-ring-syllabus")}
      ${p.timePct !== null ? ring(40, p.timePct, "lti-ring-time") : ""}
      <text x="60" y="58" class="lti-ring-big">${p.pct}%</text>
      <text x="60" y="76" class="lti-ring-small">of syllabus</text>
    </svg>`;
  }

  function chip(text, tone) {
    return text ? `<span class="lti-chip is-${tone}">${esc(text)}</span>` : "";
  }

  function paceCard(p, examInputValue) {
    const status = STATUS[p.status] || STATUS.none;
    const examLine = p.examDate
      ? (p.daysToExam >= 0
        ? `<p class="lti-exam-count"><b>${p.daysToExam}</b> day${p.daysToExam === 1 ? "" : "s"} to the exam <span class="lti-muted">(${esc(niceDate(p.examDate, { withYear: true, weekday: true }))})</span></p>`
        : `<p class="lti-exam-count lti-muted">The exam date (${esc(niceDate(p.examDate, { withYear: true }))}) has passed.</p>`)
      : `<p class="lti-muted">Set the exam date to see the countdown and whether this pace makes it.</p>`;
    let verdict = "";
    if (p.status === "on-track") verdict = p.revisionWeeks ? `At this pace the syllabus ends about <b>${p.revisionWeeks} week${p.revisionWeeks === 1 ? "" : "s"}</b> before the exam - time for revision.` : "At this pace the syllabus ends before the exam.";
    else if (p.status === "tight") verdict = `Needs <b>${p.needPerWeek}</b> lessons a week to finish before the exam (now ${p.rate}).`;
    else if (p.status === "behind") verdict = `Needs <b>${p.needPerWeek}</b> lessons a week to finish before the exam - now ${p.rate}. Add sessions or fold small lessons into homework.`;
    else if (p.status === "no-pace") verdict = `No lesson in the last 4 weeks. ${p.left} lesson${p.left === 1 ? "" : "s"} left${p.needPerWeek !== null ? ` - about <b>${p.needPerWeek}</b> a week from now on` : ""}.`;
    else if (p.status === "complete") verdict = "Every lesson is ticked - revision and mocks from here.";
    return `
      <section class="lti-card lti-pace" aria-label="Pace and exam">
        <h4>Pace &amp; exam ${chip(status.label, status.tone)}</h4>
        <div class="lti-pace-top">
          ${ringsSvg(p)}
          <div class="lti-kpis">
            <div><b>${p.rate || 0}</b><span>lessons / week</span></div>
            <div><b>${p.left}</b><span>lesson${p.left === 1 ? "" : "s"} left</span></div>
            <div><b>${p.finishDate ? esc(niceDate(p.finishDate, { withYear: p.finishDate.slice(0, 4) !== String(p.today || "").slice(0, 4) })) : "&ndash;"}</b><span>finish at this pace</span></div>
          </div>
        </div>
        ${p.timePct !== null ? `<p class="lti-legend"><i class="is-syllabus"></i> Syllabus ${p.pct}% <i class="is-time"></i> Time used ${p.timePct}%</p>` : ""}
        ${examLine}
        ${verdict ? `<p class="lti-verdict">${verdict}</p>` : ""}
        <div class="lti-exam-form">
          <label><span>Exam date</span><input type="date" data-exam-date value="${esc(examInputValue)}"></label>
          <button type="button" class="lt-btn is-small" data-exam-save>Save</button>
          ${examInputValue ? `<button type="button" class="lt-btn is-small" data-exam-clear>Clear</button>` : ""}
        </div>
      </section>`;
  }

  function attendanceCard(att) {
    return `
      <section class="lti-card lti-attend" aria-label="Attendance">
        <h4>Sessions calendar</h4>
        ${heatmapSvg(att)}
        <div class="lti-hm-legend"><span>Less</span><i style="background:#eef2f8"></i><i style="background:#f1d58a"></i><i style="background:#e2b84f"></i><i style="background:#b8892a"></i><span>More lessons</span></div>
        <div class="lti-kpis is-row">
          <div><b>${att.sessionsThisMonth}</b><span>this month</span></div>
          <div><b>${att.sessionsLastMonth}</b><span>last month</span></div>
          <div><b>${att.sessions}</b><span>in ${att.columns.length} weeks</span></div>
          <div><b>${att.longestGap ? `${att.longestGap}d` : "&ndash;"}</b><span>longest gap</span></div>
        </div>
      </section>`;
  }

  function homeworkCard(hw) {
    if (!hw.scoredCount) {
      return `
        <section class="lti-card lti-hw" aria-label="Homework results">
          <h4>Homework results</h4>
          <p class="lti-empty">No checked homework with a score yet. Mark a homework <b>Checked</b> below and type its score - the results chart builds itself here.</p>
          ${hw.sent ? `<p class="lti-muted">${hw.returned} of ${hw.sent} sent homework came back${hw.avgReturnDays !== null ? `, in ${hw.avgReturnDays} days on average` : ""}.</p>` : ""}
        </section>`;
    }
    const arrow = hw.trend === "up" ? `<em class="lti-trend is-up" title="Last 3 above the 3 before">&#9650;</em>` : hw.trend === "down" ? `<em class="lti-trend is-down" title="Last 3 below the 3 before">&#9660;</em>` : "";
    return `
      <section class="lti-card lti-hw" aria-label="Homework results">
        <h4>Homework results ${chip(`${hw.avgPct}% average`, pctBand(hw.avgPct))}</h4>
        ${scoresSvg(hw)}
        <div class="lti-kpis is-row">
          <div><b>${hw.latestPct}%${arrow}</b><span>latest</span></div>
          <div><b>${hw.avgPct}%</b><span>average (${hw.scoredCount})</span></div>
          <div><b>${hw.returnRate === null ? "&ndash;" : `${hw.returned}/${hw.sent}`}</b><span>came back</span></div>
          <div><b>${hw.avgReturnDays === null ? "&ndash;" : `${hw.avgReturnDays}d`}</b><span>to return</span></div>
        </div>
      </section>`;
  }

  function lessonsCard(acc) {
    if (!acc.marked) {
      return `
        <section class="lti-card lti-weak" aria-label="Lessons to revisit">
          <h4>Lessons to revisit</h4>
          <p class="lti-empty">On a checked homework, tap <b>Mark questions</b> and pick the ones the student got wrong. The lessons that need another look show here, with a one-click revision homework built from fresh questions.</p>
        </section>`;
    }
    const rows = acc.rows.slice(0, 6).map((row) => `
      <li class="lti-lesson is-${row.pct < WEAK_BELOW && row.missed ? (row.pct < 50 ? "low" : "mid") : "good"}">
        <span class="lti-lesson-name" title="${esc(row.topic)}">${esc(row.topic)}</span>
        <span class="lti-lesson-bar" aria-hidden="true"><i style="width:${row.pct}%"></i></span>
        <span class="lti-lesson-val">${row.right}/${row.attempted}</span>
      </li>`).join("");
    return `
      <section class="lti-card lti-weak" aria-label="Lessons to revisit">
        <h4>Lessons to revisit ${acc.weak.length ? chip(`${acc.weak.length} weak`, "low") : chip("All good", "good")}</h4>
        <ul class="lti-lessons">${rows}</ul>
        <p class="lti-muted">Right answers per lesson across ${acc.marked} marked paper${acc.marked === 1 ? "" : "s"}; under ${WEAK_BELOW}% counts as weak.</p>
        ${acc.weak.length ? `<button type="button" class="lt-btn is-gold is-small lti-revise" data-revision>&#9998; Revision homework: ${acc.weak.length === 1 ? "this lesson" : `the ${Math.min(acc.weak.length, 5)} weakest lessons`}</button>` : ""}
      </section>`;
  }

  /* The whole panel. model: { name, pace, attendance, homework,
     lessons, examInput, open } */
  function panelHtml(model) {
    const p = model.pace;
    const status = STATUS[p.status] || STATUS.none;
    const summaryChips = [
      p.examDate && p.daysToExam >= 0 ? chip(`Exam in ${p.daysToExam} day${p.daysToExam === 1 ? "" : "s"}`, p.status === "behind" ? "low" : p.status === "tight" || p.status === "no-pace" ? "mid" : "navy") : "",
      status.label && p.status !== "past" ? chip(status.label, status.tone) : "",
      model.homework.avgPct !== null ? chip(`HW ${model.homework.avgPct}%`, pctBand(model.homework.avgPct)) : "",
      model.lessons.weak.length ? chip(`${model.lessons.weak.length} weak lesson${model.lessons.weak.length === 1 ? "" : "s"}`, "low") : ""
    ].join("");
    return `
      <details class="lti" data-lti-panel${model.open ? " open" : ""}>
        <summary class="lti-summary">
          <span class="lti-summary-text"><span class="lt-kicker">Insights</span><b>How ${esc(model.name)} is doing</b></span>
          <span class="lti-summary-chips">${summaryChips}</span>
        </summary>
        <div class="lti-grid">
          ${paceCard(p, model.examInput || "")}
          ${attendanceCard(model.attendance)}
          ${homeworkCard(model.homework)}
          ${lessonsCard(model.lessons)}
        </div>
      </details>`;
  }

  /* Small chips for a dashboard card: exam countdown and HW average. */
  function cardChipsHtml(p, hw) {
    const out = [];
    if (p && p.examDate && p.daysToExam >= 0) {
      out.push(chip(`Exam in ${p.daysToExam}d${p.status === "behind" ? " · behind" : p.status === "tight" ? " · tight" : ""}`, p.status === "behind" ? "low" : p.status === "tight" || p.status === "no-pace" ? "mid" : "navy"));
    }
    if (hw && hw.avgPct !== null) out.push(chip(`HW ${hw.avgPct}%`, pctBand(hw.avgPct)));
    return out.length ? `<p class="lti-card-chips">${out.join("")}</p>` : "";
  }

  /* ------------------------------------------------ printable report */

  const PRINT_TEXT = {
    en: {
      dir: "ltr", lang: "en",
      kicker: "Progress report", lessons: "Lessons", sessions: "Sessions this month", homework: "Homework average",
      exam: "Exam", days: (n) => `${n} day${n === 1 ? "" : "s"} to go`, recent: "Recent lessons", date: "Date", lesson: "Lesson",
      results: "Homework results", lessonsCol: "Lessons", score: "Score", next: "Next steps", nextLesson: "Next lesson",
      nextSession: "Next session", complete: "Course complete", note: "Teacher note", focus: "Lessons to revisit",
      sign: "Dr Eslam Ahmed · Elite IGCSE Mathematics", of: "of", none: "-"
    },
    ar: {
      dir: "rtl", lang: "ar",
      kicker: "تقرير متابعة", lessons: "الدروس", sessions: "حصص الشهر ده", homework: "متوسط الواجبات",
      exam: "الامتحان", days: (n) => `فاضل ${n} يوم`, recent: "آخر الدروس", date: "التاريخ", lesson: "الدرس",
      results: "نتايج الواجبات", lessonsCol: "الدروس", score: "الدرجة", next: "الخطوة الجاية", nextLesson: "الدرس الجاي",
      nextSession: "الحصة الجاية", complete: "خلصنا المنهج", note: "ملاحظة المدرس", focus: "دروس محتاجة مراجعة",
      sign: "د. إسلام أحمد · Elite IGCSE Mathematics", of: "من", none: "-"
    }
  };

  /* A full A4 HTML document (opened in a new window and printed / saved
     as PDF). data: { lang, name, courseLabel, today, pace, attendance,
     homework, lessons, recentLessons: [{date, topic}], nextTopic,
     nextSession, note } */
  function reportDocument(data) {
    const w = PRINT_TEXT[data.lang] || PRINT_TEXT.en;
    const p = data.pace;
    const hw = data.homework;
    const date = (value) => esc(niceDate(value, { withYear: true, lang: data.lang }));
    const recentRows = (data.recentLessons || []).slice(0, 8).map((row) => `<tr><td>${date(row.date)}</td><td dir="ltr">${esc(row.topic)}</td></tr>`).join("");
    const hwRows = (hw.scored || []).slice().reverse().slice(0, 6).map((row) => `<tr><td>${date(row.date)}</td><td dir="ltr">${esc(row.topics.join(", "))}</td><td><b>${row.score}/${row.totalMarks}</b> <span class="pct is-${pctBand(row.pct)}">${row.pct}%</span></td></tr>`).join("");
    const weak = (data.lessons && data.lessons.weak) || [];
    return `<!doctype html><html lang="${w.lang}" dir="${w.dir}"><head><meta charset="utf-8">
<title>${esc(w.kicker)} - ${esc(data.name)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", Tahoma, "Noto Naskh Arabic", Arial, sans-serif; color: #0e1b2e; font-size: 13px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { max-width: 760px; margin: 0 auto; padding: 18px; }
  header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding: 18px 22px; border-radius: 14px; color: #fff;
    background: radial-gradient(120% 160% at 100% 0%, rgba(226,184,79,.28), transparent 55%), linear-gradient(135deg, #16305c, #0d1f3f); }
  header .kicker { color: #e2b84f; font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
  header h1 { margin: 4px 0 2px; font-size: 26px; }
  header p { margin: 0; color: rgba(255,255,255,.82); }
  header .brand { text-align: end; font-weight: 800; font-size: 15px; }
  header .brand small { display: block; color: #e2b84f; font-weight: 700; font-size: 11px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 16px 0; }
  .kpi { border: 1px solid #dfe5ef; border-top: 3px solid #e2b84f; border-radius: 12px; padding: 10px 12px; }
  .kpi b { display: block; font-size: 22px; color: #16305c; }
  .kpi span { font-size: 11px; font-weight: 700; color: #5a6b80; text-transform: uppercase; letter-spacing: .04em; }
  .bar { height: 10px; border-radius: 999px; background: #eef2f8; overflow: hidden; margin-top: 6px; }
  .bar i { display: block; height: 100%; background: linear-gradient(90deg, #16305c, #2a5aa8); }
  h2 { font-size: 14px; color: #16305c; margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #e2b84f; }
  table { width: 100%; border-collapse: collapse; }
  td, th { text-align: start; padding: 6px 8px; border-bottom: 1px solid #eef1f6; vertical-align: top; }
  td:first-child { white-space: nowrap; }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #5a6b80; }
  .pct { font-weight: 800; font-size: 11px; padding: 1px 6px; border-radius: 999px; }
  .pct.is-good { background: #e4f4ee; color: #1f6f4c; } .pct.is-mid { background: #fdf1dc; color: #8a5a06; } .pct.is-low { background: #fdecee; color: #a8323c; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .note { padding: 12px 14px; border-radius: 12px; background: #fbf3df; border: 1px solid #e2c27a; }
  ul.focus { margin: 0; padding-inline-start: 18px; }
  footer { margin-top: 22px; padding-top: 10px; border-top: 1px solid #dfe5ef; display: flex; justify-content: space-between; color: #5a6b80; font-size: 11.5px; }
  footer b { color: #16305c; }
</style></head><body><div class="sheet">
  <header>
    <div><span class="kicker">${esc(w.kicker)}</span><h1>${esc(data.name)}</h1><p dir="ltr">${esc(data.courseLabel)}</p></div>
    <div class="brand">Elite IGCSE Academy<small>${date(data.today)}</small></div>
  </header>
  <div class="kpis">
    <div class="kpi"><b>${p.done}/${p.total}</b><span>${esc(w.lessons)}</span><div class="bar"><i style="width:${p.pct}%"></i></div></div>
    <div class="kpi"><b>${data.attendance ? data.attendance.sessionsThisMonth : 0}</b><span>${esc(w.sessions)}</span></div>
    <div class="kpi"><b>${hw.avgPct === null ? esc(w.none) : `${hw.avgPct}%`}</b><span>${esc(w.homework)}</span></div>
    <div class="kpi"><b>${p.examDate && p.daysToExam >= 0 ? p.daysToExam : esc(w.none)}</b><span>${esc(w.exam)}${p.examDate && p.daysToExam >= 0 ? ` · ${esc(w.days(p.daysToExam))}` : ""}</span></div>
  </div>
  <div class="cols">
    <section><h2>${esc(w.recent)}</h2>${recentRows ? `<table><thead><tr><th>${esc(w.date)}</th><th>${esc(w.lesson)}</th></tr></thead><tbody>${recentRows}</tbody></table>` : `<p>${esc(w.none)}</p>`}</section>
    <section><h2>${esc(w.next)}</h2>
      <p><b>${esc(w.nextLesson)}:</b> <span dir="ltr">${data.nextTopic ? esc(data.nextTopic) : esc(w.complete)}</span></p>
      ${data.nextSession ? `<p><b>${esc(w.nextSession)}:</b> ${date(data.nextSession)}</p>` : ""}
      ${weak.length ? `<h2>${esc(w.focus)}</h2><ul class="focus">${weak.slice(0, 5).map((row) => `<li dir="ltr">${esc(row.topic)} <span class="pct is-${pctBand(row.pct)}">${row.pct}%</span></li>`).join("")}</ul>` : ""}
    </section>
  </div>
  ${hwRows ? `<h2>${esc(w.results)}</h2><table><thead><tr><th>${esc(w.date)}</th><th>${esc(w.lessonsCol)}</th><th>${esc(w.score)}</th></tr></thead><tbody>${hwRows}</tbody></table>` : ""}
  ${data.note ? `<h2>${esc(w.note)}</h2><p class="note">${esc(data.note)}</p>` : ""}
  <footer><span><b>${esc(w.sign)}</b></span><span dir="ltr">eliteigcse.com</span></footer>
</div><script>window.onload=function(){setTimeout(function(){window.print()},250)}<\/script></body></html>`;
  }

  root.EliteTrackerInsights = { core, panelHtml, cardChipsHtml, reportDocument, heatmapSvg, scoresSvg };
})(typeof window !== "undefined" ? window : globalThis);
