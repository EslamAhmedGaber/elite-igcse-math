if (!document.getElementById("questionGrid")) {
  // Not the practice page - bail. lead.js handles the enrollment dialog globally.
  console.info("[app.js] questionGrid not found; skipping bank initialisation.");
  throw new Error("__app_js_no_bank__");
}

const allQuestions = window.QUESTION_DATA || [];
const meta = window.SITE_META || {};
let solutionData = window.SOLUTION_DATA || window.ELITE_ANSWER_INDEX || {};
let fullSolutionsPromise = null;
const FULL_SOLUTIONS_URL = "solutions-data.js?v=20261024a";
const selected = new Set(JSON.parse(localStorage.getItem("selectedExpertiseQuestions") || "[]"));
const solved = new Set(JSON.parse(localStorage.getItem("solvedExpertiseQuestions") || "[]"));
const REVIEW_KEY = "eliteMistakeBoxV1";
const ACTIVITY_KEY = "eliteStudyActivityV1";
const ANSWER_TRAINER_KEY = "eliteFinalAnswerTrainerV1";
const REVIEW_INTERVALS = [1, 3, 7, 14];
const GRID_DEFAULT_KEY = "eliteGridDefaultV1";
const PRACTICE_PAGE_SIZE_KEY = "elitePracticePageSizeV1";
const PRACTICE_PAGE_SIZES = [12, 24, 36, 48];
let reviewItems = readReviewItems();
let answerTrainer = readAnswerTrainer();
let activeBank = localStorage.getItem("activeQuestionBank") || "all";
if (localStorage.getItem(GRID_DEFAULT_KEY) !== "done") {
  localStorage.setItem("questionLayout", "grid");
  localStorage.setItem(GRID_DEFAULT_KEY, "done");
}
let currentLayout = localStorage.getItem("questionLayout") || "grid";
let questions = [];
let visible = [];
let reviewMode = "";
let focusQuestionId = localStorage.getItem("focusQuestionId") || "";
let currentPage = 1;
let pageSize = Number(localStorage.getItem(PRACTICE_PAGE_SIZE_KEY) || 24);
if (!PRACTICE_PAGE_SIZES.includes(pageSize)) pageSize = 24;
let timerDuration = 25 * 60;
let timerRemaining = timerDuration;
let timerInterval = null;

function hasFullSolutionBundle(bundle = solutionData) {
  return Object.values(bundle || {}).some((solution) => Boolean(
    solution?.source || (Array.isArray(solution?.steps) && solution.steps.length)
  ));
}

function setRuntimeBusy(control, busy) {
  if (!control) return;
  control.setAttribute("aria-busy", String(busy));
  control.disabled = busy;
}

async function ensureFullSolutions(control) {
  if (hasFullSolutionBundle()) return solutionData;
  if (fullSolutionsPromise) return fullSolutionsPromise;
  if (!window.EliteRuntime?.loadScript) throw new Error("Solution loader is unavailable");

  setRuntimeBusy(control, true);
  fullSolutionsPromise = window.EliteRuntime.loadScript(FULL_SOLUTIONS_URL, {
    id: "eliteFullSolutions",
    test: () => hasFullSolutionBundle(window.SOLUTION_DATA)
  }).then(() => {
    if (!hasFullSolutionBundle(window.SOLUTION_DATA)) {
      throw new Error("The worked-solution bundle is incomplete");
    }
    solutionData = window.SOLUTION_DATA;
    return solutionData;
  }).catch((error) => {
    fullSolutionsPromise = null;
    throw error;
  }).finally(() => setRuntimeBusy(control, false));
  return fullSolutionsPromise;
}

const els = {
  totalQuestions: document.getElementById("totalQuestions"),
  selectedCount: document.getElementById("selectedCount"),
  solvedCount: document.getElementById("solvedCount"),
  visibleCount: document.getElementById("visibleCount"),
  searchBox: document.getElementById("searchBox"),
  unitFilter: document.getElementById("unitFilter"),
  topicFilter: document.getElementById("topicFilter"),
  paperFilter: document.getElementById("paperFilter"),
  viewFilter: document.getElementById("viewFilter"),
  focusFilterBar: document.getElementById("focusFilterBar"),
  focusSearchBox: document.getElementById("focusSearchBox"),
  focusUnitFilter: document.getElementById("focusUnitFilter"),
  focusTopicFilter: document.getElementById("focusTopicFilter"),
  focusPaperFilter: document.getElementById("focusPaperFilter"),
  focusViewFilter: document.getElementById("focusViewFilter"),
  focusMoreFiltersBtn: document.getElementById("focusMoreFiltersBtn"),
  difficultyFilter: document.getElementById("difficultyFilter"),
  minMarks: document.getElementById("minMarks"),
  maxMarks: document.getElementById("maxMarks"),
  minQuestion: document.getElementById("minQuestion"),
  maxQuestion: document.getElementById("maxQuestion"),
  resetBtn: document.getElementById("resetBtn"),
  randomBtn: document.getElementById("randomBtn"),
  clearSelectedBtn: document.getElementById("clearSelectedBtn"),
  worksheetTopic: document.getElementById("worksheetTopic"),
  worksheetCount: document.getElementById("worksheetCount"),
  worksheetMode: document.getElementById("worksheetMode"),
  buildWorksheetBtn: document.getElementById("buildWorksheetBtn"),
  printWorksheetBtn: document.getElementById("printWorksheetBtn"),
  helperTitle: document.getElementById("helperTitle"),
  helperText: document.getElementById("helperText"),
  selectionSummary: document.getElementById("selectionSummary"),
  visibleSummary: document.getElementById("visibleSummary"),
  selectVisibleBtn: document.getElementById("selectVisibleBtn"),
  clearVisibleBtn: document.getElementById("clearVisibleBtn"),
  printVisibleBtn: document.getElementById("printVisibleBtn"),
  printSelectedInlineBtn: document.getElementById("printSelectedInlineBtn"),
  printSelectedBtn: document.getElementById("printSelectedBtn"),
  printSelectedBtnHero: document.getElementById("printSelectedBtnHero"),
  heroQuestionCount: document.getElementById("heroQuestionCount"),
  heroPreview: document.getElementById("heroPreview"),
  bankButtons: document.querySelectorAll("[data-bank]"),
  bankTitle: document.getElementById("bankTitle"),
  bankDescription: document.getElementById("bankDescription"),
  bankSubtitle: document.getElementById("bankSubtitle"),
  allBankCount: document.getElementById("allBankCount"),
  expertiseBankCount: document.getElementById("expertiseBankCount"),
  progressSolved: document.getElementById("progressSolved"),
  progressUnsolved: document.getElementById("progressUnsolved"),
  progressSelected: document.getElementById("progressSelected"),
  progressPercent: document.getElementById("progressPercent"),
  progressLabel: document.getElementById("progressLabel"),
  progressBar: document.getElementById("progressBar"),
  topicProgress: document.getElementById("topicProgress"),
  reviewDueCount: document.getElementById("reviewDueCount"),
  reviewBoxCount: document.getElementById("reviewBoxCount"),
  reviewMasteredCount: document.getElementById("reviewMasteredCount"),
  dueReviewBtn: document.getElementById("dueReviewBtn"),
  allReviewBtn: document.getElementById("allReviewBtn"),
  timerRing: document.getElementById("timerRing"),
  timerDisplay: document.getElementById("timerDisplay"),
  timerToggleBtn: document.getElementById("timerToggleBtn"),
  timerResetBtn: document.getElementById("timerResetBtn"),
  timerPresets: document.querySelectorAll("[data-minutes]"),
  gridLayoutBtn: document.getElementById("gridLayoutBtn"),
  listLayoutBtn: document.getElementById("listLayoutBtn"),
  focusLayoutBtn: document.getElementById("focusLayoutBtn"),
  sortMode: document.getElementById("sortMode"),
  commandSearchBox: document.getElementById("commandSearchBox"),
  commandTopicFilter: document.getElementById("commandTopicFilter"),
  commandDifficultyFilter: document.getElementById("commandDifficultyFilter"),
  commandViewFilter: document.getElementById("commandViewFilter"),
  commandMoreFiltersBtn: document.getElementById("commandMoreFiltersBtn"),
  commandVisibleCount: document.getElementById("commandVisibleCount"),
  commandFilterChips: document.getElementById("commandFilterChips"),
  commandResetBtn: document.getElementById("commandResetBtn"),
  topicStrip: document.getElementById("topicStrip"),
  questionGrid: document.getElementById("questionGrid"),
  questionPagination: document.getElementById("questionPagination"),
  questionPagePrev: document.getElementById("questionPagePrev"),
  questionPageNext: document.getElementById("questionPageNext"),
  questionPageNumbers: document.getElementById("questionPageNumbers"),
  questionPageStatus: document.getElementById("questionPageStatus"),
  questionPageSize: document.getElementById("questionPageSize"),
  selectionDock: document.getElementById("selectionDock"),
  selectionDockCount: document.getElementById("selectionDockCount"),
  selectionDockMarks: document.getElementById("selectionDockMarks"),
  selectionDockMinutes: document.getElementById("selectionDockMinutes"),
  selectionDockBuild: document.getElementById("selectionDockBuild"),
  selectionDockPrint: document.getElementById("selectionDockPrint"),
  selectionDockClear: document.getElementById("selectionDockClear"),
  viewerDialog: document.getElementById("viewerDialog"),
  viewerTitle: document.getElementById("viewerTitle"),
  viewerMeta: document.getElementById("viewerMeta"),
  viewerImage: document.getElementById("viewerImage"),
  closeViewerBtn: document.getElementById("closeViewerBtn"),
  solutionDialog: document.getElementById("solutionDialog"),
  solutionTitle: document.getElementById("solutionTitle"),
  solutionMeta: document.getElementById("solutionMeta"),
  solutionBody: document.getElementById("solutionBody"),
  closeSolutionBtn: document.getElementById("closeSolutionBtn"),
  printArea: document.getElementById("printArea"),
  practicePanel: document.querySelector(".practice-panel"),
  heroModeEyebrow: document.querySelector(".practice-hero .eyebrow"),
  heroTitle: document.getElementById("practiceTitle"),
  fixTopicDialog: document.getElementById("fixTopicDialog"),
  fixTopicTitle: document.getElementById("fixTopicTitle"),
  fixTopicMeta: document.getElementById("fixTopicMeta"),
  closeFixTopicBtn: document.getElementById("closeFixTopicBtn"),
  fixTopicSelect: document.getElementById("fixTopicSelect"),
  saveFixTopicBtn: document.getElementById("saveFixTopicBtn"),
  advancedFiltersToggle: document.getElementById("advancedFiltersToggle"),
  advancedFilters: document.getElementById("advancedFilters"),
  mobileToolsToggle: document.getElementById("mobileToolsToggle"),
  mobileToolsBackdrop: document.getElementById("mobileToolsBackdrop"),
  practiceSidebar: document.getElementById("practiceSidebar"),
  practiceToolsPalette: document.getElementById("practiceToolsPalette"),
  practiceToolsCloseBtn: document.getElementById("practiceToolsCloseBtn"),
  practiceToolsTabs: document.querySelectorAll("[data-tools-tab]"),
  practiceToolsPanels: document.querySelectorAll("[data-tools-panel]"),
};

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function fillSelect(select, values, label) {
  select.innerHTML = "";
  select.append(new Option(label, ""));
  values.forEach((value) => select.append(new Option((window.eliteTopicLabel || String)(value), value)));
}

