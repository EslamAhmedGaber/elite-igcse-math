// Checks the Lesson Tracker additions of 2026-12-18: exam dates and
// per-question marking in the data layer (lesson-tracker.js), the Arabic
// parent report, and the insights maths (tracker-insights.js): sessions
// calendar, pace + exam countdown, homework results, weak lessons, group ticks.
// Run: node tools/test_tracker_insights.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const root = path.resolve(__dirname, "..");
const sandbox = { window: { location: { search: "" } }, console, URLSearchParams };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "lesson-tracker.js"), "utf8"), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "tracker-insights.js"), "utf8"), sandbox);
const C = sandbox.window.EliteTrackerCore;
const I = sandbox.window.EliteTrackerInsights;
const K = I.core;
let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };
const eq = (a, b, msg) => { assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, msg); checks++; };

/* ---------------------------------------------------------- exam dates */
eq(C.cleanExamDates({ wma11: "2027-01-10", "modular-2": "", "Bad Key": "2027-01-01", x9: "2027-02-30" }),
  { wma11: "2027-01-10", "modular-2": "", x9: "" }, "exam dates cleaned; a cleared date stays as \"\"");
assert.throws(() => C.cleanExamDate("14/05/2027"), /real date/); checks++;
const imported = C.sanitizeDataset({ students: { s1: { name: "Ali", examDates: { wma11: "2027-01-10" } }, s2: { name: "Mona" } }, courses: {} });
eq(imported.students.s1.examDates, { wma11: "2027-01-10" }, "import keeps exam dates");
ok(!("examDates" in imported.students.s2), "no exam dates stays absent");

/* ------------------------------------------------- per-question marking */
const rec = { id: "a1", questionIds: ["q1", "q2", "q3"], totalMarks: 20, createdAt: 1, plan: { A: 2, B: 1 } };
const marked = C.applyMarking(rec, [{ q: "q2", t: "A" }], 1000);
eq(marked.followUp.marking, { missed: [{ q: "q2", t: "A" }] }, "marking stored with its lesson");
ok(marked.followUpdatedAt === 1000 && rec.followUp === undefined, "pure: new record, clock bumped, input untouched");
ok(C.applyMarking(marked, [{ q: "q2", t: "A" }], 2000) === marked, "same marking again is a no-op");
ok(C.applyMarking(rec, null, 5) === rec, "clearing a paper never marked is a no-op");
const cleared = C.applyMarking(marked, null, 3000);
ok(cleared.followUp.marking === null, "a clear is stored as an explicit null (merge: true can not delete keys)");
assert.throws(() => C.applyMarking(rec, [{ q: "zz", t: "A" }], 1), /not on this paper/); checks++;
ok(C.sanitizeAssignmentRecord(cleared).followUp.marking === null, "sanitizer keeps the null");
ok(!("marking" in C.sanitizeAssignmentRecord({ ...rec, followUp: { score: 3 } }).followUp), "absent marking stays absent");
eq(C.mergeFollowUp(cleared, marked).followUp.marking, null, "the newer clear wins a merge");
eq(C.mergeFollowUp(marked, { ...rec }).followUp.marking, { missed: [{ q: "q2", t: "A" }] }, "a marking beats no follow-up");
const checkedRec = { ...marked, followUp: { ...marked.followUp, returnedAt: "2026-12-10T10:00:00Z", checkedAt: "2026-12-11T10:00:00Z", score: 12 } };
eq(C.followUpState(checkedRec).missed, [{ q: "q2", t: "A" }], "display state exposes the wrong questions");
ok(C.followUpState(rec).missed === null, "unmarked paper: missed is null");
eq(C.applyMarking(rec, [], 9).followUp.marking, { missed: [] }, "all right = marked with an empty list");

