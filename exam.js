(function () {
  const params = new URLSearchParams(window.location.search);
  const requestedPathway = params.get("pathway");
  const requestedCourse = (params.get("course") || "").toLowerCase();
  const pathname = window.location.pathname.toLowerCase();
  const IAL_COURSES = {
    wma11: {
      id: "wma11",
      code: "WMA11",
      unitName: "Pure 1",
      label: "IAL Pure 1",
      title: "IAL Pure 1 Revision Book & Test Builder",
      heroTitle: "Build a full Pure 1 test.",
      heroCopy: "Use the same builder engine for WMA11: random mocks, hand-built tests, quick revision quizzes, full prediction booklets, saved tests, marking, and printable worked solutions.",
      unitAllLabel: "All Pure 1",
      pageHref: "ial/wma11/index.html",
      topics: () => window.WMA11_TOPICS || [],
      questions: () => window.WMA11_QUESTIONS || [],
      storagePrefix: "eliteWMA11"
    },
    wma12: {
      id: "wma12",
      code: "WMA12",
      unitName: "Pure 2",
      label: "IAL Pure 2",
      title: "IAL Pure 2 Revision Book & Test Builder",
      heroTitle: "Build a full Pure 2 test.",
      heroCopy: "Use the same builder engine for WMA12: random mocks, hand-built tests, revision books, saved tests, marking, and printable worked solutions.",
      unitAllLabel: "All Pure 2",
      pageHref: "ial/wma12/index.html",
      topics: () => window.WMA12_TOPICS || [],
      questions: () => window.WMA12_QUESTIONS || [],
      storagePrefix: "eliteWMA12"
    },
    wma13: {
      id: "wma13",
      code: "WMA13",
      unitName: "Pure 3",
      label: "IAL Pure 3",
      title: "IAL Pure 3 Revision Book & Test Builder",
      heroTitle: "Build a full Pure 3 test.",
      heroCopy: "Use the same builder engine for WMA13: random mocks, hand-built tests, revision books, saved tests, marking, and printable worked solutions.",
      unitAllLabel: "All Pure 3",
      pageHref: "ial/wma13/index.html",
      topics: () => window.WMA13_TOPICS || [],
      questions: () => window.WMA13_QUESTIONS || [],
      storagePrefix: "eliteWMA13"
    },
    wme01: {
      id: "wme01",
      code: "WME01",
      unitName: "Mechanics 1",
      label: "IAL Mechanics 1",
      title: "IAL Mechanics 1 Revision Book & Test Builder",
      heroTitle: "Build a full Mechanics 1 test.",
      heroCopy: "Use the same builder engine for WME01: random mocks, hand-built tests, revision books, saved tests, marking, and printable worked solutions.",
      unitAllLabel: "All Mechanics 1",
      pageHref: "ial/wme01/index.html",
      topics: () => window.WME01_TOPICS || [],
      questions: () => window.WME01_QUESTIONS || [],
      storagePrefix: "eliteWME01"
    }
  };
  const requestedIalCourse = requestedCourse
    || (pathname.includes("/ial/wme01/") ? "wme01" : pathname.includes("/ial/wma13/") ? "wma13" : pathname.includes("/ial/wma12/") ? "wma12" : pathname.includes("/ial/wma11/") ? "wma11" : "");
  const ialCourse = requestedPathway === "pure" || requestedIalCourse
    ? IAL_COURSES[requestedIalCourse] || IAL_COURSES.wma11
    : null;

  const BACCALAUREATE_CONCEPT_TITLES = Object.freeze({
    "C01-K01": "Binomial & Multinomial",
    "C01-K02": "Polynomial Division",
    "C01-K03": "Rational Expressions",
    "C01-K04": "Identities & Proofs",
    "C01-K05": "Inequalities",
    "C02-K01": "Arithmetic Sequences",
    "C02-K02": "Geometric Sequences",
    "C02-K03": "Summation",
    "C02-K04": "Advanced Sequences",
    "C02-K05": "Recurrence & Induction",
    "C03-K01": "Complex Numbers",
    "C03-K02": "Quadratic Equations",
    "C03-K03": "Polynomial Theorems",
    "C03-K04": "Higher-Degree Equations",
    "C04-K01": "Coordinate Geometry",
    "C04-K02": "Triangles & Lines",
    "C04-K03": "Circles",
    "C05-K01": "Angles & Basic Trigonometry",
    "C05-K02": "Trig Identities & Evaluation",
    "C05-K03": "Trigonometric Graphs",
    "C05-K04": "Trig Equations & Inequalities",
    "C05-K05": "Advanced Theorems & Applications",
    "C06-K01": "Exponents & Roots",
    "C06-K02": "Exponential Functions & Applications",
    "C06-K03": "Logarithms & Properties",
    "C06-K04": "Applications of Logarithms",
    "C07-K01": "Limits & Derivatives",
    "C07-K02": "Differentiation & Tangents",
    "C07-K03": "Polynomial Differentiation Applications",
    "C07-K04": "Definite Integrals & Applications",
    "C07-K05": "Geometric Integration Applications",
    "C08-K01": "Random Variables",
    "C08-K02": "Expected Value & Variance"
  });

  function baccalaureateTopicParts(item = {}) {
    const chapterMatch = String(item.chapter_id || "").match(/C0*(\d+)/i);
    const conceptMatch = String(item.concept_id || item.topic_id || "").match(/K0*(\d+)/i);
    const chapterNumber = chapterMatch ? Number(chapterMatch[1]) : null;
    const explicitConcept = Number(item.concept_number);
    const conceptNumber = Number.isFinite(explicitConcept) && explicitConcept > 0
      ? explicitConcept
      : conceptMatch ? Number(conceptMatch[1]) : null;
    const title = BACCALAUREATE_CONCEPT_TITLES[item.concept_id]
      || item.concept_title
      || item.concept_id
      || item.topic_id
      || "Concept";
    return { chapterNumber, conceptNumber, title };
  }

  function baccalaureateTopicLabel(item = {}) {
    const { chapterNumber, conceptNumber, title } = baccalaureateTopicParts(item);
    const codes = [chapterNumber ? `CH${chapterNumber}` : "", conceptNumber ? `C${conceptNumber}` : ""].filter(Boolean).join(" · ");
    return codes ? `${codes} — ${title}` : title;
  }

  const baccalaureateCourse = requestedPathway === "baccalaureate" || requestedCourse === "baccalaureate" || requestedCourse === "egyptian-baccalaureate"
    ? {
        id: "egyptian-baccalaureate",
        mode: "baccalaureate",
        label: "Egyptian Baccalaureate Mathematics 2026",
        title: "Egyptian Baccalaureate Test Builder",
        heroTitle: "Build a Baccalaureate test.",
        heroCopy: "Choose a chapter or concept, build a random test, print it, and open the matching worked solutions.",
        unitLabel: "Chapter",
        unitAllLabel: "All chapters",
        units: [...new Set((window.EGYPTIAN_BACCALAUREATE_QUESTIONS || []).map((item) => item.chapter_id).filter(Boolean))],
        courseCode: "EB-MATH-2026",
        questions: (window.EGYPTIAN_BACCALAUREATE_QUESTIONS || []).map((item) => ({
          id: item.id,
          source_id: item.source_id || item.id,
          bank: "all",
          course: "egyptian-baccalaureate",
          is_expertise: item.level === "L3" || item.level === "L4" || Boolean(item.combined),
          unit: item.chapter_id,
          part: ["C01", "C02", "C03", "C04"].includes(item.chapter_id) ? "part-1" : "part-2",
          linear_unit: item.chapter_id,
          modular_unit: item.chapter_id,
          topic: item.concept_title || item.concept_id || item.topic_id,
          topic_label: baccalaureateTopicLabel(item),
          topics: [item.concept_title || item.concept_id || item.topic_id].filter(Boolean),
          topic_slug: item.concept_id || item.topic_id,
          topic_slugs: [item.concept_id || item.topic_id].filter(Boolean),
          paper: item.chapter_id,
          code: item.family_id,
          question: item.id,
          marks: item.marks || (item.format === "mcq" ? 1 : 2),
          image: item.image,
          question_text: item.stem || item.prompt || item.id,
          finalAnswer: item.final_answer,
          steps: item.solution || [],
          question_format: item.format,
          options: item.options || [],
          correct_option: item.correct_option,
          family_id: item.family_id,
          variant_id: item.variant_id,
          concept_id: item.concept_id,
          concept_number: item.concept_number,
          visual_asset: item.visual_asset || null
        })),
        topics: [...new Set((window.EGYPTIAN_BACCALAUREATE_QUESTIONS || []).map((item) => JSON.stringify({
          topic: item.concept_title || item.concept_id || item.topic_id,
          label: baccalaureateTopicLabel(item),
          unit: item.chapter_id
        })))].map((item) => JSON.parse(item)),
        solutions: Object.fromEntries((window.EGYPTIAN_BACCALAUREATE_QUESTIONS || []).map((item) => [item.id, {
          status: "checked",
          checkedBy: "Dr Eslam Ahmed",
          steps: (item.solution || []).map((body, index) => ({ title: `Step ${index + 1}`, body: normalizeMathDelimiters(body) })),
          finalAnswer: normalizeMathDelimiters(item.final_answer || ""),
          correctOption: item.correct_option
        }])),
        reviewKey: "eliteEgyptianBaccalaureateMistakeBoxV1",
        solvedKey: "eliteEgyptianBaccalaureateSolvedV1",
        selectedKey: "eliteEgyptianBaccalaureateSelectedV1"
      }
    : null;

  function normalizeMathDelimiters(value) {
    return String(value || "")
      .replace(/\$\$([\s\S]+?)\$\$/g, "\\[$1\\]")
      .replace(/\$([^$\n]+?)\$/g, "\\($1\\)");
  }

  function ialTopicName(def, slug, fallback = "") {
    return (def.topics() || []).find((topic) => topic.slug === slug)?.name || fallback || slug;
  }

  function normalizeIalQuestion(def, item) {
    const primarySlug = item.primaryTopic || item.topic;
    const primaryName = item.primaryTopicName || item.topicName || ialTopicName(def, primarySlug);
    const topicNames = item.topicNames?.length
      ? item.topicNames
      : (item.topics || [primarySlug]).map((slug) => ialTopicName(def, slug, primaryName));
    return {
      id: item.id,
      source_id: item.id,
      bank: "all",
      course: def.id,
      is_expertise: Number(item.qNo || 0) >= 6,
      unit: def.code,
      linear_unit: def.code,
      modular_unit: def.code,
      topic: primaryName,
      topics: topicNames,
      topic_slug: primarySlug,
      topic_slugs: item.topics || [primarySlug],
      year: item.year,
      session: item.session,
      paper: item.paper,
      code: item.paperCode,
      paper_code: item.paperCode,
      question: item.qNo,
      marks: item.marks,
      filename: item.downloadName,
      image: item.image,
      question_text: [
        item.id,
        item.paper,
        primaryName,
        ...(topicNames || []),
        `Question ${item.qNo}`,
        `${item.marks} marks`
      ].join(" "),
      finalAnswer: item.finalAnswer,
      steps: item.steps || []
    };
  }

  function ialSolution(def, item) {
    return {
      status: "checked",
      checkedBy: "Dr Eslam Ahmed",
      updated: item.updated || "",
      topicNote: item.topicName || ialTopicName(def, item.topic),
      steps: (item.steps || []).map((step) => ({
        title: step.title || "Step",
        body: normalizeMathDelimiters(step.body || "")
      })),
      finalAnswer: normalizeMathDelimiters(item.finalAnswer || "")
    };
  }

  const course = ialCourse
    ? {
        id: ialCourse.id,
        mode: "pure",
        title: ialCourse.title,
        heroTitle: ialCourse.heroTitle,
        heroCopy: ialCourse.heroCopy,
        unitLabel: "Course",
        unitAllLabel: ialCourse.unitAllLabel,
        units: [ialCourse.code],
        courseCode: ialCourse.code,
        coursePageHref: ialCourse.pageHref,
        topics: ialCourse.topics().map((topic) => ({ topic: topic.name, unit: ialCourse.code })),
        questions: ialCourse.questions().map((item) => normalizeIalQuestion(ialCourse, item)),
        solutions: Object.fromEntries(ialCourse.questions().map((item) => [item.id, ialSolution(ialCourse, item)])),
        reviewKey: `${ialCourse.storagePrefix}MistakeBoxV1`,
        solvedKey: `${ialCourse.storagePrefix}SolvedV1`,
        selectedKey: `${ialCourse.storagePrefix}SelectedV1`
      }
    : baccalaureateCourse
    ? baccalaureateCourse
    : {
        id: "igcse",
        mode: "igcse",
        title: "Mocks, Test Builder & Revision Book",
        heroTitle: "Build the exact paper you need.",
        heroCopy: "Generate random mocks, hand-pick topic tests, or build quick revision quizzes and full prediction booklets from past-paper patterns, gaps, mistakes, and weak topics.",
        questions: window.QUESTION_DATA || [],
        solutions: window.SOLUTION_DATA || {},
        reviewKey: "eliteMistakeBoxV1",
        solvedKey: "solvedExpertiseQuestions",
        selectedKey: "selectedExpertiseQuestions"
      };

  const modularV7 = window.EliteModularV7;
  const v7Courses = Object.values(modularV7?.courses || {});
  const questions = [...course.questions, ...v7Courses.flatMap((unit) => unit.questions)];
  if (v7Courses.length) window.QUESTION_DATA = questions;
  let solutions = { ...course.solutions, ...modularV7?.worked };
  let fullSolutionsPromise = null;
  const ialPrintPalettes = { wma11: "pure", wma12: "mulberry", wma13: "pure", wme01: "teal" };
  const activePrintPalette = course.mode === "baccalaureate"
    ? "baccalaureate"
    : course.mode === "pure"
    ? ialPrintPalettes[course.id] || "pure"
    : requestedPathway === "modular" || window.ELITE_PATHWAY?.mode === "modular"
      ? "modular"
      : "linear";
  if (document.body) {
    document.body.dataset.pathway = course.mode === "pure" ? "pure" : activePrintPalette;
    document.body.dataset.coursePalette = activePrintPalette;
    window.ElitePrint?.applyPrintPalette?.();
  }
  const keySuffix = course.id === "igcse" ? "" : `:${course.id}`;
  const EXAM_KEY = `eliteMockExamV1${keySuffix}`;
  const HISTORY_KEY = `eliteMockExamHistoryV1${keySuffix}`;
  const REVIEW_KEY = course.reviewKey;
  const SOLVED_KEY = course.solvedKey;
  const SELECTED_KEY = course.selectedKey;
  const SAVED_TESTS_KEY = `eliteSavedTestsV1${keySuffix}`;
  /* "Past-paper questions only": leaves out the practice questions (Elite Practice "EP" and the
     lesson practice "V7"). Off = practice included (the default). One setting for random mocks,
     topic tests and revision books, remembered per course. */
  const PAST_ONLY_KEY = `elitePastPapersOnlyV1${keySuffix}`;
  let pastPapersOnly = false;
  try { pastPapersOnly = window.localStorage.getItem(PAST_ONLY_KEY) === "1"; } catch (err) { /* private mode */ }
  const isPracticeQuestion = (question) => question.ep === true || question.paper_code === "EP" || question.paper_code === "V7" || question.code === "EP";
  const MIN_REVISION_COUNT = 10;
  const DRAFT_KEY = `eliteTestBuilderDraftV1${keySuffix}`;
  const MAX_FILTER_RESULTS = 80;
  const RANDOM_BUILD_VERSION = "random-balanced-v3";
  const RECENT_KEY = `eliteRecentPaperSourcesV1${keySuffix}`;
  const RECENT_PAPER_LIMIT = 6;
  const MINUTES_PER_MARK = 1.2;
  const LEVELS = ["easy", "medium", "hard"];
  const LEVEL_LABELS = { easy: "Easy", medium: "Medium", hard: "Hard" };
  /* Target share of each marks-based level. "natural" follows the eligible pool. */
  const LEVEL_MIXES = {
    natural: null,
    balanced: { easy: 0.3, medium: 0.4, hard: 0.3 },
    foundation: { easy: 0.5, medium: 0.35, hard: 0.15 },
    challenge: { easy: 0.1, medium: 0.35, hard: 0.55 }
  };
  const SEED_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const REVISION_BUILD_VERSION = "revision-book-v2";
  const CUSTOM_BUILD_VERSION = "custom-test-v2";

  function hasFullSolutionBundle(bundle = course.mode === "igcse" ? window.SOLUTION_DATA : solutions) {
    return Object.values(bundle || {}).some((solution) => Boolean(
      solution?.source || (Array.isArray(solution?.steps) && solution.steps.length)
    ));
  }

  function setRuntimeBusy(control, busy) {
    if (!control) return;
    control.setAttribute("aria-busy", String(busy));
    control.classList.toggle("is-loading", busy);
    control.disabled = busy;
    if (!busy) renderButtons();
  }

  async function ensureExamSolutions(control) {
    if (course.mode === "pure" || hasFullSolutionBundle()) return solutions;
    if (fullSolutionsPromise) return fullSolutionsPromise;
    if (!window.EliteRuntime?.loadScript) throw new Error("Solution loader is unavailable");

    setRuntimeBusy(control, true);
    fullSolutionsPromise = window.EliteRuntime.loadScript("solutions-data.js?v=20261024a", {
      id: "eliteExamSolutions",
      test: () => hasFullSolutionBundle(window.SOLUTION_DATA)
    }).then(() => {
      if (!hasFullSolutionBundle(window.SOLUTION_DATA)) {
        throw new Error("The worked-solution bundle is incomplete");
      }
      solutions = { ...window.SOLUTION_DATA, ...modularV7?.worked };
      course.solutions = solutions;
      return solutions;
    }).catch((error) => {
      fullSolutionsPromise = null;
      throw error;
    }).finally(() => setRuntimeBusy(control, false));
    return fullSolutionsPromise;
  }

  const els = {
    modeTabs: [...document.querySelectorAll("[data-exam-mode]")],
    modePanels: [...document.querySelectorAll("[data-mode-panel]")],
    bank: document.getElementById("examBank"),
    part: document.getElementById("examPart"),
    partLabel: document.getElementById("examPartLabel"),
    unit: document.getElementById("examUnit"),
    topic: document.getElementById("examTopic"),
    duration: document.getElementById("examDuration"),
    count: document.getElementById("examCount"),
    targetMarks: document.getElementById("examTargetMarks"),
    topicMix: document.getElementById("examTopicMix"),
    topicMixSummary: document.getElementById("examTopicMixSummary"),
    unsolvedOnly: document.getElementById("examUnsolvedOnly"),
    avoidRepeats: document.getElementById("examAvoidRepeats"),
    levelMix: document.getElementById("examLevelMix"),
    order: document.getElementById("examOrder"),
    seed: document.getElementById("examSeed"),
    plan: document.getElementById("examPlanSummary"),
    copyLink: document.getElementById("copyTestLinkBtn"),
    randomPreset: document.getElementById("randomPreset"),
    start: document.getElementById("startExamBtn"),
    finish: document.getElementById("finishExamBtn"),
    save: document.getElementById("saveExamBtn"),
    saveTest: document.getElementById("saveCurrentTestBtn"),
    reset: document.getElementById("resetExamBtn"),
    print: document.getElementById("printExamBtn"),
    download: document.getElementById("downloadExamBtn"),
    downloadSolution: document.getElementById("downloadSolutionBtn"),
    quickGrid: document.querySelector("[data-quick-grid]"),
    downloadKey: document.getElementById("downloadKeyBtn"),
    versionB: document.getElementById("versionBBtn"),
    share: document.getElementById("shareExamBtn"),
    moreToggle: document.querySelector("[data-exam-more-toggle]"),
    moreMenu: document.getElementById("examMoreMenu"),
    liveBar: document.getElementById("examLiveBar"),
    history: document.getElementById("examHistory"),
    quickReady: document.querySelector("[data-quick-ready]"),
    printSolution: document.getElementById("printSolutionBtn"),
    timer: document.getElementById("examTimer"),
    timerLabel: document.getElementById("examTimerLabel"),
    result: document.getElementById("examResultCard"),
    weakness: document.getElementById("examWeaknessGrid"),
    paper: document.getElementById("examPaper"),
    customSearch: document.getElementById("builderSearch"),
    customBank: document.getElementById("builderBank"),
    customPart: document.getElementById("builderPart"),
    customPartLabel: document.getElementById("builderPartLabel"),
    customUnit: document.getElementById("builderUnit"),
    customTopic: document.getElementById("builderTopic"),
    customPaper: document.getElementById("builderPaper"),
    customDifficulty: document.getElementById("builderDifficulty"),
    customStatus: document.getElementById("builderStatus"),
    customMinMarks: document.getElementById("builderMinMarks"),
    customMaxMarks: document.getElementById("builderMaxMarks"),
    customResults: document.getElementById("builderResults"),
    customSummary: document.getElementById("builderSummary"),
    addVisible: document.getElementById("addVisibleBtn"),
    addPracticeSelected: document.getElementById("addPracticeSelectedBtn"),
    clearDraft: document.getElementById("clearDraftBtn"),
    useDraft: document.getElementById("useDraftBtn"),
    printDraft: document.getElementById("printDraftBtn"),
    printDraftSolution: document.getElementById("printDraftSolutionBtn"),
    draftList: document.getElementById("draftList"),
    draftSummary: document.getElementById("draftSummary"),
    smartBank: document.getElementById("smartBank"),
    smartUnit: document.getElementById("smartUnit"),
    smartPart: document.getElementById("smartPart"),
    smartPartLabel: document.getElementById("smartPartLabel"),
    smartProfile: document.getElementById("smartProfile"),
    smartCount: document.getElementById("smartCount"),
    smartDuration: document.getElementById("smartDuration"),
    smartMistakes: document.getElementById("smartMistakes"),
    smartWeakTopics: document.getElementById("smartWeakTopics"),
    smartUnsolved: document.getElementById("smartUnsolved"),
    generateSmart: document.getElementById("generateSmartBtn"),
    smartAnalysisSummary: document.getElementById("smartAnalysisSummary"),
    smartTopicPlan: document.getElementById("smartTopicPlan"),
    smartTopicMix: document.getElementById("smartTopicMix"),
    smartTopicMixSummary: document.getElementById("smartTopicMixSummary"),
    savedTests: document.getElementById("savedTestsList"),
    savedSummary: document.getElementById("savedTestsSummary")
  };

  const byId = new Map(questions.map((question) => [question.id, question]));

  let state = readState();
  let activeMode = "random";
  let draftIds = readJson(DRAFT_KEY, []);
  let tickHandle = null;
  let filteredBuilderQuestions = [];
  let lastRevisionBook = null;
  let plannedMinutes = 90;
  let notice = "";

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function readJson(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
    } catch (err) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function readState() {
    return readJson(EXAM_KEY, { status: "idle", ids: [], scores: {}, kind: "random" });
  }

  function saveState() {
    writeJson(EXAM_KEY, state);
  }

  function saveDraft() {
    writeJson(DRAFT_KEY, draftIds);
  }

  function buildConfigKey(config) {
    return JSON.stringify(config || null);
  }

  function currentPaperMatches(kind, config) {
    return Boolean(
      state.ids?.length &&
      state.kind === kind &&
      buildConfigKey(state.buildConfig) === buildConfigKey(config)
    );
  }

  function savedTests() {
    return readJson(SAVED_TESTS_KEY, []);
  }

  function saveSavedTests(items) {
    writeJson(SAVED_TESTS_KEY, items);
  }

  function sourceKey(question) {
    return question.source_id || question.id;
  }

  function sourceSet(ids) {
    return new Set(ids.map((id) => byId.get(id)).filter(Boolean).map(sourceKey));
  }

  function solvedSet() {
    const solved = new Set(readJson(SOLVED_KEY, []));
    const sources = sourceSet([...solved]);
    return { ids: solved, sources };
  }

  function selectedSet() {
    const selected = new Set(readJson(SELECTED_KEY, []));
    const sources = sourceSet([...selected]);
    return { ids: selected, sources };
  }

  function isSolved(question) {
    const solved = solvedSet();
    return solved.ids.has(question.id) || solved.sources.has(sourceKey(question));
  }

  function isPracticeSelected(question) {
    const selected = selectedSet();
    return selected.ids.has(question.id) || selected.sources.has(sourceKey(question));
  }

  function activePathway() {
    if (course.mode === "baccalaureate") return "baccalaureate";
    if (course.mode === "pure") return "pure";
    return window.ELITE_PATHWAY?.mode === "modular" ? "modular" : "linear";
  }

  function displayUnit(question) {
    if (activePathway() === "pure" || activePathway() === "baccalaureate") return question.unit || course.courseCode || "";
    return activePathway() === "modular" ? question.modular_unit : question.linear_unit;
  }

  function unitsForPathway() {
    if (activePathway() === "pure" || activePathway() === "baccalaureate") return course.units || [course.courseCode || ""];
    const catalog = activePathway() === "modular" ? window.MODULAR_TOPIC_CATALOG || [] : window.LINEAR_TOPIC_CATALOG || [];
    return [...new Set(catalog.map((entry) => entry.unit))];
  }

  function topicsForUnit(unit, part = "") {
    if (activePathway() === "pure" || activePathway() === "baccalaureate") {
      if (activePathway() === "baccalaureate" && part) {
        const allowed = new Set(questions.filter((question) => questionMatchesPart(question, part)).map((question) => question.topic));
        return (course.topics || []).filter((entry) => (!unit || entry.unit === unit) && allowed.has(entry.topic)).map((entry) => entry.topic);
      }
      return (course.topics || []).filter((entry) => !unit || entry.unit === unit).map((entry) => entry.topic);
    }
    const catalog = activePathway() === "modular" ? window.MODULAR_TOPIC_CATALOG || [] : window.LINEAR_TOPIC_CATALOG || [];
    const lessons = v7Courses.flatMap((group) => group.questions[0]?.modular_unit === unit || !unit ? group.lessons.map((lesson) => lesson.name) : []);
    return [...lessons, ...catalog.filter((entry) => !unit || entry.unit === unit).map((entry) => entry.topic)];
  }

  function topicDisplayLabel(topic, unit = "") {
    if (course.mode !== "baccalaureate") return window.eliteTopicLabel ? window.eliteTopicLabel(topic) : topic;
    return (course.topics || []).find((entry) => entry.topic === topic && (!unit || entry.unit === unit))?.label || topic;
  }

  function questionTopicLabel(question) {
    return question?.topic_label || topicDisplayLabel(question?.topic || "", question?.unit || "");
  }

  // A question picked through one of its extra topics (e.g. "Factorise, hence solve" chosen for
  // Quadratic Equations) is labelled with the topic the student asked for, main topic in brackets.
  function paperTopicLabel(question) {
    const main = questionTopicLabel(question);
    const wanted = state.buildConfig?.topics || [];
    if (!wanted.length || wanted.includes(question.topic)) return main;
    const match = (question.topics || []).find((topic) => wanted.includes(topic));
    return match ? `${topicDisplayLabel(match)} (${main})` : main;
  }

  function fillSelect(select, values, firstLabel, preserve = "", labelForValue = (value) => value) {
    if (!select) return;
    const current = preserve || select.value;
    select.innerHTML = `<option value="">${escapeHtml(firstLabel)}</option>${values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(labelForValue(value))}</option>`).join("")}`;
    if (values.includes(current)) select.value = current;
  }

  function selectedTopicMix(container) {
    if (!container) return [];
    return [...container.querySelectorAll("input[type='checkbox']:checked:not(:disabled)")].map((input) => input.value);
  }

  function combinedTopicSelection(singleTopic, container) {
    return normaliseTopicList([singleTopic || "", ...selectedTopicMix(container)]);
  }

  function randomTopicSelection() {
    return combinedTopicSelection(els.topic?.value || "", els.topicMix);
  }

  function setTopicMix(container, topics = []) {
    if (!container) return;
    const wanted = new Set(topics.filter(Boolean));
    container.querySelectorAll("input[type='checkbox']").forEach((input) => {
      input.checked = !input.disabled && wanted.has(input.value);
    });
  }

  function setTopicMixByMode(container, mode = "clear") {
    if (!container) return;
    container.querySelectorAll("input[type='checkbox']").forEach((input) => {
      const row = input.closest("label");
      const available = Number(row?.querySelector("em")?.textContent || 0) > 0;
      input.checked = !input.disabled && (mode === "all" || (mode === "available" && available));
    });
    container.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function topicPoolCount(topic, bank, unit, part = "") {
    return questions
      .filter((question) => questionMatchesBank(question, bank))
      .filter((question) => !pastPapersOnly || !isPracticeQuestion(question))
      .filter((question) => questionMatchesPart(question, part))
      .filter((question) => questionMatchesUnit(question, unit))
      .filter((question) => questionMatchesTopic(question, topic)).length;
  }

  function renderTopicMix(container, summary, unit = "", bank = "all", part = "") {
    if (!container) return;
    const previous = new Set(selectedTopicMix(container));
    const rows = topicsForUnit(unit, part).map((topic) => ({ topic, count: topicPoolCount(topic, bank, unit, part) }));
    const row = ({ topic, count }) => {
      const checked = count && previous.has(topic) ? " checked" : "";
      return `<label${count ? "" : ' class="is-empty" title="No past-paper questions on this topic in this bank yet"'}><input type="checkbox" value="${escapeHtml(topic)}"${checked}${count ? "" : " disabled"}> <span>${escapeHtml(topicDisplayLabel(topic, unit))}</span><em>${count}</em></label>`;
    };
    // Every syllabus topic stays visible. Topics with no past-paper questions sit at the end, greyed,
    // so students can see the whole course instead of wondering where a topic went.
    const empty = rows.filter((item) => !item.count);
    container.innerHTML = (rows.filter((item) => item.count).map(row).join("")
      + (empty.length ? `<p class="topic-mix-empty-note">Not in this bank's past papers yet - practise these from the topic notes:</p>${empty.map(row).join("")}` : ""))
      || `<div class="empty-roadmap">No topics match this chapter yet.</div>`;
    updateTopicMixSummary(container, summary);
  }

  function updateTopicMixSummary(container, summary) {
    if (!container || !summary) return;
    const selected = selectedTopicMix(container);
    summary.textContent = selected.length ? `${selected.length} selected` : "All topics";
  }

  function populatePathwayFilters() {
    const units = unitsForPathway();
    const allLabel = course.unitAllLabel || (activePathway() === "modular" ? "Both units" : "All chapters");
    fillSelect(els.unit, units, allLabel);
    fillSelect(els.customUnit, units, allLabel);
    fillSelect(els.smartUnit, units, allLabel);
    refreshTopicOptions();
    refreshBuilderTopicOptions();
    refreshSmartTopicOptions();
  }

  function setSelectIfPresent(select, value) {
    if (!select || !value) return;
    if ([...select.options].some((option) => option.value === value)) {
      select.value = value;
    }
  }

  function applyUrlDefaults() {
    const params = new URLSearchParams(window.location.search);
    const unit = params.get("unit");
    const bank = params.get("bank");
    const part = params.get("part");
    const mode = params.get("mode");
    const profile = params.get("profile");
    const topicsParam = params.get("topics") || "";
    const urlTopics = topicsParam
      ? topicsParam.split("|").map((item) => item.trim()).filter(Boolean)
      : params.getAll("topic").map((item) => item.trim()).filter(Boolean);
    setSelectIfPresent(els.unit, unit);
    setSelectIfPresent(els.customUnit, unit);
    setSelectIfPresent(els.smartUnit, unit);
    setSelectIfPresent(els.bank, bank);
    setSelectIfPresent(els.part, part);
    setSelectIfPresent(els.customBank, bank);
    setSelectIfPresent(els.customPart, part);
    setSelectIfPresent(els.smartBank, bank);
    setSelectIfPresent(els.smartPart, part);
    setSelectIfPresent(els.smartProfile, profile);
    if (mode && els.modeTabs.some((button) => button.dataset.examMode === mode)) {
      activeMode = mode;
    }
    refreshTopicOptions();
    refreshBuilderTopicOptions();
    refreshSmartTopicOptions();
    const singleTopic = urlTopics.length === 1 ? urlTopics[0] : "";
    setSelectIfPresent(els.topic, singleTopic);
    setSelectIfPresent(els.customTopic, singleTopic);
    setTopicMix(els.topicMix, urlTopics);
    setTopicMix(els.smartTopicMix, urlTopics);
    updateTopicMixSummary(els.topicMix, els.topicMixSummary);
    updateTopicMixSummary(els.smartTopicMix, els.smartTopicMixSummary);
    if (STUDENT_MOCK && activeMode === "random" && urlTopics.length) {
      const available = planRandomPaper().pool.length;
      if (available > 0 && available < Number(els.count.value)) {
        const value = String(available);
        if (![...els.count.options].some((option) => option.value === value)) {
          els.count.add(new Option(value + " questions", value));
        }
        els.count.value = value;
      }
    }
    resetStaleStateForUrl({ unit, part, topics: urlTopics, mode });
  }

  function resetStaleStateForUrl({ unit = "", part = "", topics = [], mode = "" } = {}) {
    if (!state.ids?.length) return;
    const kindForMode = { random: "random", custom: "custom", smart: "revision-book" };
    const expectedKind = kindForMode[activeMode];
    const explicitKindMismatch = Boolean(mode && expectedKind && state.kind !== expectedKind);
    const selectedTopics = Array.isArray(topics) ? topics.filter(Boolean) : [];
    const selectionMismatch = state.ids.some((id) => {
      const question = questionById(id);
      if (!question) return true;
      if (part && !questionMatchesPart(question, part)) return true;
      if (unit && !questionMatchesUnit(question, unit)) return true;
      return selectedTopics.length > 0 && !questionMatchesAnyTopic(question, selectedTopics);
    });
    if (!explicitKindMismatch && !selectionMismatch) return;
    state = { status: "idle", ids: [], scores: {}, kind: activeMode === "smart" ? "revision-book" : activeMode };
    draftIds = [];
    saveState();
    saveDraft();
  }

  function setOptionText(select, value, text) {
    const option = select ? [...select.options].find((item) => item.value === value) : null;
    if (option) option.textContent = text;
  }

  function applyCourseDom() {
    if (course.mode !== "pure" && course.mode !== "baccalaureate") return;
    document.body?.classList.remove("pathway-linear", "pathway-modular", "pathway-pure");
    document.body?.classList.add(course.mode === "baccalaureate" ? "pathway-baccalaureate" : "pathway-pure", "exam-course-pure");
    if (course.mode === "baccalaureate") {
      [els.partLabel, els.customPartLabel, els.smartPartLabel].forEach((node) => { if (node) node.hidden = false; });
    }
    document.title = `${course.title} - Elite IGCSE Mathematics`;
    const title = document.getElementById("examTitle");
    if (title) title.textContent = course.heroTitle;
    const heroCopy = document.querySelector(".exam-hero p");
    if (heroCopy) heroCopy.textContent = course.heroCopy;
    document.querySelectorAll("[data-pathway-label='unit']").forEach((node) => {
      node.textContent = course.unitLabel;
    });
    [els.bank, els.customBank, els.smartBank].forEach((select) => {
      setOptionText(select, "all", course.mode === "baccalaureate" ? "Full Baccalaureate bank" : `Full ${course.courseCode || "IAL"} bank`);
      setOptionText(select, "expertise", course.mode === "baccalaureate" ? "Challenge questions" : "Q6+ expertise only");
    });
    const difficulty = [...(els.customDifficulty?.options || [])].find((option) => option.value === "q20");
    if (difficulty) difficulty.textContent = course.mode === "baccalaureate" ? "Challenge questions" : "Q6+ expertise";
    const preset = [...(els.randomPreset?.options || [])].find((option) => option.value === "hard");
    if (preset) preset.textContent = course.mode === "baccalaureate" ? "Challenge questions" : "Q6+ challenge";
  }

  function refreshTopicOptions() {
    fillSelect(els.topic, topicsForUnit(els.unit?.value || "", els.part?.value || ""), "All topics", "", (topic) => topicDisplayLabel(topic, els.unit?.value || ""));
    renderTopicMix(els.topicMix, els.topicMixSummary, els.unit?.value || "", els.bank?.value || "all", els.part?.value || "");
  }

  function refreshBuilderTopicOptions() {
    fillSelect(els.customTopic, topicsForUnit(els.customUnit?.value || "", els.customPart?.value || ""), "All topics", "", (topic) => topicDisplayLabel(topic, els.customUnit?.value || ""));
  }

  function refreshSmartTopicOptions() {
    renderTopicMix(els.smartTopicMix, els.smartTopicMixSummary, els.smartUnit?.value || "", els.smartBank?.value || "all", els.smartPart?.value || "");
  }

  function uniqueSorted(values) {
    return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
  }

  function refreshBuilderPaperOptions() {
    const bank = els.customBank?.value || "all";
    const part = els.customPart?.value || "";
    const unit = els.customUnit?.value || "";
    const topic = els.customTopic?.value || "";
    const papers = questions
      .filter((question) => questionMatchesBank(question, bank))
      .filter((question) => !pastPapersOnly || !isPracticeQuestion(question))
      .filter((question) => questionMatchesPart(question, part))
      .filter((question) => questionMatchesUnit(question, unit))
      .filter((question) => questionMatchesTopic(question, topic))
      .map((question) => question.paper);
    fillSelect(els.customPaper, uniqueSorted(papers), "All papers");
  }

  function questionById(id) {
    return byId.get(id);
  }

  /* ---- seeded randomness ------------------------------------------------
     Every random mock is built from a short seed. The same seed, settings and
     bank version always give the same questions in the same order. */
  let random = Math.random;

  function hashString(value) {
    let h = 2166136261 >>> 0;
    const text = String(value);
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function seededRandom(seed) {
    let a = hashString(seed) || 1;
    return function mulberry32() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function withSeed(seed, fn) {
    const previous = random;
    random = seededRandom(seed);
    try {
      return fn();
    } finally {
      random = previous;
    }
  }

  function makeSeed(length = 6) {
    const bytes = new Uint8Array(length);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes);
    else bytes.forEach((_, index) => { bytes[index] = Math.floor(Math.random() * 256); });
    return [...bytes].map((byte) => SEED_ALPHABET[byte % SEED_ALPHABET.length]).join("");
  }

  function coursePrefix() {
    if (course.mode === "pure") return course.courseCode || "IAL";
    if (course.mode === "baccalaureate") return "EB";
    return activePathway() === "modular" ? "4WM" : "4MA1";
  }

  /* Accepts "7K3Q9A", "wme01-7k3q9a" or "WME01-7K3Q9A-S2". */
  function normaliseSeed(value) {
    const parts = String(value || "").trim().toUpperCase().split(/[\s-]+/).filter(Boolean);
    if (!parts.length) return "";
    const prefix = coursePrefix().toUpperCase();
    const seedPart = parts[0] === prefix && parts.length > 1 ? parts[1] : parts[0];
    return seedPart.replace(/[^0-9A-Z]/g, "").slice(0, 12);
  }

  function displayTestCode(paperState = state) {
    if (!paperState?.seed) return "";
    const swaps = Number(paperState.swaps || 0);
    return `${coursePrefix()}-${paperState.seed}${swaps ? `-S${swaps}` : ""}`;
  }

  let cachedBankVersion = "";
  function bankVersion() {
    if (!cachedBankVersion) {
      const signature = questions.map((question) => `${question.id}:${question.marks}`).sort().join("|");
      cachedBankVersion = `${course.id}-${questions.length}-${hashString(signature).toString(36)}`;
    }
    return cachedBankVersion;
  }

  function shuffle(items) {
    const pool = [...items];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool;
  }

  /* ---- marks-based level. IGCSE: 1-2 Easy, 3-4 Medium, 5+ Hard. IAL questions carry more
     marks (3-18), so Pure/Mechanics use 1-6 / 7-8 / 9+ (about 30/31/39% of the IAL bank). ---- */
  function levelBands() {
    return activePathway() === "pure" ? { easy: 6, medium: 8 } : { easy: 2, medium: 4 };
  }

  function levelRangeText(level) {
    const bands = levelBands();
    if (level === "easy") return `${bands.easy} marks or fewer`;
    if (level === "medium") return `${bands.easy + 1}–${bands.medium} marks`;
    return `${bands.medium + 1}+ marks`;
  }

  function questionLevel(question) {
    const marks = Number(question?.marks || 0);
    const bands = levelBands();
    if (marks <= bands.easy) return "easy";
    if (marks <= bands.medium) return "medium";
    return "hard";
  }

  function applyLevelLabels() {
    const select = document.getElementById("builderDifficulty");
    ["easy", "medium", "hard"].forEach((level) => {
      const option = select?.querySelector(`option[value="${level}"]`);
      if (option) option.textContent = `${LEVEL_LABELS[level]} (${levelRangeText(level)})`;
    });
    const mix = document.getElementById("examLevelMix")?.closest("label");
    if (mix) mix.title = `Level is estimated from marks: Easy ${levelRangeText("easy")}, Medium ${levelRangeText("medium")}, Hard ${levelRangeText("hard")}`;
  }

  function levelCounts(items) {
    const counts = { easy: 0, medium: 0, hard: 0 };
    items.forEach((question) => { counts[questionLevel(question)] += 1; });
    return counts;
  }

  function difficultyMatch(question, difficulty) {
    if (!difficulty) return true;
    if (difficulty === "easy" || difficulty === "medium" || difficulty === "hard") return questionLevel(question) === difficulty;
    if (difficulty === "quick") return Number(question.marks || 0) <= 3;
    if (difficulty === "standard") return Number(question.marks || 0) >= 4 && Number(question.marks || 0) <= 6;
    if (difficulty === "long") return Number(question.marks || 0) >= 7;
    if (difficulty === "q20") return activePathway() === "pure" ? Number(question.question || 0) >= 6 : activePathway() === "baccalaureate" ? Boolean(question.is_expertise) : Number(question.question || 0) >= 20;
    return true;
  }

  function questionMatchesBank(question, bank = "all") {
    if (activePathway() === "pure" || activePathway() === "baccalaureate") {
      if (bank === "expertise") return Boolean(question.is_expertise);
      return true;
    }
    return question.bank === bank;
  }

  function questionMatchesUnit(question, unit = "") {
    return !unit || displayUnit(question) === unit;
  }

  function questionMatchesPart(question, part = "") {
    return !part || question.part === part;
  }

  function questionMatchesTopic(question, topic = "") {
    return !topic || question.topic === topic || (question.topics || []).includes(topic);
  }

  function questionMatchesAnyTopic(question, topics = []) {
    const list = Array.isArray(topics) ? topics.filter(Boolean) : [];
    return !list.length || list.some((topic) => questionMatchesTopic(question, topic));
  }

  function eligiblePool({
    bank = "all",
    part = "",
    unit = "",
    topic = "",
    topics = [],
    difficulty = "",
    unsolvedOnly = false,
    avoidSources = new Set(),
    search = "",
    paper = "",
    status = "",
    minMarks = "",
    maxMarks = ""
  } = {}) {
    const needle = search.trim().toLowerCase();
    return questions
      .filter((question) => questionMatchesBank(question, bank))
      .filter((question) => !pastPapersOnly || !isPracticeQuestion(question))
      .filter((question) => questionMatchesPart(question, part))
      .filter((question) => questionMatchesUnit(question, unit))
      .filter((question) => questionMatchesTopic(question, topic))
      .filter((question) => questionMatchesAnyTopic(question, topics))
      .filter((question) => !paper || question.paper === paper)
      .filter((question) => difficultyMatch(question, difficulty))
      .filter((question) => !unsolvedOnly || !isSolved(question))
      .filter((question) => !avoidSources.has(sourceKey(question)))
      .filter((question) => minMarks === "" || Number(question.marks || 0) >= Number(minMarks))
      .filter((question) => maxMarks === "" || Number(question.marks || 0) <= Number(maxMarks))
      .filter((question) => {
        if (status === "solved") return isSolved(question);
        if (status === "unsolved") return !isSolved(question);
        if (status === "selected") return isPracticeSelected(question);
        return true;
      })
      .filter((question) => {
        if (!needle) return true;
        return [
          question.topic,
          ...(question.topics || []),
          ...(question.topic_slugs || []),
          question.paper,
          question.code,
          question.question,
          question.text,
          question.question_text
        ].join(" ").toLowerCase().includes(needle);
      });
  }

  function uniqueBySource(pool) {
    const seen = new Set();
    return pool.filter((question) => {
      const key = sourceKey(question);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function takeUnique(target, pool, targetCount, targetMarks = 0) {
    const used = new Set(target.map(sourceKey));
    shuffle(pool).forEach((question) => {
      if (used.has(sourceKey(question))) return;
      if (targetCount && target.length >= targetCount) return;
      const currentMarks = totalMarksForQuestions(target);
      if (targetMarks && currentMarks >= targetMarks && target.length) return;
      if (targetMarks && currentMarks + Number(question.marks || 0) > targetMarks) return;
      target.push(question);
      used.add(sourceKey(question));
    });
  }

  function normaliseTopicList(topics = []) {
    return [...new Set((Array.isArray(topics) ? topics : []).map(String).filter(Boolean))];
  }

  function buildTopicQuotas(topics, count, availableByTopic) {
    const quotas = new Map(topics.map((topic) => [topic, 0]));
    const eligibleTopics = topics.filter((topic) => Number(availableByTopic.get(topic) || 0) > 0);
    if (!eligibleTopics.length || count <= 0) return quotas;

    const base = Math.floor(count / eligibleTopics.length);
    const extraCount = count % eligibleTopics.length;
    const extraTopics = new Set(shuffle(eligibleTopics).slice(0, extraCount));

    eligibleTopics.forEach((topic) => {
      quotas.set(topic, base + (extraTopics.has(topic) ? 1 : 0));
    });

    let deficit = 0;
    eligibleTopics.forEach((topic) => {
      const available = Number(availableByTopic.get(topic) || 0);
      const quota = Number(quotas.get(topic) || 0);
      if (quota > available) {
        deficit += quota - available;
        quotas.set(topic, available);
      }
    });

    while (deficit > 0) {
      const candidates = shuffle(eligibleTopics)
        .filter((topic) => Number(quotas.get(topic) || 0) < Number(availableByTopic.get(topic) || 0))
        .sort((a, b) =>
          Number(quotas.get(a) || 0) - Number(quotas.get(b) || 0) ||
          Number(availableByTopic.get(b) || 0) - Number(availableByTopic.get(a) || 0)
        );
      if (!candidates.length) break;
      const topic = candidates[0];
      quotas.set(topic, Number(quotas.get(topic) || 0) + 1);
      deficit -= 1;
    }

    return quotas;
  }

  function nextUnusedFromTopic(list, usedSources) {
    while (list.length && usedSources.has(sourceKey(list[0]))) {
      list.shift();
    }
    return list.shift() || null;
  }

  function hasUnusedTopicQuestion(list, usedSources) {
    return (list || []).some((question) => !usedSources.has(sourceKey(question)));
  }

  function buildTopicBalancedPaper(pool, options = {}) {
    const topics = normaliseTopicList(options.topics);
    if (topics.length <= 1) return null;

    const count = Math.max(1, Number(options.count || 25));
    const targetMarks = Number(options.targetMarks || 0);
    const byTopic = new Map();
    const availableByTopic = new Map();
    const picked = [];
    const usedSources = new Set();
    const topicCounts = new Map(topics.map((topic) => [topic, 0]));

    topics.forEach((topic) => {
      const topicPool = shuffle(pool.filter((question) => questionMatchesTopic(question, topic)));
      byTopic.set(topic, topicPool);
      availableByTopic.set(topic, topicPool.length);
    });

    const quotas = buildTopicQuotas(topics, count, availableByTopic);
    const targetReached = () =>
      picked.length >= count ||
      (targetMarks && picked.length && totalMarksForQuestions(picked) >= targetMarks);

    function addFromTopic(topic) {
      if (targetReached()) return false;
      const next = nextUnusedFromTopic(byTopic.get(topic) || [], usedSources);
      if (!next) return false;
      picked.push(next);
      usedSources.add(sourceKey(next));
      topicCounts.set(topic, Number(topicCounts.get(topic) || 0) + 1);
      return true;
    }

    let added = true;
    while (!targetReached() && added) {
      added = false;
      const orderedTopics = shuffle(topics).sort((a, b) => {
        const aRemaining = Number(quotas.get(a) || 0) - Number(topicCounts.get(a) || 0);
        const bRemaining = Number(quotas.get(b) || 0) - Number(topicCounts.get(b) || 0);
        return bRemaining - aRemaining;
      });
      orderedTopics.forEach((topic) => {
        if (targetReached()) return;
        if (Number(topicCounts.get(topic) || 0) >= Number(quotas.get(topic) || 0)) return;
        added = addFromTopic(topic) || added;
      });
    }

    while (!targetReached()) {
      const candidates = shuffle(topics)
        .filter((topic) => hasUnusedTopicQuestion(byTopic.get(topic), usedSources))
        .sort((a, b) => Number(topicCounts.get(a) || 0) - Number(topicCounts.get(b) || 0));
      if (!candidates.length || !addFromTopic(candidates[0])) break;
    }

    return picked.slice(0, count);
  }

  function totalMarksForQuestions(items) {
    return items.reduce((sum, question) => sum + Number(question.marks || 0), 0);
  }

  function estimatedMinutes(items) {
    return Math.max(5, Math.ceil(totalMarksForQuestions(items) * 1.5));
  }

  /* Sources used by the last few generated papers plus saved mock history. */
  function recentMockSources() {
    const history = readJson(HISTORY_KEY, []);
    const recent = readJson(RECENT_KEY, []);
    return new Set([
      ...history.flatMap((entry) => entry.ids || []).map((id) => sourceKey(questionById(id) || {})),
      ...recent.flatMap((entry) => entry.sources || [])
    ].filter(Boolean));
  }

  function rememberRecentPaper(ids) {
    const sources = [...sourceSet(ids)];
    if (!sources.length) return;
    const recent = readJson(RECENT_KEY, []).filter((entry) => Array.isArray(entry.sources));
    const key = sources.slice().sort().join("|");
    const next = [{ at: Date.now(), sources }, ...recent.filter((entry) => entry.sources.slice().sort().join("|") !== key)];
    writeJson(RECENT_KEY, next.slice(0, RECENT_PAPER_LIMIT));
  }

  /* Largest-remainder rounding of shares to a whole count. */
  function apportion(shares, total) {
    const keys = Object.keys(shares);
    const sum = keys.reduce((acc, key) => acc + Math.max(0, shares[key]), 0) || 1;
    const raw = keys.map((key) => ({ key, value: (Math.max(0, shares[key]) / sum) * total }));
    const result = Object.fromEntries(raw.map((item) => [item.key, Math.floor(item.value)]));
    let left = total - Object.values(result).reduce((acc, value) => acc + value, 0);
    raw.sort((a, b) => (b.value - Math.floor(b.value)) - (a.value - Math.floor(a.value)) || a.key.localeCompare(b.key))
      .forEach((item) => {
        if (left <= 0) return;
        result[item.key] += 1;
        left -= 1;
      });
    return result;
  }

  /* Student mock (from the Lesson Tracker, 2026-11-27): the topics a
     student has been taught, each with its lesson date. The newest
     lesson date gets the biggest share of the questions, older dates
     less, falling linearly with the date rank (4 dates -> 4:3:2:1), and
     every topic keeps at least one question when the count allows.
     A topic never gets more than its pool; the spare goes to the rest. */
  function recencyWeights(topics, topicDates = {}) {
    const dateOf = (topic) => String(topicDates[topic] || "");
    const dates = [...new Set(topics.map(dateOf))].sort().reverse();
    return Object.fromEntries(topics.map((topic) => [topic, dates.length - dates.indexOf(dateOf(topic))]));
  }

  function recencyQuotas(topics, topicDates, count, sizes) {
    const eligible = topics.filter((topic) => Number(sizes[topic] || 0) > 0);
    const quotas = Object.fromEntries(topics.map((topic) => [topic, 0]));
    if (!eligible.length || count <= 0) return quotas;
    const weights = recencyWeights(eligible, topicDates);
    let open = [...eligible];
    let left = Math.min(count, eligible.reduce((sum, topic) => sum + Number(sizes[topic]), 0));
    while (left > 0 && open.length) {
      const share = apportion(Object.fromEntries(open.map((topic) => [topic, weights[topic]])), left);
      let spare = 0;
      open.forEach((topic) => {
        const room = Number(sizes[topic]) - quotas[topic];
        const add = Math.min(room, share[topic]);
        quotas[topic] += add;
        spare += share[topic] - add;
      });
      open = open.filter((topic) => quotas[topic] < Number(sizes[topic]));
      if (spare === left) break;
      left = spare;
    }
    if (count >= eligible.length) {
      eligible.forEach((topic) => {
        if (quotas[topic] > 0) return;
        const donor = eligible.reduce((a, b) => (quotas[a] >= quotas[b] ? a : b));
        if (quotas[donor] > 1) { quotas[donor] -= 1; quotas[topic] = 1; }
      });
    }
    return quotas;
  }

  /* Question count the topic plan is built for: the count, or with a
     marks target the number of average questions that fill it. */
  function plannedQuestionCount(pool, count, targetMarks) {
    if (!targetMarks) return count;
    const average = pool.length ? totalMarksForQuestions(pool) / pool.length : 3;
    return Math.max(1, Math.min(count || 99, Math.round(targetMarks / (average || 3))));
  }

  function levelQuotas(pool, count, mix) {
    const available = levelCounts(pool);
    const shares = LEVEL_MIXES[mix] || available;
    return { quotas: apportion(shares, count), available };
  }

  /* Balanced selection over a topic x level grid, driven by the seeded random. */
  function selectBalanced(pool, options = {}) {
    const count = Math.max(1, Number(options.count || 25));
    const targetMarks = Number(options.targetMarks || 0);
    const mix = LEVEL_MIXES[options.levelMix] !== undefined ? options.levelMix : "natural";
    const strict = mix !== "natural";
    const selectedTopics = normaliseTopicList(options.topics);
    const groups = new Map();
    const orderedPool = shuffle(pool);
    const groupFor = (question) => {
      if (selectedTopics.length >= 2) {
        return shuffle(selectedTopics).find((topic) => questionMatchesTopic(question, topic)) || selectedTopics[0];
      }
      return question.topic || "Mixed";
    };
    orderedPool.forEach((question) => {
      const topic = groupFor(question);
      const level = questionLevel(question);
      if (!groups.has(topic)) groups.set(topic, { easy: [], medium: [], hard: [] });
      groups.get(topic)[level].push(question);
    });
    const topics = [...groups.keys()];
    const topicSizes = Object.fromEntries(topics.map((topic) => [topic, LEVELS.reduce((sum, level) => sum + groups.get(topic)[level].length, 0)]));
    const studentDates = options.topicDates && Object.keys(options.topicDates).length ? options.topicDates : null;
    const topicQuota = selectedTopics.length >= 2 && studentDates
      ? recencyQuotas(topics, studentDates, plannedQuestionCount(pool, count, targetMarks), topicSizes)
      : selectedTopics.length >= 2
        ? Object.fromEntries([...buildTopicQuotas(topics, count, new Map(Object.entries(topicSizes))).entries()])
        : apportion(topicSizes, count);
    const { quotas: levelQuota, available } = levelQuotas(pool, count, mix);

    if (strict) {
      const short = LEVELS.filter((level) => available[level] < levelQuota[level]);
      if (short.length) {
        return { picked: [], error: { type: "level", short, quotas: levelQuota, available } };
      }
    }

    const pickedTopic = Object.fromEntries(topics.map((topic) => [topic, 0]));
    const pickedLevel = { easy: 0, medium: 0, hard: 0 };
    const picked = [];
    const targetReached = () => picked.length >= count || (targetMarks && picked.length && totalMarksForQuestions(picked) >= targetMarks);
    const tieBreak = new Map(topics.map((topic) => [topic, random()]));
    while (!targetReached()) {
      /* With a marks target the paper must never overshoot it: only questions
         that fit in the remaining marks are eligible, so the picker skips a
         big question and tries smaller ones instead of crossing the target. */
      const remainingMarks = targetMarks ? targetMarks - totalMarksForQuestions(picked) : 0;
      const fitsTarget = (question) => !targetMarks || Number(question.marks || 0) <= remainingMarks;
      let best = null;
      topics.forEach((topic) => {
        LEVELS.forEach((level) => {
          if (!groups.get(topic)[level].some(fitsTarget)) return;
          const topicNeed = (topicQuota[topic] || 0) - pickedTopic[topic];
          const levelNeed = (levelQuota[level] || 0) - pickedLevel[level];
          if (strict && levelNeed <= 0 && LEVELS.some((other) => (levelQuota[other] || 0) - pickedLevel[other] > 0 && topics.some((t) => groups.get(t)[other].some(fitsTarget)))) return;
          const score = strict
            ? levelNeed * 100 + topicNeed * 10 + tieBreak.get(topic)
            : topicNeed * 100 + levelNeed * 10 + tieBreak.get(topic);
          if (!best || score > best.score) best = { topic, level, score };
        });
      });
      if (!best) break;
      const cell = groups.get(best.topic)[best.level];
      const question = targetMarks ? cell.splice(cell.findIndex(fitsTarget), 1)[0] : cell.shift();
      picked.push(question);
      pickedTopic[best.topic] += 1;
      pickedLevel[best.level] += 1;
      tieBreak.set(best.topic, random());
    }
    if (strict && !targetMarks && LEVELS.some((level) => pickedLevel[level] !== levelQuota[level])) {
      return { picked: [], error: { type: "level", short: LEVELS.filter((level) => pickedLevel[level] < levelQuota[level]), quotas: levelQuota, available } };
    }
    return { picked, levelQuota, topicQuota, pickedLevel };
  }

  /* Exam-style order: easier first, then by original question number. */
  function orderPaper(items, order = "exam") {
    if (order === "shuffle") return shuffle(items);
    const rank = { easy: 0, medium: 1, hard: 2 };
    const jitter = new Map(items.map((question) => [question.id, random()]));
    return [...items].sort((a, b) =>
      rank[questionLevel(a)] - rank[questionLevel(b)] ||
      Number(a.question || 0) - Number(b.question || 0) ||
      jitter.get(a.id) - jitter.get(b.id)
    );
  }

  function buildBalancedPaper(options) {
    const pool = uniqueBySource(eligiblePool(options));
    const result = selectBalanced(pool, options);
    if (result.error) return result;
    return { ...result, picked: orderPaper(result.picked, options.order).slice(0, Number(options.count || 25)) };
  }

  function formatTime(totalSeconds) {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function remainingSeconds() {
    if (state.status !== "running") return Number(state.durationSeconds || 0);
    const elapsed = Math.floor((Date.now() - Number(state.startedAt || Date.now())) / 1000);
    return Number(state.durationSeconds || 0) - elapsed;
  }

  function updateTimer() {
    const remaining = remainingSeconds();
    els.timer.textContent = formatTime(remaining);
    if (state.status === "running") {
      els.timerLabel.textContent = remaining <= 0 ? "Time is up" : "Exam running";
      updateLiveClock();
      if (remaining <= 0) {
        notice = "Time is up. Your answers are kept: now mark your paper with the worked solutions.";
        finishExam();
      }
    } else if (state.status === "marking") {
      els.timerLabel.textContent = "Mark your paper";
    } else if (state.status === "complete") {
      els.timerLabel.textContent = "Result saved";
    } else {
      const chosen = els.duration?.value === "auto" || !Number(els.duration?.value) ? plannedMinutes : Number(els.duration.value);
      const duration = Number(state.durationSeconds || chosen * 60);
      els.timer.textContent = formatTime(duration);
      els.timerLabel.textContent = state.ids?.length ? "Paper ready" : "Ready to start";
    }
  }

  function startTicker() {
    if (tickHandle) clearInterval(tickHandle);
    tickHandle = setInterval(updateTimer, 1000);
    updateTimer();
  }

  function createPaper(ids, options = {}) {
    state = {
      status: options.startNow ? "running" : "idle",
      kind: options.kind || "random",
      title: options.title || "",
      bank: options.bank || "all",
      unit: options.unit || "",
      durationSeconds: Number(options.durationMinutes || 90) * 60,
      startedAt: options.startNow ? Date.now() : null,
      finishedAt: null,
      ids: [...ids],
      scores: {},
      seed: options.seed || makeSeed(),
      swaps: 0,
      bankVersion: bankVersion(),
      createdAt: Date.now(),
      revisionMeta: options.revisionMeta || null,
      buildConfig: options.buildConfig || null
    };
    if (options.kind === "random" || options.kind === "revision-book") rememberRecentPaper(state.ids);
    saveState();
    render();
  }

  /* "auto" follows exam pace: 1.2 minutes per mark, rounded to 5 minutes. */
  function paceMinutes(marks) {
    return Math.max(10, Math.round((Number(marks || 0) * MINUTES_PER_MARK) / 5) * 5);
  }

  function selectedDuration(select, marks) {
    const value = select?.value || "auto";
    if (value === "auto" || !Number(value)) return paceMinutes(marks);
    return Number(value);
  }

  /* Student mock handed over by the Lesson Tracker:
     exam.html?...&mode=random&topics=A|B|C&dates=2026-11-20|...&student=Name
     dates line up with topics. Active while the URL carries it. */
  const STUDENT_MOCK = (() => {
    const name = String(params.get("student") || "").replace(/[\u0000-\u001F<>]/g, " ").trim().slice(0, 80);
    const topics = String(params.get("topics") || "").split("|").map((item) => item.trim()).filter(Boolean);
    const dates = String(params.get("dates") || "").split("|").map((item) => item.trim());
    if (!name || !topics.length || !dates.some((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))) return null;
    const topicDates = {};
    topics.forEach((topic, index) => {
      const date = dates[index] || "";
      topicDates[topic] = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
    });
    return { name, topicDates };
  })();

  function studentTopicDates(topics) {
    if (!STUDENT_MOCK) return null;
    const out = {};
    (topics || []).forEach((topic) => { if (topic in STUDENT_MOCK.topicDates) out[topic] = STUDENT_MOCK.topicDates[topic]; });
    return Object.keys(out).length ? out : null;
  }

  function randomBuildConfig() {
    const topics = randomTopicSelection();
    const topicDates = studentTopicDates(topics);
    return {
      ...(topicDates ? { student: STUDENT_MOCK.name, topicDates } : {}),
      mode: "random",
      buildVersion: RANDOM_BUILD_VERSION,
      course: course.id,
      pathway: activePathway(),
      bank: els.bank?.value || "all",
      part: els.part?.value || "",
      unit: els.unit?.value || "",
      topics,
      count: Math.max(1, Number(els.count?.value || 25)),
      targetMarks: Number(els.targetMarks?.value || 0),
      levelMix: els.levelMix?.value || "natural",
      order: els.order?.value || "exam",
      seed: normaliseSeed(els.seed?.value || ""),
      unsolvedOnly: Boolean(els.unsolvedOnly?.checked),
      avoidRepeats: Boolean(els.avoidRepeats?.checked),
      duration: els.duration?.value || "auto"
    };
  }

  function randomSelectionOptions(config, avoidSources = new Set()) {
    return {
      bank: config.bank,
      part: config.part,
      unit: config.unit,
      topic: "",
      topics: config.topics,
      topicDates: config.topicDates || null,
      count: config.count,
      targetMarks: config.targetMarks,
      levelMix: config.levelMix,
      order: config.order,
      unsolvedOnly: config.unsolvedOnly,
      avoidSources
    };
  }

  function levelShortMessage(error) {
    const parts = error.short.map((level) => `${LEVEL_LABELS[level]} needs ${error.quotas[level]}, only ${error.available[level]} available`);
    return `The ${els.levelMix?.selectedOptions?.[0]?.textContent || "chosen"} level mix cannot be met with these filters (${parts.join("; ")}). Choose "Natural mix", lower the question count, or add topics. Nothing was changed automatically.`;
  }

  /* Pure planning: what would this build use? Shared by the summary and the build. */
  function planRandomPaper(config = randomBuildConfig()) {
    const recent = config.avoidRepeats ? recentMockSources() : new Set();
    const base = uniqueBySource(eligiblePool(randomSelectionOptions(config)));
    const pool = config.avoidRepeats ? base.filter((question) => !recent.has(sourceKey(question))) : base;
    return {
      config,
      base,
      pool,
      avoided: base.length - pool.length,
      levels: levelCounts(pool),
      topics: new Set(pool.map((question) => question.topic)).size
    };
  }

  function buildRandomPaper({ startNow = false } = {}) {
    const config = randomBuildConfig();
    const plan = planRandomPaper(config);
    if (!plan.base.length) {
      showBuildMessage("No questions match those mock filters yet. Widen the filters and try again.");
      return false;
    }
    if (!config.targetMarks && plan.pool.length < config.count) {
      const avoidCopy = plan.avoided
        ? ` Avoiding ${plan.avoided} recently used question${plan.avoided === 1 ? "" : "s"} leaves ${plan.pool.length}. Untick "Avoid recent repeats", lower the count to ${plan.pool.length}, or add topics.`
        : ` Add more topics, choose another chapter, or lower the question count to ${plan.pool.length} to avoid repeating questions.`;
      showBuildMessage(`This filter has ${plan.pool.length} unique questions but ${config.count} were requested.${avoidCopy}`);
      return false;
    }
    const seed = config.seed || makeSeed();
    const avoidSources = config.avoidRepeats ? recentMockSources() : new Set();
    const result = withSeed(`${seed}|${bankVersion()}|${buildConfigKey({ ...config, seed: "" })}`, () =>
      buildBalancedPaper(randomSelectionOptions(config, avoidSources))
    );
    if (result.error) {
      showBuildMessage(levelShortMessage(result.error));
      return false;
    }
    const picked = result.picked;
    if (!picked.length) {
      showBuildMessage("No questions match those mock filters yet. Widen the filters and try again.");
      return false;
    }
    if (!config.targetMarks && picked.length < config.count) {
      showBuildMessage(`This filter has ${picked.length} unique questions. Add more topics or lower the question count to avoid repeating questions.`);
      return false;
    }
    createPaper(
      picked.map((question) => question.id),
      {
        startNow,
        kind: "random",
        bank: config.bank,
        unit: config.unit,
        seed,
        durationMinutes: selectedDuration(els.duration, totalMarksForQuestions(picked)),
        title: config.student ? `Mock · ${config.student}` : config.topics.length ? "Mixed topic mock" : "Random mock",
        buildConfig: config
      }
    );
    return true;
  }

  /* Student mock: who it is for and how many questions each taught
     topic gets (newest lesson first). Shown above the plan summary. */
  function studentPlanHtml(config, pool, plannedCount) {
    if (!config.student || !config.topicDates) return "";
    const topics = Object.keys(config.topicDates);
    const sizes = Object.fromEntries(topics.map((topic) => [topic, pool.filter((question) => questionMatchesTopic(question, topic)).length]));
    const quotas = recencyQuotas(topics, config.topicDates, plannedCount, sizes);
    const order = [...topics].sort((a, b) => String(config.topicDates[b] || "").localeCompare(String(config.topicDates[a] || "")));
    const fmt = (value) => {
      const date = new Date(`${value}T12:00:00`);
      return value && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
    };
    return `<div class="exam-student-plan">
      <div class="exam-student-plan-head"><span>Student mock</span><strong>${escapeHtml(config.student)}</strong><small>Newest lessons get the most questions &middot; every topic at least one</small></div>
      <ol>${order.map((topic, index) => `<li><span class="esp-topic">${escapeHtml(topicLabelText(topic))}</span><span class="esp-date">${escapeHtml(fmt(config.topicDates[topic]))}${index === 0 ? " &middot; <b>newest</b>" : ""}</span><span class="esp-count"${sizes[topic] ? "" : ' title="No questions in this bank"'}>${sizes[topic] ? `&asymp; ${quotas[topic]}` : "none"}</span></li>`).join("")}</ol>
    </div>`;
  }

  function topicLabelText(topic) {
    return typeof window.eliteTopicLabel === "function" ? window.eliteTopicLabel(topic) : topic;
  }

  /* Live summary under the Random Mock options, shown before anything is built. */
  function renderPlanSummary() {
    if (!els.plan) return;
    const plan = planRandomPaper();
    const { config, pool } = plan;
    const averageMarks = pool.length ? totalMarksForQuestions(pool) / pool.length : 0;
    const plannedCount = config.targetMarks
      ? Math.min(pool.length, Math.ceil(config.targetMarks / (averageMarks || 1)))
      : Math.min(config.count, pool.length);
    const plannedMarks = config.targetMarks || Math.round(plannedCount * averageMarks);
    plannedMinutes = paceMinutes(plannedMarks);
    const minutes = els.duration?.value === "auto" || !Number(els.duration?.value) ? plannedMinutes : Number(els.duration.value);
    const warnings = [];
    if (!pool.length) {
      warnings.push("No questions match these filters. Widen the chapter, bank or topics.");
    } else if (!config.targetMarks && pool.length < config.count) {
      warnings.push(`Only ${pool.length} unique questions match, but ${config.count} are requested. Lower the count or widen the filters${plan.avoided ? ", or untick Avoid recent repeats" : ""}.`);
    }
    if (config.levelMix !== "natural" && pool.length) {
      const { quotas, available } = levelQuotas(pool, Math.min(config.count, pool.length), config.levelMix);
      LEVELS.forEach((level) => {
        if (available[level] < quotas[level]) warnings.push(`${LEVEL_LABELS[level]} needs ${quotas[level]} but only ${available[level]} are available.`);
      });
    }
    const levels = plan.levels;
    const levelNote = pool.length && levels.hard / pool.length > 0.8
      ? `<p class="exam-plan-levels"><small>Most questions in this bank are full multi-part questions worth 5+ marks, so the marks-based level puts them in Hard. Use Natural mix here.</small></p>`
      : "";
    els.plan.innerHTML = `${studentPlanHtml(config, pool, plannedCount)}
      <div class="exam-plan-grid">
        <article><strong>${pool.length}</strong><span>eligible questions</span></article>
        <article><strong>${plannedCount}</strong><span>questions planned</span></article>
        <article><strong>${config.targetMarks ? "≤ " : "≈ "}${plannedMarks}</strong><span>marks</span></article>
        <article><strong>${minutes}</strong><span>minutes${els.duration?.value === "auto" ? " (auto)" : ""}</span></article>
        <article><strong>${plan.topics}</strong><span>topics</span></article>
      </div>
      <p class="exam-plan-levels"><span>Levels by marks:</span> <b>Easy</b> ${levels.easy} <small>(${levelRangeText("easy")})</small> &middot; <b>Medium</b> ${levels.medium} <small>(${levelRangeText("medium")})</small> &middot; <b>Hard</b> ${levels.hard} <small>(${levelRangeText("hard")})</small>${plan.avoided ? ` &middot; ${plan.avoided} recent question${plan.avoided === 1 ? "" : "s"} excluded` : ""}</p>
      ${levelNote}
      ${warnings.length
        ? `<p class="exam-plan-warning" role="alert">${warnings.map(escapeHtml).join(" ")}</p>`
        : `<p class="exam-plan-ok">No question repeats inside the paper. ${config.seed ? `Test code ${escapeHtml(config.seed)} will rebuild the same paper with these settings.` : "A new test code is created on each build."}</p>`}`;
    if (state.status === "idle" && !state.ids.length) updateTimer();
  }

  function swapQuestion(id) {
    if (state.status !== "idle") return;
    const index = state.ids.indexOf(id);
    const current = questionById(id);
    if (index < 0 || !current) return;
    const config = state.buildConfig || {};
    const inPaper = sourceSet(state.ids);
    const recent = recentMockSources();
    const pool = uniqueBySource(eligiblePool({
      bank: config.bank || state.bank || "all",
      part: config.part || "",
      unit: config.unit || state.unit || "",
      topics: config.topics || []
    })).filter((question) => !inPaper.has(sourceKey(question)));
    const level = questionLevel(current);
    const tiers = [
      [(question) => question.topic === current.topic && questionLevel(question) === level, "same topic and level"],
      [(question) => question.topic === current.topic, "same topic, different level"],
      [(question) => questionLevel(question) === level, "same level, different topic"]
    ];
    for (const [test, label] of tiers) {
      const candidates = pool.filter(test);
      const fresh = candidates.filter((question) => !recent.has(sourceKey(question)));
      const list = fresh.length ? fresh : candidates;
      if (!list.length) continue;
      const next = list[Math.floor(Math.random() * list.length)];
      state.ids[index] = next.id;
      state.swaps = Number(state.swaps || 0) + 1;
      if (state.scores) delete state.scores[id];
      saveState();
      notice = `Question ${index + 1} swapped (${label}): ${current.paper} Q${current.question} → ${next.paper} Q${next.question}. The other questions are unchanged.`;
      render();
      return;
    }
    notice = `No unused question with the same topic or level is left for Question ${index + 1} under these filters. Widen the filters to swap it.`;
    renderResult();
  }

  /* ---- shareable test link: exact question IDs + bank version ---------- */
  function toBase64Url(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function fromBase64Url(value) {
    const b64 = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(b64 + "===".slice((b64.length + 3) % 4));
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  }

  function paperLink() {
    const payload = {
      v: 1,
      b: state.bankVersion || bankVersion(),
      k: state.kind,
      t: state.title,
      d: Math.round(Number(state.durationSeconds || 0) / 60),
      s: state.seed,
      w: Number(state.swaps || 0),
      u: state.unit || "",
      i: state.ids
    };
    const url = new URL(window.location.href);
    ["paper", "mode", "topic", "topics"].forEach((key) => url.searchParams.delete(key));
    url.searchParams.set("paper", toBase64Url(JSON.stringify(payload)));
    url.hash = "";
    return url.toString();
  }

  async function copyPaperLink(button) {
    if (!state.ids.length) return;
    const link = paperLink();
    let copied = false;
    try {
      await navigator.clipboard.writeText(link);
      copied = true;
    } catch (error) {
      window.prompt("Copy this test link", link);
    }
    if (button && copied) {
      const label = button.textContent;
      button.textContent = "Link copied";
      window.setTimeout(() => { button.textContent = label; }, 1800);
    }
  }

  function loadPaperFromUrl() {
    const raw = new URLSearchParams(window.location.search).get("paper");
    if (!raw) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("paper");
    window.history.replaceState(null, "", url.toString());
    let data = null;
    try {
      data = JSON.parse(fromBase64Url(raw));
    } catch (error) {
      data = null;
    }
    if (!data || !Array.isArray(data.i) || !data.i.length) {
      notice = "This test link could not be read. Ask for a fresh link.";
      return;
    }
    const missing = data.i.filter((id) => !byId.has(id));
    if (missing.length) {
      notice = `This test link uses ${missing.length} question${missing.length === 1 ? "" : "s"} that are not in the current ${coursePrefix()} bank, so it was not loaded. Open the link from the matching course page or ask for a fresh link.`;
      return;
    }
    const items = data.i.map(questionById);
    state = {
      status: "idle",
      kind: data.k || "custom",
      title: data.t || "Shared test",
      bank: "all",
      unit: data.u || "",
      durationSeconds: (Number(data.d) || paceMinutes(totalMarksForQuestions(items))) * 60,
      startedAt: null,
      finishedAt: null,
      ids: [...data.i],
      scores: {},
      seed: normaliseSeed(data.s) || makeSeed(),
      swaps: Number(data.w || 0),
      bankVersion: bankVersion(),
      createdAt: Date.now(),
      revisionMeta: null,
      buildConfig: { mode: "shared", ids: [...data.i] }
    };
    saveState();
    notice = data.b && data.b !== bankVersion()
      ? `Shared test ${displayTestCode()} loaded. It was made with an earlier bank version, but every question is still available, so the paper is identical.`
      : `Shared test ${displayTestCode()} loaded exactly as it was sent.`;
  }

  function isSharedPaper() {
    return state.buildConfig?.mode === "shared" && state.status === "idle" && state.ids?.length > 0;
  }

  /* ---- print: every entry point opens the same A4 engine ---------------- */
  const PRINT_TITLES = {
    "Random mock": "Random Mock",
    "Mixed topic mock": "Mixed Topic Mock",
    "Custom test": "Custom Test",
    "Revision book": "Revision Book"
  };

  function courseLabelForPrint() {
    if (course.mode === "pure") return `${ialCourse?.label || "IAL"} · ${course.courseCode}`;
    if (course.mode === "baccalaureate") return course.label || "Egyptian Baccalaureate Mathematics";
    const unit = state.unit ? ` · ${state.unit}` : "";
    return activePathway() === "modular"
      ? `Edexcel IGCSE Mathematics · Modular 4WM${unit}`
      : `Edexcel IGCSE Mathematics A · 4MA1 Linear${unit}`;
  }

  function paperSpec() {
    const items = state.ids.map(questionById).filter(Boolean);
    return {
      courseLabel: courseLabelForPrint(),
      courseCode: coursePrefix(),
      title: PRINT_TITLES[state.title] || state.title || paperKindLabel(),
      durationMinutes: Number(state.durationSeconds || 0) / 60,
      testCode: displayTestCode(),
      bankVersion: state.bankVersion || bankVersion(),
      questions: items.map((question, index) => ({
        id: question.id,
        number: index + 1,
        marks: Number(question.marks || 0),
        level: questionLevel(question),
        topic: questionTopicLabel(question),
        sourceRef: question.paper ? `${question.paper} Q${question.question}` : "",
        image: question.image || "",
        ocr: question.image ? question.question_text || "" : "",
        sourceNumber: Number(question.question || 0),
        text: question.image ? "" : question.question_text || "",
        options: question.image ? [] : question.options || [],
        solution: solutions[question.id] || null
      })),
      resolveSolutions: async () => {
        await ensureExamSolutions();
        return solutions;
      }
    };
  }

  async function openPrintStudio(version = "student", trigger = null, extra = {}) {
    if (!state.ids.length) return false;
    if (!window.ElitePaperPrint?.open) {
      if (version === "solutions") {
        await ensureExamSolutions(trigger).catch(() => {});
        document.body.classList.add("print-solutions");
      }
      try {
        await window.ElitePrint?.printWhenReady(els.paper, trigger);
      } finally {
        document.body.classList.remove("print-solutions");
      }
      return true;
    }
    window.ElitePaperPrint.open(paperSpec(), { version, ...extra });
    return true;
  }

  function startRandomExam() {
    return buildRandomPaper({ startNow: true });
  }

  async function finishExam() {
    if (state.status !== "running") return;
    state.status = "marking";
    state.finishedAt = Date.now();
    saveState();
    render();
    try {
      await ensureExamSolutions(els.finish);
      renderPaper();
    } catch (error) {
      console.error("[exam-solutions]", error);
      els.result.innerHTML = `<strong>Marking mode is ready.</strong><p>The worked solutions need a connection. Try Print with solutions again when the connection returns.</p>`;
    }
  }

  function totalMarks() {
    return state.ids.map(questionById).filter(Boolean).reduce((sum, question) => sum + Number(question.marks || 0), 0);
  }

  function achievedMarks() {
    return state.ids.reduce((sum, id) => sum + Math.max(0, Number(state.scores?.[id] || 0)), 0);
  }

  function readScoreInputs() {
    document.querySelectorAll("[data-score-id]").forEach((input) => {
      const question = questionById(input.dataset.scoreId);
      if (!question) return;
      const value = Math.max(0, Math.min(Number(question.marks || 0), Number(input.value || 0)));
      state.scores[input.dataset.scoreId] = value;
    });
  }

  function addMistakesToReview() {
    const review = readJson(REVIEW_KEY, {});
    const solved = new Set(readJson(SOLVED_KEY, []));
    const now = Date.now();
    state.ids.forEach((id) => {
      const question = questionById(id);
      if (!question) return;
      const score = Number(state.scores?.[id] || 0);
      if (score >= Number(question.marks || 0)) {
        solved.add(id);
        return;
      }
      review[id] = {
        id,
        reason: state.kind === "smart" ? "smart-revision" : state.kind === "custom" ? "custom-test" : "mock-exam",
        level: 0,
        attempts: (review[id]?.attempts || 0) + 1,
        addedAt: review[id]?.addedAt || now,
        updatedAt: now,
        dueAt: now
      };
    });
    writeJson(REVIEW_KEY, review);
    writeJson(SOLVED_KEY, [...solved]);
  }

  function saveMarks() {
    if (state.status !== "marking" && state.status !== "complete") return;
    readScoreInputs();
    state.status = "complete";
    state.savedAt = Date.now();
    saveState();
    addMistakesToReview();
    saveHistory();
    render();
  }

  function saveHistory() {
    const history = readJson(HISTORY_KEY, []);
    const total = totalMarks();
    const score = achievedMarks();
    history.unshift({
      date: new Date().toISOString(),
      bank: state.bank,
      kind: state.kind || "random",
      title: state.title || "",
      ids: state.ids,
      score,
      total,
      percent: total ? Math.round((score / total) * 100) : 0,
      minutes: state.startedAt && state.finishedAt ? Math.round((state.finishedAt - state.startedAt) / 60000) : null
    });
    writeJson(HISTORY_KEY, history.slice(0, 12));
  }

  function resetExam() {
    state = { status: "idle", ids: [], scores: {}, kind: "random" };
    saveState();
    render();
  }

  function topicBreakdown() {
    const map = new Map();
    state.ids.map(questionById).filter(Boolean).forEach((question) => {
      const score = Math.max(0, Number(state.scores?.[question.id] || 0));
      const row = map.get(question.topic) || { topic: question.topic, label: questionTopicLabel(question), unit: displayUnit(question), score: 0, total: 0, lost: 0 };
      row.score += score;
      row.total += Number(question.marks || 0);
      row.lost += Math.max(0, Number(question.marks || 0) - score);
      map.set(question.topic, row);
    });
    return [...map.values()].sort((a, b) => b.lost - a.lost || b.total - a.total);
  }

  function topicLink(row) {
    if (activePathway() === "baccalaureate") {
      const params = new URLSearchParams({ pathway: "baccalaureate", bank: state.bank || "all", unit: row.unit || "", topic: row.topic || "", mode: "custom" });
      return `exam.html?${params.toString()}`;
    }
    if (activePathway() === "pure") {
      const topic = questions.find((question) => question.topic === row.topic)?.topic_slug || row.topic;
      return `${course.coursePageHref || "ial/wma11/index.html"}?topic=${encodeURIComponent(topic)}`;
    }
    const params = new URLSearchParams({ bank: state.bank || "all", unit: row.unit, topic: row.topic, mode: "weak" });
    return `practice.html?${params.toString()}`;
  }

  function formatInlineMarkdown(text) {
    return text
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function normalizeSolutionNotation(text) {
    return String(text || "").replace(/\\pounds?\b/g, "£");
  }

  function formatSolutionText(text) {
    if (window.EliteSolutionView?.formatText) return window.EliteSolutionView.formatText(text);
    const escaped = escapeHtml(normalizeSolutionNotation(text)).trim();
    if (!escaped) return `<p class="solution-empty">Solution has not been written yet.</p>`;
    return escaped
      .split(/\n{2,}/)
      .map((block) => {
        const lines = block.split(/\n/);
        if (lines.length > 1 && lines.every((line) => /^[-*]\s+/.test(line.trim()))) {
          return `<ul>${lines.map((line) => `<li>${formatInlineMarkdown(line.trim().replace(/^[-*]\s+/, ""))}</li>`).join("")}</ul>`;
        }
        return `<p>${formatInlineMarkdown(block).replace(/\n/g, "<br>")}</p>`;
      })
      .join("");
  }

  function hasSolutionContent(solution) {
    if (window.EliteSolutionView?.hasContent) return window.EliteSolutionView.hasContent(solution);
    if (!solution) return false;
    if (solution.source) return true;
    if (Array.isArray(solution.steps) && solution.steps.some((step) => step?.body || step?.title)) return true;
    return Boolean(solution.finalAnswer);
  }

  function formatPrintableSolution(solution) {
    if (!solution || !hasSolutionContent(solution)) {
      return `<p class="solution-empty">Solution has not been written yet.</p>`;
    }
    const steps = Array.isArray(solution.steps)
      ? solution.steps.filter((step) => step && (step.body || step.title))
      : solution.source ? [{ title: "Working", body: solution.source }] : [];
    const stepsHtml = steps.map((step, index) => `
      <section class="print-worked-step">
        <span class="print-worked-index" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
        <div class="print-worked-step-content">
          <h4>${escapeHtml(step.title || `Step ${index + 1}`)}</h4>
          <div class="print-worked-copy">${formatSolutionText(step.body || "")}${window.EliteSolutionView?.renderFigures?.(step) || ""}</div>
        </div>
      </section>
    `).join("");
    const finalHtml = solution.finalAnswer ? `
      <section class="print-worked-final" aria-label="Final answer">
        <strong>Final answer</strong>
        <div>${formatSolutionText(solution.finalAnswer)}</div>
      </section>
    ` : "";
    return `<article class="print-worked-solution" aria-label="Worked solution">
      <div class="print-worked-steps">${stepsHtml}</div>
      ${finalHtml}
    </article>`;
  }

  function formatStructuredSolution(solution, options = {}) {
    if (options.variant === "print") return formatPrintableSolution(solution);
    if (window.EliteSolutionView?.render) return window.EliteSolutionView.render(solution, options);
    if (!solution || !hasSolutionContent(solution)) {
      return `<p class="solution-empty">Solution has not been written yet.</p>`;
    }
    if (!Array.isArray(solution.steps)) {
      return formatSolutionText(solution.source || "");
    }
    const steps = solution.steps
      .filter((step) => step && (step.body || step.title))
      .map((step, index) => `
        <section class="solution-step">
          <strong>${escapeHtml(step.title || `Step ${index + 1}`)}</strong>
          <div>${formatSolutionText(step.body || "")}${window.EliteSolutionView?.renderFigures?.(step) || ""}</div>
        </section>
      `)
      .join("");
    const answer = solution.finalAnswer
      ? `<section class="solution-final"><strong>Final Answer</strong><div>${formatSolutionText(solution.finalAnswer)}</div></section>`
      : "";
    return `${steps}${answer}` || `<p class="solution-empty">Solution has not been written yet.</p>`;
  }

  function renderResult() {
    if (state.status === "idle" && !state.ids.length) {
      const last = readJson(HISTORY_KEY, [])[0];
      const noticeHtml = notice ? `<p class="exam-notice" role="status">${escapeHtml(notice)}</p>` : "";
      els.result.innerHTML = last
        ? `<strong>Last test: ${last.score}/${last.total} (${last.percent}%).</strong><p>Build a fresh mock, custom test, or revision book when you are ready.</p>${noticeHtml}`
        : `<strong>No active paper yet.</strong><p>Build a paper above, then start it or print it.</p>${noticeHtml}`;
      els.weakness.innerHTML = "";
      return;
    }
    const total = totalMarks();
    const score = achievedMarks();
    const percent = total ? Math.round((score / total) * 100) : 0;
    const ready = state.status === "idle";
    const label = ready
      ? state.kind === "revision-book" ? "Revision book ready" : "Paper ready"
      : state.status === "running"
        ? "Exam in progress"
        : state.status === "marking"
          ? "Self-marking mode"
          : "Result saved";
    const revisionMeta = state.revisionMeta || null;
    const copy = ready
      ? state.kind === "revision-book" && revisionMeta
        ? `${state.ids.length} questions, ${total} marks, ${revisionMeta.topicCount || 0} priority topics, mix code ${escapeHtml(revisionMeta.seed || "")}.`
        : `${state.ids.length} questions, ${total} marks, ${Math.round(Number(state.durationSeconds || 0) / 60)} minutes.`
      : state.status === "running"
        ? "Answers stay private until you finish."
        : state.status === "complete"
          ? "Marks saved. Questions you dropped marks on are now in your Mistake Box."
          : "Enter your marks, then save to update the Mistake Box.";
    const code = displayTestCode();
    const levelMix = levelCounts(state.ids.map(questionById).filter(Boolean));
    const meta = `<p class="exam-paper-meta">${code ? `<span>Test code <b>${escapeHtml(code)}</b></span>` : ""}<span>Easy ${levelMix.easy} &middot; Medium ${levelMix.medium} &middot; Hard ${levelMix.hard} <small>(by marks)</small></span>${state.ids.length ? `<button type="button" class="exam-link-button" data-copy-link>Copy test link</button>` : ""}</p>`;
    const grade = !ready && state.status !== "running" ? gradeGuide(score, total) : null;
    const gradeHtml = grade ? `<div class="exam-grade" aria-label="Estimated grade ${escapeHtml(grade.grade)}">
        <span>Estimated grade</span><b>${escapeHtml(grade.grade)}</b>
        <small>${grade.next ? `${grade.need} more mark${grade.need === 1 ? "" : "s"} for grade ${escapeHtml(grade.next)}` : "Top grade on this paper"} &middot; a guide from recent Edexcel boundaries, which change every series</small>
      </div>` : "";
    els.result.innerHTML = `<div class="exam-score-ring" style="--score:${percent}%"><strong>${ready ? total : percent + "%"}</strong><span>${ready ? "marks" : `${score}/${total}`}</span></div>
      <div><strong>${label}</strong><p>${copy}</p>${meta}${gradeHtml}${notice ? `<p class="exam-notice" role="status">${escapeHtml(notice)}</p>` : ""}</div>`;
    if (state.status === "running" || ready) {
      els.weakness.innerHTML = "";
      return;
    }
    const missed = topicBreakdown().filter((row) => row.lost > 0);
    const retryCard = missed.length
      ? `<article class="exam-retry-card">
          <strong>Practise what you missed</strong>
          <p>${state.status === "complete"
            ? `A new paper with different questions on the ${missed.length === 1 ? "topic" : `${Math.min(missed.length, 6)} topics`} where you lost marks.`
            : "Save your marks first, then build a new paper on the topics where you lost marks."}</p>
          <button type="button" class="button primary" data-retry-missed${state.status === "complete" ? "" : " disabled"}>Build my practice paper</button>
        </article>`
      : "";
    els.weakness.innerHTML = retryCard + topicBreakdown().slice(0, 4).map((row) => `<article>
      <strong>${escapeHtml(row.label || row.topic)}</strong>
      <p>${row.score}/${row.total} marks. Lost ${row.lost} mark${row.lost === 1 ? "" : "s"}.</p>
      <a class="button primary" href="${topicLink(row)}">Revise topic</a>
    </article>`).join("");
  }

  function showBuildMessage(message) {
    els.result.innerHTML = `<strong>Paper not built yet.</strong><p>${escapeHtml(message)}</p>`;
  }

  function paperKindLabel() {
    if (state.kind === "custom") return "Custom Test";
    if (state.kind === "revision-book" || state.kind === "smart") return "Revision Book";
    return "Generated Mock";
  }

  function renderPaper() {
    if (!state.ids.length) {
      els.paper.innerHTML = `<div class="empty-roadmap">Your built paper will appear here.</div>`;
      return;
    }
    const canMark = state.status !== "running" && state.status !== "idle";
    if (canMark && course.id === "igcse" && !hasFullSolutionBundle() && !fullSolutionsPromise) {
      ensureExamSolutions().then(renderPaper).catch((error) => console.warn("[exam-solutions]", error));
    }
    els.paper.innerHTML = state.ids.map((id, index) => {
      const question = questionById(id);
      if (!question) return "";
      const solution = solutions[id] || null;
      const hasSolution = hasSolutionContent(solution);
      const solutionOptions = { key: id, topic: questionTopicLabel(question), marks: question.marks };
      const solutionHtml = formatStructuredSolution(solution, solutionOptions);
      const savedScore = state.scores?.[id] ?? "";
      const level = questionLevel(question);
      const sitState = state.answers?.[id] || {};
      const articleClass = ["exam-question", sitState.flag ? "is-flagged" : "", sitState.done ? "is-done" : ""].filter(Boolean).join(" ");
      return `<article class="${articleClass}" data-id="${escapeHtml(id)}">
        <div class="print-paper-brand">
          <div class="print-brand-lockup">
            <span class="print-brand-mark">E</span>
            <div>
              <strong>eliteigcse.com</strong>
              <small>${course.label} | ${paperKindLabel()}</small>
            </div>
          </div>
          <span class="print-brand-contact">Dr Eslam Ahmed | Mathematics Department<br>Faculty of Engineering, Cairo University</span>
        </div>
        <header>
          <div>
            <span>Question ${index + 1}</span>
            <strong>${escapeHtml(question.paper)} Q${question.question}</strong>
          </div>
          <em>${question.marks} marks</em>
        </header>
        <img src="${question.image}" alt="${escapeHtml(question.paper)} Q${question.question}" loading="lazy">
        <footer>
          <span>${escapeHtml(paperTopicLabel(question))} <em class="exam-level-tag level-${level}" title="Level estimated from marks">${LEVEL_LABELS[level]}</em></span>
          ${canMark
            ? `<label>Score <input data-score-id="${escapeHtml(id)}" type="number" min="0" max="${question.marks}" value="${savedScore}"> / ${question.marks}</label>`
            : state.status === "running"
              ? `<span class="exam-private-note">Solutions stay hidden until you finish</span>`
              : `<button type="button" class="exam-swap-button" data-swap-id="${escapeHtml(id)}" aria-label="Swap question ${index + 1} for another with the same topic and level">Swap question</button>`}
        </footer>
        ${state.status === "running" ? sitControlsHtml(id) : ""}
        ${canMark ? markControlsHtml(id, question, solution) : ""}
        ${canMark && hasSolution ? `<details class="exam-solution"><summary>Show worked solution</summary>${solutionHtml}</details>` : ""}
        <div class="print-paper-footer">Question ${index + 1} | eliteigcse.com | Dr Eslam Ahmed | +20 112 000 9622</div>
      </article>`;
    }).join("");
    if (canMark) {
      typesetPaperMath();
    }
  }

  function renderButtons() {
    const canPrint = canPrintCurrentMode();
    const primary = primaryActionState();
    els.finish.disabled = state.status !== "running";
    els.save.disabled = state.status !== "marking" && state.status !== "complete";
    // Show only the buttons that make sense right now.
    els.finish.hidden = state.status !== "running";
    els.save.hidden = state.status !== "marking" && state.status !== "complete";
    if (els.downloadKey) els.downloadKey.disabled = !canPrint;
    if (els.versionB) els.versionB.disabled = !state.ids.length || state.status === "running";
    if (els.share) els.share.disabled = !state.ids.length;
    els.print.disabled = !canPrint;
    if (els.printSolution) els.printSolution.disabled = !canPrint;
    if (els.download) els.download.disabled = !canPrint;
    if (els.downloadSolution) els.downloadSolution.disabled = !canPrint;
    els.saveTest.disabled = !state.ids.length;
    els.start.disabled = primary.disabled || state.status === "running";
    els.start.textContent = primary.label;
  }

  function switchMode(mode) {
    activeMode = mode;
    els.modeTabs.forEach((button) => {
      const selected = button.dataset.examMode === mode;
      const panelId = `examModePanel-${button.dataset.examMode}`;
      if (!button.id) button.id = `examModeTab-${button.dataset.examMode}`;
      button.classList.toggle("active", selected);
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(selected));
      button.setAttribute("aria-controls", panelId);
      button.tabIndex = selected ? 0 : -1;
    });
    els.modePanels.forEach((panel) => {
      const selected = panel.dataset.modePanel === mode;
      panel.id = `examModePanel-${panel.dataset.modePanel}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", `examModeTab-${panel.dataset.modePanel}`);
      panel.hidden = !selected;
    });
    renderButtons();
  }

  function buildOrStartRandom() {
    const config = randomBuildConfig();
    if (state.ids.length && state.status === "idle" && currentPaperMatches("random", config)) {
      startCurrentPaper();
      return;
    }
    startRandomExam();
  }

  function startCurrentPaper() {
    if (!state.ids?.length || state.status !== "idle") return false;
    state.status = "running";
    state.startedAt = Date.now();
    state.finishedAt = null;
    saveState();
    render();
    return true;
  }

  function renderBuilderResults() {
    filteredBuilderQuestions = uniqueBySource(eligiblePool(builderFilterConfig()));
    const shown = filteredBuilderQuestions.slice(0, MAX_FILTER_RESULTS);
    els.customSummary.textContent = `${filteredBuilderQuestions.length} matching question${filteredBuilderQuestions.length === 1 ? "" : "s"}${filteredBuilderQuestions.length > MAX_FILTER_RESULTS ? `, showing first ${MAX_FILTER_RESULTS}` : ""}`;
    els.customResults.innerHTML = shown.map((question) => {
      const exactDraft = draftIds.includes(question.id);
      const sourceInDraft = draftSourceSet().has(sourceKey(question));
      const inDraft = exactDraft || sourceInDraft;
      return `<article class="builder-result ${inDraft ? "selected" : ""}">
        <div class="builder-result-copy">
          <strong>${escapeHtml(questionTopicLabel(question))}</strong>
          <span>${escapeHtml(question.paper)} Q${question.question} | ${escapeHtml(displayUnit(question) || "")}</span>
        </div>
        <div class="builder-result-actions">
          <em>${question.marks} marks</em>
          <button type="button" data-builder-toggle="${escapeHtml(question.id)}" ${!exactDraft && sourceInDraft ? "disabled" : ""}>${exactDraft ? "Remove" : sourceInDraft ? "Added" : "Add"}</button>
        </div>
      </article>`;
    }).join("") || `<div class="empty-roadmap">No questions match these filters.</div>`;
  }

  function builderFilterConfig(overrides = {}) {
    return {
      bank: els.customBank.value,
      part: els.customPart?.value || "",
      unit: els.customUnit.value,
      topic: els.customTopic.value,
      paper: els.customPaper.value,
      difficulty: els.customDifficulty.value,
      status: els.customStatus.value,
      minMarks: els.customMinMarks.value,
      maxMarks: els.customMaxMarks.value,
      search: els.customSearch.value,
      ...overrides
    };
  }

  function draftQuestions() {
    return draftIds.map(questionById).filter(Boolean);
  }

  function draftBuildConfig() {
    return {
      mode: "custom",
      buildVersion: CUSTOM_BUILD_VERSION,
      course: course.id,
      pathway: activePathway(),
      bank: els.customBank?.value || "all",
      unit: els.customUnit?.value || "",
      ids: [...draftIds]
    };
  }

  function renderDraft() {
    const items = draftQuestions();
    const marks = totalMarksForQuestions(items);
    const minutes = items.length ? estimatedMinutes(items) : 0;
    els.draftSummary.innerHTML = `<span>${items.length} question${items.length === 1 ? "" : "s"}</span><span>${marks} marks</span><span>${minutes} min</span>`;
    if (els.printDraft) els.printDraft.disabled = !items.length;
    if (els.printDraftSolution) els.printDraftSolution.disabled = !items.length;
    els.draftList.innerHTML = items.map((question, index) => `<article class="draft-item">
      <div>
        <strong>${index + 1}. ${escapeHtml(questionTopicLabel(question))}</strong>
        <span>${escapeHtml(question.paper)} Q${question.question} | ${question.marks} marks</span>
      </div>
      <div class="draft-actions">
        <button type="button" data-draft-move="up" data-id="${escapeHtml(question.id)}" ${index === 0 ? "disabled" : ""}>Up</button>
        <button type="button" data-draft-move="down" data-id="${escapeHtml(question.id)}" ${index === items.length - 1 ? "disabled" : ""}>Down</button>
        <button type="button" data-draft-remove="${escapeHtml(question.id)}">Remove</button>
      </div>
    </article>`).join("") || `<div class="empty-roadmap">Your selected questions will appear here.</div>`;
    renderButtons();
  }

  function draftSourceSet(excludeId = "") {
    return new Set(
      draftIds
        .filter((id) => id !== excludeId)
        .map(questionById)
        .filter(Boolean)
        .map(sourceKey)
    );
  }

  function addQuestionToDraft(id) {
    const question = questionById(id);
    if (!question || draftIds.includes(id)) return false;
    if (draftSourceSet().has(sourceKey(question))) return false;
    draftIds.push(id);
    return true;
  }

  function toggleDraft(id) {
    if (draftIds.includes(id)) draftIds = draftIds.filter((item) => item !== id);
    else addQuestionToDraft(id);
    saveDraft();
    renderBuilderResults();
    renderDraft();
  }

  function addVisibleToDraft() {
    const ids = filteredBuilderQuestions.slice(0, MAX_FILTER_RESULTS).map((question) => question.id);
    ids.forEach(addQuestionToDraft);
    saveDraft();
    renderBuilderResults();
    renderDraft();
  }

  function addPracticeSelectedToDraft() {
    uniqueBySource(eligiblePool(builderFilterConfig({ status: "selected" }))).forEach((question) => {
      addQuestionToDraft(question.id);
    });
    saveDraft();
    renderBuilderResults();
    renderDraft();
  }

  function moveDraft(id, direction) {
    const index = draftIds.indexOf(id);
    if (index < 0) return;
    const nextIndex = direction === "up" ? index - 1 : index + 1;
    if (nextIndex < 0 || nextIndex >= draftIds.length) return;
    [draftIds[index], draftIds[nextIndex]] = [draftIds[nextIndex], draftIds[index]];
    saveDraft();
    renderDraft();
  }

  function createDraftPaperFromCurrentDraft({ startNow = false } = {}) {
    const items = draftQuestions();
    if (!items.length) return false;
    const config = draftBuildConfig();
    createPaper([...draftIds], {
      startNow,
      kind: "custom",
      bank: config.bank,
      unit: config.unit,
      durationMinutes: estimatedMinutes(items),
      title: "Custom test",
      buildConfig: config
    });
    return true;
  }

  function useDraftAsPaper() {
    createDraftPaperFromCurrentDraft();
  }

  async function printDraftAsPaper() {
    if (!createDraftPaperFromCurrentDraft()) return;
    await openPrintStudio("student", els.printDraft);
  }

  function waitFor(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  async function waitForMathJaxReady(timeoutMs = 7000) {
    if (window.EliteRuntime?.ensureMathJax) {
      try {
        await window.EliteRuntime.ensureMathJax();
      } catch (error) {
        console.warn("[exam-math]", error);
        return false;
      }
    }
    const started = Date.now();
    while (!window.MathJax?.typesetPromise && Date.now() - started < timeoutMs) {
      await waitFor(80);
    }
    const mathJax = window.MathJax;
    if (!mathJax?.typesetPromise) return false;
    if (mathJax.startup?.promise) {
      await Promise.race([
        mathJax.startup.promise,
        waitFor(timeoutMs)
      ]).catch(() => {});
    }
    return true;
  }

  async function typesetPaperMath() {
    if (!(await waitForMathJaxReady())) return;
    if (window.EliteSolutionView?.typeset) await window.EliteSolutionView.typeset(els.paper);
    else await window.MathJax.typesetPromise([els.paper]).catch(() => {});
  }

  async function printCurrentSolutions(trigger = els.printSolution, extra = {}) {
    if (!ensurePaperForCurrentMode()) return;
    if (!state.ids.length) return;
    try {
      await ensureExamSolutions(trigger);
    } catch (error) {
      console.error("[exam-solutions]", error);
      els.result.innerHTML = `<strong>Solutions could not load.</strong><p>Check the connection, then press Print with solutions again.</p>`;
      return;
    }
    await openPrintStudio("solutions", trigger, extra);
  }

  async function printDraftSolutionsAsPaper() {
    if (!createDraftPaperFromCurrentDraft()) return;
    await printCurrentSolutions(els.printDraftSolution);
  }

  function weakTopicPool(bank, unit, topics = [], part = "") {
    const pool = uniqueBySource(eligiblePool({ bank, unit, part, topics }));
    const rows = new Map();
    pool.forEach((question) => {
      const row = rows.get(question.topic) || { topic: question.topic, total: 0, solved: 0 };
      row.total += 1;
      if (isSolved(question)) row.solved += 1;
      rows.set(question.topic, row);
    });
    const weakest = [...rows.values()]
      .filter((row) => row.total >= 2)
      .sort((a, b) => (a.solved / a.total) - (b.solved / b.total) || b.total - a.total)
      .slice(0, 4)
      .map((row) => row.topic);
    return pool.filter((question) => weakest.includes(question.topic) && !isSolved(question));
  }

  function mistakePool(bank, unit, topics = [], part = "") {
    const review = readJson(REVIEW_KEY, {});
    const dueIds = Object.values(review)
      .filter((item) => Number(item.dueAt || 0) <= Date.now())
      .map((item) => item.id);
    const dueSources = sourceSet(dueIds);
    return uniqueBySource(eligiblePool({ bank, unit, part, topics })).filter((question) => dueSources.has(sourceKey(question)));
  }

  function unsolvedPool(bank, unit, topics = [], part = "") {
    return uniqueBySource(eligiblePool({ bank, unit, part, topics, unsolvedOnly: true }));
  }

  function smartProgressContext(bank, unit, topics = [], part = "") {
    const solved = solvedSet();
    return {
      solvedIds: solved.ids,
      solvedSources: solved.sources,
      dueSources: new Set(mistakePool(bank, unit, topics, part).map(sourceKey)),
      weakTopics: new Set(weakTopicPool(bank, unit, topics, part).map((question) => question.topic))
    };
  }

  function revisionEngine() {
    return window.EliteRevisionEngine || null;
  }

  function buildRevisionBook(bank, unit, count, seed = "") {
    const engine = revisionEngine();
    const config = smartBuildConfig();
    const topics = config.topics;
    const pool = uniqueBySource(eligiblePool({ bank, unit, part: config.part, topics }));
    if (!engine || !pool.length) {
      return { questions: [], analysis: { topics: [], selectedTopics: [], count: pool.length }, availableCount: pool.length };
    }
    return engine.buildRevisionBook(pool, {
      count,
      minimumCount: count,
      profile: config.profile,
      pathway: config.pathway,
      course: course.id,
      seed,
      includeMistakes: config.includeMistakes,
      includeWeakTopics: config.includeWeakTopics,
      includeUnsolved: config.includeUnsolved,
      progress: smartProgressContext(bank, unit, topics, config.part)
    });
  }

  function renderSmartAnalysis(book = null) {
    if (!els.smartAnalysisSummary || !els.smartTopicPlan) return;
    const bank = els.smartBank?.value || "all";
    const unit = els.smartUnit?.value || "";
    const count = Number(els.smartCount?.value || 50);
    const topics = selectedTopicMix(els.smartTopicMix);
    const engine = revisionEngine();
    const part = els.smartPart?.value || "";
    const pool = uniqueBySource(eligiblePool({ bank, unit, part, topics }));
    const analysis = book?.analysis || (engine
      ? engine.analyseTopics(pool, {
          profile: els.smartProfile?.value || "prediction",
          pathway: activePathway(),
          course: course.id,
          progress: smartProgressContext(bank, unit, topics, part)
        })
      : { topics: [], latestYear: 0, count: pool.length, totalMarks: 0 });
    const selected = book?.questions || [];
    const totalMarks = selected.length ? totalMarksForQuestions(selected) : analysis.totalMarks || 0;
    const topicRows = analysis.topics || [];
    const selectedTopicCount = analysis.selectedTopics?.length || 0;
    const latestLabel = analysis.latestYear ? String(analysis.latestYear) : "Current";
    const countLabel = selected.length ? selected.length : Math.min(Math.max(MIN_REVISION_COUNT, count), pool.length || count);
    els.smartAnalysisSummary.innerHTML = `
      <article><strong>${pool.length}</strong><span>eligible questions</span></article>
      <article><strong>${countLabel}</strong><span>booklet target</span></article>
      <article><strong>${selected.length ? selectedTopicCount : topicRows.length}</strong><span>${selected.length ? "topics selected" : "topics analysed"}</span></article>
      <article><strong>${latestLabel}</strong><span>latest paper year</span></article>
      <article><strong>${totalMarks}</strong><span>${selected.length ? "selected marks" : "available marks"}</span></article>
    `;
    els.smartTopicPlan.innerHTML = topicRows.slice(0, 10).map((row) => {
      const selectedRow = (analysis.selectedTopics || []).find((item) => item.topic === row.topic);
      const selectedCopy = selectedRow ? `${selectedRow.count} chosen` : `${row.count} past`;
      const gapCopy = row.gapYears ? `${row.gapYears}y gap` : "recent";
      return `<article>
        <div><strong>${escapeHtml(topicDisplayLabel(row.topic))}</strong><span>${selectedCopy} | ${gapCopy}</span></div>
        <em>${row.probability}%</em>
      </article>`;
    }).join("") || `<div class="empty-roadmap">Choose a bank to see the revision topic plan.</div>`;
  }

  function smartBuildConfig() {
    return {
      mode: "revision-book",
      buildVersion: REVISION_BUILD_VERSION,
      course: course.id,
      pathway: activePathway(),
      bank: els.smartBank?.value || "all",
      part: els.smartPart?.value || "",
      unit: els.smartUnit?.value || "",
      profile: els.smartProfile?.value || "prediction",
      count: Math.max(MIN_REVISION_COUNT, Number(els.smartCount?.value || 50)),
      durationMinutes: Number(els.smartDuration?.value || 0),
      topics: selectedTopicMix(els.smartTopicMix),
      includeMistakes: Boolean(els.smartMistakes?.checked),
      includeWeakTopics: Boolean(els.smartWeakTopics?.checked),
      includeUnsolved: Boolean(els.smartUnsolved?.checked)
    };
  }

  function buildSmartRevision({ startNow = false } = {}) {
    const config = smartBuildConfig();
    const bank = config.bank;
    const unit = config.unit;
    const count = config.count;
    const topics = config.topics;
    const seed = `${course.id}:${activePathway()}:${bank}:${unit}:${topics.join("|")}:${Date.now()}:${Math.random().toString(16).slice(2)}`;
    const book = buildRevisionBook(bank, unit, count, seed);
    const target = book.questions || [];
    lastRevisionBook = book;
    renderSmartAnalysis(book);
    if (!target.length) {
      showBuildMessage("There are no matching questions for this revision book setup yet.");
      return false;
    }
    if (target.length < count) {
      showBuildMessage(`This filter has ${target.length} unique questions. Add more topics or widen the bank to build a ${count}-question revision book without repeating questions.`);
      return false;
    }
    const durationChoice = config.durationMinutes;
    createPaper(target.map((question) => question.id), {
      startNow,
      kind: "revision-book",
      bank,
      unit,
      durationMinutes: durationChoice > 0 ? durationChoice : estimatedMinutes(target),
      title: "Revision book",
      buildConfig: config,
      revisionMeta: {
        seed: String(book.seed || "").slice(-8),
        profile: config.profile,
        topicFilterCount: topics.length,
        topicCount: book.analysis?.selectedTopics?.length || 0,
        availableCount: book.availableCount || target.length
      }
    });
    return true;
  }

  function primaryActionState() {
    if (isSharedPaper()) return { disabled: false, label: "Start shared test" };
    if (activeMode === "random") {
      const canStartCurrent = state.status === "idle" && currentPaperMatches("random", randomBuildConfig());
      return { disabled: false, label: canStartCurrent ? "Start current paper" : "Generate and start" };
    }
    if (activeMode === "smart") {
      const canStartCurrent = state.status === "idle" && currentPaperMatches("revision-book", smartBuildConfig());
      return { disabled: state.status === "running", label: canStartCurrent ? "Start revision book" : "Build revision book" };
    }
    if (activeMode === "custom") {
      const canStartCurrent = state.status === "idle" && (
        (draftIds.length && currentPaperMatches("custom", draftBuildConfig())) ||
        (!draftIds.length && state.kind === "custom" && state.ids?.length)
      );
      if (canStartCurrent) return { disabled: false, label: "Start current test" };
      return { disabled: !draftIds.length || state.status === "running", label: draftIds.length ? "Use current test" : "Add questions first" };
    }
    if (activeMode === "saved") {
      return { disabled: true, label: "Choose saved test" };
    }
    return { disabled: true, label: "Generate and start" };
  }

  function handlePrimaryAction() {
    notice = "";
    if (isSharedPaper()) {
      startCurrentPaper();
      return;
    }
    if (activeMode === "random") {
      buildOrStartRandom();
      return;
    }
    if (activeMode === "smart") {
      const config = smartBuildConfig();
      if (currentPaperMatches("revision-book", config) && state.status === "idle") {
        startCurrentPaper();
        return;
      }
      buildSmartRevision();
      return;
    }
    if (activeMode === "custom") {
      if (draftIds.length) {
        const config = draftBuildConfig();
        if (currentPaperMatches("custom", config) && state.status === "idle") {
          startCurrentPaper();
          return;
        }
        createDraftPaperFromCurrentDraft();
        return;
      }
      if (state.kind === "custom" && state.ids?.length && state.status === "idle") {
        startCurrentPaper();
        return;
      }
      showBuildMessage("Add questions to the current test first.");
    }
  }

  function canPrintCurrentMode() {
    if (isSharedPaper()) return true;
    if (activeMode === "random" || activeMode === "smart") return true;
    if (activeMode === "custom") {
      return Boolean(draftIds.length || (state.kind === "custom" && state.ids?.length));
    }
    return Boolean(state.ids?.length);
  }

  function ensurePaperForCurrentMode() {
    if (isSharedPaper()) return true;
    if (activeMode === "random") {
      const config = randomBuildConfig();
      if (currentPaperMatches("random", config)) return true;
      return buildRandomPaper({ startNow: false });
    }
    if (activeMode === "smart") {
      const config = smartBuildConfig();
      if (currentPaperMatches("revision-book", config)) return true;
      return buildSmartRevision();
    }
    if (activeMode === "custom") {
      if (draftIds.length) {
        const config = draftBuildConfig();
        if (currentPaperMatches("custom", config)) return true;
        return createDraftPaperFromCurrentDraft();
      }
      if (state.kind === "custom" && state.ids?.length) return true;
      showBuildMessage("Add questions to the current test before printing.");
      return false;
    }
    return Boolean(state.ids?.length);
  }

  async function printCurrentPaper(trigger = els.print, extra = {}) {
    if (!ensurePaperForCurrentMode()) return;
    await openPrintStudio("student", trigger, extra);
  }

  /* One click to a saved file: the print window prepares the A4 pages, then saves the PDF itself. */
  function downloadCurrentPaper(trigger = els.download) {
    return printCurrentPaper(trigger, { autoDownload: true });
  }

  function downloadCurrentSolutions(trigger = els.downloadSolution) {
    return printCurrentSolutions(trigger, { autoDownload: true });
  }

  function saveCurrentTest() {
    if (!state.ids.length) return;
    const fallback = state.title || paperKindLabel();
    const name = window.prompt("Name this saved test", fallback);
    if (!name) return;
    const items = savedTests();
    items.unshift({
      id: `test-${Date.now()}`,
      name: name.trim(),
      course: course.id,
      pathway: activePathway(),
      bank: state.bank || "all",
      unit: state.unit || "",
      kind: state.kind || "custom",
      durationSeconds: state.durationSeconds || 0,
      ids: [...state.ids],
      revisionMeta: state.revisionMeta || null,
      buildConfig: state.buildConfig || null,
      seed: state.seed || "",
      swaps: Number(state.swaps || 0),
      bankVersion: state.bankVersion || bankVersion(),
      createdAt: Date.now()
    });
    saveSavedTests(items.slice(0, 24));
    renderSavedTests();
  }

  function savedUnitContext() {
    return els.unit?.value || els.customUnit?.value || els.smartUnit?.value || "";
  }

  function savedTestCompatible(item) {
    if (!item || (item.course && item.course !== course.id)) return false;
    if (item.pathway && item.pathway !== activePathway()) return false;
    const ids = Array.isArray(item.ids) ? item.ids : [];
    const qs = ids.map(questionById).filter(Boolean);
    if (!ids.length || qs.length !== ids.length) return false;
    const unit = savedUnitContext();
    return !unit || qs.every((question) => displayUnit(question) === unit);
  }

  function visibleSavedTests() {
    return savedTests().filter(savedTestCompatible);
  }

  function renderSavedTests() {
    const allItems = savedTests();
    const items = visibleSavedTests();
    const hiddenCount = Math.max(0, allItems.length - items.length);
    els.savedSummary.textContent = `${items.length} saved test${items.length === 1 ? "" : "s"} for this tab${hiddenCount ? ` | ${hiddenCount} hidden by course/unit` : ""}`;
    els.savedTests.innerHTML = items.map((item) => {
      const qs = item.ids.map(questionById).filter(Boolean);
      return `<article class="saved-test">
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <span>${qs.length} questions | ${totalMarksForQuestions(qs)} marks | ${escapeHtml(item.unit || "Mixed")}</span>
        </div>
        <div>
          <button type="button" data-load-test="${escapeHtml(item.id)}">Load</button>
          <button type="button" data-print-test="${escapeHtml(item.id)}">Print</button>
          <button type="button" data-delete-test="${escapeHtml(item.id)}">Delete</button>
        </div>
      </article>`;
    }).join("") || `<div class="empty-roadmap">Saved tests will appear here.</div>`;
  }

  function savedTestById(id) {
    return visibleSavedTests().find((item) => item.id === id);
  }

  async function loadSavedTest(id, printAfter = false, trigger) {
    const test = savedTestById(id);
    if (!test) {
      showBuildMessage("This saved test belongs to another course or unit.");
      return;
    }
    state = {
      status: "idle",
      kind: test.kind || "custom",
      title: test.name,
      bank: test.bank || "all",
      unit: test.unit || "",
      durationSeconds: test.durationSeconds || estimatedMinutes(test.ids.map(questionById).filter(Boolean)) * 60,
      startedAt: null,
      finishedAt: null,
      ids: test.ids,
      scores: {},
      seed: test.seed || makeSeed(),
      swaps: Number(test.swaps || 0),
      bankVersion: bankVersion(),
      createdAt: Date.now(),
      revisionMeta: test.revisionMeta || null,
      buildConfig: test.buildConfig || null
    };
    saveState();
    render();
    if (printAfter) await openPrintStudio("student", trigger);
  }

  function deleteSavedTest(id) {
    saveSavedTests(savedTests().filter((item) => item.id !== id));
    renderSavedTests();
  }

  function applyPreset(value) {
    if (value === "quiz") {
      els.bank.value = "all";
      els.count.value = "10";
      els.targetMarks.value = "0";
      els.duration.value = "30";
    } else if (value === "topic") {
      els.bank.value = "all";
      els.count.value = "15";
      els.targetMarks.value = "0";
      els.duration.value = "45";
    } else if (value === "full") {
      els.bank.value = "all";
      els.count.value = "25";
      els.targetMarks.value = "0";
      els.duration.value = "90";
    } else if (value === "hard") {
      els.bank.value = "expertise";
      els.count.value = "20";
      els.targetMarks.value = "0";
      els.duration.value = "60";
    }
  }

  /* ---------------------------------------------------------------- sitting the exam
     A sticky bar keeps the timer, progress and Finish in view. Each question gets an
     optional final-answer box, a Done tick and a Flag. When marking, the student's
     answer sits beside the correct final answer with one-tap Full / 0 buttons. */
  let finishArmedUntil = 0;

  function answerFor(id) {
    if (!state.answers) state.answers = {};
    if (!state.answers[id]) state.answers[id] = { text: "", done: false, flag: false };
    return state.answers[id];
  }

  function isAnswered(id) {
    const entry = state.answers?.[id];
    return Boolean(entry && (entry.done || String(entry.text || "").trim()));
  }

  function markedCount() {
    return [...els.paper.querySelectorAll("[data-score-id]")].filter((input) => input.value !== "").length;
  }

  function renderLiveBar() {
    const bar = els.liveBar;
    if (!bar) return;
    const running = state.status === "running";
    const marking = state.status === "marking";
    // body has overflow-x: hidden site-wide, which stops position: sticky; the class swaps it for clip.
    document.body.classList.toggle("exam-sitting", Boolean(state.ids.length && (running || marking)));
    if (!state.ids.length || (!running && !marking)) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }
    const total = state.ids.length;
    const done = state.ids.filter(isAnswered).length;
    const flagged = state.ids.filter((id) => state.answers?.[id]?.flag).length;
    const chips = state.ids.map((id, index) => {
      const entry = state.answers?.[id] || {};
      const classes = [isAnswered(id) ? "is-done" : "", entry.flag ? "is-flag" : ""].filter(Boolean).join(" ");
      const status = [entry.flag ? "flagged" : "", isAnswered(id) ? "done" : ""].filter(Boolean).join(", ");
      return `<button type="button" class="exam-nav-chip ${classes}" data-jump="${escapeHtml(id)}" aria-label="Question ${index + 1}${status ? `, ${status}` : ""}">${index + 1}</button>`;
    }).join("");
    bar.hidden = false;
    bar.innerHTML = `
      <div class="exam-live-main">
        ${running
          ? `<div class="exam-live-clock" data-live-clock><b data-live-time>${formatTime(remainingSeconds())}</b><span>left</span></div>`
          : `<div class="exam-live-clock is-marking"><b>${achievedMarks()}/${totalMarks()}</b><span>marks so far</span></div>`}
        <div class="exam-live-count">${running
          ? `<strong>${done}/${total}</strong> done${flagged ? ` &middot; <strong>${flagged}</strong> flagged` : ""}`
          : `Marking: <strong>${markedCount()}/${total}</strong> questions`}</div>
        ${running
          ? `<button type="button" class="exam-live-action" data-live-finish>Finish exam</button>`
          : `<button type="button" class="exam-live-action" data-live-save>Save marks</button>`}
      </div>
      <nav class="exam-nav" aria-label="Jump to a question">${chips}</nav>`;
    updateLiveClock();
    placeLiveBar();
  }

  // Sit just under the sticky site header, whose height changes when the page scrolls.
  function placeLiveBar() {
    if (!els.liveBar || els.liveBar.hidden) return;
    const header = document.querySelector(".site-header");
    const sticky = header && getComputedStyle(header).position === "sticky";
    els.liveBar.style.top = `${sticky ? Math.round(header.getBoundingClientRect().height) + 8 : 8}px`;
  }

  function updateLiveClock() {
    const clock = els.liveBar?.querySelector("[data-live-clock]");
    if (!clock || state.status !== "running") return;
    const left = remainingSeconds();
    clock.querySelector("[data-live-time]").textContent = formatTime(left);
    clock.classList.toggle("is-warn", left <= 600 && left > 300);
    clock.classList.toggle("is-danger", left <= 300);
  }

  function sitControlsHtml(id) {
    const answer = state.answers?.[id] || {};
    return `<div class="exam-sit">
      <label class="exam-sit-answer"><span>Final answer <small>(optional)</small></span>
        <input type="text" data-answer-id="${escapeHtml(id)}" value="${escapeHtml(answer.text || "")}" autocomplete="off" spellcheck="false" placeholder="Type your final answer">
      </label>
      <button type="button" class="exam-sit-toggle${answer.done ? " is-on" : ""}" data-done-id="${escapeHtml(id)}" aria-pressed="${answer.done ? "true" : "false"}">&#10003; Done</button>
      <button type="button" class="exam-sit-toggle is-flag${answer.flag ? " is-on" : ""}" data-flag-id="${escapeHtml(id)}" aria-pressed="${answer.flag ? "true" : "false"}">&#9873; Flag</button>
    </div>`;
  }

  function markControlsHtml(id, question, solution) {
    const typed = String(state.answers?.[id]?.text || "").trim();
    const final = String(solution?.finalAnswer || "").trim();
    const marks = Number(question.marks || 0);
    return `<div class="exam-mark">
      <div class="exam-mark-answers">
        ${typed ? `<p class="exam-mark-yours"><span>Your answer</span>${escapeHtml(typed)}</p>` : ""}
        ${final ? `<div class="exam-mark-final"><span>Correct final answer</span><div>${formatSolutionText(final)}</div></div>` : `<p class="exam-mark-none">Use the worked solution below to mark this one.</p>`}
      </div>
      ${state.status === "marking" ? `<div class="exam-mark-quick" role="group" aria-label="Quick marks">
        <button type="button" data-mark-id="${escapeHtml(id)}" data-mark-value="${marks}">Full (${marks})</button>
        <button type="button" data-mark-id="${escapeHtml(id)}" data-mark-value="0">0</button>
      </div>` : ""}
    </div>`;
  }

  function toggleSit(id, field) {
    const entry = answerFor(id);
    entry[field] = !entry[field];
    saveState();
    const button = els.paper.querySelector(`[data-${field}-id="${CSS.escape(id)}"]`);
    button?.classList.toggle("is-on", entry[field]);
    button?.setAttribute("aria-pressed", entry[field] ? "true" : "false");
    els.paper.querySelector(`.exam-question[data-id="${CSS.escape(id)}"]`)?.classList.toggle(field === "flag" ? "is-flagged" : "is-done", entry[field]);
    renderLiveBar();
  }

  function liveFinish(button) {
    // Two taps to finish, so a stray tap never ends the exam.
    if (Date.now() > finishArmedUntil) {
      finishArmedUntil = Date.now() + 4000;
      const left = state.ids.length - state.ids.filter(isAnswered).length;
      button.textContent = left ? `Finish with ${left} not done? Tap again` : "Tap again to finish";
      button.classList.add("is-armed");
      setTimeout(() => { if (button.isConnected) { button.textContent = "Finish exam"; button.classList.remove("is-armed"); } }, 4000);
      return;
    }
    finishArmedUntil = 0;
    finishExam();
  }

  /* ---------------------------------------------------------------- history */
  function renderHistory() {
    const box = els.history;
    if (!box) return;
    const rows = readJson(HISTORY_KEY, []).slice(0, 12);
    if (!rows.length || state.status === "running") {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const points = rows.slice().reverse();
    const w = 560;
    const h = 130;
    const pad = 34;
    const step = points.length > 1 ? (w - 2 * pad) / (points.length - 1) : 0;
    const xy = points.map((row, i) => [pad + i * step, h - pad - (Math.max(0, Math.min(100, Number(row.percent || 0))) / 100) * (h - 2 * pad)]);
    const path = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    const grid = [25, 50, 75].map((p) => {
      const y = (h - pad - (p / 100) * (h - 2 * pad)).toFixed(1);
      return `<line x1="${pad}" x2="${w - pad}" y1="${y}" y2="${y}"/><text x="2" y="${Number(y) + 4}">${p}%</text>`;
    }).join("");
    const chart = points.length > 1 ? `<svg class="exam-history-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Score trend over your last ${points.length} papers">
        <g class="grid">${grid}</g>
        <path d="${path}"/>
        ${xy.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"><title>${escapeHtml(String(points[i].percent))}%</title></circle>`).join("")}
      </svg>` : "";
    const best = Math.max(...rows.map((row) => Number(row.percent || 0)));
    box.hidden = false;
    box.innerHTML = `
      <div class="exam-history-head">
        <div><h2>My exam history</h2><p>Your last ${rows.length === 1 ? "marked paper" : `${rows.length} marked papers`} in ${escapeHtml(course.label || "this course")}. Best: ${best}%.</p></div>
      </div>
      ${chart}
      <ol class="exam-history-list">${rows.map((row) => {
        const grade = gradeGuide(Number(row.score || 0), Number(row.total || 0));
        const when = row.date ? new Date(row.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
        return `<li><span class="when">${escapeHtml(when)}</span><strong>${escapeHtml(row.title || (row.kind === "revision-book" ? "Revision book" : "Mock"))}</strong><span class="score">${Number(row.score || 0)}/${Number(row.total || 0)}</span><b>${Number(row.percent || 0)}%</b>${grade ? `<em>${escapeHtml(grade.grade)}</em>` : ""}</li>`;
      }).join("")}</ol>`;
  }

  /* ---------------------------------------------------------------- teacher tools */
  // Version B: same topics and marks, every question different (no copying between rows).
  function makeVersionB() {
    if (!state.ids.length || state.status === "running") return;
    const config = state.buildConfig || {};
    const used = sourceSet(state.ids);
    const pool = uniqueBySource(eligiblePool({
      bank: config.bank || state.bank || "all",
      part: config.part || "",
      unit: config.unit || state.unit || "",
      topics: []
    })).filter((question) => !used.has(sourceKey(question)));
    const taken = new Set();
    const picked = [];
    for (const id of state.ids) {
      const current = questionById(id);
      if (!current) continue;
      const tiers = [
        (q) => q.topic === current.topic && Number(q.marks) === Number(current.marks),
        (q) => q.topic === current.topic && questionLevel(q) === questionLevel(current),
        (q) => q.topic === current.topic,
        (q) => questionLevel(q) === questionLevel(current)
      ];
      let next = null;
      for (const test of tiers) {
        const options = pool.filter((q) => !taken.has(sourceKey(q)) && test(q));
        if (options.length) { next = options[Math.floor(Math.random() * options.length)]; break; }
      }
      if (!next) {
        notice = `Version B needs another question like Question ${picked.length + 1}, but none is left under these filters.`;
        renderResult();
        return;
      }
      taken.add(sourceKey(next));
      picked.push(next.id);
    }
    const original = displayTestCode();
    const title = `${String(state.title || paperKindLabel()).replace(/ \(Version B\)$/, "")} (Version B)`;
    createPaper(picked, {
      kind: state.kind === "custom" ? "custom" : state.kind || "random",
      bank: state.bank,
      unit: state.unit,
      durationMinutes: Number(state.durationSeconds || 0) / 60,
      title,
      buildConfig: state.buildConfig
    });
    notice = `Version B is ready: same topics and marks as ${original}, every question different.`;
    render();
    els.quickReady?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // One compact PDF of final answers, numbered like the paper, for quick marking.
  async function downloadAnswerKey(trigger = els.downloadKey) {
    if (!ensurePaperForCurrentMode() || !state.ids.length || !window.ElitePaperPrint?.open) return;
    try {
      await ensureExamSolutions(trigger);
    } catch (error) {
      console.error("[exam-solutions]", error);
      els.result.innerHTML = `<strong>The answer key could not load.</strong><p>Check the connection, then try again.</p>`;
      return;
    }
    const spec = paperSpec();
    window.ElitePaperPrint.open({
      ...spec,
      title: `${spec.title} · Answer key`,
      cover: false,
      questionTotals: false,
      copyLabel: "Answer key",
      instructions: "Final answers for quick marking, numbered like the paper. Use the worked solutions for method marks.",
      fileSuffix: "",
      durationMinutes: 0,
      allowSolutions: false,
      resolveSolutions: null,
      questions: spec.questions.map((question) => {
        const final = String(solutions[question.id]?.finalAnswer || "").trim();
        return { ...question, image: "", options: [], solution: null, text: final || "No single final answer: see the worked solution." };
      })
    }, { version: "student", layout: "compact", autoDownload: true });
  }

  function shareOnWhatsApp() {
    if (!state.ids.length) return;
    const items = state.ids.map(questionById).filter(Boolean);
    const minutes = Math.round(Number(state.durationSeconds || 0) / 60);
    const text = `${courseLabelForPrint()}: ${state.title || paperKindLabel()} (${items.length} questions, ${totalMarksForQuestions(items)} marks, ${minutes} minutes). Test code ${displayTestCode()}.\nOpen it here: ${paperLink()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  // Tap a question to read it full screen (pinch to zoom on phones).
  function openQuestionViewer(img) {
    const overlay = document.createElement("div");
    overlay.className = "exam-viewer";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", img.alt || "Question");
    overlay.innerHTML = `<button type="button" class="exam-viewer-close" aria-label="Close">&times;</button><img src="${escapeHtml(img.dataset.fullSrc || img.getAttribute("src"))}" alt="${escapeHtml(img.alt || "")}">`;
    const close = () => { overlay.remove(); document.removeEventListener("keydown", onKey); img.focus?.(); };
    const onKey = (event) => { if (event.key === "Escape") close(); };
    overlay.addEventListener("click", (event) => { if (event.target === overlay || event.target.closest(".exam-viewer-close")) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
    overlay.querySelector(".exam-viewer-close").focus();
  }

  function closeMoreMenu() {
    if (!els.moreMenu || els.moreMenu.hidden) return;
    els.moreMenu.hidden = true;
    els.moreToggle?.setAttribute("aria-expanded", "false");
  }

  /* Rough guide only: Edexcel boundaries move every series. Minimum percent of the paper's marks. */
  const GRADE_GUIDE = {
    igcse: [["9", 75], ["8", 65], ["7", 55], ["6", 45], ["5", 36], ["4", 27], ["3", 17]],
    ial: [["A", 80], ["B", 70], ["C", 60], ["D", 50], ["E", 40]]
  };

  function gradeGuide(score, total) {
    if (!total || activePathway() === "baccalaureate") return null;
    const table = activePathway() === "pure" ? GRADE_GUIDE.ial : GRADE_GUIDE.igcse;
    const percent = (score * 100) / total;
    const index = table.findIndex(([, min]) => percent >= min);
    const grade = index >= 0 ? table[index][0] : "U";
    const next = index === 0 ? null : table[index < 0 ? table.length - 1 : index - 1];
    const need = next ? Math.max(1, Math.ceil((next[1] * total) / 100 - score)) : 0;
    return { grade, next: next ? next[0] : "", need };
  }

  function buildMissedPaper() {
    if (state.status !== "complete") return;
    const topics = topicBreakdown().filter((row) => row.lost > 0).slice(0, 6).map((row) => row.topic);
    if (!topics.length) return;
    const unit = els.unit?.value || "";
    const available = topics.reduce((sum, topic) => sum + topicPoolCount(topic, "all", unit, ""), 0);
    if (!available) return;
    // IAL questions are long: cap the paper at about 50 marks instead of 12 questions.
    const marks = activePathway() === "pure" ? 50 : 0;
    if (quickBuildRandom({ count: Math.min(12, available), marks, minutes: "auto" }, topics)) {
      state.title = "Practise what you missed";
      saveState();
      render();
      els.quickReady?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  /* ---------------------------------------------------------------- quick start
     Four one-click papers. Each fills the normal builder settings (so the
     student can still adjust them below) and builds the paper at once. */
  let quickTopicsKey = "";

  function ensureOption(select, value, label) {
    if (!select) return;
    const text = String(value);
    if (![...select.options].some((option) => option.value === text)) select.add(new Option(label, text));
    select.value = text;
  }

  function realExamShape() {
    if (activePathway() === "baccalaureate") return { count: 25, marks: 0, minutes: "auto", label: "25 questions, timed at exam pace" };
    // Balanced levels keep short opening questions in, as on a real paper.
    if (activePathway() === "pure") return { count: 20, marks: 75, minutes: 90, levelMix: "balanced", label: "75 marks · 1 hour 30 minutes, like the real paper" };
    return { count: 40, marks: 100, minutes: 120, levelMix: "balanced", label: "100 marks · 2 hours, like the real paper" };
  }

  /* A student mock keeps the student's taught topics in the quick
     builds too (real-paper mock and 30-minute quiz). */
  function studentQuickTopics() {
    return STUDENT_MOCK ? Object.keys(STUDENT_MOCK.topicDates) : [];
  }

  function quickTopics() {
    const unit = els.unit?.value || "";
    return topicsForUnit(unit)
      .map((topic) => ({ topic, label: topicDisplayLabel(topic, unit), count: topicPoolCount(topic, "all", unit, "") }))
      .filter((entry) => entry.count > 0);
  }

  function renderQuickStart() {
    if (!els.quickGrid) return;
    const key = `${course.id}|${activePathway()}|${els.unit?.value || ""}`;
    if (key !== quickTopicsKey) {
      quickTopicsKey = key;
      const real = realExamShape();
      const topics = quickTopics();
      // Start on a topic with enough questions for a real test.
      const firstFull = topics.find((entry) => entry.count >= 8) || topics[0];
      els.quickGrid.innerHTML = `
        <article class="exam-quick-card is-main">
          <span class="exam-quick-icon" aria-hidden="true">A4</span>
          <strong>${STUDENT_MOCK ? `Real exam mock for ${escapeHtml(STUDENT_MOCK.name)}` : "Real exam mock"}</strong>
          <p>${escapeHtml(real.label)}. Questions run from easier to harder.</p>
          <button type="button" class="exam-quick-go" data-quick="real">Build my mock</button>
        </article>
        <article class="exam-quick-card">
          <span class="exam-quick-icon" aria-hidden="true">30</span>
          <strong>30-minute quiz</strong>
          <p>About 25 marks from every topic. Good for a lesson or homework.</p>
          <button type="button" class="exam-quick-go" data-quick="quiz">Build quiz</button>
        </article>
        <article class="exam-quick-card">
          <span class="exam-quick-icon" aria-hidden="true">T</span>
          <strong>Topic test</strong>
          <label class="exam-quick-field"><span class="sr-only">Topic</span>
            <select data-quick-topic>${topics.map((entry) => `<option value="${escapeHtml(entry.topic)}"${entry === firstFull ? " selected" : ""}>${escapeHtml(entry.label)} (${entry.count})</option>`).join("")}</select>
          </label>
          <button type="button" class="exam-quick-go" data-quick="topic"${topics.length ? "" : " disabled"}>Build topic test</button>
        </article>
        <article class="exam-quick-card">
          <span class="exam-quick-icon" aria-hidden="true">&#10003;</span>
          <strong>Fix my mistakes</strong>
          <p>Your Mistake Box, weakest topics and questions you have not solved yet.</p>
          <button type="button" class="exam-quick-go" data-quick="mistakes">Build my test</button>
        </article>`;
    }
    renderQuickReady();
  }

  function renderQuickReady() {
    const box = els.quickReady;
    if (!box) return;
    if (!state.ids.length || state.status !== "idle") {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const items = state.ids.map(questionById).filter(Boolean);
    const minutes = Math.round(Number(state.durationSeconds || 0) / 60);
    const time = minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}` : `${minutes} min`;
    const code = displayTestCode();
    box.hidden = false;
    box.innerHTML = `
      <div class="exam-quick-ready-text">
        <span class="exam-quick-ready-tick" aria-hidden="true">&#10003;</span>
        <div><strong>Your paper is ready</strong>
        <span>${items.length} questions &middot; ${totalMarksForQuestions(items)} marks &middot; ${time}${code ? ` &middot; code ${escapeHtml(code)}` : ""}</span></div>
      </div>
      <div class="exam-quick-ready-actions">
        <button type="button" class="exam-quick-dl" data-quick-act="download">Download PDF</button>
        <button type="button" data-quick-act="download-solutions">Download with solutions</button>
        <button type="button" data-quick-act="start">Start timed exam</button>
        <a href="#examPaper">See the questions</a>
      </div>`;
  }

  function quickBuildRandom(shape, topics = []) {
    switchMode("random");
    if (els.randomPreset) els.randomPreset.value = "";
    if (els.bank) els.bank.value = "all";
    if (els.part) els.part.value = "";
    refreshTopicOptions();
    setTopicMix(els.topicMix, topics);
    updateTopicMixSummary(els.topicMix, els.topicMixSummary);
    ensureOption(els.count, shape.count, `${shape.count} questions`);
    if (els.targetMarks) els.targetMarks.value = String(shape.marks || 0);
    ensureOption(els.duration, shape.minutes, `${shape.minutes} minutes`);
    if (els.levelMix) els.levelMix.value = shape.levelMix || "natural";
    if (els.order) els.order.value = "exam";
    if (els.seed) els.seed.value = "";
    if (els.unsolvedOnly) els.unsolvedOnly.checked = false;
    if (els.avoidRepeats) els.avoidRepeats.checked = true;
    if (buildRandomPaper({ startNow: false })) return true;
    // Not enough fresh questions: allow ones from recent papers, then any level mix, rather than fail.
    if (els.avoidRepeats) els.avoidRepeats.checked = false;
    if (buildRandomPaper({ startNow: false })) return true;
    if (els.levelMix) els.levelMix.value = "natural";
    return buildRandomPaper({ startNow: false });
  }

  function quickBuild(kind) {
    notice = "";
    let built = false;
    if (kind === "real") built = quickBuildRandom(realExamShape(), studentQuickTopics());
    else if (kind === "quiz") built = quickBuildRandom({ count: 15, marks: 25, minutes: 30, levelMix: "balanced" }, studentQuickTopics());
    else if (kind === "topic") {
      const topic = els.quickGrid.querySelector("[data-quick-topic]")?.value || "";
      const available = topicPoolCount(topic, "all", els.unit?.value || "", "");
      if (topic && available) built = quickBuildRandom({ count: Math.min(15, available), marks: 0, minutes: "auto" }, [topic]);
    } else if (kind === "mistakes") {
      switchMode("smart");
      if (els.smartBank) els.smartBank.value = "all";
      if (els.smartProfile) els.smartProfile.value = "weakness";
      [els.smartMistakes, els.smartWeakTopics, els.smartUnsolved].forEach((box) => { if (box) box.checked = true; });
      setTopicMix(els.smartTopicMix, []);
      for (const count of [15, 10]) {
        ensureOption(els.smartCount, count, `${count} questions`);
        if (buildSmartRevision()) { built = true; break; }
      }
    }
    if (built) {
      renderQuickReady();
      els.quickReady?.scrollIntoView({ behavior: "smooth", block: "center" });
      els.quickReady?.querySelector("[data-quick-act='download']")?.focus({ preventScroll: true });
    } else {
      els.result.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function prefetchPaperImages() {
    if (!state.ids.length || !window.ElitePaperPrint?.prefetch) return;
    window.ElitePaperPrint.prefetch(state.ids.map(questionById).filter(Boolean).map((question) => question.image).filter(Boolean));
  }

  function render() {
    renderLiveBar();
    renderHistory();
    renderQuickStart();
    prefetchPaperImages();
    renderButtons();
    renderPlanSummary();
    renderResult();
    renderPaper();
    renderBuilderResults();
    renderDraft();
    renderSavedTests();
    updateTimer();
  }

  els.modeTabs.forEach((button, index) => {
    button.addEventListener("click", () => switchMode(button.dataset.examMode));
    button.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      let nextIndex = index;
      if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = els.modeTabs.length - 1;
      else if (event.key === "ArrowRight") nextIndex = (index + 1) % els.modeTabs.length;
      else nextIndex = (index - 1 + els.modeTabs.length) % els.modeTabs.length;
      const next = els.modeTabs[nextIndex];
      switchMode(next.dataset.examMode);
      next.focus();
    });
  });
  els.start.addEventListener("click", handlePrimaryAction);
  els.finish.addEventListener("click", finishExam);
  els.save.addEventListener("click", saveMarks);
  els.saveTest.addEventListener("click", saveCurrentTest);
  els.reset.addEventListener("click", resetExam);
  els.print.addEventListener("click", () => printCurrentPaper(els.print));
  els.printSolution?.addEventListener("click", () => printCurrentSolutions(els.printSolution));
  els.download?.addEventListener("click", () => downloadCurrentPaper(els.download));
  els.downloadSolution?.addEventListener("click", () => downloadCurrentSolutions(els.downloadSolution));
  els.weakness?.addEventListener("click", (event) => {
    if (event.target.closest("[data-retry-missed]:not([disabled])")) buildMissedPaper();
  });
  els.quickGrid?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quick]");
    if (button && !button.disabled) quickBuild(button.dataset.quick);
  });
  els.quickReady?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quick-act]");
    if (!button) return;
    const act = button.dataset.quickAct;
    if (act === "download") downloadCurrentPaper(button);
    else if (act === "download-solutions") downloadCurrentSolutions(button);
    else if (act === "start" && startCurrentPaper()) document.getElementById("examPaper")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  els.randomPreset?.addEventListener("change", () => {
    applyPreset(els.randomPreset.value);
    refreshTopicOptions();
  });
  els.bank?.addEventListener("change", refreshTopicOptions);
  els.part?.addEventListener("change", refreshTopicOptions);
  els.unit?.addEventListener("change", refreshTopicOptions);
  els.topicMix?.addEventListener("change", () => updateTopicMixSummary(els.topicMix, els.topicMixSummary));
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-topic-mix-action][data-topic-mix-target]");
    if (!button) return;
    const container = document.getElementById(button.dataset.topicMixTarget);
    setTopicMixByMode(container, button.dataset.topicMixAction);
  });
  [els.smartBank, els.smartPart, els.smartUnit, els.smartProfile, els.smartCount, els.smartDuration, els.smartMistakes, els.smartWeakTopics, els.smartUnsolved]
    .filter(Boolean)
    .forEach((input) => {
      const updateSmartAnalysis = () => {
        if (input === els.smartBank || input === els.smartPart || input === els.smartUnit) refreshSmartTopicOptions();
        lastRevisionBook = null;
        renderSmartAnalysis();
      };
      input.addEventListener("input", updateSmartAnalysis);
      input.addEventListener("change", updateSmartAnalysis);
    });
  // One "past-paper questions only" setting, shown in the random, topic-test and revision-book panels.
  const pastOnlyBoxes = [...document.querySelectorAll("[data-past-only]")];
  pastOnlyBoxes.forEach((box) => {
    box.checked = pastPapersOnly;
    box.addEventListener("change", () => {
      pastPapersOnly = box.checked;
      pastOnlyBoxes.forEach((other) => { other.checked = pastPapersOnly; });
      try { window.localStorage.setItem(PAST_ONLY_KEY, pastPapersOnly ? "1" : "0"); } catch (err) { /* private mode */ }
      refreshTopicOptions();
      refreshBuilderPaperOptions();
      renderBuilderResults();
      refreshSmartTopicOptions();
      lastRevisionBook = null;
      renderSmartAnalysis();
    });
  });
  els.smartTopicMix?.addEventListener("change", () => {
    lastRevisionBook = null;
    updateTopicMixSummary(els.smartTopicMix, els.smartTopicMixSummary);
    renderSmartAnalysis();
  });
  els.customUnit?.addEventListener("change", () => {
    refreshBuilderTopicOptions();
    refreshBuilderPaperOptions();
    renderBuilderResults();
  });
  els.customPart?.addEventListener("change", () => {
    refreshBuilderTopicOptions();
    refreshBuilderPaperOptions();
    renderBuilderResults();
  });
  [els.customSearch, els.customBank, els.customPart, els.customTopic, els.customPaper, els.customDifficulty, els.customStatus, els.customMinMarks, els.customMaxMarks]
    .filter(Boolean)
    .forEach((input) => input.addEventListener("input", () => {
      if (input === els.customBank || input === els.customPart || input === els.customTopic) refreshBuilderPaperOptions();
      renderBuilderResults();
    }));
  els.addVisible?.addEventListener("click", addVisibleToDraft);
  els.addPracticeSelected?.addEventListener("click", addPracticeSelectedToDraft);
  els.clearDraft?.addEventListener("click", () => {
    draftIds = [];
    saveDraft();
    renderBuilderResults();
    renderDraft();
  });
  els.useDraft?.addEventListener("click", useDraftAsPaper);
  els.printDraft?.addEventListener("click", printDraftAsPaper);
  els.printDraftSolution?.addEventListener("click", printDraftSolutionsAsPaper);
  els.generateSmart?.addEventListener("click", () => buildSmartRevision());
  els.customResults?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-builder-toggle]");
    if (button) toggleDraft(button.dataset.builderToggle);
  });
  els.draftList?.addEventListener("click", (event) => {
    const remove = event.target.closest("[data-draft-remove]");
    if (remove) {
      draftIds = draftIds.filter((id) => id !== remove.dataset.draftRemove);
      saveDraft();
      renderBuilderResults();
      renderDraft();
      return;
    }
    const move = event.target.closest("[data-draft-move]");
    if (move) moveDraft(move.dataset.id, move.dataset.draftMove);
  });
  els.savedTests?.addEventListener("click", (event) => {
    const load = event.target.closest("[data-load-test]");
    const print = event.target.closest("[data-print-test]");
    const remove = event.target.closest("[data-delete-test]");
    if (load) loadSavedTest(load.dataset.loadTest);
    if (print) loadSavedTest(print.dataset.printTest, true, print);
    if (remove) deleteSavedTest(remove.dataset.deleteTest);
  });
  els.paper.addEventListener("click", (event) => {
    const swap = event.target.closest("[data-swap-id]");
    if (swap) swapQuestion(swap.dataset.swapId);
    const done = event.target.closest("[data-done-id]");
    if (done) toggleSit(done.dataset.doneId, "done");
    const flag = event.target.closest("[data-flag-id]");
    if (flag) toggleSit(flag.dataset.flagId, "flag");
    const questionImage = event.target.closest(".exam-question > img");
    if (questionImage) openQuestionViewer(questionImage);
    const quick = event.target.closest("[data-mark-id]");
    if (quick) {
      const input = els.paper.querySelector(`[data-score-id="${CSS.escape(quick.dataset.markId)}"]`);
      if (input) {
        input.value = quick.dataset.markValue;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  });
  els.liveBar?.addEventListener("click", (event) => {
    const jump = event.target.closest("[data-jump]");
    if (jump) {
      const target = els.paper.querySelector(`.exam-question[data-id="${CSS.escape(jump.dataset.jump)}"]`);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
      target?.querySelector("[data-answer-id], [data-score-id]")?.focus({ preventScroll: true });
    }
    const finish = event.target.closest("[data-live-finish]");
    if (finish) liveFinish(finish);
    if (event.target.closest("[data-live-save]")) saveMarks();
  });
  els.downloadKey?.addEventListener("click", () => { closeMoreMenu(); downloadAnswerKey(els.downloadKey); });
  els.versionB?.addEventListener("click", makeVersionB);
  window.addEventListener("scroll", placeLiveBar, { passive: true });
  window.addEventListener("resize", placeLiveBar);
  els.share?.addEventListener("click", shareOnWhatsApp);
  els.moreToggle?.addEventListener("click", () => {
    const open = els.moreMenu.hidden;
    els.moreMenu.hidden = !open;
    els.moreToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) els.moreMenu.querySelector("button:not([disabled])")?.focus();
  });
  els.moreMenu?.addEventListener("click", (event) => { if (event.target.closest("button")) closeMoreMenu(); });
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-exam-more]")) closeMoreMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.moreMenu && !els.moreMenu.hidden) { closeMoreMenu(); els.moreToggle?.focus(); }
  });
  els.result.addEventListener("click", (event) => {
    const link = event.target.closest("[data-copy-link]");
    if (link) copyPaperLink(link);
  });
  [els.bank, els.part, els.unit, els.count, els.targetMarks, els.levelMix, els.order, els.seed, els.unsolvedOnly, els.avoidRepeats, els.duration, els.randomPreset]
    .filter(Boolean)
    .forEach((input) => {
      input.addEventListener("input", renderPlanSummary);
      input.addEventListener("change", () => {
        renderPlanSummary();
        renderButtons();
      });
    });
  els.topicMix?.addEventListener("change", renderPlanSummary);
  document.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== "p") return;
    if (!state.ids.length || !window.ElitePaperPrint?.open || window.ElitePaperPrint.isOpen()) return;
    event.preventDefault();
    openPrintStudio("student");
  });
  els.paper.addEventListener("input", (event) => {
    if (event.target.matches("[data-answer-id]")) {
      answerFor(event.target.dataset.answerId).text = event.target.value.slice(0, 200);
      saveState();
      renderLiveBar();
      return;
    }
    if (!event.target.matches("[data-score-id]")) return;
    readScoreInputs();
    saveState();
    renderResult();
    renderLiveBar();
  });
  els.duration.addEventListener("change", () => {
    if (state.status === "idle" && !state.ids.length) updateTimer();
  });

  applyCourseDom();
  populatePathwayFilters();
  applyLevelLabels();
  applyUrlDefaults();
  loadPaperFromUrl();
  refreshBuilderPaperOptions();
  renderSmartAnalysis(lastRevisionBook);
  render();
  startTicker();
  switchMode(activeMode);
})();