function copySelectOptions(source, target) {
  if (!source || !target) return;
  const value = source.value;
  target.innerHTML = source.innerHTML;
  target.value = [...target.options].some((option) => option.value === value) ? value : "";
}

function syncFocusFilterOptions() {
  copySelectOptions(els.unitFilter, els.focusUnitFilter);
  copySelectOptions(els.topicFilter, els.focusTopicFilter);
  copySelectOptions(els.paperFilter, els.focusPaperFilter);
  copySelectOptions(els.viewFilter, els.focusViewFilter);
  syncFocusFiltersFromSidebar();
}

function syncFocusSelectValue(target, value) {
  if (!target) return;
  target.value = [...target.options].some((option) => option.value === value) ? value : "";
}

function syncFocusFiltersFromSidebar() {
  if (els.focusSearchBox) els.focusSearchBox.value = els.searchBox.value;
  syncFocusSelectValue(els.focusUnitFilter, els.unitFilter.value);
  syncFocusSelectValue(els.focusTopicFilter, els.topicFilter.value);
  syncFocusSelectValue(els.focusPaperFilter, els.paperFilter.value);
  syncFocusSelectValue(els.focusViewFilter, els.viewFilter.value);
}

function syncCommandFilterOptions() {
  copySelectOptions(els.topicFilter, els.commandTopicFilter);
  syncCommandFiltersFromSidebar();
}

function syncCommandFiltersFromSidebar() {
  if (els.commandSearchBox) els.commandSearchBox.value = els.searchBox.value;
  syncFocusSelectValue(els.commandTopicFilter, els.topicFilter.value);
  syncFocusSelectValue(els.commandDifficultyFilter, els.difficultyFilter.value);
  syncFocusSelectValue(els.commandViewFilter, els.viewFilter.value);
}

function resetQuestionPage() {
  currentPage = 1;
}

function redrawFromFilter() {
  resetQuestionPage();
  redraw();
}

function commandFilterTokens() {
  const tokens = [];
  const search = els.searchBox.value.trim();
  if (search) tokens.push({ key: "search", label: `Search: ${search}` });
  if (els.unitFilter.value) tokens.push({ key: "unit", label: els.unitFilter.value });
  if (els.topicFilter.value) tokens.push({ key: "topic", label: els.topicFilter.value });
  if (els.paperFilter.value) tokens.push({ key: "paper", label: els.paperFilter.value });
  if (els.difficultyFilter.value) {
    const label = els.difficultyFilter.selectedOptions[0]?.textContent || els.difficultyFilter.value;
    tokens.push({ key: "difficulty", label });
  }
  if (els.viewFilter.value) {
    const label = els.viewFilter.selectedOptions[0]?.textContent || els.viewFilter.value;
    tokens.push({ key: "view", label });
  }
  if (els.minMarks.value || els.maxMarks.value) {
    tokens.push({ key: "marks", label: `Marks ${els.minMarks.value || 0}-${els.maxMarks.value || "any"}` });
  }
  if (els.minQuestion.value || els.maxQuestion.value) {
    tokens.push({ key: "question", label: `Question ${els.minQuestion.value || 1}-${els.maxQuestion.value || "any"}` });
  }
  if (reviewMode) tokens.push({ key: "review", label: reviewMode === "due" ? "Due today" : "Mistake Box" });
  return tokens;
}

function renderCommandFilterChips() {
  if (!els.commandFilterChips) return;
  const tokens = commandFilterTokens();
  els.commandFilterChips.innerHTML = tokens.length
    ? tokens.map((token) => `<button type="button" data-clear-filter="${token.key}" aria-label="Remove ${escapeHtml(token.label)} filter">${escapeHtml(token.label)}<span aria-hidden="true">x</span></button>`).join("")
    : `<span class="command-filter-empty">No filters applied</span>`;
}

function clearCommandFilter(key) {
  if (key === "search") els.searchBox.value = "";
  if (key === "unit") els.unitFilter.value = "";
  if (key === "topic") {
    els.topicFilter.value = "";
    setTopicChip("");
  }
  if (key === "paper") els.paperFilter.value = "";
  if (key === "difficulty") els.difficultyFilter.value = "";
  if (key === "view") els.viewFilter.value = "";
  if (key === "marks") {
    els.minMarks.value = "";
    els.maxMarks.value = "";
  }
  if (key === "question") {
    els.minQuestion.value = "";
    els.maxQuestion.value = "";
  }
  if (key === "review") reviewMode = "";
  redrawFromFilter();
}

function applyFocusQuickFilter(source, target) {
  if (!source || !target) return;
  reviewMode = "";
  target.value = source.value;
  if (target === els.unitFilter && window.ELITE_PATHWAY?.isModular && target.value) {
    localStorage.setItem("modularUnit", target.value);
    configureBank();
    showPathwayResumeBanner();
  }
  if (target === els.topicFilter) {
    setTopicChip(target.value);
    if (!els.worksheetTopic.value) els.worksheetTopic.value = target.value;
  }
  redrawFromFilter();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function readReviewItems() {
  try {
    return JSON.parse(localStorage.getItem(REVIEW_KEY) || "{}");
  } catch (err) {
    return {};
  }
}

function saveReviewItems() {
  localStorage.setItem(REVIEW_KEY, JSON.stringify(reviewItems));
}

function readAnswerTrainer() {
  try {
    return JSON.parse(localStorage.getItem(ANSWER_TRAINER_KEY) || "{}");
  } catch (err) {
    return {};
  }
}

function saveAnswerTrainer() {
  localStorage.setItem(ANSWER_TRAINER_KEY, JSON.stringify(answerTrainer));
}

function recordStudyActivity(amount = 1) {
  const today = new Date().toISOString().slice(0, 10);
  let activity = {};
  try {
    const raw = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "{}");
    activity = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch (err) {
    activity = {};
  }
  activity[today] = Number(activity[today] || 0) + amount;
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activity));
}

function reviewState(id) {
  return reviewItems[id] || null;
}

function reviewLabel(id) {
  const item = reviewState(id);
  if (!item) return "";
  if (item.masteredAt) return "Mastered";
  return Number(item.dueAt || 0) <= Date.now() ? "Due Today" : "Review Later";
}

function isReviewDue(id) {
  const item = reviewState(id);
  return Boolean(item && !item.masteredAt && Number(item.dueAt || 0) <= Date.now());
}

function addToReview(id, reason = "manual") {
  const now = Date.now();
  reviewItems[id] = {
    id,
    reason,
    level: 0,
    attempts: (reviewItems[id]?.attempts || 0) + 1,
    addedAt: reviewItems[id]?.addedAt || now,
    updatedAt: now,
    dueAt: now
  };
  saveReviewItems();
}

function advanceReview(id) {
  const item = reviewState(id);
  if (!item) return;
  const level = Math.min(3, Number(item.level || 0) + 1);
  const now = Date.now();
  reviewItems[id] = {
    ...item,
    level,
    updatedAt: now,
    masteredAt: level >= 3 ? now : null,
    dueAt: level >= 3 ? now + 365 * 86400000 : now + REVIEW_INTERVALS[level] * 86400000
  };
  saveReviewItems();
}

function removeReview(id) {
  delete reviewItems[id];
  saveReviewItems();
}

function init() {
  if (!meta.banks?.[activeBank]) activeBank = "all";
  configureBank();
  applyInitialParams();
  setPracticeTab(reviewMode ? "review" : "all");
  if (els.questionPageSize) els.questionPageSize.value = String(pageSize);
  setLayout(currentLayout);
  updateTimerDisplay();
  redraw();
  showPathwayResumeBanner();
}

function showPathwayResumeBanner() {
  const banner = document.getElementById("pathwayResumeBanner");
  const textEl = document.getElementById("pathwayResumeText");
  if (!banner || !textEl) return;
  const mode = (localStorage.getItem("pathway") || window.ELITE_PATHWAY?.mode || "").toLowerCase();
  if (mode !== "linear" && mode !== "modular") return;
  const pathwayLabel = mode === "modular" ? "Modular Pathway" : "Linear Pathway";
  const unit = mode === "modular" ? (localStorage.getItem("modularUnit") || "Unit 1") : "";
  textEl.textContent = mode === "modular"
    ? `Welcome back - practising the ${pathwayLabel}, ${unit}.`
    : `Welcome back - practising the ${pathwayLabel}.`;
  banner.hidden = false;
}

function getBankInfo(bank) {
  return meta.banks?.[bank] || {};
}

