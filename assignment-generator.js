/* ==========================================================================
   assignment-generator.js - "Generate assignment" for the Teacher Lesson
   Tracker (ASSIGNMENT_PLAN.md, final binding spec §5).

   From a student's ticked (completed) topics in one enrolment, build a
   printable mock assignment from the site's own question bank:
   student copy (questions only) + teacher copy (worked solutions).
   Selection is random from the completed topics, fresh first (owner
   request 2026-12-18: "the student must not tell me these are the
   same questions again"): inside each lesson every question has the
   same chance, but questions the student - or his group - was already
   sent (the saved history records in the course doc's `assignments`
   map and the group's records) wait until the lesson has no unsent
   question left; then the ones sent longest ago come back first.

   Two layers:
   - window.EliteAssignmentCore: pure, headless-testable. Pool indexing,
     selection (a faithful port of exam.js's batch-6-fixed selectBalanced
     contract: topic x level cells, natural level quotas, fitsTarget
     marks predicate, exam ordering), records.
   - window.EliteAssignments: browser layer. Two-pass bank loading
     (ASSIGNMENT_PLAN audit F2/F3), settings modal, paper preview and
     print. Mounted by teacher-tracker-ui.js inside the post-gate app;
     saving goes through EliteLessonTracker.api.saveAssignment, which
     asserts the teacher account like every other mutation.

   Course membership is the site's own definition (batch-13 topic
   pages): bank "all" only; Linear = canonical topic in the Linear
   catalog; Modular U = the question's modular_unit; IAL = the
   question's primaryTopicName in that course's own data file.

   "Finish & send homework" (ASSIGNMENT_PLAN.md §14-§19) is a mode
   of the same modal: pre-set to the topics ticked TODAY (the tick's
   lesson date), optionally routed to a group assignment over
   today's common topics, the record stamped origin: "session",
   and the share panel opened straight after saving.

   Assignment follow-up (ASSIGNMENT_PLAN.md §28-§33) lives here too:
   the history item shows the record's follow-up chip and the
   Returned/Checked step toggles (state + transitions are tracker
   Core's - this layer only renders and routes), and the share
   panel's send actions stamp sentAt via share.markSent.
   ========================================================================== */