/* ------------------------------------------------------- parent report */
const doc = {
  ticks: {
    Quadratics: { date: "2026-12-03" }, Inequalities: { date: "2026-12-10" }, Polynomials: { date: "2026-11-20" }
  },
  assignments: {
    a: { id: "a", questionIds: ["1", "2"], totalMarks: 20, date: "2026-12-05", topics: ["Quadratics"], plan: { Quadratics: 2 }, createdAt: 5,
      followUp: { sentAt: "2026-12-05T10:00:00Z", returnedAt: "2026-12-07T10:00:00Z", checkedAt: "2026-12-08T10:00:00Z", score: 15, marking: { missed: [{ q: "1", t: "Quadratics" }] } } },
    b: { id: "b", questionIds: ["3", "4"], totalMarks: 10, date: "2026-12-11", topics: ["Inequalities"], plan: { Inequalities: 2 }, createdAt: 9,
      followUp: { sentAt: "2026-12-11T10:00:00Z", returnedAt: "2026-12-12T10:00:00Z", checkedAt: "2026-12-13T10:00:00Z", score: 9, marking: { missed: [] } } },
    c: { id: "c", questionIds: ["5"], totalMarks: 8, date: "2026-12-15", topics: ["Inequalities"], createdAt: 12,
      followUp: { sentAt: "2026-12-15T10:00:00Z" } }
  }
};
const topics = [{ name: "Quadratics" }, { name: "Inequalities" }, { name: "Polynomials" }, { name: "Graphs" }];
const ar = C.buildParentReport({ student: { name: "Ali", nextSession: "2026-12-20" }, courseLabel: "IAL Pure 1 WMA11", topics, doc, lang: "ar", today: "2026-12-18", examDate: "2027-01-10", teacherNote: "شاطر" });
ok(ar.startsWith("تقرير متابعة الطالب: Ali"), "Arabic report title");
ok(ar.includes("الدروس اللي اتشرحت: 3 من 4 (75%)") && ar.includes("فاضل 23 يوم") && ar.includes("متوسط درجات الواجبات: 83%"), "Arabic report numbers");
ok(ar.includes("ملاحظة المدرس: شاطر") && ar.endsWith("د. إسلام أحمد"), "Arabic note and signature");
const en = C.buildParentReport({ student: { name: "Ali" }, courseLabel: "IAL Pure 1 WMA11", topics, doc, today: "2026-12-18" });
ok(en.includes("Sessions this month: 2") && en.includes("Homework average: 83% (2 checked)") && !en.includes("Exam:"), "English report, no exam line without a date");

/* ------------------------------------------------------------ insights */
const att = K.attendance(doc.ticks, "2026-12-18", 18);
ok(att.columns.length === 18 && att.columns.every((col) => col.length === 7), "18 week columns of 7 days");
ok(K.parseDay(att.columns[0][0].date).getDay() === 1, "columns start on Monday");
ok(att.columns[17].some((d) => d.today && d.date === "2026-12-18") && att.columns[17].filter((d) => d.future).length === 2, "today marked; Sat/Sun ahead are future");
ok(att.sessionsThisMonth === 2 && att.sessionsLastMonth === 1 && att.sessions === 3 && att.longestGap === 13, "session counts and longest gap");

const p = K.pace({ topics, ticks: doc.ticks, today: "2026-12-18", examDate: "2027-01-10" });
ok(p.done === 3 && p.left === 1 && p.pct === 75 && p.daysToExam === 23, "pace basics");
// 20 Nov is just outside the 4 weeks before 18 Dec: 2 recent lessons = 0.5 a week, 1 left = 14 days.
ok(p.recent === 2 && p.rate === 0.5 && p.finishDate === "2027-01-01", "lessons in the last 4 weeks drive the forecast");
ok(p.status === "on-track" && p.needPerWeek === 0.3 && p.revisionWeeks === 1, "finishes before the exam: on track, with revision weeks");
const behind = K.pace({ topics: [...topics, ...Array.from({ length: 12 }, (_, i) => ({ name: `L${i}` }))], ticks: doc.ticks, today: "2026-12-18", examDate: "2027-01-10" });
ok(behind.status === "behind" && behind.needPerWeek > behind.rate, "too many lessons left: behind");
ok(K.pace({ topics, ticks: doc.ticks, today: "2027-02-20", examDate: "2027-01-10" }).status === "past", "exam date passed");
ok(K.pace({ topics, ticks: doc.ticks, today: "2027-02-20", examDate: "2027-06-10" }).status === "no-pace", "no lesson in 4 weeks");
const all = Object.fromEntries(topics.map((t) => [t.name, { date: "2026-12-01" }]));
ok(K.pace({ topics, ticks: all, today: "2026-12-18", examDate: "2027-01-10" }).status === "complete", "all ticked: complete");
ok(K.pace({ topics, ticks: doc.ticks, today: "2026-12-18" }).status === "none", "no exam date: no status");
ok(p.timePct === Math.round((100 * 28) / 51), "time used = first lesson to today over first lesson to exam");