function configureBank() {
  const unitLabel = window.ELITE_PATHWAY?.label("unitLowerPlural") || "units";
  questions = allQuestions.filter((question) => question.bank === activeBank);

  // Fill and sync the unit filter BEFORE any count computation,
  // so getScopedQuestions() reads the correct unit on first render.
  fillSelect(els.unitFilter, uniqueSorted(questions.map((q) => q.unit)), `All ${unitLabel}`);
  syncModeUI();
  syncModularUnitSelection();

  const scopedQuestions = window.ELITE_PATHWAY?.isModular ? getScopedQuestions() : questions;
  els.totalQuestions.textContent = scopedQuestions.length;
  const scopedAll = window.ELITE_PATHWAY?.mode === "modular" ? getScopedQuestions(allQuestions).filter((q) => q.bank === "all") : allQuestions.filter((q) => q.bank === "all");
  const scopedExpertise = window.ELITE_PATHWAY?.mode === "modular" ? getScopedQuestions(allQuestions).filter((q) => q.bank === "expertise") : allQuestions.filter((q) => q.bank === "expertise");

  const allCount = scopedAll.length;
  const expertiseCount = scopedExpertise.length;
  els.allBankCount.textContent = `${allCount} questions`;
  els.expertiseBankCount.textContent = `${expertiseCount} Q20+ questions`;
  els.heroQuestionCount.textContent = `${allCount} full questions + ${expertiseCount} Q20+ questions`;
  const info = getBankInfo(activeBank);
  els.bankTitle.textContent = info.title || "Question Bank";
  els.bankDescription.textContent = info.description || "";
  els.bankSubtitle.textContent = info.subtitle || "Search, filter, zoom, select, solve, and print questions from the active bank.";
  els.bankButtons.forEach((button) => button.classList.toggle("active", button.dataset.bank === activeBank));
  const topicSource = window.ELITE_PATHWAY?.isModular ? scopedQuestions : questions;
  // Modular: the bank's lesson list covers both units; keep only the chosen unit's lessons (in order).
  const present = new Set(topicSource.map((q) => q.topic));
  const topicList = info.topics
    ? (window.ELITE_PATHWAY?.isModular ? info.topics.filter((t) => present.has(t)) : info.topics)
    : uniqueSorted(topicSource.map((q) => q.topic));
  fillSelect(els.topicFilter, topicList, "All topics");
  fillSelect(els.paperFilter, uniqueSorted(questions.map((q) => q.paper)), "All papers");
  fillSelect(els.worksheetTopic, topicList, "Use current filters");
  renderHeroPreview(window.ELITE_PATHWAY?.mode === "modular" ? getScopedQuestions(questions) : questions);
  renderTopicStrip(window.ELITE_PATHWAY?.mode === "modular" ? getScopedQuestions(questions) : questions);
  syncFocusFilterOptions();
  syncCommandFilterOptions();
}

function syncModularUnitSelection() {
  if (!window.ELITE_PATHWAY?.isModular) return;
  const storedUnit = localStorage.getItem("modularUnit");
  const availableUnits = [...els.unitFilter.options].map((option) => option.value).filter(Boolean);
  const preferredUnit = [els.unitFilter.value, storedUnit, "Unit 1"].find((unit) => unit && availableUnits.includes(unit))
    || availableUnits[0]
    || "Unit 1";
  els.unitFilter.value = preferredUnit;
  localStorage.setItem("modularUnit", preferredUnit);
}

function syncModeUI() {
  const isMod = window.ELITE_PATHWAY?.mode === "modular";
  if (els.heroModeEyebrow) els.heroModeEyebrow.textContent = isMod ? "IGCSE Mathematics | Modular Pathway" : "IGCSE Mathematics | Linear Pathway";
  if (els.heroTitle) els.heroTitle.textContent = isMod ? "Choose Unit 1 or Unit 2, then practice only those topics." : "All your IGCSE 4MA1 practice in one place.";
  if (els.bankTitle) els.bankTitle.textContent = isMod ? "Modular Classified Questions" : "All Classified Questions";
  if (els.bankDescription) els.bankDescription.textContent = isMod ? "Choose a unit to see only its matching topics and questions." : "All cropped classified questions from the full output folder.";
  if (els.bankSubtitle) els.bankSubtitle.textContent = isMod ? "Search, filter, zoom, select, solve, and print questions from the selected modular unit." : "Search, filter, zoom, select, solve, and print questions from the active bank.";
}

function getScopedQuestions(source = questions) {
  if (!window.ELITE_PATHWAY?.isModular) return source;
  const unit = els.unitFilter.value || localStorage.getItem("modularUnit") || "Unit 1";
  return source.filter((question) => question.unit === unit || question.modular_unit === unit || question.modular_force_unit === unit);
}

// Legacy / notes-taxonomy names that appear in older ?topic= deep links
// (notes PDFs, saved bookmarks, pre-unification data files). Each maps to the
// canonical practice topic the site's own topic normaliser assigns those
// questions to, so an old link still lands on the filtered bank instead of
// silently showing everything. Canonical names and anything unrecognised
// pass through unchanged.
const TOPIC_PARAM_ALIASES = {
  "Powers, Roots & Standard Form": "Powers & Roots",
  "Ratio Problem Solving": "Ratio Toolkit",
  "Exchange Rates & Best Buys": "Ratio Toolkit",
  "Rearranging Formulas": "Rearranging Formulae",
  "Solving Linear Equations": "Linear Equations",
  "Straight-Line Graphs & Coordinate Geometry": "Linear Graphs",
  "Solving Quadratic Equations": "Quadratic Equations",
  "Solving Inequalities": "Inequalities (Solving & Graphing)",
  "Graphing Inequalities": "Inequalities (Solving & Graphing)",
  "Coordinate Geometry": "Linear Graphs",
  "Linear Graphs (y = mx + c)": "Linear Graphs",
  "Estimating Gradients": "Graphs of Functions",
  "Differentiation": "Differentiation & Turning Points",
  "Bearings, Scale Drawing & Constructions": "Bearings",
  "Area & Perimeter": "Perimeter & Area",
  "Congruence, Similarity & Geometrical Proof": "Similar Shapes",
  "Sine, Cosine Rule & Area of Triangles": "Sine & Cosine Rules",
};

function applyInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const requestedBank = params.get("bank");
  if (requestedBank && meta.banks?.[requestedBank] && requestedBank !== activeBank) {
    activeBank = requestedBank;
    localStorage.setItem("activeQuestionBank", activeBank);
    configureBank();
  }
  const requestedTopic = params.get("topic");
  const topic = requestedTopic ? (TOPIC_PARAM_ALIASES[requestedTopic] || requestedTopic) : requestedTopic;
  const unit = params.get("unit");
  const mode = params.get("mode");
  let unitChangedAfterConfigure = false;
  if (unit && [...els.unitFilter.options].some((option) => option.value === unit)) {
    unitChangedAfterConfigure = els.unitFilter.value !== unit;
    els.unitFilter.value = unit;
    if (window.ELITE_PATHWAY?.isModular) localStorage.setItem("modularUnit", unit);
  }
  if (window.ELITE_PATHWAY?.isModular) {
    const unitBeforeSync = els.unitFilter.value;
    const storedUnit = localStorage.getItem("modularUnit");
    if (!unit && storedUnit && [...els.unitFilter.options].some((option) => option.value === storedUnit)) {
      els.unitFilter.value = storedUnit;
    }
    syncModularUnitSelection();
    unitChangedAfterConfigure = unitChangedAfterConfigure || unitBeforeSync !== els.unitFilter.value;
    if (unitChangedAfterConfigure) configureBank();
  }
  if (topic && [...els.topicFilter.options].some((option) => option.value === topic)) {
    els.topicFilter.value = topic;
    els.worksheetTopic.value = topic;
    setTopicChip(topic);
  }
  if (mode === "q20") els.difficultyFilter.value = "q20";
  if (mode === "long" || mode === "hard") els.difficultyFilter.value = "hard";
  if (mode === "review") reviewMode = "due";
}

function resetFilters() {
  reviewMode = "";
  els.searchBox.value = "";
  if (window.ELITE_PATHWAY?.isModular) {
    syncModularUnitSelection();
  } else {
    els.unitFilter.value = "";
  }
  els.topicFilter.value = "";
  els.paperFilter.value = "";
  els.viewFilter.value = "";
  els.difficultyFilter.value = "";
  els.minMarks.value = "";
  els.maxMarks.value = "";
  els.minQuestion.value = "";
  els.maxQuestion.value = "";
  els.worksheetTopic.value = "";
  els.worksheetMode.value = "current";
  setTopicChip("");
}

function renderHeroPreview(scope = getScopedQuestions()) {
  const examples = scope.slice(0, 3);
  els.heroPreview.innerHTML = examples.map((question) => `<article class="preview-item">
    <img loading="lazy" src="${question.image}" alt="${escapeHtml(question.paper)} Q${question.question}">
    <div>
      <strong>${escapeHtml(question.paper)} Q${question.question} | ${question.marks}m</strong>
      <span>${escapeHtml((window.eliteTopicLabel || String)(question.topic))}</span>
    </div>
  </article>`).join("");
}

function renderTopicStrip(scope = questions) {
  const counts = new Map();
  const info = getBankInfo(activeBank);
  getScopedQuestions().forEach((question) => counts.set(question.topic, (counts.get(question.topic) || 0) + 1));
  els.topicStrip.innerHTML = [
    `<button class="topic-chip active" type="button" data-topic="">All</button>`,
    ...(info.topics || uniqueSorted([...counts.keys()])).filter((topic) => counts.has(topic)).map((topic) =>
      `<button class="topic-chip" type="button" data-topic="${escapeHtml(topic)}">${escapeHtml((window.eliteTopicLabel || String)(topic))} (${counts.get(topic)})</button>`
    ),
  ].join("");
}

function setTopicChip(topic) {
  document.querySelectorAll(".topic-chip").forEach((chip) => chip.classList.toggle("active", chip.dataset.topic === topic));
}