(function (root) {
  "use strict";

  /* ------------------------------------------------------------ pure core */

  const LEVELS = ["easy", "medium", "hard"];
  const LEVEL_RANK = { easy: 0, medium: 1, hard: 2 };
  /* exam.js levelBands(): IGCSE easy <=2 / medium <=4; Pure (IAL) 6 / 8. */
  const BANDS = { igcse: { easy: 2, medium: 4 }, ial: { easy: 6, medium: 8 } };
  const MINUTES_PER_MARK = 1.5; // owner's spec for assignments
  const MAX_COUNT = 40;

  /* Print layouts - a faithful port of paper-print.js's LAYOUTS table
     (the site's exam paper engine): same keys, same labels, same
     millimetre semantics. ElitePaperPrint itself is NOT reused: it is
     a singleton studio overlay whose pagination runs on pixel
     analysis of past-paper crops (it needs per-question OCR text and
     source numbers the tracker bank index does not capture), renders
     into an isolated iframe under its own print discipline, and its
     cover/formulae machinery is exam-paper furniture. The layout
     contract is four small entries, so it is ported exactly instead
     (see CHANGELOG_ASSIGNMENT.md). `fill` (the paginator redistributes
     a page's leftover room into its working spaces) has no equivalent
     in a browser-printed flow document and is carried for parity
     only; the space/gap/newPage semantics are exact. */
  const clampMm = (value, min, max) => Math.min(max, Math.max(min, value));
  const LAYOUTS = {
    standard: { label: "Standard", space: (marks) => clampMm(8 + 6 * marks, 18, 56), fill: true, gap: 5 },
    economy: { label: "Economy (fewer pages)", space: (marks) => clampMm(3 + 3 * marks, 8, 26), fill: true, gap: 3.4 },
    single: { label: "One question per page", space: () => 40, fill: true, gap: 0, newPage: true },
    compact: { label: "Questions only (answer on separate paper)", space: () => 0, fill: false, gap: 3.4 }
  };
  const LAYOUT_KEYS = Object.keys(LAYOUTS);
  /* The mock generator's printer defaults to "standard"; assignments
     default to "single" - the owner's stated usual preference
     (2026-11-26). Deliberate divergence, recorded in the changelog. */
  const DEFAULT_LAYOUT = "single";

  function layoutFor(key) {
    const found = LAYOUTS[key];
    return found ? { key, ...found } : { key: DEFAULT_LAYOUT, ...LAYOUTS[DEFAULT_LAYOUT] };
  }

  function layoutOptions() {
    return LAYOUT_KEYS.map((key) => ({ key, label: LAYOUTS[key].label }));
  }

  /* Working space (mm) a layout gives a question of `marks` marks. */
  function spaceMm(key, marks) {
    return layoutFor(key).space(Number(marks || 0));
  }

  /* The layout a saved record prints with: its own saved layout when
     present and known, else the current default. Records saved by v1
     of this feature have no layout field and land on the default. */
  function recordLayout(record) {
    return layoutFor(record && record.layout).key;
  }

  /* The layout the VIEWER shows (live-test fix §20.6): a known
     override key wins - it is a view-only choice and the record is
     never written - anything else falls back to the record's own
     layout. */
  function effectiveLayoutKey(record, override) {
    if (override && LAYOUTS[override]) return override;
    return recordLayout(record);
  }

  function questionLevel(marks, bands) {
    const value = Number(marks || 0);
    if (value <= bands.easy) return "easy";
    if (value <= bands.medium) return "medium";
    return "hard";
  }

  /* Deterministic RNG (mulberry32) so selection is testable; the UI
     seeds it with randomSeed() - a new random seed every generation. */
  function mulberry32(seed) {
    let a = Number(seed || 0) >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, rng) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /* A fresh 32-bit seed for every generation: the browser's crypto
     generator when present, else the clock mixed with Math.random. */
  function randomSeed() {
    try {
      const cryptoApi = root.crypto || (typeof crypto !== "undefined" ? crypto : null);
      if (cryptoApi && cryptoApi.getRandomValues) return cryptoApi.getRandomValues(new Uint32Array(1))[0] >>> 0;
    } catch (error) { /* fall through to the clock */ }
    return (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
  }

  /* Fresh first (owner request 2026-12-18). From saved assignment
     records - a student's own history plus his group's - build
     { questionId: last time it was sent (record createdAt, ms) }. */
  function usedQuestionMap(records) {
    const out = Object.create(null);
    (records || []).forEach((record) => {
      if (!record || !Array.isArray(record.questionIds)) return;
      const at = Math.max(0, Number(record.createdAt) || 0);
      record.questionIds.forEach((id) => {
        if (typeof id !== "string" || !id) return;
        if (!(id in out) || at > out[id]) out[id] = at;
      });
    });
    return out;
  }

  function wasUsed(usedAt, id) {
    return Boolean(usedAt) && Object.prototype.hasOwnProperty.call(usedAt, id);
  }

  /* One lesson's questions in pick order: the ones never sent, in a
     random order, then the ones already sent - the one sent longest
     ago first, ties in random order. Taking the first n gives every
     unsent question the same chance, and a repeat only once the
     unsent ones run out. */
  function freshFirst(list, rng, usedAt) {
    return shuffle(list || [], rng)
      .map((q, order) => ({ q, order, at: wasUsed(usedAt, q.id) ? Number(usedAt[q.id]) || 0 : -1 }))
      .sort((a, b) => (a.at - b.at) || (a.order - b.order))
      .map((entry) => entry.q);
  }

  /* Largest-remainder apportionment with per-key caps (water-filling):
     quotas sum to `total` (or to the sum of caps when the pool is
     smaller), no quota exceeds its cap, and when total >= number of
     keys every key gets at least 1 (taken from the largest quota).
     `weights` drive the shares; `caps` default to the weights. Topic
     quotas pass equal weights (even coverage per completed topic -
     ASSIGNMENT_PLAN §1.4) with caps = pool sizes; level quotas pass
     the pool's own level counts as both (natural mix). */
  function apportion(weights, total, caps) {
    const quota = {};
    const keys = Object.keys(weights).filter((key) => weights[key] > 0);
    const capOf = (key) => (caps && caps[key] !== undefined ? caps[key] : weights[key]);
    keys.forEach((key) => { quota[key] = 0; });
    if (!keys.length || total <= 0) return quota;
    let remaining = Math.min(total, keys.reduce((sum, key) => sum + capOf(key), 0));
    let open = [...keys];
    while (remaining > 0 && open.length) {
      const openSum = open.reduce((sum, key) => sum + weights[key], 0);
      const capped = [];
      open.forEach((key) => {
        const raw = (remaining * weights[key]) / openSum;
        if (Math.floor(raw) >= capOf(key) - quota[key]) capped.push(key);
      });
      if (!capped.length) {
        // Largest remainder over the open keys.
        const raw = Object.fromEntries(open.map((key) => [key, (remaining * weights[key]) / openSum]));
        open.forEach((key) => { quota[key] += Math.floor(raw[key]); });
        let left = remaining - open.reduce((sum, key) => sum + Math.floor(raw[key]), 0);
        const byFrac = [...open].sort((a, b) => (raw[b] - Math.floor(raw[b])) - (raw[a] - Math.floor(raw[a])));
        for (let i = 0; left > 0; i = (i + 1) % byFrac.length) {
          if (quota[byFrac[i]] < capOf(byFrac[i])) { quota[byFrac[i]]++; left--; }
          else if (byFrac.every((key) => quota[key] >= capOf(key))) break;
        }
        remaining = 0;
      } else {
        capped.forEach((key) => {
          const add = capOf(key) - quota[key];
          quota[key] = capOf(key);
          remaining -= add;
        });
        open = open.filter((key) => !capped.includes(key));
      }
    }
    if (total >= keys.length) {
      keys.forEach((key) => {
        if (quota[key] === 0) {
          const donor = keys.reduce((a, b) => (quota[a] >= quota[b] ? a : b));
          if (quota[donor] > 1) { quota[donor]--; quota[key] = 1; }
        }
      });
    }
    return quota;
  }

  /* One plain question record shape everywhere:
     { id, topic, marks, paper, qno, image, ep }                    */
  function buildCourseIndex(records) {
    const byTopic = {};
    const byId = {};
    (records || []).forEach((record) => {
      if (!record || !record.id || byId[record.id]) return;
      byId[record.id] = record;
      (byTopic[record.topic] = byTopic[record.topic] || []).push(record);
    });
    return { byTopic, byId };
  }

  /* IGCSE pools from the two normalizer passes (audit F2). Rows are
     plain snapshots: { id, bank, canonical, modularUnit, marks, paper,
     qno, image, paperCode }. linearTopics = Set of Linear catalog
     topic names. Returns { linear, 'modular-1', 'modular-2' } indexes. */
  /* Unit-own topics (owner request 2026-11-27): Unit 1 and Unit 2 are
     separate courses, so a topic listed in BOTH units must not hand
     one unit the other unit's questions. A question from a real
     modular paper (4WM1 / 4WM2, modular_force_unit) always stays in
     its own unit. A Linear-paper question of a dual-listed topic goes
     to its home unit, EXCEPT where its content is examined in the
     other unit's papers. The rules below come from the real 4WM
     papers: Unit 2 asks the trig-graph and gradient/tangent
     questions of "Graphs of Functions" (e.g. y = a sin(x + b) + c is
     May 2025 4WM2HR Q23), Unit 1 asks plotting from a table and
     matching graph shapes. */
  const UNIT_CONTENT_RULES = [
    { topic: "Graphs of Functions", unit: "Unit 2", test: /\b(sin|cos|tan)\b|gradient|tangent/i, unless: /Here are (\w+ )?graphs/i }
  ];

  function modularUnitFor(row) {
    if (row.forcedUnit) return row.forcedUnit;
    const text = String(row.text || "");
    const rule = UNIT_CONTENT_RULES.find((entry) => entry.topic === row.canonical && entry.test.test(text) && !(entry.unless && entry.unless.test(text)));
    return rule ? rule.unit : row.modularUnit;
  }

  function indexFromPasses(linearRows, modularRows, linearTopics) {
    const toRecord = (row) => ({
      id: row.id,
      topic: row.canonical,
      marks: Number(row.marks || 0),
      paper: row.paper || "",
      qno: Number(row.qno || 0),
      image: row.image || "",
      ocr: row.image ? String(row.text || "") : "",
      text: row.image ? "" : String(row.text || ""),
      ep: row.paperCode === "EP"
    });
    // 2026-11-29: Linear uses the 60 lessons too - a question goes to its lesson's topic.
    const linear = (linearRows || [])
      .filter((row) => row.bank === "all")
      .map((row) => (row.lessonTopic ? { ...row, canonical: row.lessonTopic } : row))
      .filter((row) => linearTopics.has(row.canonical))
      .map(toRecord);
    const modular = { "Unit 1": [], "Unit 2": [] };
    (modularRows || []).forEach((row) => {
      if (row.bank !== "all") return;
      // 2026-11-28: a question with a lesson (ELITE_MODULAR_LESSONS) goes to that lesson and unit.
      const bucket = modular[row.lessonUnit || modularUnitFor(row)];
      if (bucket) bucket.push(toRecord(row.lessonTopic ? { ...row, canonical: row.lessonTopic } : row));
    });
    return {
      linear: buildCourseIndex(linear),
      "modular-1": buildCourseIndex(modular["Unit 1"]),
      "modular-2": buildCourseIndex(modular["Unit 2"])
    };
  }

  /* IAL pools: the course data file's own questions, primary topic
     only (the site's settled IAL counts are primary-topic sums). */
  function ialIndex(questions) {
    const records = (questions || []).map((q) => ({
      id: q.id,
      topic: q.primaryTopicName || q.topicName || "",
      marks: Number(q.marks || 0),
      paper: q.paper || "",
      qno: Number(q.qNo || 0),
      image: q.image || "",
      /* Same crop hint text the mock exam passes for IAL papers. */
      ocr: [q.id, q.paper, q.primaryTopicName || q.topicName || "", ...(q.topicNames || []), `Question ${q.qNo}`, `${q.marks} marks`].join(" "),
      text: "",
      ep: false
    }));
    const index = buildCourseIndex(records);
    index.solutions = {};
    (questions || []).forEach((q) => {
      index.solutions[q.id] = { steps: Array.isArray(q.steps) ? q.steps : [], finalAnswer: q.finalAnswer || "" };
    });
    return index;
  }

  /* Default question count: two per topic, at least 4, at most 30 -
     but never fewer than one per topic (every topic must appear). */
  function defaultCount(completedTopics) {
    const n = Math.max(0, Number(completedTopics || 0));
    if (!n) return 0;
    return Math.min(MAX_COUNT, Math.max(n, Math.min(30, Math.max(4, 2 * n))));
  }

  /* ---- Recency plan (owner rule 2026-11-27) ----------------------
     Each tick carries the lesson date. When an assignment is built,
     the topics are ranked by that date: the newest lesson date gets
     the biggest share of the questions, the one before it a smaller
     share, and so on down to the oldest - but every topic keeps at
     least ONE question (whenever the count allows one per topic).
     Topics taught on the same day share the same weight.
     Weights fall linearly with the date rank: with 4 lesson dates
     the weights are 4, 3, 2, 1, so 10 questions split 4 / 3 / 2 / 1
     (the owner's own example). A topic's share never exceeds the
     questions its pool holds; the spare goes to the others. */
  function recencyWeights(topics, topicDates) {
    const dateOf = (topic) => String((topicDates && topicDates[topic]) || "");
    const dates = [...new Set((topics || []).map(dateOf))].sort().reverse(); // newest first, undated last
    return Object.fromEntries((topics || []).map((topic) => [topic, dates.length - dates.indexOf(dateOf(topic))]));
  }

  /* Returns { plan: {topic: n}, order: [topics newest first], weights }.
     poolSizes caps each topic; topics with an empty pool get 0. */
  function planQuestions({ topics, topicDates = {}, count, poolSizes = {}, weighting = "recent" }) {
    const usable = (topics || []).filter((topic) => (poolSizes[topic] || 0) > 0);
    const weights = weighting === "even"
      ? Object.fromEntries(usable.map((topic) => [topic, 1]))
      : recencyWeights(usable, topicDates);
    const total = Math.max(0, Math.min(MAX_COUNT, Math.floor(Number(count || 0))));
    const plan = usable.length ? apportion(weights, total, poolSizes) : {};
    const order = [...(topics || [])].sort((a, b) =>
      String((topicDates || {})[b] || "").localeCompare(String((topicDates || {})[a] || "")) ||
      (topics || []).indexOf(a) - (topics || []).indexOf(b));
    order.forEach((topic) => { if (plan[topic] === undefined) plan[topic] = 0; });
    return { plan, order, weights };
  }

  function estimateMinutes(totalMarks) {
    return Math.round(Number(totalMarks || 0) * MINUTES_PER_MARK);
  }

  /* Topic-by-topic picker. Each topic gets exactly its quota (the
     teacher's per-lesson plan) whenever its pool allows: a topic that
     still owes questions always goes before one that is done. Inside
     a topic the order is freshFirst's, so every unsent question has
     the same chance and an already-sent one is reused only when the
     unsent ones run out. (Until 2026-12-18 a topic x level quota
     steered the pick: it forced one question of every level into the
     paper, so a lesson's only medium or hard question came back in
     almost every assignment - Pure 1 Polynomials 2026 Jun Q6 was in
     100% of them. The paper is still printed easiest first.) When a
     marks target is set, only questions that FIT the remaining marks
     are eligible, so the total can never overshoot. `state.total`
     carries the running marks. */
  function greedyPick(poolByTopic, topicQuota, want, targetMarks, state, rng, usedAt) {
    const topics = Object.keys(poolByTopic);
    const queue = Object.fromEntries(topics.map((topic) => [topic, freshFirst(poolByTopic[topic], rng, usedAt)]));
    const pickedTopic = Object.fromEntries(topics.map((topic) => [topic, 0]));
    const picked = [];
    while (picked.length < want) {
      if (targetMarks && picked.length && state.total >= targetMarks) break;
      const remaining = targetMarks ? targetMarks - state.total : Infinity;
      const fits = (q) => !targetMarks || Number(q.marks || 0) <= remaining;
      const candidates = [];
      topics.forEach((topic) => {
        const at = queue[topic].findIndex(fits);
        if (at < 0) return;
        candidates.push({
          topic, at,
          need: (topicQuota[topic] || 0) - pickedTopic[topic],
          fresh: !wasUsed(usedAt, queue[topic][at].id),
          key: rng()
        });
      });
      if (!candidates.length) break;
      const owed = candidates.filter((c) => c.need > 0);
      const choices = owed.length ? owed : candidates;
      choices.sort((a, b) => (b.need - a.need) || (Number(b.fresh) - Number(a.fresh)) || (a.key - b.key));
      const best = choices[0];
      const question = queue[best.topic].splice(best.at, 1)[0];
      picked.push(question);
      state.total += Number(question.marks || 0);
      pickedTopic[best.topic] += 1;
    }
    return picked;
  }

  /* Exam order (exam.js orderPaper): easier first, then by original
     question number, with a jitter tie-break. */
  function examOrder(questions, bands, rng) {
    const jitter = new Map(questions.map((q) => [q.id, rng()]));
    return [...questions].sort((a, b) =>
      LEVEL_RANK[questionLevel(a.marks, bands)] - LEVEL_RANK[questionLevel(b.marks, bands)] ||
      Number(a.qno || 0) - Number(b.qno || 0) ||
      jitter.get(a.id) - jitter.get(b.id)
    );
  }

  /* The selection itself. byTopic: { topic: [records] } for ONE course.
     topics: the student's completed topic names for that course.
     Selection is random from those topics, fresh first (owner request
     2026-12-18, replacing the earlier "repetition across assignments
     is fine" design): usedAt (usedQuestionMap of the student's - or
     the group's - saved records) holds every question already sent,
     and those wait until a lesson has no unsent question left; then
     the ones sent longest ago come back first, and a "repeat" warning
     names the lessons. Within ONE assignment a question never repeats:
     the picker splices each picked question out of its lesson's queue.
     Without a plan, topic quotas are EVEN across the completed topics
     (each taught topic gets equal practice weight), capped by pool
     size with the leftover redistributed. Returns { picked,
     totalMarks, warnings, perTopic, repeated }. */
  function selectAssignment({ byTopic, topics, count, targetMarks = 0, includeEP = true, bands = BANDS.igcse, rng = Math.random, plan = null, usedAt = null }) {
    /* A per-topic plan (recency plan, possibly edited by the teacher)
       fixes how many questions each topic gets; the count is then
       the plan's total. Topics planned at 0 are left out. */
    if (plan) {
      topics = (topics || []).filter((topic) => Number(plan[topic] || 0) > 0);
      count = topics.reduce((sum, topic) => sum + Math.max(0, Math.floor(Number(plan[topic] || 0))), 0);
    }
    const wanted = Math.max(0, Math.min(MAX_COUNT, Math.floor(Number(count || 0))));
    const target = Math.max(0, Math.floor(Number(targetMarks || 0)));
    const warnings = [];
    const pool = {};
    (topics || []).forEach((topic) => {
      const all = (byTopic && byTopic[topic]) || [];
      const eligible = includeEP ? all : all.filter((q) => !q.ep);
      if (!all.length) {
        warnings.push({ type: "empty-topic", topic, message: `No bank questions for "${topic}" yet - it contributes nothing this time.` });
        return;
      }
      if (!eligible.length) {
        warnings.push({ type: "ep-only-topic", topic, message: `"${topic}" only has practice questions, which are switched off.` });
        return;
      }
      pool[topic] = eligible;
    });

    const present = Object.keys(pool);
    const poolSizes = Object.fromEntries(present.map((topic) => [topic, pool[topic].length]));
    const poolTotal = present.reduce((sum, topic) => sum + pool[topic].length, 0);

    // Even topic quotas: equal weight per completed topic, capped by
    // that topic's pool; topics that cannot reach their share are
    // flagged so the teacher is never surprised by a lopsided paper.
    const evenWeights = Object.fromEntries(present.map((topic) => [topic, 1]));
    const topicQuota = !present.length ? {}
      : plan ? Object.fromEntries(present.map((topic) => [topic, Math.min(poolSizes[topic], Math.max(0, Math.floor(Number(plan[topic] || 0))))]))
        : apportion(evenWeights, wanted, poolSizes);
    present.forEach((topic) => {
      if (plan) {
        if (Number(plan[topic] || 0) > pool[topic].length) {
          warnings.push({ type: "tiny-pool", topic, message: `Only ${pool[topic].length} bank question${pool[topic].length === 1 ? "" : "s"} for "${topic}" - it contributes all of them.` });
        }
        return;
      }
      const fairShare = present.length ? Math.floor(wanted / present.length) : 0;
      if (fairShare >= 2 && pool[topic].length < fairShare) {
        warnings.push({ type: "tiny-pool", topic, message: `Only ${pool[topic].length} bank question${pool[topic].length === 1 ? "" : "s"} for "${topic}" - fewer than an even share, so it contributes all of them.` });
      }
    });

    const state = { total: 0 };
    const picked = wanted && poolTotal
      ? greedyPick(pool, topicQuota, wanted, target, state, rng, usedAt)
      : [];

    if (wanted && picked.length < wanted) {
      warnings.push({ type: "shortfall", message: `Only ${picked.length} of the ${wanted} requested questions could be picked from the completed topics (the topics hold ${poolTotal} questions in total).` });
    }
    if (target && picked.length && state.total < target) {
      warnings.push({ type: "marks-shortfall", message: `The paper totals ${state.total} of the ${target}-mark target - no more questions fit without going over.` });
    }
    /* Repeats happen only when a lesson has no unsent question left
       (or, with a marks target, none left that fits): say which. */
    const repeated = picked.filter((q) => wasUsed(usedAt, q.id));
    if (repeated.length) {
      const lessons = [...new Set(repeated.map((q) => q.topic))];
      const many = repeated.length !== 1;
      warnings.push({
        type: "repeat",
        topics: lessons,
        count: repeated.length,
        message: `${repeated.length} question${many ? "s" : ""} from ${lessons.join(", ")} ${many ? "were" : "was"} sent before: ${lessons.length === 1 ? "that lesson has" : "those lessons have"} no unsent question left${target ? " that fits the marks target" : ""}, so the ${many ? "ones" : "one"} sent longest ago came back.`
      });
    }

    const perTopic = {};
    picked.forEach((q) => { perTopic[q.topic] = (perTopic[q.topic] || 0) + 1; });
    return {
      picked: examOrder(picked, bands, rng),
      totalMarks: state.total,
      warnings,
      perTopic,
      repeated: repeated.length
    };
  }

  function makeRecord({ topics, picked, count, targetMarks, includeEP, layout, audience, origin, sessionDate, now, date, weighting }) {
    const totalMarks = (picked || []).reduce((sum, q) => sum + Number(q.marks || 0), 0);
    /* How many questions each topic actually got - shown in the
       history so the teacher sees the recency split at a glance. */
    const plan = {};
    (picked || []).forEach((q) => { plan[q.topic] = (plan[q.topic] || 0) + 1; });
    /* Origin (Finish & send homework): emitted only for a session
       generation with a date-shaped session date; plain generations
       stay byte-identical to before (fields absent, the sanitizer
       resolves absence exactly like a pre-feature record). */
    const session = origin === "session" && typeof sessionDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sessionDate)
      ? { origin: "session", sessionDate }
      : {};
    return {
      id: `asg-${Number(now || Date.now()).toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Number(now || Date.now()),
      date: date || "",
      topics: [...(topics || [])],
      questionIds: (picked || []).map((q) => q.id),
      count: Number(count || (picked || []).length),
      targetMarks: Number(targetMarks || 0),
      totalMarks,
      estMinutes: estimateMinutes(totalMarks),
      includeEP: Boolean(includeEP),
      layout: layoutFor(layout).key,
      plan,
      ...(weighting === "even" || weighting === "recent" ? { weighting } : {}),
      ...(audience && audience.type === "group" && audience.groupName
        ? { audience: { type: "group", groupName: String(audience.groupName).trim().slice(0, 80) } }
        : {}),
      ...session
    };
  }

  /* --------------------------------------------------- share links -- */
  /* The public assignment page (assignment.html) renders a student
     copy from URL parameters alone - no login, no Firestore. The URL
     carries only ids + display facts; marks, time and topics are
     derived from the bank by studentPaperModel, never trusted from
     the link (plan audits W5/X3). Bank ids contain no commas
     (verified across all 7 courses), so comma-joining is safe. */
  const SHARE_MAX_IDS = 40;
  const SHARE_NAME_CAP = 80;

  function cleanShareName(value) {
    /* Control chars out, angle brackets out (the value lands in HTML
       on the public page - escaped there too, but belt and braces),
       whitespace collapsed, capped. */
    return String(value || "").replace(/[\u0000-\u001F\u007F<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, SHARE_NAME_CAP);
  }

  function buildShareQuery(record, { courseId, name } = {}) {
    const params = new URLSearchParams();
    params.set("c", String(courseId || ""));
    const layout = recordLayout(record || {});
    if (layout !== DEFAULT_LAYOUT) params.set("l", layout);
    const displayName = cleanShareName(name || "");
    if (displayName) params.set("n", displayName);
    if (record && /^\d{4}-\d{2}-\d{2}$/.test(record.date || "")) params.set("d", record.date);
    params.set("q", ((record && record.questionIds) || []).join(","));
    return params.toString();
  }

  function buildShareUrl(base, record, opts) {
    const cleanBase = String(base || "assignment.html");
    return `${cleanBase}${cleanBase.includes("?") ? "&" : "?"}${buildShareQuery(record, opts)}`;
  }

  /* Strict parse of an untrusted link: unknown course or zero ids is
     an error object (the page shows a clean error, never a blank);
     layout/name/date fall back to safe values; ids are deduped and
     capped. */
  function parseShareQuery(search, validCourseIds) {
    let params;
    try { params = new URLSearchParams(String(search || "")); } catch (error) { return { error: "That assignment link could not be read." }; }
    const courseId = params.get("c") || "";
    if (!courseId || (validCourseIds && !validCourseIds.includes(courseId))) {
      return { error: "That assignment link does not name a course on this site." };
    }
    const seen = new Set();
    const questionIds = [];
    String(params.get("q") || "").split(",").forEach((raw) => {
      const id = raw.trim().slice(0, 200);
      if (id && !seen.has(id)) { seen.add(id); questionIds.push(id); }
    });
    const capped = questionIds.slice(0, SHARE_MAX_IDS);
    if (!capped.length) return { error: "That assignment link does not include any questions." };
    const dateRaw = params.get("d") || "";
    return {
      courseId,
      layout: layoutFor(params.get("l") || "").key,
      name: cleanShareName(params.get("n") || ""),
      date: /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : "",
      questionIds: capped
    };
  }

  /* The public page's render model - the privacy boundary (audit X3).
     Only display fields are copied out of the bank index; the IAL
     index's inline solutions and every other bank internal never
     enter the model. Totals are recomputed from the questions
     actually found; unknown ids are counted as missing. */
  function studentPaperModel(index, decoded) {
    const questions = [];
    ((decoded && decoded.questionIds) || []).forEach((id) => {
      const q = index && index.byId ? index.byId[id] : null;
      if (!q) return;
      questions.push({ id: q.id, topic: q.topic || "", marks: Number(q.marks || 0), paper: q.paper || "", qno: Number(q.qno || 0), image: q.image || "" });
    });
    const topics = [];
    questions.forEach((q) => { if (q.topic && !topics.includes(q.topic)) topics.push(q.topic); });
    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
    const requested = ((decoded && decoded.questionIds) || []).length;
    return {
      name: (decoded && decoded.name) || "",
      courseId: (decoded && decoded.courseId) || "",
      layout: layoutFor(decoded && decoded.layout).key,
      date: (decoded && decoded.date) || "",
      questions,
      topics,
      totalMarks,
      estMinutes: estimateMinutes(totalMarks),
      requested,
      missing: requested - questions.length
    };
  }

  function topicsSummary(topics, max = 3) {
    const list = (topics || []).filter(Boolean);
    if (!list.length) return "";
    if (list.length <= max) return list.join(", ");
    return `${list.slice(0, max).join(", ")} +${list.length - max} more`;
  }

  /* Group topic math (pure). members = [{ name, enrolled, topics }].
     Only enrolled members count. Enrolled members with zero ticked
     topics are EXCLUDED from the intersection (they would empty it
     by definition) and reported by name, so the teacher sees exactly
     who is holding the group back (audit X4). */
  function groupTopicIntersection(members) {
    const enrolled = (members || []).filter((m) => m && m.enrolled);
    const included = enrolled.filter((m) => (m.topics || []).length > 0);
    const excluded = enrolled.filter((m) => !(m.topics || []).length);
    let topics = [];
    if (included.length) {
      topics = [...(included[0].topics || [])];
      for (let i = 1; i < included.length; i++) {
        const set = new Set(included[i].topics || []);
        topics = topics.filter((t) => set.has(t));
      }
    }
    return { topics, included: included.map((m) => m.name), excluded: excluded.map((m) => m.name) };
  }

  function groupTopicUnion(members) {
    const enrolled = (members || []).filter((m) => m && m.enrolled);
    const included = enrolled.filter((m) => (m.topics || []).length > 0);
    const excluded = enrolled.filter((m) => !(m.topics || []).length);
    const topics = [];
    enrolled.forEach((m) => (m.topics || []).forEach((t) => { if (!topics.includes(t)) topics.push(t); }));
    return { topics, included: included.map((m) => m.name), excluded: excluded.map((m) => m.name) };
  }

  /* The same intersection over TODAY's ticked topics only (Finish &
     send homework, ASSIGNMENT_PLAN §14-§16): members carry a
     `todayTopics` list next to their all-completed `topics`; the
     group math is re-run over that list so the inclusion/exclusion
     reporting behaves identically. */
  function groupTodayIntersection(members) {
    const rekeyed = (members || []).map((m) => ({ ...m, topics: (m && m.todayTopics) || [] }));
    return groupTopicIntersection(rekeyed);
  }

  /* Finish & send scope precedence (plan audit S5): the group
     switch, when on, always wins - group homework is built from
     today's common topics whatever the scope radio says. Otherwise
     the scope decides. Pure and dumb on purpose (audit T1): the
     modal owns the nothing-ticked-today forcing, this helper only
     resolves. Returns the effective topic list. */
  function sessionTopics({ scope, completedTopics, todayTopics, groupToday, groupTopics } = {}) {
    if (groupToday) return [...(groupTopics || [])];
    if (scope === "today") return [...(todayTopics || [])];
    return [...(completedTopics || [])];
  }

  const Core = {
    LEVELS, BANDS, MINUTES_PER_MARK, MAX_COUNT,
    LAYOUTS, LAYOUT_KEYS, DEFAULT_LAYOUT, layoutFor, layoutOptions,
    spaceMm, recordLayout, effectiveLayoutKey,
    questionLevel, mulberry32, shuffle, randomSeed, usedQuestionMap, wasUsed, freshFirst,
    apportion, buildCourseIndex,
    indexFromPasses, ialIndex, defaultCount, estimateMinutes,
    recencyWeights, planQuestions, modularUnitFor, UNIT_CONTENT_RULES,
    selectAssignment, makeRecord,
    SHARE_MAX_IDS, cleanShareName, buildShareQuery, buildShareUrl,
    parseShareQuery, studentPaperModel, topicsSummary,
    groupTopicIntersection, groupTopicUnion, groupTodayIntersection,
    sessionTopics
  };
  root.EliteAssignmentCore = Core;

  /* ------------------------------------------------------- browser layer */
  /* Everything below needs the DOM / network; headless tests use Core. */
  if (!root.document || !root.EliteRuntime) return;

  const ACore = (root.EliteLessonTracker && root.EliteLessonTracker.core) || null;
  const COURSE_META = {
    linear: { label: "IGCSE Linear 4MA1", family: "igcse" },
    "modular-1": { label: "IGCSE Modular Unit 1", family: "igcse" },
    "modular-2": { label: "IGCSE Modular Unit 2", family: "igcse" },
    wma11: { label: "IAL Pure 1 WMA11", family: "ial", global: "WMA11_QUESTIONS", script: "ial/wma11/wma11-data.js?v=20261020fig" },
    wma12: { label: "IAL Pure 2 WMA12", family: "ial", global: "WMA12_QUESTIONS", script: "ial/wma12/wma12-data.js?v=20261020fig" },
    wma13: { label: "IAL Pure 3 WMA13", family: "ial", global: "WMA13_QUESTIONS", script: "ial/wma13/wma13-data.js?v=wma13-20261205bank" },
    wme01: { label: "IAL Mechanics 1 WME01", family: "ial", global: "WME01_QUESTIONS", script: "ial/wme01/wme01-data.js?v=20261222bank" }
  };

  const bankCache = new Map();   // courseId -> index (buildCourseIndex + solutions?)
  let igcseIndexes = null;       // { linear, modular-1, modular-2 }
  let solutionsCache = null;     // window.SOLUTION_DATA (IGCSE)
  let answersCache = null;       // window.ELITE_ANSWER_INDEX (fallback)
  const contexts = new Map();    // "studentId|courseId" -> section ctx
  let modalState = null;         // { ctx, index, availability }
  let previewState = null;       // { ctx, record, variant, index, shareCtx, layoutKey }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function loadScript(src, id) {
    return root.EliteRuntime.loadScript(src, { id });
  }

  function snapshotRows() {
    return (root.QUESTION_DATA || []).map((q) => ({
      id: q.id,
      bank: q.bank,
      canonical: q.canonical_topic || q.topic,
      modularUnit: q.modular_unit || "",
      forcedUnit: q.modular_force_unit || "",
      lessonTopic: q.modular_lesson ? q.modular_topic : "",
      lessonUnit: q.modular_lesson ? q.modular_unit : "",
      text: q.question_text || "",
      marks: q.marks,
      paper: q.paper,
      qno: q.question,
      image: q.image,
      paperCode: q.paper_code
    }));
  }

  /* Two-pass bank load (plan audit F2/F3/G1): the normalizer filters
     and stamps by the ACTIVE pathway, so Linear and Modular pools must
     be captured in separate passes over fresh data, with unique script
     ids (loadScript dedupes by id) and the page globals restored
     afterwards. Whole-or-nothing: any failure rejects, nothing partial
     is cached. */
  async function loadIgcseIndexes() {
    if (igcseIndexes) return igcseIndexes;
    const saved = {
      QUESTION_DATA: root.QUESTION_DATA,
      SITE_META: root.SITE_META,
      TOPIC_CATALOG: root.TOPIC_CATALOG,
      TOPIC_ORDER_MAP: root.TOPIC_ORDER_MAP,
      TOPIC_UNIT_MAP: root.TOPIC_UNIT_MAP,
      ELITE_PATHWAY: root.ELITE_PATHWAY
    };
    try {
      delete root.ELITE_PATHWAY;
      await loadScript("questions-data.js?v=asg-q1", "asg-qdata-1");
      await loadScript("topic-normalizer.js?v=asg-n1lin", "asg-norm-1");
      const linearRows = snapshotRows();
      root.ELITE_PATHWAY = { mode: "modular", label: () => "Unit" };
      await loadScript("questions-data.js?v=asg-q2", "asg-qdata-2");
      await loadScript("topic-normalizer.js?v=asg-n2lin", "asg-norm-2");
      const modularRows = snapshotRows();
      const linearTopics = new Set((root.LINEAR_TOPIC_CATALOG || []).map((entry) => entry.topic));
      const indexes = Core.indexFromPasses(linearRows, modularRows, linearTopics);
      const u1 = Object.values(indexes["modular-1"].byTopic).reduce((n, list) => n + list.length, 0);
      const u2 = Object.values(indexes["modular-2"].byTopic).reduce((n, list) => n + list.length, 0);
      if (!u1 || !u2) throw new Error("The question bank loaded without its Modular questions.");
      igcseIndexes = indexes;
      return indexes;
    } finally {
      Object.entries(saved).forEach(([key, value]) => {
        if (value === undefined) delete root[key];
        else root[key] = value;
      });
    }
  }

  async function loadBank(courseId) {
    if (bankCache.has(courseId)) return bankCache.get(courseId);
    const meta = COURSE_META[courseId];
    if (!meta) throw new Error("Unknown course.");
    let index;
    if (meta.family === "igcse") {
      index = (await loadIgcseIndexes())[courseId];
      const lessons = root.EliteModularV7?.courses[courseId];
      if (lessons) index = Core.buildCourseIndex([...Object.values(index.byId), ...lessons.questions]);
    } else {
      if (!Array.isArray(root[meta.global])) {
        await loadScript(meta.script, `asg-ial-${courseId}`);
      }
      index = Core.ialIndex(root[meta.global] || []);
    }
    if (!index) throw new Error("The question bank could not be loaded for this course.");
    bankCache.set(courseId, index);
    return index;
  }

  async function loadSolutions() {
    if (solutionsCache) return solutionsCache;
    if (root.SOLUTION_DATA) { solutionsCache = root.SOLUTION_DATA; return solutionsCache; }
    await loadScript("solutions-data.js?v=asg-s1", "asg-solutions");
    solutionsCache = root.SOLUTION_DATA || {};
    return solutionsCache;
  }

  async function loadAnswers() {
    if (answersCache) return answersCache;
    if (root.ELITE_ANSWER_INDEX) { answersCache = root.ELITE_ANSWER_INDEX; return answersCache; }
    try {
      await loadScript("answer-index.js?v=asg-a1", "asg-answers");
      answersCache = root.ELITE_ANSWER_INDEX || {};
    } catch (error) {
      answersCache = {};
    }
    return answersCache;
  }

  async function ensureSolutionView() {
    if (root.EliteSolutionView && root.EliteSolutionView.render) return true;
    try {
      await loadScript("worked-solution.js?v=asg-w1", "asg-worked-solution");
      return Boolean(root.EliteSolutionView && root.EliteSolutionView.render);
    } catch (error) {
      return false;
    }
  }

  /* Availability summary for the settings modal: how many bank
     questions the topics offer in total, and how many of them this
     paper's audience was already sent (usedAt - fresh first). */
  function availability(index, topics, includeEP, usedAt) {
    let total = 0;
    let sent = 0;
    (topics || []).forEach((topic) => {
      (index.byTopic[topic] || []).forEach((q) => {
        if (!includeEP && q.ep) return;
        total += 1;
        if (Core.wasUsed(usedAt, q.id)) sent += 1;
      });
    });
    return { total, sent };
  }

  function availabilityText(avail, who) {
    return `${avail.total} bank questions across these topics${avail.sent
      ? ` · ${avail.sent} already sent to ${who} - those come back only when a lesson has no unsent question left`
      : ""}.`;
  }

  /* Fresh first (owner request 2026-12-18): what this paper's
     audience was already sent in this course. A student paper counts
     the student's own records plus his group's records; a group paper
     counts every enrolled member's own records plus the group's. */
  function recordList(map) {
    return Object.values(map || {}).filter((record) => record && Array.isArray(record.questionIds));
  }

  function groupRecordsOf(share, groupName) {
    if (!share) return {};
    if (share.groupRecordsFor) return share.groupRecordsFor(groupName) || {};
    const norm = (value) => (ACore && ACore.normName ? ACore.normName(value || "") : String(value || "").trim().toLowerCase());
    return norm(groupName) && norm(groupName) === norm(share.groupName) ? (share.groupRecords || {}) : {};
  }

  function studentUsedAt(ctx) {
    return Core.usedQuestionMap([
      ...recordList(ctx && ctx.doc && ctx.doc.assignments),
      ...recordList(ctx && ctx.share && ctx.share.groupRecords)
    ]);
  }

  function groupUsedAt(share, groupName, members) {
    const records = [];
    (members || []).forEach((m) => { if (m && m.enrolled) records.push(...recordList(m.history)); });
    records.push(...recordList(groupRecordsOf(share, groupName)));
    return Core.usedQuestionMap(records);
  }

  /* The open modal's audience: the group generator's chosen group,
     a session homework routed to the group, or the student. */
  function currentAudience() {
    if (!modalState) return { usedAt: null, who: "this student" };
    const { ctx } = modalState;
    if (modalState.kind === "group") {
      const members = ((ctx.share && ctx.share.members) || []).filter((m) => (ACore ? ACore.normName(m.groupName || "") : "") === modalState.groupKey);
      return { usedAt: groupUsedAt(ctx.share, modalState.groupName, members), who: modalState.groupName || "this group" };
    }
    if (modalState.session && modalState.groupToday && modalState.group) {
      return { usedAt: groupUsedAt(ctx.share, modalState.group.name, modalState.group.members), who: modalState.group.name || "this group" };
    }
    return { usedAt: studentUsedAt(ctx), who: ctx.name || "this student" };
  }

  function refreshAudience() {
    if (!modalState) return;
    const audience = currentAudience();
    modalState.usedAt = audience.usedAt;
    modalState.who = audience.who;
  }

  /* Saved-toast tail: when the audience already had papers and none
     of the new questions repeats, say so (a repeat has its own
     warning toast). */
  function freshToastNote(result, usedAt, who) {
    if (!result || result.repeated || !usedAt || !Object.keys(usedAt).length) return "";
    return ` - none sent to ${who} before`;
  }

  /* Student mock (owner request 2026-11-27): the real Random Mock
     builder (exam.html), pre-set to this course, this student's taught
     topics and their lesson dates; exam.js weights the topics by date. */
  const MOCK_COURSE_QUERY = {
    linear: { pathway: "linear" },
    "modular-1": { pathway: "modular", unit: "Unit 1" },
    "modular-2": { pathway: "modular", unit: "Unit 2" },
    wma11: { pathway: "pure", course: "wma11" },
    wma12: { pathway: "pure", course: "wma12" },
    wma13: { pathway: "pure", course: "wma13" },
    wme01: { pathway: "pure", course: "wme01" }
  };

  function studentMockUrl(ctx) {
    const dates = tickDates(ctx.doc);
    const topics = (ctx.completedTopics || []).filter((topic) => topic in dates)
      .sort((a, b) => String(dates[b]).localeCompare(String(dates[a])));
    const params = new URLSearchParams(MOCK_COURSE_QUERY[ctx.courseId] || {});
    params.set("mode", "random");
    params.set("topics", topics.join("|"));
    params.set("dates", topics.map((topic) => dates[topic] || "").join("|"));
    params.set("student", String(ctx.name || "").slice(0, 80));
    return `exam.html?${params.toString()}`;
  }

  /* ------------------------------------------------------------ section */

  function renderSection(container, ctx) {
    if (!container || !ctx) return;
    const key = `${ctx.studentId}|${ctx.courseId}`;
    contexts.set(key, ctx);
    const records = Object.values((ctx.doc && ctx.doc.assignments) || {})
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const completed = (ctx.completedTopics || []).length;
    const share = ctx.share || null;
    const groupRecords = share
      ? Object.values(share.groupRecords || {}).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      : [];
    const itemHtml = (record, group) => {
      /* Follow-up (§28.7): the status chip (Open / Awaiting return /
         Returned / Checked, stamps in the title) and the two step
         toggles. State comes from tracker Core's followUpState -
         the record itself is only ever changed through the API. */
      const followState = ACore && ACore.followUpState ? ACore.followUpState(record) : null;
      const followLabels = { open: "Open", awaiting: "Awaiting return", returned: "Returned", checked: "Checked" };
      const followTitle = followState ? [
        followState.sentDate ? `Sent ${formatDate(followState.sentDate)}` : "",
        followState.returnedDate ? `Returned ${formatDate(followState.returnedDate)}` : "",
        followState.checkedDate ? `Checked ${formatDate(followState.checkedDate)}` : ""
      ].filter(Boolean).join(" · ") : "";
      const followStatus = followState ? followState.key : "open";
      return `
        <li class="lt-assign-item">
          <div class="lt-assign-meta">
            <b>${escapeHtml(formatDate(record.date))}</b>
            <span>${record.questionIds.length} questions &middot; ${record.totalMarks} marks &middot; about ${record.estMinutes} min &middot; ${escapeHtml(Core.LAYOUTS[Core.recordLayout(record)].label)}</span>
            ${record.origin === "session" ? `<span class="lt-chip is-on">Session homework</span>` : ""}
            ${followState ? `<span class="lt-follow-chip is-${followState.key}"${followTitle ? ` title="${escapeHtml(followTitle)}"` : ""}>${escapeHtml(followLabels[followState.key] || "Open")}${followState.key === "checked" && followState.score !== null && followState.score !== undefined ? ` &middot; ${escapeHtml(ACore.formatScore ? ACore.formatScore(followState.score) : String(followState.score))}/${followState.totalMarks}` : ""}</span>` : ""}
            <span class="lt-muted">${escapeHtml((record.topics || []).join(", "))}</span>
          </div>
          <div class="lt-assign-actions">
            ${group
              ? `<button type="button" class="lt-btn is-small" data-asg-open-group="${escapeHtml(key)}|${escapeHtml(record.id)}|student">Student copy</button>
                 <button type="button" class="lt-btn is-small" data-asg-open-group="${escapeHtml(key)}|${escapeHtml(record.id)}|teacher">Teacher copy</button>`
              : `<button type="button" class="lt-btn is-small" data-asg-open="${escapeHtml(key)}|${escapeHtml(record.id)}|student">Student copy</button>
                 <button type="button" class="lt-btn is-small" data-asg-open="${escapeHtml(key)}|${escapeHtml(record.id)}|teacher">Teacher copy</button>`}
            ${ctx.followUp ? `
            <button type="button" class="lt-chip lt-follow-toggle${followStatus === "returned" || followStatus === "checked" ? " is-on" : ""}" data-asg-follow${group ? "-group" : ""}="${escapeHtml(key)}|${escapeHtml(record.id)}|returned" title="Mark as returned (or step back)">Returned</button>
            <button type="button" class="lt-chip lt-follow-toggle${followStatus === "checked" ? " is-on" : ""}" data-asg-follow${group ? "-group" : ""}="${escapeHtml(key)}|${escapeHtml(record.id)}|checked" title="Mark as checked (or step back)">Checked</button>` : ""}
            ${ctx.setScore && followStatus === "checked" ? `<label class="lt-score-field">Score <input type="number" inputmode="decimal" min="0" max="${record.totalMarks}" step="0.5" data-asg-score${group ? "-group" : ""}="${escapeHtml(key)}|${escapeHtml(record.id)}" value="${followState && followState.score !== null && followState.score !== undefined ? escapeHtml(ACore.formatScore ? ACore.formatScore(followState.score) : String(followState.score)) : ""}" aria-label="Score out of ${record.totalMarks}"> / ${record.totalMarks}</label>` : ""}
            ${!group && ctx.setMarking && followStatus === "checked" ? `<button type="button" class="lt-chip asg-mark-chip${followState && followState.missed ? " is-on" : ""}" data-asg-mark="${escapeHtml(key)}|${escapeHtml(record.id)}" title="Pick the questions the student got wrong - they feed Lessons to revisit">&#9998; ${followState && followState.missed ? `${followState.missed.length} wrong of ${record.questionIds.length}` : "Mark questions"}</button>` : ""}
            ${share ? `<button type="button" class="lt-btn is-small is-gold" data-asg-share${group ? "-group" : ""}="${escapeHtml(key)}|${escapeHtml(record.id)}">Share</button>` : ""}
          </div>
        </li>`;
    };
    const todayTopics = ctx.todayTopics || [];
    const mockUrl = completed ? studentMockUrl(ctx) : "";
    const dated = Object.entries(tickDates(ctx.doc)).sort((a, b) => String(b[1]).localeCompare(String(a[1])));
    container.innerHTML = `
      <div class="lt-mock-card">
        <div class="lt-mock-text">
          <span class="lt-kicker">Student mock</span>
          <h3>Mock exam for ${escapeHtml(ctx.name)}</h3>
          <p>${completed
            ? `Opens the Random Mock builder with ${escapeHtml(ctx.name)}'s ${completed} taught topic${completed === 1 ? "" : "s"} only. The newest lessons get the most questions and every older topic keeps at least one${dated.length ? ` (newest: <b>${escapeHtml(dated[0][0])}</b>)` : ""}. Same paper, timer, levels, Version B, answer key and PDF as every mock.`
            : "Tick the lessons this student has taken, then build a mock from them."}</p>
        </div>
        ${completed
          ? `<a class="lt-btn is-gold is-large" href="${escapeHtml(mockUrl)}" target="_blank" rel="noopener">Generate mock</a>`
          : `<button type="button" class="lt-btn is-gold is-large" disabled>Generate mock</button>`}
      </div>
      <div class="lt-assign-head">
        <h3>Homework sheets</h3>
        <div class="lt-assign-head-actions">
          <button type="button" class="lt-btn is-primary" data-asg-finish="${escapeHtml(key)}" ${completed ? "" : "disabled"}>
            Finish &amp; send homework
          </button>
          <button type="button" class="lt-btn" data-asg-generate="${escapeHtml(key)}" ${completed ? "" : "disabled"}>
            Homework sheet
          </button>
        </div>
      </div>
      <p class="lt-muted">${completed
        ? `Random questions from the ${completed} completed topic${completed === 1 ? "" : "s"} above, in the site's exam style - student copy and worked-solutions teacher copy.${todayTopics.length ? ` Ticked today: ${escapeHtml(todayTopics.join(", "))} - <b>Finish &amp; send homework</b> turns ${todayTopics.length === 1 ? "it" : "them"} into homework and opens the share panel.` : ""}`
        : "Tick at least one lesson above, then generate a practice assignment from the completed topics."}</p>
      ${records.length ? `<ul class="lt-assign-list">${records.map((record) => itemHtml(record, false)).join("")}</ul>` : `<p class="lt-muted">No assignments generated yet for this course.</p>`}
      ${share && share.groupName ? `
      <div class="lt-assign-group">
        <div class="lt-assign-head">
          <h4>Group: ${escapeHtml(share.groupName)}</h4>
          <button type="button" class="lt-btn is-small" data-asg-group-generate="${escapeHtml(key)}">Group assignment&hellip;</button>
        </div>
        <p class="lt-muted">One assignment for the whole group, from the topics everyone in the group has completed in this course. Share it to yourself and forward it into the group.</p>
        ${groupRecords.length ? `<ul class="lt-assign-list">${groupRecords.map((record) => itemHtml(record, true)).join("")}</ul>` : `<p class="lt-muted">No group assignments yet for this course.</p>`}
      </div>` : ""}`;
  }

  /* -------------------------------------------------------------- modal */

  function ensureChrome() {
    if (!document.getElementById("asgModal")) {
      const modal = document.createElement("div");
      modal.className = "lt-modal-backdrop asg-modal-backdrop";
      modal.id = "asgModal";
      modal.hidden = true;
      modal.innerHTML = `
        <div class="lt-modal asg-modal" role="dialog" aria-modal="true" aria-labelledby="asgModalTitle">
          <h3 id="asgModalTitle">Generate assignment</h3>
          <div id="asgModalBody"></div>
        </div>`;
      document.body.appendChild(modal);
      modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
    }
    if (!document.getElementById("asgPrintRoot")) {
      const rootEl = document.createElement("div");
      rootEl.id = "asgPrintRoot";
      rootEl.hidden = true;
      document.body.appendChild(rootEl);
    }
  }

  function closeModal() {
    const modal = document.getElementById("asgModal");
    if (modal) modal.hidden = true;
    modalState = null;
  }

  /* ---- question plan (recency weighting, editable per topic) ---- */

  function tickDates(doc) {
    const out = {};
    Object.entries((doc && doc.ticks) || {}).forEach(([topic, tick]) => { out[topic] = (tick && tick.date) || ""; });
    return out;
  }

  /* Group: a topic's lesson date is the latest date any counted
     member had it, so the group's newest lesson still weighs most. */
  function groupTickDates(members) {
    const out = {};
    (members || []).forEach((m) => Object.entries((m && m.topicDates) || {}).forEach(([topic, date]) => {
      if (!out[topic] || String(date) > out[topic]) out[topic] = String(date || "");
    }));
    return out;
  }

  function poolSizesFor(index, topics, includeEP) {
    return Object.fromEntries((topics || []).map((topic) => [topic,
      ((index && index.byTopic[topic]) || []).filter((q) => includeEP || !q.ep).length]));
  }

  function planBlockHtml() {
    return `
      <div class="asg-plan" id="asgPlan">
        <div class="asg-plan-head">
          <div>
            <strong>Question plan</strong>
            <span class="lt-muted">Newest lessons get more questions; every topic keeps at least one.</span>
          </div>
          <label class="asg-plan-mode"><span>Split</span>
            <select id="asgWeighting">
              <option value="recent" selected>Recent lessons weigh more</option>
              <option value="even">Even across topics</option>
            </select>
          </label>
        </div>
        <div class="asg-plan-table" role="table" aria-label="Questions per topic">
          <div class="asg-plan-row is-head" role="row"><span role="columnheader">Topic</span><span role="columnheader">Taught</span><span role="columnheader">In bank</span><span role="columnheader">Questions</span></div>
          <div id="asgPlanBody"></div>
        </div>
      </div>`;
  }

  function renderPlanRows() {
    const body = document.getElementById("asgPlanBody");
    if (!body || !modalState) return;
    const { planOrder = [], plan = {}, poolSizes = {}, sentSizes = {}, topicDates = {} } = modalState;
    const dates = [...new Set(planOrder.map((topic) => topicDates[topic] || ""))].filter(Boolean).sort().reverse();
    body.innerHTML = planOrder.map((topic) => {
      const date = topicDates[topic] || "";
      const pool = poolSizes[topic] || 0;
      const sent = Math.min(pool, sentSizes[topic] || 0);
      const n = plan[topic] || 0;
      const rank = date ? dates.indexOf(date) : -1;
      const tag = rank === 0 ? `<em class="asg-tag is-new">Newest</em>` : rank === dates.length - 1 && dates.length > 1 ? `<em class="asg-tag is-old">Oldest</em>` : "";
      /* Fresh first: how many of the lesson's questions were already
         sent; a plan above the unsent count means some will repeat. */
      const sentNote = pool && sent
        ? `<small class="asg-sent${pool - sent < n ? " is-short" : ""}" title="${escapeHtml(`${sent} of ${pool} already sent to ${modalState.who || "this student"}; ${pool - sent} not sent yet`)}">${sent === pool ? "all sent" : `${sent} sent`}</small>`
        : "";
      return `<div class="asg-plan-row${pool ? "" : " is-empty"}" role="row">
        <span class="asg-plan-topic" role="cell">${escapeHtml(topic)}</span>
        <span role="cell">${date ? escapeHtml(formatDate(date)) : "&ndash;"} ${tag}</span>
        <span role="cell">${pool || `<b class="asg-none">none</b>`}${sentNote}</span>
        <span class="asg-stepper" role="cell">
          <button type="button" data-plan-step="-1" data-plan-topic="${escapeHtml(topic)}" ${pool && n > 0 ? "" : "disabled"} aria-label="One fewer ${escapeHtml(topic)} question">&minus;</button>
          <b>${n}</b>
          <button type="button" data-plan-step="1" data-plan-topic="${escapeHtml(topic)}" ${pool && n < pool ? "" : "disabled"} aria-label="One more ${escapeHtml(topic)} question">+</button>
        </span>
      </div>`;
    }).join("");
    const total = Object.values(plan).reduce((sum, value) => sum + value, 0);
    const countEl = document.getElementById("asgCount");
    if (countEl && Number(countEl.value || 0) !== total && modalState.planEdited) countEl.value = total;
    const missing = planOrder.filter((topic) => (poolSizes[topic] || 0) > 0 && !(plan[topic] > 0));
    const warn = document.getElementById("asgPlanWarn");
    if (warn) {
      warn.hidden = !missing.length;
      warn.textContent = missing.length ? `${missing.length} topic${missing.length === 1 ? " has" : "s have"} no question at this count - raise the number of questions to at least ${planOrder.filter((t) => (poolSizes[t] || 0) > 0).length} so every topic appears.` : "";
    }
  }

  function recomputePlan() {
    if (!modalState) return;
    const ep = document.getElementById("asgEP");
    const countEl = document.getElementById("asgCount");
    const weightingEl = document.getElementById("asgWeighting");
    modalState.weighting = weightingEl ? weightingEl.value : "recent";
    modalState.poolSizes = poolSizesFor(modalState.index, modalState.topics, ep ? ep.checked : true);
    modalState.sentSizes = Object.fromEntries((modalState.topics || []).map((topic) => [topic,
      ((modalState.index && modalState.index.byTopic[topic]) || [])
        .filter((q) => ((ep ? ep.checked : true) || !q.ep) && Core.wasUsed(modalState.usedAt, q.id)).length]));
    const result = Core.planQuestions({
      topics: modalState.topics,
      topicDates: modalState.topicDates,
      count: countEl ? Number(countEl.value || 0) : Core.defaultCount(modalState.topics.length),
      poolSizes: modalState.poolSizes,
      weighting: modalState.weighting
    });
    modalState.plan = result.plan;
    modalState.planOrder = result.order;
    modalState.planEdited = false;
    renderPlanRows();
  }

  function wirePlan() {
    const body = document.getElementById("asgModalBody");
    if (!body || body.dataset.planWired) return;
    body.dataset.planWired = "1";
    body.addEventListener("click", (event) => {
      const step = event.target.closest("[data-plan-step]");
      if (!step || !modalState || !modalState.plan) return;
      const topic = step.dataset.planTopic;
      const next = (modalState.plan[topic] || 0) + Number(step.dataset.planStep);
      if (next < 0 || next > (modalState.poolSizes[topic] || 0)) return;
      const total = Object.values(modalState.plan).reduce((sum, value) => sum + value, 0) + Number(step.dataset.planStep);
      if (total > Core.MAX_COUNT) return;
      modalState.plan[topic] = next;
      modalState.planEdited = true;
      renderPlanRows();
    });
    body.addEventListener("change", (event) => {
      if (!modalState || !modalState.plan) return;
      if (event.target.id === "asgWeighting" || event.target.id === "asgEP") recomputePlan();
    });
    body.addEventListener("input", (event) => {
      if (modalState && modalState.plan && event.target.id === "asgCount") recomputePlan();
    });
  }

  /* The effective topic set for the open modal (plan audit S5/T7):
     session mode resolves through Core.sessionTopics so the scope
     radios, the group switch, the availability line and the picker
     can never disagree; plain mode is always the completed topics. */
  function effectiveTopics() {
    if (!modalState) return [];
    if (!modalState.session) return [...modalState.completedTopics];
    return Core.sessionTopics({
      scope: modalState.scope,
      completedTopics: modalState.completedTopics,
      todayTopics: modalState.todayTopics,
      groupToday: modalState.groupToday,
      groupTopics: modalState.group ? modalState.group.topics : []
    });
  }

  /* Refresh the modal's dynamic lines after a scope/group flip:
     topics line, availability (following the EP toggle), and the
     question count - reset to the new scope's default ONLY when the
     field still holds the previous scope's default (audit S6). */
  function refreshSessionLines() {
    if (!modalState) return;
    modalState.topics = effectiveTopics();
    refreshAudience();
    const topics = modalState.topics;
    const topicsEl = document.getElementById("asgTopicsLine");
    if (topicsEl) topicsEl.textContent = `${COURSE_META[modalState.ctx.courseId] ? COURSE_META[modalState.ctx.courseId].label : modalState.ctx.courseId} · from the topics: ${topics.join(", ")}`;
    const ep = document.getElementById("asgEP");
    const availEl = document.getElementById("asgAvail");
    if (availEl) {
      const avail = availability(modalState.index, topics, ep ? ep.checked : true, modalState.usedAt);
      availEl.textContent = availabilityText(avail, modalState.who);
    }
    const countEl = document.getElementById("asgCount");
    const nextDefault = Core.defaultCount(topics.length);
    if (countEl && Number(countEl.value || 0) === modalState.lastDefault) countEl.value = nextDefault;
    modalState.lastDefault = nextDefault;
    recomputePlan();
  }

  async function openGenerator(ctx, button, opts = {}) {
    ensureChrome();
    const original = button ? button.textContent : "";
    if (button) { button.disabled = true; button.textContent = "Loading the question bank..."; }
    let index;
    try {
      index = await loadBank(ctx.courseId);
    } catch (error) {
      if (button) { button.disabled = false; button.textContent = original; }
      if (ctx.toast) ctx.toast("The question bank could not be loaded. Check the connection and try again.", "error");
      return;
    }
    if (button) { button.disabled = false; button.textContent = original; }
    /* Revision homework: the weak lessons stand in for the completed
       topics, split evenly, two questions each (set after the plan). */
    const revision = Array.isArray(opts.revision) && opts.revision.length ? [...new Set(opts.revision.map(String))] : null;
    const session = Boolean(opts.session) && !revision;
    const completedTopics = revision ? revision : [...(ctx.completedTopics || [])];
    const todayTopics = [...(ctx.todayTopics || [])];
    const bands = COURSE_META[ctx.courseId] && COURSE_META[ctx.courseId].family === "ial" ? Core.BANDS.ial : Core.BANDS.igcse;
    /* Group-today snapshot (session mode only, audit S10): the
       switch exists only when at least one OTHER member of the
       student's group is enrolled in this course. The intersection
       is computed once, at open, from the ctx snapshot - the same
       freshness contract as the group modal. */
    let group = null;
    if (session && ctx.share && ctx.share.groupName) {
      const ownKey = ACore ? ACore.normName(ctx.share.groupName) : "";
      const members = (ctx.share.members || []).filter((m) => (ACore ? ACore.normName(m.groupName || "") : "") === ownKey);
      if (members.some((m) => m.enrolled && m.id !== ctx.studentId)) {
        const calc = Core.groupTodayIntersection(members);
        group = { name: ctx.share.groupName, topics: calc.topics, excluded: calc.excluded, members };
      }
    }
    modalState = {
      ctx, index, bands, session,
      completedTopics, todayTopics,
      scope: session && todayTopics.length ? "today" : "all",
      groupToday: false,
      group,
      topics: [],
      lastDefault: 0,
      topicDates: { ...groupTickDates(group ? group.members : []), ...tickDates(ctx.doc) }
    };
    modalState.topics = effectiveTopics();
    modalState.lastDefault = Core.defaultCount(modalState.topics.length);
    refreshAudience();
    const topics = modalState.topics;
    const avail = availability(index, topics, true, modalState.usedAt);
    const modal = document.getElementById("asgModal");
    modalState.revision = revision;
    document.getElementById("asgModalTitle").textContent = revision
      ? `Revision homework - ${ctx.name}`
      : session
        ? `Finish & send homework - ${ctx.name}`
        : `Generate assignment - ${ctx.name}`;
    document.getElementById("asgModalBody").innerHTML = `
      ${session ? `
      <div class="asg-session-block">
        <div class="asg-scope" role="radiogroup" aria-label="Topic scope">
          <label class="asg-scope-opt"><input type="radio" name="asgScope" value="today" ${modalState.scope === "today" ? "checked" : ""} ${todayTopics.length ? "" : "disabled"}> Today's topics (${todayTopics.length})</label>
          <label class="asg-scope-opt"><input type="radio" name="asgScope" value="all" ${modalState.scope === "all" ? "checked" : ""}> All completed topics (${completedTopics.length})</label>
        </div>
        ${todayTopics.length ? "" : `<p class="lt-warn">No lessons ticked today yet for ${escapeHtml(ctx.name)} - the homework will use all completed topics, or close this and tick today's lessons first.</p>`}
        ${group ? `
        <label class="lt-checkline"><input type="checkbox" id="asgGroupToday" ${group.topics.length ? "" : "disabled"}> Send as group assignment (today's common topics)</label>
        <div class="asg-group-today-info">
          ${group.topics.length
            ? `<p class="lt-muted">Common topics ticked today across ${escapeHtml(group.name)}: <b>${escapeHtml(group.topics.join(", "))}</b>. Group homework always uses today's common topics.</p>`
            : `<p class="lt-warn">${escapeHtml(group.name)} shares no topic ticked today, so a group homework cannot be built from today's lessons yet.</p>`}
          ${group.excluded.length ? `<p class="lt-muted">Not counted today (no lessons ticked today): ${escapeHtml(group.excluded.join(", "))}</p>` : ""}
        </div>` : ""}
      </div>` : ""}
      ${revision ? `<p class="asg-revision-note">&#9998; Revision of the lessons ${escapeHtml(ctx.name)} found hardest on marked homework - fresh questions only, as long as the bank has them.</p>` : ""}
      <p class="lt-muted" id="asgTopicsLine">${escapeHtml(COURSE_META[ctx.courseId] ? COURSE_META[ctx.courseId].label : ctx.courseId)} &middot; from the ${revision ? "lessons to revisit" : session ? "topics" : "completed topics"}: ${escapeHtml(topics.join(", "))}</p>
      <p class="lt-muted" id="asgAvail">${escapeHtml(availabilityText(avail, modalState.who))}</p>
      <div class="asg-grid">
        <label class="lt-field"><span>Number of questions</span>
          <input type="number" id="asgCount" min="1" max="${Core.MAX_COUNT}" step="1" value="${Core.defaultCount(topics.length)}">
        </label>
        <label class="lt-field"><span>Target marks (optional)</span>
          <input type="number" id="asgTarget" min="0" step="1" placeholder="No target">
        </label>
      </div>
      ${planBlockHtml()}
      <p class="lt-warn" id="asgPlanWarn" hidden></p>
      <div class="asg-grid">
        <label class="lt-field"><span>Print layout</span>
          <select id="asgLayout">
            ${Core.layoutOptions().map((option) => `<option value="${option.key}"${option.key === Core.DEFAULT_LAYOUT ? " selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}
          </select>
        </label>
        <label class="lt-checkline asg-ep"><input type="checkbox" id="asgEP" checked> Include practice questions (untick = past-paper questions only)</label>
      </div>
      <p class="lt-muted">Printed in the mock-exam paper design (cover, formulae sheet, test code). Time is estimated at ${Core.MINUTES_PER_MARK} minutes per mark. Questions are picked at random every time; a question never repeats inside one assignment, and questions already sent to ${escapeHtml(ctx.name)}${group ? " or the group" : ""} come back only when a lesson has no unsent question left.</p>
      <div class="lt-warn" id="asgError" hidden></div>
      <div class="lt-form-actions">
        <button type="button" class="lt-btn is-gold" id="asgDoGenerate">${session ? "Generate &amp; share" : "Generate"}</button>
        <button type="button" class="lt-btn" id="asgCancel">Cancel</button>
      </div>`;
    modal.hidden = false;
    if (session) {
      document.querySelectorAll('input[name="asgScope"]').forEach((radio) => {
        radio.addEventListener("change", (event) => {
          modalState.scope = event.target.value === "today" ? "today" : "all";
          refreshSessionLines();
        });
      });
      const groupBox = document.getElementById("asgGroupToday");
      if (groupBox) {
        groupBox.addEventListener("change", (event) => {
          modalState.groupToday = event.target.checked;
          document.querySelectorAll('input[name="asgScope"]').forEach((radio) => { radio.disabled = modalState.groupToday || (radio.value === "today" && !todayTopics.length); });
          refreshSessionLines();
        });
      }
    }
    document.getElementById("asgEP").addEventListener("change", (event) => {
      const next = availability(index, modalState.topics, event.target.checked, modalState.usedAt);
      document.getElementById("asgAvail").textContent = availabilityText(next, modalState.who);
    });
    document.getElementById("asgCancel").addEventListener("click", closeModal);
    document.getElementById("asgDoGenerate").addEventListener("click", () => doGenerate());
    wirePlan();
    if (revision) {
      const weighting = document.getElementById("asgWeighting");
      if (weighting) weighting.value = "even";
    }
    recomputePlan();
    if (revision && modalState && modalState.plan) {
      topics.forEach((topic) => { modalState.plan[topic] = Math.min(2, modalState.poolSizes[topic] || 0); });
      modalState.planEdited = true;
      renderPlanRows();
    }
  }

  /* Dashboard entry point (plan audit S2): the Overview card button
     navigates to the checklist first - which registers this
     enrolment's context - then calls this to open the session modal
     straight away. Unknown context = the section never rendered;
     stay silent (the teacher is already on the checklist). */
  function openSession(studentId, courseId) {
    const ctx = contexts.get(`${studentId}|${courseId}`);
    if (ctx) return openGenerator(ctx, null, { session: true });
    return Promise.resolve();
  }

  /* Revision homework (2026-12-18): the generator pre-set to the
     lessons the Insights panel found weak - two fresh questions each
     (fresh first still skips what the student already had). */
  function openRevision(studentId, courseId, topics) {
    const ctx = contexts.get(`${studentId}|${courseId}`);
    if (ctx && Array.isArray(topics) && topics.length) return openGenerator(ctx, null, { revision: topics });
    return Promise.resolve();
  }

  /* --------------------------------------------- per-question marking */
  /* On a checked paper the teacher taps the questions the student got
     wrong; each is saved with its lesson (tracker API
     setAssignmentMarking), so the Insights panel can find weak lessons
     without loading the bank. Questions are numbered as printed. */
  async function openMarking(ctx, record, button) {
    ensureChrome();
    const original = button ? button.textContent : "";
    if (button) { button.disabled = true; button.textContent = "Loading..."; }
    let index;
    try {
      index = await loadBank(ctx.courseId);
    } catch (error) {
      if (button) { button.disabled = false; button.textContent = original; }
      if (ctx.toast) ctx.toast("The question bank could not be loaded. Check the connection and try again.", "error");
      return;
    }
    if (button) { button.disabled = false; button.textContent = original; }
    const state = ACore && ACore.followUpState ? ACore.followUpState(record) : { missed: null };
    const wrong = new Set((state.missed || []).map((entry) => entry.q));
    const items = (record.questionIds || []).map((id, i) => {
      const q = index.byId[id] || null;
      const saved = (state.missed || []).find((entry) => entry.q === id);
      return { id, n: i + 1, topic: q ? q.topic : (saved ? saved.t : ""), marks: q ? Number(q.marks || 0) : 0 };
    });
    modalState = { kind: "marking", ctx, record, items, wrong };
    const modal = document.getElementById("asgModal");
    document.getElementById("asgModalTitle").textContent = `Mark questions - ${ctx.name}`;
    const body = document.getElementById("asgModalBody");
    body.innerHTML = `
      <p class="lt-muted">${escapeHtml(formatDate(record.date))} &middot; ${items.length} questions &middot; ${record.totalMarks} marks. Tap every question ${escapeHtml(ctx.name)} got wrong (or mostly wrong). The lessons with the most wrong answers show up as <b>Lessons to revisit</b> in Insights, ready for a revision homework.</p>
      <div class="asg-mark-grid" role="group" aria-label="Questions">
        ${items.map((item) => `
          <button type="button" class="asg-mark-q${wrong.has(item.id) ? " is-wrong" : ""}" data-mark-q="${escapeHtml(item.id)}" aria-pressed="${wrong.has(item.id) ? "true" : "false"}">
            <b>Q${item.n}</b>
            <span>${escapeHtml(item.topic || "Not in the bank any more")}</span>
            ${item.marks ? `<small>${item.marks} mark${item.marks === 1 ? "" : "s"}</small>` : ""}
          </button>`).join("")}
      </div>
      <p class="asg-mark-summary" id="asgMarkSummary" aria-live="polite"></p>
      <div class="lt-form-actions">
        <button type="button" class="lt-btn is-gold" id="asgMarkSave">Save marking</button>
        <button type="button" class="lt-btn" id="asgMarkAllRight">All right</button>
        ${state.missed ? `<button type="button" class="lt-btn" id="asgMarkClear">Clear marking</button>` : ""}
        <button type="button" class="lt-btn" id="asgCancel">Cancel</button>
      </div>`;
    const summary = () => {
      const el = document.getElementById("asgMarkSummary");
      if (!el || !modalState || modalState.kind !== "marking") return;
      const n = modalState.wrong.size;
      const lessons = [...new Set(modalState.items.filter((item) => modalState.wrong.has(item.id)).map((item) => item.topic).filter(Boolean))];
      el.innerHTML = n
        ? `<b>${n} wrong</b> of ${items.length}${lessons.length ? ` &middot; ${escapeHtml(lessons.join(", "))}` : ""}`
        : `No question marked wrong yet - tap the wrong ones, or press <b>All right</b>.`;
    };
    summary();
    modal.hidden = false;
    body.querySelectorAll("[data-mark-q]").forEach((btn) => btn.addEventListener("click", () => {
      if (!modalState || modalState.kind !== "marking") return;
      const id = btn.dataset.markQ;
      if (modalState.wrong.has(id)) modalState.wrong.delete(id);
      else modalState.wrong.add(id);
      const on = modalState.wrong.has(id);
      btn.classList.toggle("is-wrong", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      summary();
    }));
    const save = async (missed) => {
      if (!modalState || modalState.kind !== "marking") return;
      const saved = await ctx.setMarking(record, missed);
      if (saved !== false) closeModal();
    };
    document.getElementById("asgMarkSave").addEventListener("click", () => save(
      items.filter((item) => wrong.has(item.id)).map((item) => ({ q: item.id, t: item.topic || "" }))));
    document.getElementById("asgMarkAllRight").addEventListener("click", () => save([]));
    const clearBtn = document.getElementById("asgMarkClear");
    if (clearBtn) clearBtn.addEventListener("click", () => save(null));
    document.getElementById("asgCancel").addEventListener("click", closeModal);
  }

  async function doGenerate() {
    if (!modalState) return;
    const { ctx, index, topics, bands } = modalState;
    const session = Boolean(modalState.session);
    const groupRoute = Boolean(session && modalState.groupToday && modalState.group);
    const count = Number(document.getElementById("asgCount").value || 0);
    const targetMarks = Number(document.getElementById("asgTarget").value || 0);
    const includeEP = document.getElementById("asgEP").checked;
    const layout = document.getElementById("asgLayout").value;
    const errorBox = document.getElementById("asgError");
    /* A new random seed every click, and fresh first: the history is
       re-read at click time so a paper made a moment ago counts too. */
    refreshAudience();
    const { usedAt, who } = modalState;
    const rng = Core.mulberry32(Core.randomSeed());
    const result = Core.selectAssignment({
      byTopic: index.byTopic, topics, count, targetMarks, includeEP, bands, rng,
      plan: modalState.plan || null,
      usedAt
    });
    if (!result.picked.length) {
      errorBox.hidden = false;
      /* Live-test fix (§20.3): a narrowed session scope (today's
         topics, or the group's common topics) that yields nothing
         pickable is not a dead end - name the topics with no bank
         questions and offer the one-click fallback to ALL completed
         topics, which flips the scope and regenerates. When the
         scope already IS all completed topics there is nothing
         broader, and the warnings (which name the empty topics)
         stand as the message. */
      const narrowerThanAll = session && (groupRoute || modalState.scope !== "all");
      if (narrowerThanAll && modalState.completedTopics.length) {
        const emptyNames = result.warnings
          .filter((w) => w.type === "empty-topic" || w.type === "ep-only-topic")
          .map((w) => w.topic);
        errorBox.innerHTML = `
          <strong>Nothing could be picked from ${groupRoute ? "today's common topics" : "today's topics"}.</strong>
          ${emptyNames.length
            ? `No bank questions in this course for: ${escapeHtml(emptyNames.join(", "))}.`
            : result.warnings.map((w) => escapeHtml(w.message)).join(" ")}
          <div class="lt-form-actions">
            <button type="button" class="lt-btn is-small is-gold" id="asgUseAllTopics">Use all completed topics instead</button>
          </div>
          <p class="lt-muted">This builds an individual assignment for ${escapeHtml(ctx.name)} from every completed topic - it is not sent as a group assignment.</p>`;
        const fallbackBtn = document.getElementById("asgUseAllTopics");
        if (fallbackBtn) {
          fallbackBtn.addEventListener("click", () => {
            modalState.scope = "all";
            modalState.groupToday = false;
            const groupBox = document.getElementById("asgGroupToday");
            if (groupBox) groupBox.checked = false;
            document.querySelectorAll('input[name="asgScope"]').forEach((radio) => {
              radio.checked = radio.value === "all";
              radio.disabled = radio.value === "today" && !modalState.todayTopics.length;
            });
            errorBox.hidden = true;
            errorBox.innerHTML = "";
            refreshSessionLines();
            doGenerate();
          });
        }
        return;
      }
      errorBox.innerHTML = `<strong>Nothing could be picked.</strong> ${result.warnings.map((w) => escapeHtml(w.message)).join(" ")}`;
      return;
    }
    const now = Date.now();
    const today = ACore ? ACore.cairoToday() : new Date(now).toISOString().slice(0, 10);
    const record = Core.makeRecord({
      topics, picked: result.picked, count: result.picked.length, targetMarks, includeEP, layout,
      weighting: modalState.weighting || "recent",
      ...(groupRoute ? { audience: { type: "group", groupName: modalState.group.name } } : {}),
      ...(session ? { origin: "session", sessionDate: today } : {}),
      now, date: today
    });
    const button = document.getElementById("asgDoGenerate");
    const generateLabel = button.textContent;
    button.disabled = true;
    button.textContent = "Saving...";
    try {
      if (groupRoute) await ctx.share.saveGroupRecord(modalState.group.name, record);
      else await ctx.saveRecord(record);
    } catch (error) {
      button.disabled = false;
      button.textContent = generateLabel;
      errorBox.hidden = false;
      errorBox.textContent = "The assignment could not be saved. Your tracker data is unchanged - try again.";
      return;
    }
    closeModal();
    const freshNote = freshToastNote(result, usedAt, who);
    if (ctx.toast) {
      ctx.toast(groupRoute
        ? `Group session homework saved for ${record.audience.groupName}: ${record.questionIds.length} questions, ${record.totalMarks} marks${freshNote}`
        : session
          ? `Session homework saved: ${record.questionIds.length} questions, ${record.totalMarks} marks${freshNote}`
          : `Assignment saved: ${record.questionIds.length} questions, ${record.totalMarks} marks${freshNote}`);
    }
    if (result.warnings.length && ctx.toast) {
      ctx.toast(result.warnings.map((w) => w.message).join(" "), "error");
    }
    const freshCtx = contexts.get(`${ctx.studentId}|${ctx.courseId}`) || ctx;
    if (session) {
      /* Sending is the point of the session flow: land on the share
         panel, like a group generation does - no extra navigation. */
      openSharePanel(freshCtx, record);
      return;
    }
    // The saved record replaces the in-memory one (the store returns
    // the sanitised copy); re-open from the refreshed section context.
    const freshRecord = freshCtx.doc && freshCtx.doc.assignments ? freshCtx.doc.assignments[record.id] : null;
    openPreview(freshCtx, freshRecord || record, "student");
  }

  /* ------------------------------------------------------------- sharing */
  /* Distribution is a LINK to the public student-copy page
     (assignment.html): wa.me cannot attach PDFs. Two send options
     only (owner decision 2026-11-26): the student's own numbers
     (student template, one button per number) and "WhatsApp to me"
     (forward template), so the teacher forwards it into the
     student's WhatsApp group himself. */

  function isGroupRecord(record) {
    return Boolean(record && record.audience && record.audience.type === "group");
  }

  function shareUrl(ctx, record) {
    const name = isGroupRecord(record) ? record.audience.groupName : ctx.name;
    const base = new URL("assignment.html", root.location.href).href;
    return Core.buildShareUrl(base, record, { courseId: ctx.courseId, name });
  }

  function shareValues(ctx, record, url) {
    const groupName = isGroupRecord(record) ? record.audience.groupName : (ctx.share ? ctx.share.groupName : "");
    return {
      /* Group rule (plan section 7.3): a group assignment has no
         single student, so {student} falls back to the group name. */
      student: isGroupRecord(record) ? groupName : ctx.name,
      group: groupName || "",
      course: COURSE_META[ctx.courseId] ? COURSE_META[ctx.courseId].label : ctx.courseId,
      topics: Core.topicsSummary(record.topics),
      link: url,
      date: formatDate(record.date)
    };
  }

  function shareText(ctx, record, url, kind) {
    const settings = ctx.share && ctx.share.settings ? ctx.share.settings() : {};
    const values = shareValues(ctx, record, url);
    if (ACore && ACore.templateOrDefault && ACore.renderTemplate) {
      return ACore.renderTemplate(ACore.templateOrDefault(settings, kind), values);
    }
    return `${values.course} assignment for ${values.student}: ${url}`;
  }

  function waLink(digits, text) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  /* PDF sending (wa-send.js + paper-print.js send bar). The PDF is the
     student copy in the mock-exam design; targets are the saved WhatsApp
     group link and the student's own numbers. */
  function pdfTargets(ctx, record) {
    const Wa = root.EliteWaSend;
    const share = (ctx && ctx.share) || null;
    if (!Wa || !share) return [];
    if (isGroupRecord(record)) {
      const groupName = record.audience.groupName;
      const link = share.groupLinkFor ? share.groupLinkFor(groupName) : "";
      return Wa.targets({ groupName, groupLink: link, phones: [] });
    }
    return Wa.targets(share.sendTargets || { studentName: ctx.name, phones: [] });
  }

  function pdfCaption(ctx, record, target) {
    const v = shareValues(ctx, record, "");
    const what = record && record.origin === "session" ? "واجب الحصة" : "الـ assignment";
    if (target && target.kind === "phone") {
      return `أهلاً ${v.student}، ده ${what} بتاعك لمادة ${v.course} — المواضيع: ${v.topics}. الملف PDF مرفق، حلّه وابعتهولي.`;
    }
    return `${what} — ${v.student}${v.group && v.group !== v.student ? ` (جروب ${v.group})` : ""} — ${v.course} — المواضيع: ${v.topics}. الملف PDF مرفق.`;
  }

  function sendConfigFor(ctx, record) {
    const targets = pdfTargets(ctx, record);
    if (!targets.length) return null;
    return {
      targets,
      caption: (target) => pdfCaption(ctx, record, target),
      onSent: () => {
        const share = ctx.share || {};
        if (!share.markSent) return;
        try {
          const pending = share.markSent(record);
          if (pending && pending.catch) pending.catch(() => {});
        } catch (error) { /* marking never blocks a send */ }
      }
    };
  }

  async function sendAsPdf(ctx, record) {
    closeModal();
    const ok = await openStudio(ctx, record, "student", undefined, ctx);
    if (!ok && ctx.toast) ctx.toast("The exam-paper engine could not load - use Copy link instead.", "error");
  }

  function openSharePanel(ctx, record) {
    ensureChrome();
    const share = ctx.share || {};
    const group = isGroupRecord(record);
    const url = shareUrl(ctx, record);
    const settings = share.settings ? share.settings() : {};
    const ownerDigits = ACore ? ACore.normalisePhone(ACore.effectiveOwnerPhone(settings)) : "";
    const forwardText = shareText(ctx, record, url, "forward");
    const studentText = group ? "" : shareText(ctx, record, url, "student");
    const phones = group ? [] : (share.phones || []);
    const forwardTpl = ACore && ACore.templateOrDefault ? ACore.templateOrDefault(settings, "forward") : "";
    const studentTpl = ACore && ACore.templateOrDefault ? ACore.templateOrDefault(settings, "student") : "";
    const modal = document.getElementById("asgModal");
    document.getElementById("asgModalTitle").textContent = `Share assignment - ${group ? record.audience.groupName : ctx.name}`;
    const pdfTo = pdfTargets(ctx, record).filter((t) => t.kind !== "any");
    document.getElementById("asgModalBody").innerHTML = `
      <div class="asg-pdf-send">
        <p><b>Send the PDF</b> &mdash; the student copy in the mock-exam paper design, attached straight to WhatsApp.</p>
        <p class="lt-muted">${pdfTo.length ? `Goes to: ${pdfTo.map((t) => escapeHtml(t.label.replace(/^Send to /, ""))).join(" &middot; ")}` : `No WhatsApp group link or number is saved${group ? " for this group" : ` for ${escapeHtml(ctx.name)}`} - you can still pick the chat yourself. Save the group link once in Edit student and it is used every time.`}</p>
        <button type="button" class="lt-btn is-gold" id="asgSendPdf">&#128206; Send as PDF</button>
      </div>
      <details class="asg-link-send">
        <summary>Or send a link instead</summary>
      <p class="lt-muted">Anyone with this link can open the student copy - questions only, no solutions. The page opens in the same exam-paper design, with Download PDF.</p>
      <p class="asg-share-link">${escapeHtml(url)}</p>
      <div class="asg-share-actions">
        ${phones.map((entry) => `
          <a class="lt-btn is-gold" target="_blank" rel="noopener" href="${escapeHtml(waLink(ACore.normalisePhone(entry.number), studentText))}">WhatsApp: ${escapeHtml(entry.label || "Student")}</a>`).join("")}
        ${!group && !phones.length ? `<p class="lt-muted">No WhatsApp number is saved for ${escapeHtml(ctx.name)} yet - add one from Edit student, or copy the link and send it another way.</p>` : ""}
        ${!group && phones.length && ACore && !ACore.templateHasLink(studentTpl) ? `<p class="lt-warn">Your student message template does not include {link} - the message will go out without the link. Add {link} in Sharing settings.</p>` : ""}
        ${ownerDigits ? `<a class="lt-btn is-primary" target="_blank" rel="noopener" href="${escapeHtml(waLink(ownerDigits, forwardText))}">WhatsApp to me (forward to the group)</a>` : ""}
        ${ACore && forwardTpl && !ACore.templateHasLink(forwardTpl) ? `<p class="lt-warn">Your forward template does not include {link} - the message will go out without the link. Add {link} in Sharing settings.</p>` : ""}
        <button type="button" class="lt-btn" id="asgShareCopy">Copy link</button>
      </div>
      </details>
      <div class="lt-form-actions"><button type="button" class="lt-btn" id="asgShareClose">Close</button></div>`;
    modal.hidden = false;
    document.getElementById("asgSendPdf").addEventListener("click", () => sendAsPdf(ctx, record));
    document.getElementById("asgShareClose").addEventListener("click", closeModal);
    document.getElementById("asgShareCopy").addEventListener("click", async (event) => {
      const btn = event.currentTarget;
      try {
        await navigator.clipboard.writeText(url);
        btn.textContent = "Copied!";
        if (ctx.toast) ctx.toast("Assignment link copied");
      } catch (error) {
        btn.textContent = "Copy failed - copy the link above manually";
      }
    });
    /* Sent marking (§28.6): the first click on any send action in
       this panel - a per-number WhatsApp button, "WhatsApp to me",
       or Copy link - stamps the record's sentAt through the
       tracker API, so the history chip flips to "Awaiting return"
       and the dashboard starts counting the wait. Marking is a
       side effect only (the anchors keep their default behaviour)
       and the Core first-click rule makes repeats no-ops. */
    let sentMarked = false;
    const markSentOnce = () => {
      if (sentMarked) return;
      sentMarked = true;
      if (share.markSent) {
        try {
          const pending = share.markSent(record);
          if (pending && pending.catch) pending.catch(() => { /* the send itself already happened */ });
        } catch (error) { /* marking never blocks a send */ }
      }
    };
    modal.querySelectorAll('a[href^="https://wa.me/"]').forEach((anchor) => {
      anchor.addEventListener("click", markSentOnce);
    });
    document.getElementById("asgShareCopy").addEventListener("click", markSentOnce);
  }

  /* ---------------------------------------------------- group generator */
  function groupOptions(share) {
    const byKey = new Map();
    ((share && share.members) || []).forEach((m) => {
      const key = ACore ? ACore.normName(m.groupName || "") : String(m.groupName || "").trim().toLowerCase();
      if (key && !byKey.has(key)) byKey.set(key, m.groupName);
    });
    return [...byKey.entries()].map(([key, name]) => ({ key, name }));
  }

  async function openGroupGenerator(ctx, button) {
    ensureChrome();
    if (!ctx.share) return;
    const original = button ? button.textContent : "";
    if (button) { button.disabled = true; button.textContent = "Loading the question bank..."; }
    let index;
    try {
      index = await loadBank(ctx.courseId);
    } catch (error) {
      if (button) { button.disabled = false; button.textContent = original; }
      if (ctx.toast) ctx.toast("The question bank could not be loaded. Check the connection and try again.", "error");
      return;
    }
    if (button) { button.disabled = false; button.textContent = original; }
    const groups = groupOptions(ctx.share);
    if (!groups.length) return;
    const ownKey = ACore ? ACore.normName(ctx.share.groupName || "") : "";
    const first = groups.find((g) => g.key === ownKey) || groups[0];
    const bands = COURSE_META[ctx.courseId] && COURSE_META[ctx.courseId].family === "ial" ? Core.BANDS.ial : Core.BANDS.igcse;
    modalState = { kind: "group", ctx, index, bands, groupKey: first.key, groupName: first.name, mode: "intersection", topics: [] };
    renderGroupBody();
  }

  function renderGroupBody() {
    if (!modalState || !modalState.ctx.share) return;
    const { ctx, index } = modalState;
    const groups = groupOptions(ctx.share);
    const members = (ctx.share.members || []).filter((m) => (ACore ? ACore.normName(m.groupName || "") : "") === modalState.groupKey);
    const calc = modalState.mode === "union" ? Core.groupTopicUnion(members) : Core.groupTopicIntersection(members);
    modalState.topics = calc.topics;
    const enrolled = members.filter((m) => m.enrolled);
    const notEnrolled = members.filter((m) => !m.enrolled);
    refreshAudience();
    const avail = calc.topics.length ? availability(index, calc.topics, true, modalState.usedAt) : { total: 0, sent: 0 };
    const modal = document.getElementById("asgModal");
    document.getElementById("asgModalTitle").textContent = "Group assignment";
    document.getElementById("asgModalBody").innerHTML = `
      <label class="lt-field"><span>Group</span>
        <select id="asgGroupSelect">
          ${groups.map((g) => `<option value="${escapeHtml(g.key)}"${g.key === modalState.groupKey ? " selected" : ""}>${escapeHtml(g.name)}</option>`).join("")}
        </select>
      </label>
      <p class="lt-muted">${escapeHtml(COURSE_META[ctx.courseId] ? COURSE_META[ctx.courseId].label : ctx.courseId)} &middot; members in this course:</p>
      <ul class="asg-member-list">
        ${enrolled.map((m) => `<li>${escapeHtml(m.name)} - ${(m.topics || []).length} completed topic${(m.topics || []).length === 1 ? "" : "s"}</li>`).join("") || `<li class="lt-muted">Nobody in this group is enrolled in this course yet.</li>`}
      </ul>
      ${calc.excluded.length ? `<p class="lt-warn">Not counted (no completed topics in this course yet): ${escapeHtml(calc.excluded.join(", "))}</p>` : ""}
      ${notEnrolled.length ? `<p class="lt-muted">In the group but not enrolled in this course: ${escapeHtml(notEnrolled.map((m) => m.name).join(", "))}</p>` : ""}
      ${calc.topics.length ? `
        <p class="lt-muted">${modalState.mode === "union" ? "Using the UNION of the group's topics (your choice):" : "Topics everyone counted above has completed:"} <b>${escapeHtml(calc.topics.join(", "))}</b></p>
        <p class="lt-muted" id="asgAvail">${escapeHtml(availabilityText(avail, modalState.who))}</p>
        ${modalState.mode === "union" ? `<p><button type="button" class="lt-btn is-small" id="asgUseIntersection">Back to the shared topics only</button></p>` : ""}
        <div class="asg-grid">
          <label class="lt-field"><span>Number of questions</span>
            <input type="number" id="asgCount" min="1" max="${Core.MAX_COUNT}" step="1" value="${Core.defaultCount(calc.topics.length)}">
          </label>
          <label class="lt-field"><span>Target marks (optional)</span>
            <input type="number" id="asgTarget" min="0" step="1" placeholder="No target">
          </label>
        </div>
        ${planBlockHtml()}
        <p class="lt-warn" id="asgPlanWarn" hidden></p>
        <div class="asg-grid">
          <label class="lt-field"><span>Print layout</span>
            <select id="asgLayout">
              ${Core.layoutOptions().map((option) => `<option value="${option.key}"${option.key === Core.DEFAULT_LAYOUT ? " selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}
            </select>
          </label>
          <label class="lt-checkline asg-ep"><input type="checkbox" id="asgEP" checked> Include practice questions (untick = past-paper questions only)</label>
        </div>
        <p class="lt-muted">Questions are picked at random every time. Questions already sent to anyone in ${escapeHtml(modalState.groupName || "the group")} (their own papers or the group's) come back only when a lesson has no unsent question left.</p>` : `
        <div class="lt-warn"><strong>${modalState.mode === "union" ? "No topics at all yet." : "No topics in common."}</strong> ${modalState.mode === "union"
          ? "Nobody counted above has completed any topic in this course yet, so there is nothing to build a group assignment from."
          : "The counted members share no completed topic in this course, so there is nothing to build a fair group assignment from yet."}</div>
        ${modalState.mode === "intersection" ? `<p><button type="button" class="lt-btn is-small" id="asgUseUnion">Use the union of the group's topics instead</button></p>` : ""}`}
      <div class="lt-warn" id="asgError" hidden></div>
      <div class="lt-form-actions">
        ${calc.topics.length ? `<button type="button" class="lt-btn is-gold" id="asgDoGenerateGroup">Generate for the group</button>` : ""}
        <button type="button" class="lt-btn" id="asgCancel">Cancel</button>
      </div>`;
    modal.hidden = false;
    document.getElementById("asgGroupSelect").addEventListener("change", (event) => {
      const picked = groups.find((g) => g.key === event.target.value);
      if (picked) { modalState.groupKey = picked.key; modalState.groupName = picked.name; modalState.mode = "intersection"; renderGroupBody(); }
    });
    const unionBtn = document.getElementById("asgUseUnion");
    if (unionBtn) unionBtn.addEventListener("click", () => { modalState.mode = "union"; renderGroupBody(); });
    const interBtn = document.getElementById("asgUseIntersection");
    if (interBtn) interBtn.addEventListener("click", () => { modalState.mode = "intersection"; renderGroupBody(); });
    const ep = document.getElementById("asgEP");
    if (ep) ep.addEventListener("change", (event) => {
      const next = availability(index, modalState.topics, event.target.checked, modalState.usedAt);
      const availEl = document.getElementById("asgAvail");
      if (availEl) availEl.textContent = availabilityText(next, modalState.who);
    });
    document.getElementById("asgCancel").addEventListener("click", closeModal);
    const gen = document.getElementById("asgDoGenerateGroup");
    if (gen) gen.addEventListener("click", () => doGenerateGroup());
    modalState.topicDates = groupTickDates(members.filter((m) => m.enrolled));
    modalState.plan = null;
    if (calc.topics.length) { wirePlan(); recomputePlan(); }
  }

  async function doGenerateGroup() {
    if (!modalState) return;
    const { ctx, index, topics, bands } = modalState;
    const count = Number(document.getElementById("asgCount").value || 0);
    const targetMarks = Number(document.getElementById("asgTarget").value || 0);
    const includeEP = document.getElementById("asgEP").checked;
    const layout = document.getElementById("asgLayout").value;
    const errorBox = document.getElementById("asgError");
    refreshAudience();
    const { usedAt, who } = modalState;
    const rng = Core.mulberry32(Core.randomSeed());
    const result = Core.selectAssignment({
      byTopic: index.byTopic, topics, count, targetMarks, includeEP, bands, rng,
      plan: modalState.plan || null,
      usedAt
    });
    if (!result.picked.length) {
      errorBox.hidden = false;
      errorBox.innerHTML = `<strong>Nothing could be picked.</strong> ${result.warnings.map((w) => escapeHtml(w.message)).join(" ")}`;
      return;
    }
    const now = Date.now();
    const record = Core.makeRecord({
      topics, picked: result.picked, count: result.picked.length, targetMarks, includeEP, layout,
      weighting: modalState.weighting || "recent",
      audience: { type: "group", groupName: modalState.groupName },
      now, date: ACore ? ACore.cairoToday() : new Date(now).toISOString().slice(0, 10)
    });
    const button = document.getElementById("asgDoGenerateGroup");
    button.disabled = true;
    button.textContent = "Saving...";
    try {
      await ctx.share.saveGroupRecord(modalState.groupName, record);
    } catch (error) {
      button.disabled = false;
      button.textContent = "Generate for the group";
      errorBox.hidden = false;
      errorBox.textContent = "The group assignment could not be saved. Your tracker data is unchanged - try again.";
      return;
    }
    const groupName = modalState.groupName;
    closeModal();
    if (ctx.toast) ctx.toast(`Group assignment saved for ${groupName}: ${record.questionIds.length} questions, ${record.totalMarks} marks${freshToastNote(result, usedAt, who)}`);
    if (result.warnings.length && ctx.toast) ctx.toast(result.warnings.map((w) => w.message).join(" "), "error");
    /* Distribution is the point of a group assignment: open the share
       panel straight away (WhatsApp to me / copy link). */
    const freshCtx = contexts.get(`${ctx.studentId}|${ctx.courseId}`) || ctx;
    openSharePanel(freshCtx, record);
  }

  /* ------------------------------------------------------------- preview */

  function questionById(index, id) {
    return index.byId[id] || null;
  }

  async function solutionFor(courseId, index, questionId) {
    const v7 = root.EliteModularV7?.worked[questionId];
    if (v7 && index.byId[questionId]) return v7;
    const meta = COURSE_META[courseId];
    if (meta && meta.family === "ial") {
      return (index.solutions && index.solutions[questionId]) || null;
    }
    const solutions = await loadSolutions();
    if (solutions[questionId]) return solutions[questionId];
    const answers = await loadAnswers();
    if (answers[questionId] && answers[questionId].finalAnswer) {
      return { steps: [], finalAnswer: answers[questionId].finalAnswer };
    }
    return null;
  }

  function fallbackSolutionHtml(solution) {
    if (!solution || (!solution.steps || !solution.steps.length) && !solution.finalAnswer) {
      return `<p class="asg-sol-empty">No worked solution in the bank for this question yet.</p>`;
    }
    const steps = (solution.steps || []).map((step) => `
      <div class="asg-step">
        ${step.title ? `<h4>${escapeHtml(step.title)}</h4>` : ""}
        <p>${escapeHtml(step.body || "").replace(/\n/g, "<br>")}</p>
      </div>`).join("");
    const final = solution.finalAnswer ? `<p class="asg-final"><strong>Final answer:</strong> ${escapeHtml(solution.finalAnswer)}</p>` : "";
    return `${steps}${final}`;
  }

  async function solutionHtml(courseId, index, questionId) {
    const solution = await solutionFor(courseId, index, questionId);
    if (!solution) return `<p class="asg-sol-empty">No worked solution in the bank for this question yet.</p>`;
    if (root.EliteSolutionView && root.EliteSolutionView.render) {
      try {
        return root.EliteSolutionView.render(solution, { variant: "print" });
      } catch (error) { /* fall through to the local renderer */ }
    }
    const figure = root.EliteModularV7?.worked[questionId]?.steps[0].figures[0];
    if (figure) return '<img class="asg-qimg" src="' + escapeHtml(figure.src) + '" alt="' + escapeHtml(figure.alt) + '">';
    return fallbackSolutionHtml(solution);
  }

  /* The paper renders in the record's saved layout (v1 records have
     no layout field -> the current default, "single"), unless the
     viewer passes a view-only layout override (live-test fix
     §20.6 - Core.effectiveLayoutKey resolves it; the record itself
     is never written). Student copy: the layout's working space
     follows each question (nothing at all in compact). Teacher
     copy: worked solutions replace the working space, but the
     layout still drives the spacing - the same gap between
     questions, and in "single" each question + solution starts on
     its own printed page (teacher-tracker.css). */
  async function renderPaper(ctx, record, variant, index, layoutKey) {
    const layout = Core.layoutFor(Core.effectiveLayoutKey(record, layoutKey));
    const questions = record.questionIds.map((id) => questionById(index, id)).filter(Boolean);
    const missing = record.questionIds.length - questions.length;
    const parts = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const sol = variant === "teacher" ? await solutionHtml(ctx.courseId, index, q.id) : "";
      const space = variant === "student" ? Core.spaceMm(layout.key, q.marks) : 0;
      parts.push(`
      <article class="asg-q">
        <header class="asg-q-head">
          <span class="asg-qno">${i + 1}.</span>
          <span class="asg-qmeta">${escapeHtml(q.paper || "")}${q.qno ? ` &middot; Question ${q.qno}` : ""} &middot; ${escapeHtml(q.topic || "")}</span>
          <span class="asg-qmarks">(${q.marks} mark${q.marks === 1 ? "" : "s"})</span>
        </header>
        ${q.image ? `<img class="asg-qimg" src="${escapeHtml(q.image)}" alt="Question ${i + 1} from ${escapeHtml(q.paper || "a past paper")}">` : ""}
        ${variant === "student" ? (space > 0 ? `<div class="asg-space" style="height:${space}mm" aria-hidden="true"></div>` : "") : `
        <div class="asg-sol">
          <h3 class="asg-sol-title">Worked solution</h3>
          ${sol}
        </div>`}
      </article>`);
    }
    const gap = layout.gap > 0 && parts.length > 1
      ? `<div class="asg-gap" style="height:${layout.gap}mm" aria-hidden="true"></div>`
      : "";
    return `
      <div class="asg-sheet is-${variant} is-layout-${layout.key}">
        <header class="asg-paper-head">
          <p class="asg-brand">Elite IGCSE <span>Maths, mastered step by step.</span></p>
          <h1>${variant === "teacher" ? "Assignment - Teacher copy (with worked solutions)" : "Assignment"}</h1>
          <div class="asg-paper-meta">
            <p><b>${record.audience && record.audience.type === "group" ? "Group" : "Student"}:</b> ${escapeHtml(ctx.name)}</p>
            <p><b>Course:</b> ${escapeHtml(COURSE_META[ctx.courseId] ? COURSE_META[ctx.courseId].label : ctx.courseId)}</p>
            <p><b>Date:</b> ${escapeHtml(formatDate(record.date))}</p>
            <p><b>Topics:</b> ${escapeHtml((record.topics || []).join(", "))}</p>
            <p><b>Total:</b> ${record.totalMarks} marks &middot; <b>Time:</b> about ${record.estMinutes} minutes (${Core.MINUTES_PER_MARK} min per mark)</p>
          </div>
          ${variant === "student" ? `<p class="asg-instructions">${layout.key === "compact" ? "Answer all questions on separate paper. Show your working clearly." : "Answer all questions. Show your working clearly in the spaces provided."}</p>` : ""}
          ${missing ? `<p class="asg-missing">${missing} question${missing === 1 ? "" : "s"} from this saved assignment could not be found in the current question bank and ${missing === 1 ? "is" : "are"} not shown.</p>` : ""}
        </header>
        ${parts.join(gap)}
        <footer class="asg-paper-foot">Elite IGCSE Mathematics - Dr Eslam Ahmed &middot; eliteigcse.com</footer>
      </div>`;
  }

  /* Bounded MathJax typeset, following the site's own pattern
     (app.js / daily.js / exam.js: ensureMathJax, then
     EliteSolutionView.typeset, else MathJax.typesetPromise).
     Live-test fix (§20.4/§20.5): the viewer previously typeset
     ONLY at print time and only for the teacher copy, so on
     screen the worked solutions showed raw LaTeX; and the print
     path's await had no timeout, so a stalled CDN load could
     hang the click forever. The 6s race bounds every caller -
     on failure the maths stays as readable LaTeX source, the
     same graceful degradation as the rest of the site. */
  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((resolve) => setTimeout(resolve, ms))
    ]);
  }

  async function typesetPaper(el) {
    if (!el) return;
    try {
      await withTimeout((async () => {
        if (root.EliteRuntime && root.EliteRuntime.ensureMathJax) await root.EliteRuntime.ensureMathJax();
        if (root.EliteSolutionView && root.EliteSolutionView.typeset) await root.EliteSolutionView.typeset([el]);
        else if (root.MathJax && root.MathJax.typesetPromise) await root.MathJax.typesetPromise([el]);
      })(), 6000);
    } catch (error) { /* print/show anyway - the LaTeX source stays readable */ }
  }

  /* Wait (bounded) for question images that have not loaded yet,
     so a printed PDF never misses a diagram. */
  async function settleImages(el) {
    const images = [...el.querySelectorAll("img")].filter((img) => !img.complete);
    if (!images.length) return;
    await Promise.race([
      Promise.all(images.map((img) => new Promise((resolve) => {
        img.addEventListener("load", resolve, { once: true });
        img.addEventListener("error", resolve, { once: true });
      }))),
      new Promise((resolve) => setTimeout(resolve, 4000))
    ]);
  }

  /* ---- Mock-exam paper engine (owner request 2026-11-27) ---------
     Assignments print through ElitePaperPrint - the SAME A4 engine,
     cover, formulae sheet, margins, renumbering and Download PDF as
     the Random Mock - instead of a separate look. The studio has its
     own Student copy / With worked solutions switch. */
  const PAPER_CODES = { linear: "4MA1", "modular-1": "4WM1", "modular-2": "4WM2", wma11: "WMA11", wma12: "WMA12", wma13: "WMA13", wme01: "WME01" };
  const PAPER_LABELS = {
    linear: "Edexcel IGCSE Mathematics A · 4MA1 Linear",
    "modular-1": "Edexcel IGCSE Mathematics · Modular 4WM · Unit 1",
    "modular-2": "Edexcel IGCSE Mathematics · Modular 4WM · Unit 2"
  };

  function assignmentTestCode(courseId, record) {
    const stamp = String((record && record.id) || "").split("-")[1] || "";
    return `${PAPER_CODES[courseId] || "EL"}-A${stamp.toUpperCase().slice(-6)}`;
  }

  function assignmentPaperSpec(ctx, record, index, bands, opts = {}) {
    const isGroup = Boolean(record.audience && record.audience.type === "group");
    const who = isGroup ? record.audience.groupName : ctx.name;
    const title = `${record.origin === "session" ? "Homework" : "Assignment"}${who ? ` · ${who}` : ""}`;
    const items = (record.questionIds || []).map((id) => index.byId[id]).filter(Boolean);
    const meta = COURSE_META[ctx.courseId] || {};
    return {
      courseLabel: PAPER_LABELS[ctx.courseId] || `${meta.label || ""} · ${PAPER_CODES[ctx.courseId] || ""}`,
      courseCode: PAPER_CODES[ctx.courseId] || "",
      title,
      durationMinutes: Number(record.estMinutes || estimateMinutesOf(items)),
      testCode: assignmentTestCode(ctx.courseId, record),
      bankVersion: `assignment-${record.id}`,
      fileName: `Elite ${PAPER_CODES[ctx.courseId] || ""} ${title} ${record.date || ""}`.replace(/[^A-Za-z0-9 _-]+/g, " ").trim().replace(/\s+/g, "-"),
      allowSolutions: opts.allowSolutions !== false,
      questions: items.map((q, i) => ({
        id: q.id,
        number: i + 1,
        marks: Number(q.marks || 0),
        level: Core.questionLevel(q.marks, bands || Core.BANDS.igcse),
        topic: q.topic || "",
        sourceRef: q.paper ? `${q.paper} Q${q.qno}` : "",
        image: q.image || "",
        ocr: q.image ? q.ocr || "" : "",
        sourceNumber: Number(q.qno || 0),
        text: q.image ? "" : q.text || "",
        options: [],
        solution: null
      })),
      resolveSolutions: opts.allowSolutions === false ? null : async () => {
        const map = {};
        for (const q of items) {
          const solution = await solutionFor(ctx.courseId, index, q.id);
          if (solution) map[q.id] = solution;
        }
        return map;
      }
    };
  }

  function estimateMinutesOf(items) {
    return estimateMinutes((items || []).reduce((sum, q) => sum + Number(q.marks || 0), 0));
  }

  async function ensurePaperEngine() {
    if (root.ElitePaperPrint && root.ElitePaperPrint.open) return true;
    try {
      await loadScript("paper-print.js?v=20261128x", "asg-paper-print");
    } catch (error) { return false; }
    return Boolean(root.ElitePaperPrint && root.ElitePaperPrint.open);
  }

  async function openStudio(ctx, record, variant, layoutKey, shareCtx) {
    let index;
    try {
      index = await loadBank(ctx.courseId);
    } catch (error) {
      if (ctx.toast) ctx.toast("The question bank could not be loaded, so this assignment cannot be shown right now.", "error");
      return true;
    }
    if (!(await ensurePaperEngine())) return false;
    /* The engine formats worked solutions ($$...$$, bold, lists)
       through worked-solution.js, as on the mock page. */
    await ensureSolutionView();
    const bands = COURSE_META[ctx.courseId] && COURSE_META[ctx.courseId].family === "ial" ? Core.BANDS.ial : Core.BANDS.igcse;
    const spec = assignmentPaperSpec(ctx, record, index, bands);
    if (!spec.questions.length) {
      if (ctx.toast) ctx.toast("None of this assignment's questions are in the current question bank.", "error");
      return true;
    }
    const send = shareCtx && shareCtx.share ? sendConfigFor(shareCtx, record) : null;
    root.ElitePaperPrint.open(spec, {
      version: variant === "teacher" ? "solutions" : "student",
      layout: Core.effectiveLayoutKey(record, layoutKey),
      ...(send ? { send } : {})
    });
    return true;
  }

  async function openPreview(ctx, record, variant, shareCtx, layoutKey) {
    /* The mock-exam engine first; the old in-page viewer below stays
       only as a fallback if paper-print.js cannot load. */
    if (await openStudio(ctx, record, variant, layoutKey, shareCtx || ctx)) return;
    ensureChrome();
    let index;
    try {
      index = await loadBank(ctx.courseId);
    } catch (error) {
      if (ctx.toast) ctx.toast("The question bank could not be loaded, so this assignment cannot be shown right now.", "error");
      return;
    }
    if (variant === "teacher") await ensureSolutionView();
    previewState = {
      ctx, record, variant, index,
      shareCtx: shareCtx || ctx,
      /* View-only layout override (§20.6): starts at the record's
         own layout; the toolbar switcher changes it without ever
         writing the record. Variant switches pass it through. */
      layoutKey: Core.effectiveLayoutKey(record, layoutKey)
    };
    const rootEl = document.getElementById("asgPrintRoot");
    rootEl.innerHTML = `
      <div class="asg-toolbar">
        <div class="asg-toolbar-group" role="group" aria-label="Copy">
          <button type="button" class="lt-btn is-small ${variant === "student" ? "is-primary" : ""}" data-asg-variant="student">Student copy</button>
          <button type="button" class="lt-btn is-small ${variant === "teacher" ? "is-primary" : ""}" data-asg-variant="teacher">Teacher copy</button>
        </div>
        <div class="asg-toolbar-group">
          <label class="asg-toolbar-layout"><span>Layout</span>
            <select data-asg-layout-select aria-label="View layout (does not change the saved assignment)">
              ${Core.layoutOptions().map((option) => `<option value="${option.key}"${option.key === previewState.layoutKey ? " selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}
            </select>
          </label>
          ${previewState.shareCtx && previewState.shareCtx.share ? `<button type="button" class="lt-btn is-small" data-asg-share-preview>Share</button>` : ""}
          <button type="button" class="lt-btn is-small is-gold" data-asg-print>Print / save PDF</button>
          <button type="button" class="lt-btn is-small" data-asg-close-preview>Close</button>
        </div>
      </div>
      <div class="asg-paper-wrap">${await renderPaper(ctx, record, variant, index, previewState.layoutKey)}</div>`;
    rootEl.hidden = false;
    rootEl.scrollTop = 0;
    /* Typeset AFTER the paper is on screen (§20.5): the teacher
       copy's worked solutions arrive as LaTeX source and must be
       typeset for display, not only for print. Unhidden first so
       a slow MathJax CDN never leaves a blank overlay - the maths
       pops in when ready, like the rest of the site. */
    await typesetPaper(rootEl);
  }

  /* Re-render just the paper inside the open viewer (layout
     switcher): toolbar, scroll container and preview state stay. */
  async function renderPreviewPaper() {
    if (!previewState) return;
    const rootEl = document.getElementById("asgPrintRoot");
    const wrap = rootEl ? rootEl.querySelector(".asg-paper-wrap") : null;
    if (!wrap) return;
    wrap.innerHTML = await renderPaper(previewState.ctx, previewState.record, previewState.variant, previewState.index, previewState.layoutKey);
    await typesetPaper(rootEl);
  }

  function closePreview() {
    const rootEl = document.getElementById("asgPrintRoot");
    if (rootEl) { rootEl.hidden = true; rootEl.innerHTML = ""; }
    previewState = null;
  }

  /* Print: typeset maths first (bounded), wait for question
     images to settle, then print with only the paper visible
     (teacher-tracker.css @media print + body.asg-printing).
     Live-test hardening (§20.4): exiting the print state must
     ALWAYS restore interactivity. Cleanup is idempotent and is
     triggered by whichever fires first - `afterprint`, the
     print media query flipping back to not-print, or a prompt
     backstop (1s / 10s) scheduled after window.print() returns.
     In blocking browsers print() returns only once the dialog
     has closed and the print rendering is already made; in
     non-blocking browsers the print document is a snapshot, so
     a post-return cleanup cannot corrupt the output. (The old
     code waited on afterprint alone with a 60s backstop, and
     afterprint never fires in several automated/headless print
     flows - part of the observed freeze is that harness's own
     print state, but the class now always comes off promptly.) */
  async function printPreview() {
    if (!previewState) return;
    const rootEl = document.getElementById("asgPrintRoot");
    await typesetPaper(rootEl);
    await settleImages(rootEl);
    document.body.classList.add("asg-printing");
    const printMedia = root.matchMedia ? root.matchMedia("print") : null;
    let cleaned = false;
    const onMediaChange = (event) => { if (!event.matches) cleanup(); };
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove("asg-printing");
      root.removeEventListener("afterprint", cleanup);
      if (printMedia) {
        if (printMedia.removeEventListener) printMedia.removeEventListener("change", onMediaChange);
        else if (printMedia.removeListener) printMedia.removeListener(onMediaChange);
      }
    };
    root.addEventListener("afterprint", cleanup);
    if (printMedia) {
      if (printMedia.addEventListener) printMedia.addEventListener("change", onMediaChange);
      else if (printMedia.addListener) printMedia.addListener(onMediaChange);
    }
    try {
      root.print();
    } finally {
      setTimeout(cleanup, 1000);
      setTimeout(cleanup, 10000);
    }
  }

  /* -------------------------------------------------------------- events */

  document.addEventListener("click", async (event) => {
    const generate = event.target.closest("[data-asg-generate]");
    if (generate) {
      const ctx = contexts.get(generate.dataset.asgGenerate);
      if (ctx) await openGenerator(ctx, generate);
      return;
    }
    const finish = event.target.closest("[data-asg-finish]");
    if (finish) {
      const ctx = contexts.get(finish.dataset.asgFinish);
      if (ctx) await openGenerator(ctx, finish, { session: true });
      return;
    }
    const open = event.target.closest("[data-asg-open]");
    if (open) {
      const [studentId, courseId, recordId, variant] = String(open.dataset.asgOpen || "").split("|");
      const ctx = contexts.get(`${studentId}|${courseId}`);
      const record = ctx && ctx.doc && ctx.doc.assignments ? ctx.doc.assignments[recordId] : null;
      if (ctx && record) await openPreview(ctx, record, variant === "teacher" ? "teacher" : "student");
      return;
    }
    const variantBtn = event.target.closest("[data-asg-variant]");
    if (variantBtn && previewState) {
      /* The view-only layout override survives the copy switch. */
      await openPreview(previewState.ctx, previewState.record, variantBtn.dataset.asgVariant, previewState.shareCtx, previewState.layoutKey);
      return;
    }
    const shareBtn = event.target.closest("[data-asg-share]");
    if (shareBtn) {
      const [studentId, courseId, recordId] = String(shareBtn.dataset.asgShare || "").split("|");
      const ctx = contexts.get(`${studentId}|${courseId}`);
      const record = ctx && ctx.doc && ctx.doc.assignments ? ctx.doc.assignments[recordId] : null;
      if (ctx && record) openSharePanel(ctx, record);
      return;
    }
    const shareGroupBtn = event.target.closest("[data-asg-share-group]");
    if (shareGroupBtn) {
      const [studentId, courseId, recordId] = String(shareGroupBtn.dataset.asgShareGroup || "").split("|");
      const ctx = contexts.get(`${studentId}|${courseId}`);
      const record = ctx && ctx.share && ctx.share.groupRecords ? ctx.share.groupRecords[recordId] : null;
      if (ctx && record) openSharePanel(ctx, record);
      return;
    }
    /* Follow-up toggles (§28.7): one step along the
       open -> returned -> checked ladder (or one step back). The
       ctx callback routes to the right store API and refreshes;
       the chip re-renders from the saved record. */
    const followBtn = event.target.closest("[data-asg-follow]");
    if (followBtn) {
      const [studentId, courseId, recordId, action] = String(followBtn.dataset.asgFollow || "").split("|");
      const ctx = contexts.get(`${studentId}|${courseId}`);
      const record = ctx && ctx.doc && ctx.doc.assignments ? ctx.doc.assignments[recordId] : null;
      if (ctx && record && ctx.followUp) await ctx.followUp(record, action);
      return;
    }
    const followGroupBtn = event.target.closest("[data-asg-follow-group]");
    if (followGroupBtn) {
      const [studentId, courseId, recordId, action] = String(followGroupBtn.dataset.asgFollowGroup || "").split("|");
      const ctx = contexts.get(`${studentId}|${courseId}`);
      const record = ctx && ctx.share && ctx.share.groupRecords ? ctx.share.groupRecords[recordId] : null;
      if (ctx && record && ctx.followUp) await ctx.followUp(record, action);
      return;
    }
    const openGroup = event.target.closest("[data-asg-open-group]");
    if (openGroup) {
      const [studentId, courseId, recordId, variant] = String(openGroup.dataset.asgOpenGroup || "").split("|");
      const ctx = contexts.get(`${studentId}|${courseId}`);
      const record = ctx && ctx.share && ctx.share.groupRecords ? ctx.share.groupRecords[recordId] : null;
      if (ctx && record) {
        const displayCtx = { ...ctx, name: record.audience.groupName };
        await openPreview(displayCtx, record, variant === "teacher" ? "teacher" : "student", ctx);
      }
      return;
    }
    const groupGen = event.target.closest("[data-asg-group-generate]");
    if (groupGen) {
      const ctx = contexts.get(groupGen.dataset.asgGroupGenerate);
      if (ctx) await openGroupGenerator(ctx, groupGen);
      return;
    }
    const markBtn = event.target.closest("[data-asg-mark]");
    if (markBtn) {
      const [studentId, courseId, recordId] = String(markBtn.dataset.asgMark || "").split("|");
      const ctx = contexts.get(`${studentId}|${courseId}`);
      const record = ctx && ctx.doc && ctx.doc.assignments ? ctx.doc.assignments[recordId] : null;
      if (ctx && record && ctx.setMarking) await openMarking(ctx, record, markBtn);
      return;
    }
    if (event.target.closest("[data-asg-share-preview]") && previewState) {
      openSharePanel(previewState.shareCtx || previewState.ctx, previewState.record);
      return;
    }
    if (event.target.closest("[data-asg-print]")) { await printPreview(); return; }
    if (event.target.closest("[data-asg-close-preview]")) { closePreview(); }
  });

  /* Viewer layout switcher (§20.6): re-render the open copy in the
     chosen layout. The stored record is never written - the share
     link and the history label keep the record's own layout. */
  document.addEventListener("change", async (event) => {
    /* Score entry on a checked history item: empty clears, halves
       allowed, never above the paper's total. The ctx callback
       routes to the store API (which validates again, strictly);
       a rejected value toasts and the refresh re-renders the
       stored score. */
    const scoreInput = event.target.closest("[data-asg-score], [data-asg-score-group]");
    if (scoreInput) {
      const group = scoreInput.hasAttribute("data-asg-score-group");
      const [studentId, courseId, recordId] = String(
        group ? scoreInput.dataset.asgScoreGroup : scoreInput.dataset.asgScore || "").split("|");
      const ctx = contexts.get(`${studentId}|${courseId}`);
      const record = ctx
        ? (group
          ? (ctx.share && ctx.share.groupRecords ? ctx.share.groupRecords[recordId] : null)
          : (ctx.doc && ctx.doc.assignments ? ctx.doc.assignments[recordId] : null))
        : null;
      if (ctx && record && ctx.setScore) {
        const raw = String(scoreInput.value || "").trim();
        const score = raw === "" ? null : Number(raw);
        if (score !== null && (!Number.isFinite(score) || score < 0 || score > record.totalMarks
          || Math.abs(score * 2 - Math.round(score * 2)) > 1e-9)) {
          if (ctx.toast) ctx.toast(`Score must be between 0 and ${record.totalMarks} (halves allowed).`, "error");
          scoreInput.value = "";
          return;
        }
        await ctx.setScore(record, score);
      }
      return;
    }
    const select = event.target.closest("[data-asg-layout-select]");
    if (select && previewState) {
      previewState.layoutKey = Core.effectiveLayoutKey(previewState.record, select.value);
      await renderPreviewPaper();
    }
  });

  /* Escape closes the viewer (live-test fix §20.4 - the viewer had
     no keyboard exit at all). When the share dialog is open above
     the viewer it owns the keyboard; leave Escape to it then. */
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !previewState) return;
    const modal = document.getElementById("asgModal");
    if (modal && !modal.hidden) return;
    closePreview();
  });

  root.EliteAssignments = { renderSection, openPreview, closePreview, openSession, openRevision, openMarking, loadBank, COURSE_META, assignmentPaperSpec, ensurePaperEngine };
})(window);