const hw = K.homework(doc, C);
ok(hw.scoredCount === 2 && hw.avgPct === 83 && hw.latestPct === 90, "scores: average and latest");
ok(hw.scored[0].date === "2026-12-08" && hw.scored[1].date === "2026-12-13", "chart runs oldest to newest");
ok(hw.sent === 3 && hw.returned === 2 && hw.returnRate === 67 && hw.avgReturnDays === 1.5, "return rate and days to return");

const acc = K.lessonAccuracy(doc, C);
ok(acc.marked === 2, "two marked papers (one all right)");
eq(acc.rows.map((r) => [r.topic, r.right, r.attempted, r.pct]), [["Quadratics", 1, 2, 50], ["Inequalities", 2, 2, 100]], "accuracy per lesson, weakest first");
eq(acc.weak.map((r) => r.topic), ["Quadratics"], "weak = under 70% with a wrong answer");

const dataset = {
  students: {
    s1: { id: "s1", name: "Ali", groupName: "Nasser Group" },
    s2: { id: "s2", name: "Omar", groupName: " nasser group " },
    s3: { id: "s3", name: "Sara", groupName: "Nasser Group" },
    s4: { id: "s4", name: "Hana", groupName: "Nasser Group", archived: true },
    s5: { id: "s5", name: "Youssef", groupName: "Other" },
    s6: { id: "s6", name: "Laila", groupName: "Nasser Group" }
  },
  courses: {
    s1: { wma11: { ticks: { Quadratics: { date: "2026-12-18" } } } },
    s2: { wma11: { ticks: {} } },
    s3: { wma11: { ticks: { Quadratics: { date: "2026-12-18" } } } },
    s4: { wma11: { ticks: {} } },
    s5: { wma11: { ticks: {} } },
    s6: { wma12: { ticks: {} } }
  }
};
eq(K.groupMates(dataset, "s1", "wma11", "Quadratics", C.normName), { groupName: "Nasser Group", members: [{ id: "s2", name: "Omar" }] },
  "group ticks: same group, active, enrolled in the course, lesson not ticked yet");
eq(K.groupMates(dataset, "s5", "wma11", "Quadratics", C.normName).members, [], "nobody else in that group");

ok(K.examDateOf({ examDates: { wma11: "2027-01-10", wma12: "" } }, "wma11") === "2027-01-10" && K.examDateOf({ examDates: { wma12: "" } }, "wma12") === "", "exam date lookup");

/* -------------------------------------------------------------- render */
const html = I.panelHtml({ name: "Ali <b>", pace: p, attendance: att, homework: hw, lessons: acc, examInput: "2027-01-10", open: true });
ok(html.includes("How Ali &lt;b&gt; is doing") && !html.includes("Ali <b>"), "panel escapes names");
ok(html.includes("data-revision") && html.includes("data-exam-save") && html.includes("<svg class=\"lti-heatmap\""), "panel has the revision button, exam form and calendar");
const empty = I.panelHtml({ name: "New", pace: K.pace({ topics, ticks: {}, today: "2026-12-18" }), attendance: K.attendance({}, "2026-12-18"), homework: K.homework({}, C), lessons: K.lessonAccuracy({}, C), examInput: "", open: false });
ok(empty.includes("No checked homework with a score yet") && empty.includes("Mark questions") && !empty.includes(" open>"), "empty student: helpful empty states, folded");
const report = I.reportDocument({ lang: "ar", name: "Ali", courseLabel: "IAL Pure 1 WMA11", today: "2026-12-18", pace: p, attendance: att, homework: hw, lessons: acc,
  recentLessons: [{ date: "2026-12-10", topic: "Inequalities" }], nextTopic: "Graphs", nextSession: "", note: "<script>" });
ok(report.includes('dir="rtl"') && report.includes("تقرير متابعة") && report.includes("3/4") && report.includes("83%"), "printable Arabic report");
ok(!report.includes("<script>\"") && report.includes("&lt;script&gt;"), "report escapes the teacher note");
ok(I.cardChipsHtml(p, hw).includes("Exam in 23d") && I.cardChipsHtml(null, K.homework({}, C)) === "", "dashboard chips");

console.log(`tracker insights OK: ${checks} checks`);