function applyFilters() {
  const pool = getScopedQuestions();
  const search = els.searchBox.value.trim().toLowerCase();
  const searchTerms = search.split(/\s+/).filter(Boolean);
  const unit = els.unitFilter.value;
  const topic = els.topicFilter.value;
  const paper = els.paperFilter.value;
  const viewMode = els.viewFilter.value;
  const difficulty = els.difficultyFilter.value;
  const minMarks = Number(els.minMarks.value || 0);
  const maxMarks = Number(els.maxMarks.value || 0);
  const minQuestion = Number(els.minQuestion.value || 0);
  const maxQuestion = Number(els.maxQuestion.value || 0);
  visible = pool.filter((question) => {
    const review = reviewState(question.id);
    if (reviewMode === "due" && !isReviewDue(question.id)) return false;
    if (reviewMode === "box" && !review) return false;
    if (reviewMode === "mastered" && !review?.masteredAt) return false;
    if (unit && question.unit !== unit) return false;
    if (topic && question.topic !== topic) return false;
    if (paper && question.paper !== paper) return false;
    if (viewMode === "selected" && !selected.has(question.id)) return false;
    if (viewMode === "solved" && !solved.has(question.id)) return false;
    if (viewMode === "unsolved" && solved.has(question.id)) return false;
    if (minMarks && question.marks < minMarks) return false;
    if (maxMarks && question.marks > maxMarks) return false;
    if (minQuestion && question.question < minQuestion) return false;
    if (maxQuestion && question.question > maxQuestion) return false;
    if (difficulty === "easy" && question.marks >= 3) return false;
    if (difficulty === "medium" && (question.marks < 3 || question.marks > 4)) return false;
    if (difficulty === "hard" && question.marks <= 4) return false;
    if (difficulty === "q20" && question.question < 20) return false;
    if (searchTerms.length) {
      const text = `${question.paper} Q${question.question} question ${question.question} ${question.topic} ${question.unit} ${question.question_text}`.toLowerCase();
      const questionRef = `q${question.question}`.toLowerCase();
      const paperTokens = String(question.paper || "").toLowerCase().split(/\s+/);
      if (!searchTerms.every((term) => {
        if (/^q\d+$/.test(term)) return term === questionRef;
        if (/^p[12]hr?$/.test(term)) return paperTokens.includes(term);
        return text.includes(term);
      })) return false;
    }
    return true;
  });
  const mode = els.sortMode.value;
  visible.sort((a, b) => {
    if (mode === "paper") return a.paper.localeCompare(b.paper) || a.question - b.question;
    if (mode === "marks_desc") return b.marks - a.marks || a.topic_order - b.topic_order;
    if (mode === "marks_asc") return a.marks - b.marks || a.topic_order - b.topic_order;
    if (mode === "question_desc") return b.question - a.question || b.marks - a.marks;
    return a.topic_order - b.topic_order || a.paper.localeCompare(b.paper) || a.question - b.question;
  });
}

function redraw(persist = true) {
  applyFilters();
  els.visibleCount.textContent = visible.length;
  if (els.commandVisibleCount) els.commandVisibleCount.textContent = visible.length.toLocaleString();
  const activeIds = new Set(getScopedQuestions().map((question) => question.id));
  const selectedActive = [...selected].filter((id) => activeIds.has(id)).length;
  const solvedActive = [...solved].filter((id) => activeIds.has(id)).length;
  els.selectedCount.textContent = selectedActive;
  if (els.selectionSummary) els.selectionSummary.textContent = `${selectedActive} selected`;
  if (els.visibleSummary) els.visibleSummary.textContent = `${visible.length} visible`;
  els.solvedCount.textContent = solvedActive;
  if (persist) {
    localStorage.setItem("selectedExpertiseQuestions", JSON.stringify([...selected]));
    localStorage.setItem("solvedExpertiseQuestions", JSON.stringify([...solved]));
    saveReviewItems();
  }
  if (window.EliteCloud?.queueSync) window.EliteCloud.queueSync();
  updateProgressSnapshot(selectedActive, solvedActive);
  updateReviewSnapshot(activeIds);
  updateHelper(selectedActive, solvedActive);
  syncFocusFiltersFromSidebar();
  syncCommandFiltersFromSidebar();
  renderCommandFilterChips();
  updateSelectionDock(activeIds);
  renderCards();
}

function updateSelectionDock(activeIds) {
  if (!els.selectionDock) return;
  const picked = getScopedQuestions().filter((question) => activeIds.has(question.id) && selected.has(question.id));
  const count = picked.length;
  const marks = picked.reduce((total, question) => total + Number(question.marks || 0), 0);
  const minutes = Math.max(0, Math.ceil(marks * 1.2));
  els.selectionDock.hidden = count === 0;
  document.body.classList.toggle("has-selection-dock", count > 0);
  if (els.selectionDockCount) els.selectionDockCount.textContent = `${count} question${count === 1 ? "" : "s"} selected`;
  if (els.selectionDockMarks) els.selectionDockMarks.textContent = `${marks} marks`;
  if (els.selectionDockMinutes) els.selectionDockMinutes.textContent = `${minutes} min`;
  if (els.selectionDockBuild) {
    const params = new URLSearchParams({
      pathway: window.ELITE_PATHWAY?.mode || "linear",
      mode: "custom",
    });
    if (window.ELITE_PATHWAY?.isModular && els.unitFilter.value) params.set("unit", els.unitFilter.value);
    els.selectionDockBuild.href = `exam.html?${params.toString()}`;
  }
}

function updateReviewSnapshot(activeIds) {
  const activeReview = Object.values(reviewItems).filter((item) => activeIds.has(item.id));
  const due = activeReview.filter((item) => !item.masteredAt && Number(item.dueAt || 0) <= Date.now()).length;
  const mastered = activeReview.filter((item) => item.masteredAt).length;
  if (els.reviewDueCount) els.reviewDueCount.textContent = due;
  if (els.reviewBoxCount) els.reviewBoxCount.textContent = activeReview.length;
  if (els.reviewMasteredCount) els.reviewMasteredCount.textContent = mastered;
}

function updateHelper(selectedActive, solvedActive) {
  const topic = els.topicFilter.value;
  const difficulty = els.difficultyFilter.value;
  const dueCount = Object.values(reviewItems).filter((item) => !item.masteredAt && Number(item.dueAt || 0) <= Date.now()).length;
  if (reviewMode === "due" || reviewMode === "box") {
    els.helperTitle.textContent = dueCount ? "Mistakes due today." : "Mistake Box is calm.";
    els.helperText.textContent = dueCount
      ? "Redo these questions without opening the solution first. If you solve one correctly, press Review Done so it comes back later."
      : "Add difficult questions to the Mistake Box while practising. They will reappear until you master them.";
    return;
  }
  if (selectedActive) {
    els.helperTitle.textContent = "Worksheet ready.";
    els.helperText.textContent = `${selectedActive} selected question${selectedActive === 1 ? "" : "s"} can be printed now. Try them before opening the answer review card or marking them solved.`;
    return;
  }
  if (topic) {
    els.helperTitle.textContent = `Focus: ${topic}`;
    els.helperText.textContent = `Solve a small set from this topic, mark them solved, then open the roadmap to see your progress grow.`;
    return;
  }
  if (difficulty === "q20" || activeBank === "expertise") {
    els.helperTitle.textContent = "Expertise mode.";
    els.helperText.textContent = "Use this when you want long end-of-paper questions. Build a 6-10 question worksheet and time yourself.";
    return;
  }
  els.helperTitle.textContent = solvedActive ? "Keep the streak moving." : "Start simple.";
  els.helperText.textContent = solvedActive
    ? "Use Continue Unsolved or Weak Topics to avoid repeating only the questions you already know."
    : "Pick a topic, solve 5 questions, then check the answers only after you try.";
}

function questionPageCount() {
  return Math.max(1, Math.ceil(visible.length / pageSize));
}

function questionPageItems() {
  const totalPages = questionPageCount();
  currentPage = Math.min(totalPages, Math.max(1, currentPage));
  const start = (currentPage - 1) * pageSize;
  return visible.slice(start, start + pageSize);
}

function paginationSequence(totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const candidates = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const pages = [...candidates].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const sequence = [];
  pages.forEach((page, index) => {
    if (index && page - pages[index - 1] > 1) sequence.push("ellipsis");
    sequence.push(page);
  });
  return sequence;
}

function renderQuestionPagination() {
  if (!els.questionPagination) return;
  if (!visible.length || currentLayout === "focus") {
    els.questionPagination.hidden = true;
    return;
  }
  const totalPages = questionPageCount();
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(visible.length, currentPage * pageSize);
  els.questionPagination.hidden = false;
  els.questionPagePrev.disabled = currentPage <= 1;
  els.questionPageNext.disabled = currentPage >= totalPages;
  els.questionPageStatus.textContent = `${start}-${end} of ${visible.length.toLocaleString()}`;
  els.questionPageNumbers.innerHTML = paginationSequence(totalPages).map((item) => {
    if (item === "ellipsis") return `<span aria-hidden="true">...</span>`;
    const current = item === currentPage;
    return `<button type="button" data-question-page="${item}" ${current ? 'aria-current="page"' : ""}>${item}</button>`;
  }).join("");
  els.questionPageSize.value = String(pageSize);
}

function setQuestionPage(page, { scroll = true } = {}) {
  currentPage = Math.min(questionPageCount(), Math.max(1, Number(page || 1)));
  renderCards();
  if (scroll) {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    els.questionGrid.scrollIntoView({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
  }
}

function renderCards() {
  if (!visible.length) {
    els.questionGrid.innerHTML = `<p>No questions match.</p>`;
    renderQuestionPagination();
    return;
  }
  if (currentLayout === "focus") {
    renderQuestionPagination();
    renderFocusQuestion();
    return;
  }
  const pageQuestions = questionPageItems();
  els.questionGrid.innerHTML = pageQuestions.map((question) => {
    const isSelected = selected.has(question.id);
    const isSolved = solved.has(question.id);
    const hasSolution = hasSolutionContent(solutionData[question.id]);
    const review = reviewState(question.id);
    const reviewText = reviewLabel(question.id);
    const difficulty = question.marks > 4 ? "Hard" : question.marks >= 3 ? "Medium" : "Easy";
    const difficultyClass = difficulty.toLowerCase();
    return `<article class="question-card ${isSelected ? "selected" : ""} ${isSolved ? "solved" : ""}" data-id="${question.id}">
      <div>
        <div class="card-title"><span class="question-ref">${escapeHtml(question.paper)} Q${question.question}</span><span class="marks-badge">${question.marks} marks</span></div>
        ${window.EliteQuickProgress.controls({id: question.id, solved: isSolved, review: Boolean(review && !review.masteredAt)})}
        <div class="topic-name">${escapeHtml((window.eliteTopicLabel || String)(question.topic))}</div>
        <div class="meta-line">${escapeHtml(question.unit)}</div>
        <div class="question-tags">
          <span class="tag-question">Q${question.question}</span>
          <span class="tag-difficulty ${difficultyClass}">${difficulty}</span>
          ${question.question >= 20 ? `<span class="tag-q20">Q20+</span>` : ""}
          ${hasSolution ? `<span class="tag-solution">Solution</span>` : ""}
          ${reviewText ? `<span class="tag-review">${escapeHtml(reviewText)}</span>` : ""}
        </div>
        <div class="status-line">
          ${isSelected ? `<span class="pill">Selected</span>` : ""}
          ${isSolved ? `<span class="pill done">Solved</span>` : ""}
          ${reviewText ? `<span class="pill review">${escapeHtml(reviewText)}</span>` : ""}
        </div>
      </div>
      <button class="thumb" type="button" data-action="zoom" aria-label="Open full-size image for ${escapeHtml(question.paper)} question ${question.question}"><img loading="lazy" src="${question.image}" alt="${escapeHtml(question.paper)} Q${question.question}"></button>
      ${renderAnswerTrainer(question, { compact: true })}
      <div class="card-actions">
        <button type="button" data-action="select">${isSelected ? "Remove" : "Select"}</button>
        ${review ? `<button type="button" data-action="reviewDone">Reviewed again</button>` : ""}
        ${hasSolution ? `<button type="button" data-action="solution" aria-haspopup="dialog" aria-controls="solutionDialog">Show Solution</button>` : ""}
        ${window.CLOUD_SYNC?.state?.user?.email?.toLowerCase().includes('eslam') ? `<button type="button" data-action="fixTopic">Fix Topic</button>` : ""}
      </div>
    </article>`;
  }).join("");
  renderQuestionPagination();
  typesetAnswerTrainers();
}

function renderQuestionActions(question, { compact = false } = {}) {
  const isSelected = selected.has(question.id);
  const isSolved = solved.has(question.id);
  const hasSolution = hasSolutionContent(solutionData[question.id]);
  const review = reviewState(question.id);
  return `${window.EliteQuickProgress.controls({id: question.id, solved: isSolved, review: Boolean(review && !review.masteredAt)})}<div class="card-actions ${compact ? "compact" : ""}">
    <button type="button" data-action="select">${isSelected ? "Remove" : "Select"}</button>
    ${review ? `<button type="button" data-action="reviewDone">Reviewed again</button>` : ""}
    ${hasSolution ? `<button type="button" data-action="solution" aria-haspopup="dialog" aria-controls="solutionDialog">Show Solution</button>` : ""}
    ${window.CLOUD_SYNC?.state?.user?.email?.toLowerCase().includes("eslam") ? `<button type="button" data-action="fixTopic">Fix Topic</button>` : ""}
  </div>`;
}

function focusIndex() {
  const index = visible.findIndex((question) => question.id === focusQuestionId);
  return index >= 0 ? index : 0;
}

function setFocusQuestion(id) {
  if (!id || !visible.some((question) => question.id === id)) return;
  focusQuestionId = id;
  localStorage.setItem("focusQuestionId", id);
  renderCards();
}

function moveFocusQuestion(direction) {
  if (!visible.length) return;
  const nextIndex = Math.min(visible.length - 1, Math.max(0, focusIndex() + direction));
  setFocusQuestion(visible[nextIndex].id);
}

function renderFocusQuestion() {
  const index = focusIndex();
  const question = visible[index];
  focusQuestionId = question.id;
  localStorage.setItem("focusQuestionId", question.id);
  const isSelected = selected.has(question.id);
  const isSolved = solved.has(question.id);
  const reviewText = reviewLabel(question.id);
  const nav = visible.map((item, itemIndex) => {
    const active = item.id === question.id ? "is-active" : "";
    const solvedClass = solved.has(item.id) ? "is-solved" : "";
    const selectedClass = selected.has(item.id) ? "is-selected" : "";
    return `<button class="${active} ${solvedClass} ${selectedClass}" type="button" data-action="focusNav" data-id="${item.id}" title="${escapeHtml(item.paper)} Q${item.question} | ${escapeHtml(item.topic)}">${itemIndex + 1}</button>`;
  }).join("");

  els.questionGrid.innerHTML = `<section class="focus-viewer" aria-label="Focused question viewer">
    <div class="focus-topline">
      <div>
        <span class="mini-eyebrow">Focus Mode</span>
        <strong>${index + 1} of ${visible.length}</strong>
      </div>
      <div class="focus-stepper" aria-label="Focused question navigation">
        <button type="button" data-action="focusPrev" ${index === 0 ? "disabled" : ""}>Previous</button>
        <button type="button" data-action="focusNext" ${index === visible.length - 1 ? "disabled" : ""}>Next</button>
      </div>
    </div>
    <div class="focus-number-strip" aria-label="Question numbers">${nav}</div>
    <article class="question-card focus-question-card ${isSelected ? "selected" : ""} ${isSolved ? "solved" : ""}" data-id="${question.id}">
      <header class="focus-question-head">
        <div>
          <span>${escapeHtml(question.paper)}</span>
          <h3>Question ${question.question}</h3>
          <p>${escapeHtml((window.eliteTopicLabel || String)(question.topic))} | ${escapeHtml(question.unit)}</p>
        </div>
        <div class="focus-marks">
          <strong>${question.marks}</strong>
          <span>marks</span>
        </div>
      </header>
      <div class="focus-status-row">
        <span>Q${question.question}</span>
        <span>${question.marks >= 7 ? "Long" : question.marks >= 4 ? "Standard" : "Quick"}</span>
        ${question.question >= 20 ? "<span>Q20+</span>" : ""}
        ${isSelected ? `<span class="pill">Selected</span>` : ""}
        ${isSolved ? `<span class="pill done">Solved</span>` : ""}
        ${reviewText ? `<span class="pill review">${escapeHtml(reviewText)}</span>` : ""}
      </div>
      <div class="focus-practice-layout">
        <button class="thumb focus-thumb" type="button" data-action="zoom" aria-label="Open full-size image for ${escapeHtml(question.paper)} question ${question.question}">
          <img loading="eager" src="${question.image}" alt="${escapeHtml(question.paper)} Q${question.question}">
        </button>
        ${renderAnswerTrainer(question)}
      </div>
      ${renderQuestionActions(question)}
    </article>
  </section>`;
  const activeNumber = els.questionGrid.querySelector(".focus-number-strip .is-active");
  if (activeNumber?.parentElement) {
    const strip = activeNumber.parentElement;
    strip.scrollLeft = activeNumber.offsetLeft - (strip.clientWidth - activeNumber.clientWidth) / 2;
  }
  typesetAnswerTrainers();
}

function updateProgressSnapshot(selectedActive, solvedActive) {
  const pool = getScopedQuestions();
  const total = pool.length || 1;
  const unsolved = pool.length - solvedActive;
  const percent = Math.round((solvedActive / total) * 100);
  els.progressSolved.textContent = solvedActive;
  els.progressUnsolved.textContent = unsolved;
  els.progressSelected.textContent = selectedActive;
  els.progressPercent.textContent = `${percent}%`;
  els.progressLabel.textContent = `${percent}% complete in this bank`;
  els.progressBar.style.width = `${percent}%`;

  if (!els.topicProgress) return;

  const byTopic = new Map();
  pool.forEach((question) => {
    const current = byTopic.get(question.topic) || { total: 0, solved: 0 };
    current.total += 1;
    if (solved.has(question.id)) current.solved += 1;
    byTopic.set(question.topic, current);
  });
  const rows = [...byTopic.entries()]
    .sort((a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0]))
    .slice(0, 8);
  els.topicProgress.innerHTML = rows.map(([topic, counts]) => {
    const pct = counts.total ? Math.round((counts.solved / counts.total) * 100) : 0;
    return `<div class="topic-progress-row">
      <div class="topic-progress-head"><strong>${escapeHtml((window.eliteTopicLabel || String)(topic))}</strong><span>${counts.solved}/${counts.total}</span></div>
      <div class="topic-bar"><i style="width:${pct}%"></i></div>
    </div>`;
  }).join("");
}

function setLayout(layout) {
  currentLayout = ["grid", "list", "focus"].includes(layout) ? layout : "grid";
  localStorage.setItem("questionLayout", currentLayout);
  els.questionGrid.classList.toggle("list-view", currentLayout === "list");
  els.questionGrid.classList.toggle("focus-view", currentLayout === "focus");
  document.body.classList.toggle("practice-focus-mode", currentLayout === "focus");
  els.gridLayoutBtn.classList.toggle("active", currentLayout === "grid");
  els.listLayoutBtn.classList.toggle("active", currentLayout === "list");
  els.focusLayoutBtn.classList.toggle("active", currentLayout === "focus");
  renderCards();
  if (currentLayout === "focus" && visible.length) {
    window.setTimeout(() => els.questionGrid.scrollIntoView({ block: "start" }), 0);
  }
}

function questionById(id) {
  return allQuestions.find((question) => question.id === id);
}

function toggleSelect(id) {
  if (selected.has(id)) selected.delete(id);
  else selected.add(id);
  redraw();
}

function activateToolsTab(tab = "filter") {
  const nextTab = [...els.practiceToolsTabs].some((button) => button.dataset.toolsTab === tab) ? tab : "filter";
  els.practiceToolsTabs.forEach((button) => {
    const active = button.dataset.toolsTab === nextTab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", active ? "true" : "false");
  });
  els.practiceToolsPanels.forEach((panel) => {
    const active = panel.dataset.toolsPanel === nextTab;
    panel.classList.toggle("active", active);
    panel.hidden = !active;
  });
}

function setMobileToolsOpen(open, tab = "") {
  if (!els.practiceSidebar || !els.mobileToolsToggle) return;
  if (tab) activateToolsTab(tab);
  els.practiceSidebar.classList.toggle("open", open);
  els.mobileToolsToggle.setAttribute("aria-expanded", String(open));
  if (els.mobileToolsBackdrop) els.mobileToolsBackdrop.hidden = !open;
  document.body.classList.toggle("practice-tools-open", open);
  if (!els.practiceToolsPalette) return;
  if (open && !els.practiceToolsPalette.open) {
    if (typeof els.practiceToolsPalette.showModal === "function") els.practiceToolsPalette.showModal();
    else els.practiceToolsPalette.setAttribute("open", "");
  } else if (!open && els.practiceToolsPalette.open) {
    els.practiceToolsPalette.close();
  }
}

function setAdvancedFiltersOpen(open) {
  if (!els.advancedFilters || !els.advancedFiltersToggle) return;
  els.advancedFilters.hidden = !open;
  els.advancedFiltersToggle.setAttribute("aria-expanded", String(open));
  els.advancedFiltersToggle.textContent = open ? "Hide filters" : "More filters";
}

function selectVisible() {
  visible.forEach((question) => selected.add(question.id));
  redraw();
}

function clearVisible() {
  visible.forEach((question) => selected.delete(question.id));
  redraw();
}

function toggleSolved(id) {
  let next;
  try { next = new Set(JSON.parse(localStorage.getItem("solvedExpertiseQuestions") || "[]")); }
  catch { renderCards(); window.EliteQuickProgress.notify("Could not read saved progress. No changes made."); return; }
  if (next.has(id)) next.delete(id); else next.add(id);
  window.EliteQuickProgress.change("solvedExpertiseQuestions", [...next], value => {
    solved.clear(); value.forEach(item => solved.add(item)); redraw(false);
  }, next.has(id) ? "Marked solved." : "Solved mark removed.");
}

function toggleQuickReview(id) {
  const question = questionById(id);
  if (!question) return;
  const next = { ...readReviewItems() };
  if (next[id] && !next[id].masteredAt) delete next[id];
  else next[id] = { id, reason: "manual", level: 0, attempts: 1, addedAt: Date.now(), updatedAt: Date.now(), dueAt: Date.now() };
  window.EliteQuickProgress.change(REVIEW_KEY, next, value => { reviewItems = value; redraw(false); }, next[id] ? "Added to review." : "Removed from review.");
}

function reviewDone(id) {
  solved.add(id);
  recordStudyActivity();
  advanceReview(id);
  redraw();
}

function zoom(id) {
  const question = questionById(id);
  if (!question) return;
  els.viewerTitle.textContent = `${question.paper} Q${question.question} | ${question.marks} marks`;
  els.viewerMeta.textContent = `${question.topic} | ${question.unit}`;
  els.viewerImage.src = question.image;
  els.viewerImage.alt = `${question.paper} Q${question.question}`;
  els.viewerDialog.showModal();
}

function formatInlineMarkdown(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function formatSolutionText(text) {
  if (window.EliteSolutionView?.formatText) return window.EliteSolutionView.formatText(text);
  const escaped = escapeHtml(text).trim();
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

function finalAnswerForQuestion(question) {
  const solution = solutionData[question?.id];
  if (!solution) return "";
  if (Array.isArray(solution.finalAnswer)) return solution.finalAnswer.join(" ");
  return String(solution.finalAnswer || "").trim();
}

function normaliseAnswerText(value) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\\\(|\\\)|\\\[|\\\]/g, "")
    .replace(/\$/g, "")
    .replace(/\\(?:dfrac|frac)\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, "$1/$2")
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, "sqrt($1)")
    .replace(/\\(?:left|right|displaystyle|mathrm|text|quad|qquad|,|;|:|!)/g, "")
    .replace(/[{}]/g, "")
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/\u00d7/g, "x")
    .replace(/\s+/g, "")
    .replace(/[.;,]+$/g, "")
    .toLowerCase();
}

function answerLooksMultipart(expected) {
  const raw = String(expected || "");
  return /(\([a-zivx]+\)|\\quad|,|;|\bor\b|\band\b|proven|counterexample|show|draw)/i.test(raw) || raw.length > 44;
}

function numericCandidate(value) {
  let text = normaliseAnswerText(value)
    .replace(/^[a-z][a-z0-9_]*=/, "")
    .replace(/^(?:answer|finalanswer|therefore|so)/, "")
    .replace(/(?:cm|mm|m|km|kg|g|n|s|h|hours?|years?|degrees?|degree|rad|%)$/i, "");
  if (/^[-+]?\d+(?:\.\d+)?\/[-+]?\d+(?:\.\d+)?$/.test(text)) {
    const [top, bottom] = text.split("/").map(Number);
    return bottom ? top / bottom : NaN;
  }
  if (/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return Number(text);
  return NaN;
}

function compareFinalAnswer(studentAnswer, expectedAnswer) {
  const typed = String(studentAnswer || "").trim();
  const expected = String(expectedAnswer || "").trim();
  if (!typed) {
    return { status: "idle", message: "Type your final answer first, then check or compare." };
  }
  if (!expected) {
    return { status: "compare", message: "No official final answer is stored for this one yet. Use self-marking after you open the solution." };
  }
  if (normaliseAnswerText(typed) === normaliseAnswerText(expected)) {
    return { status: "correct", message: "Looks right. Mark it as solved when you are happy with the working." };
  }
  if (!answerLooksMultipart(expected)) {
    const typedNumber = numericCandidate(typed);
    const expectedNumber = numericCandidate(expected);
    if (Number.isFinite(typedNumber) && Number.isFinite(expectedNumber) && Math.abs(typedNumber - expectedNumber) <= 1e-9) {
      return { status: "correct", message: "Looks right numerically. Check units/rounding before you mark it solved." };
    }
  }
  return { status: "compare", message: "Compare with the official final answer, then self-mark. Equivalent algebraic forms may still be correct." };
}

function trainerMessage(entry, hasExpected) {
  if (!entry?.message) {
    return hasExpected ? "Try the final answer before opening the worked solution." : "Try it first, then use the solution to self-mark.";
  }
  return entry.message;
}

function renderAnswerTrainer(question, { compact = false } = {}) {
  const expected = finalAnswerForQuestion(question);
  const entry = answerTrainer[question.id] || {};
  const status = ["correct", "review", "compare"].includes(entry.status) ? entry.status : "";
  const inputId = `answer-trainer-${question.id.replace(/[^a-z0-9_-]/gi, "-")}`;
  const showExpected = Boolean(expected && entry.showExpected);
  return `<section class="answer-trainer ${compact ? "compact" : ""} ${status ? `is-${status}` : ""}" data-trainer-id="${escapeHtml(question.id)}">
    <div class="answer-trainer-head">
      <span>Final answer trainer</span>
      <strong>${entry.status === "correct" ? "Solved check" : "Try first"}</strong>
    </div>
    <label for="${escapeHtml(inputId)}">Your final answer</label>
    <textarea id="${escapeHtml(inputId)}" data-trainer-input="${escapeHtml(question.id)}" rows="${compact ? 2 : 3}" placeholder="Type the final answer only">${escapeHtml(entry.answer || "")}</textarea>
    <div class="answer-trainer-actions">
      <button type="button" data-action="trainerCheck">Check</button>
      <button type="button" data-action="trainerCompare">Compare</button>
      <button type="button" data-action="trainerCorrect">I got it</button>
      <button type="button" data-action="trainerReview">Review</button>
    </div>
    <p class="answer-trainer-result">${escapeHtml(trainerMessage(entry, Boolean(expected)))}</p>
    ${showExpected ? `<div class="answer-trainer-final"><strong>Official final answer</strong><div class="answer-trainer-math">${formatSolutionText(expected)}</div></div>` : ""}
  </section>`;
}

async function typesetAnswerTrainers() {
  const targets = [...els.questionGrid.querySelectorAll(".answer-trainer-math")];
  if (!targets.length) return;
  try {
    await window.EliteRuntime?.ensureMathJax?.();
    if (window.EliteSolutionView?.typeset) await window.EliteSolutionView.typeset(targets);
    else if (window.MathJax?.typesetPromise) await window.MathJax.typesetPromise(targets);
  } catch (error) {
    console.warn("[answer-trainer] Math rendering unavailable", error);
  }
}

function handleAnswerTrainerAction(id, action, container) {
  const question = questionById(id);
  if (!question) return;
  const input = container?.querySelector("[data-trainer-input]");
  const answer = input ? input.value : answerTrainer[id]?.answer || "";
  const expected = finalAnswerForQuestion(question);
  const previous = answerTrainer[id] || {};
  const next = {
    ...previous,
    answer,
    attempts: action === "trainerCheck" ? Number(previous.attempts || 0) + 1 : Number(previous.attempts || 0),
    updatedAt: Date.now()
  };
  if (action === "trainerCheck") {
    const result = compareFinalAnswer(answer, expected);
    answerTrainer[id] = { ...next, status: result.status, message: result.message, showExpected: result.status !== "correct" };
    saveAnswerTrainer();
    renderCards();
    return;
  }
  if (action === "trainerCompare") {
    answerTrainer[id] = { ...next, status: "compare", message: expected ? "Compare carefully, then choose I got it or Review." : "Open the worked solution and self-mark this answer.", showExpected: Boolean(expected) };
    saveAnswerTrainer();
    renderCards();
    return;
  }
  if (action === "trainerCorrect") {
    answerTrainer[id] = { ...next, status: "correct", message: "Nice. Saved as solved.", showExpected: false };
    solved.add(id);
    recordStudyActivity();
    advanceReview(id);
    saveAnswerTrainer();
    redraw();
    return;
  }
  if (action === "trainerReview") {
    answerTrainer[id] = { ...next, status: "review", message: "Saved to the Mistake Box for another attempt.", showExpected: Boolean(expected) };
    addToReview(id, "final-answer");
    saveAnswerTrainer();
    redraw();
  }
}

function hasSolutionContent(solution) {
  if (window.EliteSolutionView?.hasContent) return window.EliteSolutionView.hasContent(solution);
  if (!solution) return false;
  if (solution.source) return true;
  if (Array.isArray(solution.steps) && solution.steps.some((step) => step?.body || step?.title)) return true;
  return Boolean(solution.finalAnswer);
}

function formatStructuredSolution(solution, options = {}) {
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
        <div>${formatSolutionText(step.body || "")}</div>
      </section>
    `)
    .join("");
  const answer = solution.finalAnswer
    ? `<section class="solution-final"><strong>Final Answer</strong><div>${formatSolutionText(solution.finalAnswer)}</div></section>`
    : "";
  return `${steps}${answer}` || `<p class="solution-empty">Solution has not been written yet.</p>`;
}

async function showSolution(id, control) {
  const question = questionById(id);
  if (!question) return;
  els.solutionTitle.textContent = `${question.paper} Q${question.question}`;
  els.solutionMeta.textContent = `${question.topic} | ${question.marks} marks`;
  try {
    await Promise.all([
      ensureFullSolutions(control),
      window.EliteRuntime?.ensureMathJax?.()
    ]);
    const solution = solutionData[id];
    if (!solution) throw new Error("Worked solution not found");
    els.solutionBody.innerHTML = formatStructuredSolution(solution, {
      key: question.id,
      topic: question.topic,
      marks: question.marks
    });
    if (!els.solutionDialog.open) els.solutionDialog.showModal();
    if (window.EliteSolutionView?.typeset) await window.EliteSolutionView.typeset(els.solutionBody);
    else if (window.MathJax?.typesetPromise) await window.MathJax.typesetPromise([els.solutionBody]);
  } catch (error) {
    console.error("[worked-solution]", error);
    els.solutionBody.innerHTML = `<p class="solution-empty">The worked solution could not load. Check the connection, then try again.</p>`;
    if (!els.solutionDialog.open) els.solutionDialog.showModal();
  } finally {
    setRuntimeBusy(control, false);
  }
}

let activeFixId = null;
function openFixTopic(id) {
  const question = questionById(id);
  if (!question) return;
  activeFixId = id;
  els.fixTopicTitle.textContent = `${question.paper} Q${question.question}`;
  els.fixTopicMeta.textContent = `Current: ${question.topic} | ${question.unit}`;
  fillSelect(els.fixTopicSelect, [...els.topicFilter.options].map(o => o.value).filter(Boolean), "Select correct topic");
  els.fixTopicSelect.value = question.topic;
  els.fixTopicDialog.showModal();
}

function saveFixTopic() {
  const topic = els.fixTopicSelect.value;
  if (!topic || !activeFixId) return;
  const question = questionById(activeFixId);
  const override = { topic: topic };
  localStorage.setItem(`elite_topic_override_${activeFixId}`, JSON.stringify(override));
  question.topic = topic;
  els.fixTopicDialog.close();
  location.reload();
}

function randomTen() {
  const pool = [...visible];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  getScopedQuestions().forEach((question) => selected.delete(question.id));
  pool.slice(0, 10).forEach((question) => selected.add(question.id));
  redraw();
}

function matchesWorksheetMode(question, mode) {
  if (mode === "easy") return question.marks < 3;
  if (mode === "medium") return question.marks >= 3 && question.marks <= 4;
  if (mode === "hard") return question.marks > 4;
  if (mode === "q20") return question.question >= 20;
  return true;
}

function shuffled(items) {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

function buildWorksheet({ printAfter = false } = {}) {
  const topic = els.worksheetTopic.value;
  const mode = els.worksheetMode.value || "current";
  const count = Math.max(1, Math.min(40, Number(els.worksheetCount.value || 12)));
  const basePool = mode === "current" ? visible : getScopedQuestions();
  const pool = basePool.filter((question) => {
    if (topic && question.topic !== topic) return false;
    return matchesWorksheetMode(question, mode);
  });
  if (!pool.length) {
    els.helperTitle.textContent = "No worksheet questions found.";
    els.helperText.textContent = "Relax the filters or choose another topic, then build again.";
    return;
  }
  getScopedQuestions().forEach((question) => selected.delete(question.id));
  shuffled(pool).slice(0, count).forEach((question) => selected.add(question.id));
  els.viewFilter.value = "selected";
  if (topic && [...els.topicFilter.options].some((option) => option.value === topic)) {
    els.topicFilter.value = topic;
    setTopicChip(topic);
  }
  redraw();
  if (printAfter) printSelected(els.printWorksheetBtn);
}

function practiceMode(mode) {
  setPracticeTab(mode);
  if (mode === "all") {
    reviewMode = "";
    els.viewFilter.value = "";
    els.topicFilter.value = "";
    setTopicChip("");
    redraw();
  }
  if (mode === "topic") {
    els.topicFilter.focus();
  }
  if (mode === "mixed") {
    reviewMode = "";
    els.viewFilter.value = "";
    els.topicFilter.value = "";
    setTopicChip("");
    redraw();
    randomTen();
  }
  if (mode === "unsolved") {
    reviewMode = "";
    els.viewFilter.value = "unsolved";
    redraw();
  }
  if (mode === "weak") {
    reviewMode = "";
    const byTopic = new Map();
    getScopedQuestions().forEach((question) => {
      const current = byTopic.get(question.topic) || { total: 0, solved: 0 };
      current.total += 1;
      if (solved.has(question.id)) current.solved += 1;
      byTopic.set(question.topic, current);
    });
    const weakest = [...byTopic.entries()]
      .filter(([, counts]) => counts.solved < counts.total)
      .sort((a, b) => (a[1].solved / a[1].total) - (b[1].solved / b[1].total))[0]?.[0];
    if (weakest) {
      els.topicFilter.value = weakest;
      els.viewFilter.value = "unsolved";
      els.worksheetTopic.value = weakest;
      setTopicChip(weakest);
      redraw();
    }
  }
  if (mode === "review") {
    reviewMode = "due";
    els.viewFilter.value = "";
    redraw();
  }
}

function setPracticeTab(mode) {
  if (!els.practicePanel) return;
  els.practicePanel.querySelectorAll("[data-practice]").forEach((item) => {
    item.classList.toggle("active", item.dataset.practice === mode);
  });
}

function renderPrintArea(items) {
  const printable = items.length ? items : visible;
  els.printArea.innerHTML = printable.map((question, index) => `<section class="print-question">
    <div class="print-paper-brand">
      <div class="print-brand-lockup">
        <span class="print-brand-mark">E</span>
      <div>
        <strong>eliteigcse.com</strong>
        <small>Elite Mathematics | Student Practice</small>
      </div>
    </div>
      <span class="print-brand-contact">Dr Eslam Ahmed | Mathematics Department<br>Faculty of Engineering, Cairo University</span>
    </div>
    <h2>${index + 1}. ${escapeHtml(question.paper)} Q${question.question} | ${escapeHtml(question.topic)} | ${question.marks} marks</h2>
    <img src="${question.image}" alt="${escapeHtml(question.paper)} Q${question.question}">
    <div class="print-paper-footer">Question ${index + 1} | eliteigcse.com | Dr Eslam Ahmed | +20 112 000 9622</div>
  </section>`).join("");
}

function practicePrintSpec(printable) {
  const modular = window.ELITE_PATHWAY?.mode === "modular";
  const unit = modular ? (els.unitFilter?.value || localStorage.getItem("modularUnit") || "") : "";
  const marks = printable.reduce((sum, question) => sum + Number(question.marks || 0), 0);
  return {
    courseLabel: modular
      ? `Edexcel IGCSE Mathematics · Modular 4WM${unit ? ` · ${unit}` : ""}`
      : "Edexcel IGCSE Mathematics A · 4MA1 Linear",
    courseCode: modular ? "4WM" : "4MA1",
    title: "Classified Practice",
    cover: false,
    durationMinutes: Math.max(10, Math.round((marks * 1.2) / 5) * 5),
    questions: printable.map((question, index) => ({
      id: question.id,
      number: index + 1,
      marks: Number(question.marks || 0),
      topic: question.topic || "",
      sourceRef: `${question.paper} Q${question.question}`,
      image: question.image,
      ocr: question.question_text || "",
      sourceNumber: Number(question.question || 0),
      solution: solutionData[question.id] || null
    })),
    resolveSolutions: () => ensureFullSolutions()
  };
}

async function printQuestions(items, trigger) {
  const printable = items.length ? items : visible;
  if (printable.length > 60) {
    const proceed = window.confirm(`This view contains ${printable.length} questions (roughly ${Math.round(printable.length * 0.6)} A4 pages). Press OK to prepare all of them, or Cancel to narrow the filters or select specific questions first.`);
    if (!proceed) return;
  }
  if (window.ElitePaperPrint?.open && printable.length) {
    window.ElitePaperPrint.open(practicePrintSpec(printable), { version: "student" });
    return;
  }
  renderPrintArea(items);
  await window.ElitePrint.printWhenReady(els.printArea, trigger);
}

function selectedQuestions() {
  const activeIds = new Set(questions.map((question) => question.id));
  return [...selected].filter((id) => activeIds.has(id)).map(questionById).filter(Boolean);
}

function printSelected(trigger) {
  printQuestions(selectedQuestions(), trigger);
}

function printVisible(trigger) {
  printQuestions(visible, trigger);
}

function updateTimerDisplay() {
  const minutes = Math.floor(timerRemaining / 60);
  const seconds = timerRemaining % 60;
  els.timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  const circumference = 326.73;
  const progress = timerDuration ? timerRemaining / timerDuration : 0;
  els.timerRing.style.strokeDashoffset = `${circumference * (1 - progress)}`;
}

function stopTimer(label = "Start") {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  els.timerToggleBtn.textContent = label;
}

function toggleTimer() {
  if (timerInterval) {
    stopTimer("Resume");
    return;
  }
  els.timerToggleBtn.textContent = "Pause";
  timerInterval = setInterval(() => {
    timerRemaining -= 1;
    if (timerRemaining <= 0) {
      timerRemaining = 0;
      updateTimerDisplay();
      stopTimer("Done");
      return;
    }
    updateTimerDisplay();
  }, 1000);
}

function resetTimer() {
  timerRemaining = timerDuration;
  stopTimer("Start");
  updateTimerDisplay();
}

function setTimerMinutes(minutes) {
  timerDuration = Math.max(1, Number(minutes || 25)) * 60;
  resetTimer();
}

els.questionGrid.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "focusNav") {
    setFocusQuestion(event.target.closest("[data-id]")?.dataset.id);
    return;
  }
  if (action === "focusPrev") {
    moveFocusQuestion(-1);
    return;
  }
  if (action === "focusNext") {
    moveFocusQuestion(1);
    return;
  }
  const card = event.target.closest(".question-card");
  if (!card || !action) return;
  if (action.startsWith("trainer")) {
    handleAnswerTrainerAction(card.dataset.id, action, event.target.closest(".answer-trainer"));
    return;
  }
  if (action === "select") toggleSelect(card.dataset.id);
  if (action === "solve") toggleSolved(card.dataset.id);
  if (action === "quickReview") toggleQuickReview(card.dataset.id);
  if (action === "reviewAdd") {
    addToReview(card.dataset.id);
    redraw();
  }
  if (action === "reviewDone") reviewDone(card.dataset.id);
  if (action === "reviewRemove") {
    removeReview(card.dataset.id);
    redraw();
  }
  if (action === "zoom") zoom(card.dataset.id);
  if (action === "solution") showSolution(card.dataset.id, event.target.closest("[data-action]"));
  if (action === "fixTopic") openFixTopic(card.dataset.id);
});

els.questionGrid.addEventListener("input", (event) => {
  const input = event.target.closest("[data-trainer-input]");
  if (!input) return;
  const id = input.dataset.trainerInput;
  answerTrainer[id] = {
    ...(answerTrainer[id] || {}),
    answer: input.value,
    updatedAt: Date.now()
  };
  saveAnswerTrainer();
});

els.topicStrip.addEventListener("click", (event) => {
  const button = event.target.closest("[data-topic]");
  if (!button) return;
  els.topicFilter.value = button.dataset.topic;
  setTopicChip(button.dataset.topic);
  redrawFromFilter();
});

[els.searchBox, els.unitFilter, els.topicFilter, els.paperFilter, els.viewFilter, els.difficultyFilter, els.minMarks, els.maxMarks, els.minQuestion, els.maxQuestion, els.sortMode].forEach((control) => {
  control.addEventListener("input", () => {
    if (control !== els.sortMode) reviewMode = "";
    if (control === els.unitFilter && window.ELITE_PATHWAY?.isModular && control.value) {
      localStorage.setItem("modularUnit", control.value);
      configureBank();
      showPathwayResumeBanner();
    }
    redrawFromFilter();
  });
});
els.topicFilter.addEventListener("input", () => {
  setTopicChip(els.topicFilter.value);
  if (!els.worksheetTopic.value) els.worksheetTopic.value = els.topicFilter.value;
});

[
  [els.focusSearchBox, els.searchBox],
  [els.focusUnitFilter, els.unitFilter],
  [els.focusTopicFilter, els.topicFilter],
  [els.focusPaperFilter, els.paperFilter],
  [els.focusViewFilter, els.viewFilter],
].forEach(([source, target]) => {
  source?.addEventListener("input", () => applyFocusQuickFilter(source, target));
});

[
  [els.commandSearchBox, els.searchBox],
  [els.commandTopicFilter, els.topicFilter],
  [els.commandDifficultyFilter, els.difficultyFilter],
  [els.commandViewFilter, els.viewFilter],
].forEach(([source, target]) => {
  source?.addEventListener("input", () => {
    reviewMode = "";
    target.value = source.value;
    if (target === els.topicFilter) {
      setTopicChip(target.value);
      if (!els.worksheetTopic.value) els.worksheetTopic.value = target.value;
    }
    redrawFromFilter();
  });
});

els.commandMoreFiltersBtn?.addEventListener("click", () => {
  setMobileToolsOpen(true, "filter");
  setAdvancedFiltersOpen(true);
});
els.commandResetBtn?.addEventListener("click", () => {
  resetFilters();
  redrawFromFilter();
});
els.commandFilterChips?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-clear-filter]");
  if (button) clearCommandFilter(button.dataset.clearFilter);
});

els.questionPagePrev?.addEventListener("click", () => setQuestionPage(currentPage - 1));
els.questionPageNext?.addEventListener("click", () => setQuestionPage(currentPage + 1));
els.questionPageNumbers?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-question-page]");
  if (button) setQuestionPage(button.dataset.questionPage);
});
els.questionPageSize?.addEventListener("change", () => {
  const nextSize = Number(els.questionPageSize.value);
  pageSize = PRACTICE_PAGE_SIZES.includes(nextSize) ? nextSize : 24;
  localStorage.setItem(PRACTICE_PAGE_SIZE_KEY, String(pageSize));
  resetQuestionPage();
  renderCards();
});

els.resetBtn.addEventListener("click", () => {
  resetFilters();
  redrawFromFilter();
});
els.randomBtn.addEventListener("click", randomTen);
els.dueReviewBtn?.addEventListener("click", () => {
  reviewMode = "due";
  redrawFromFilter();
});
els.allReviewBtn?.addEventListener("click", () => {
  reviewMode = "box";
  redrawFromFilter();
});
els.buildWorksheetBtn.addEventListener("click", () => buildWorksheet());
els.printWorksheetBtn.addEventListener("click", () => buildWorksheet({ printAfter: true }));
els.clearSelectedBtn.addEventListener("click", () => {
  getScopedQuestions().forEach((question) => selected.delete(question.id));
  redraw();
});
els.selectVisibleBtn.addEventListener("click", selectVisible);
els.clearVisibleBtn.addEventListener("click", clearVisible);
els.printVisibleBtn.addEventListener("click", () => printVisible(els.printVisibleBtn));
els.printSelectedInlineBtn.addEventListener("click", printSelected);
els.printSelectedBtn.addEventListener("click", () => printSelected(els.printSelectedBtn));
els.printSelectedBtnHero.addEventListener("click", () => printSelected(els.printSelectedBtnHero));
els.selectionDockPrint?.addEventListener("click", () => printSelected(els.selectionDockPrint));
els.selectionDockClear?.addEventListener("click", () => {
  getScopedQuestions().forEach((question) => selected.delete(question.id));
  redraw();
});
els.closeViewerBtn.addEventListener("click", () => els.viewerDialog.close());
els.closeSolutionBtn.addEventListener("click", () => els.solutionDialog.close());
els.closeFixTopicBtn.addEventListener("click", () => els.fixTopicDialog.close());
els.saveFixTopicBtn.addEventListener("click", saveFixTopic);
document.addEventListener("click", (event) => {
  const toolsTab = event.target.closest("[data-tools-tab]");
  if (toolsTab) activateToolsTab(toolsTab.dataset.toolsTab);
  if (event.target.closest("#advancedFiltersToggle")) {
    setAdvancedFiltersOpen(els.advancedFilters?.hidden !== false);
  }
  if (event.target.closest("#mobileToolsToggle")) {
    setMobileToolsOpen(!els.practiceToolsPalette?.open, "filter");
  }
  if (event.target.closest("#mobileToolsBackdrop")) {
    setMobileToolsOpen(false);
  }
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    setMobileToolsOpen(true, "filter");
  }
  if (event.key === "Escape") setMobileToolsOpen(false);
  if (currentLayout === "focus" && !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName || "")) {
    if (els.viewerDialog.open || els.solutionDialog.open || els.fixTopicDialog.open) return;
    if (event.key === "ArrowLeft") moveFocusQuestion(-1);
    if (event.key === "ArrowRight") moveFocusQuestion(1);
  }
});
els.gridLayoutBtn.addEventListener("click", () => setLayout("grid"));
els.listLayoutBtn.addEventListener("click", () => setLayout("list"));
els.focusLayoutBtn.addEventListener("click", () => setLayout("focus"));
els.focusMoreFiltersBtn?.addEventListener("click", () => {
  setMobileToolsOpen(true, "filter");
  setAdvancedFiltersOpen(true);
  els.searchBox?.scrollIntoView({ block: "center", behavior: "smooth" });
  els.searchBox?.focus();
});
els.practiceToolsCloseBtn?.addEventListener("click", () => setMobileToolsOpen(false));
els.practiceToolsPalette?.addEventListener("click", (event) => {
  if (event.target === els.practiceToolsPalette) setMobileToolsOpen(false);
});
els.practiceToolsPalette?.addEventListener("close", () => {
  els.practiceSidebar?.classList.remove("open");
  els.mobileToolsToggle?.setAttribute("aria-expanded", "false");
  if (els.mobileToolsBackdrop) els.mobileToolsBackdrop.hidden = true;
  document.body.classList.remove("practice-tools-open");
});
els.timerToggleBtn.addEventListener("click", toggleTimer);
els.timerResetBtn.addEventListener("click", resetTimer);
els.timerPresets.forEach((button) => {
  button.addEventListener("click", () => setTimerMinutes(button.dataset.minutes));
});
els.bankButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeBank = button.dataset.bank;
    localStorage.setItem("activeQuestionBank", activeBank);
    resetFilters();
    configureBank();
    redrawFromFilter();
  });
});
els.practicePanel.addEventListener("click", (event) => {
  const button = event.target.closest("[data-practice]");
  if (button) practiceMode(button.dataset.practice);
});

window.addEventListener("storage", event => {
  if (!["solvedExpertiseQuestions", "selectedExpertiseQuestions", REVIEW_KEY, null].includes(event.key)) return;
  try {
    const latestSolved = JSON.parse(localStorage.getItem("solvedExpertiseQuestions") || "[]");
    const latestSelected = JSON.parse(localStorage.getItem("selectedExpertiseQuestions") || "[]");
    if (!Array.isArray(latestSolved) || !Array.isArray(latestSelected)) return;
    solved.clear(); latestSolved.forEach(id => solved.add(id));
    selected.clear(); latestSelected.forEach(id => selected.add(id));
    reviewItems = readReviewItems();
    redraw(false);
  } catch { window.EliteQuickProgress.notify("Could not refresh saved progress. Reload to try again."); }
});

init();
