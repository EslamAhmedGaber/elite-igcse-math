// Checks the tracker's "Generate assignment" picker (assignment-generator.js):
// random every time, fair inside each lesson, the teacher's per-lesson numbers
// kept exactly, and fresh first - a student is not sent a question again until
// that lesson has no unsent question left (owner request 2026-12-18).
// Run: node tools/test_assignment_fresh.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const root = path.resolve(__dirname, "..");
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "ial/wma11/wma11-data.js"), "utf8"), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "assignment-generator.js"), "utf8"), sandbox);
const Core = sandbox.window.EliteAssignmentCore;
assert.ok(Core && Core.selectAssignment && Core.usedQuestionMap && Core.randomSeed, "core helpers exported");

const index = Core.ialIndex(sandbox.window.WMA11_QUESTIONS);
const bands = Core.BANDS.ial;
const plan = { "Indices & Surds": 2, "Quadratics": 2, "Inequalities": 2, "Polynomials": 2 };
const topics = Object.keys(plan);
const pool = (topic) => index.byTopic[topic];
topics.forEach((topic) => assert.ok(pool(topic).length >= 5, `${topic} has a usable pool`));
let checks = 0;

function pick(seed, usedAt = null, extra = {}) {
  return Core.selectAssignment({ byTopic: index.byTopic, topics, count: 8, bands, rng: Core.mulberry32(seed), plan, usedAt, ...extra });
}

// 1. The plan is kept exactly, and no question repeats inside one paper.
for (let s = 1; s <= 3000; s++) {
  const result = pick(s * 2654435761);
  assert.strictEqual(result.picked.length, 8);
  topics.forEach((topic) => assert.strictEqual(result.perTopic[topic], plan[topic], `plan kept for ${topic}`));
  assert.strictEqual(new Set(result.picked.map((q) => q.id)).size, 8, "no duplicate inside a paper");
}
checks += 3;

// 2. Fair: inside a lesson every question is picked about equally often
//    (the old level quota put Polynomials 2026 Jun Q6 in 100% of papers).
const N = 20000;
const counts = {};
for (let s = 0; s < N; s++) pick((s * 2246822519 + 7) >>> 0).picked.forEach((q) => { counts[q.id] = (counts[q.id] || 0) + 1; });
topics.forEach((topic) => {
  const fair = plan[topic] / pool(topic).length;
  pool(topic).forEach((q) => {
    const share = (counts[q.id] || 0) / N;
    assert.ok(Math.abs(share - fair) < 0.03, `${q.id} picked ${(100 * share).toFixed(1)}%, fair ${(100 * fair).toFixed(1)}%`);
  });
});
checks += 1;

// 3. Random: two clicks give different papers; seeds come from crypto/clock.
let identical = 0;
for (let s = 0; s < 500; s++) {
  const a = pick(Core.randomSeed()).picked.map((q) => q.id).sort().join();
  const b = pick(Core.randomSeed()).picked.map((q) => q.id).sort().join();
  if (a === b) identical++;
}
assert.ok(identical < 5, `back-to-back papers identical ${identical}/500 times`);
const seeds = new Set(Array.from({ length: 200 }, () => Core.randomSeed()));
assert.ok(seeds.size > 195, "randomSeed gives a new seed each call");
checks += 2;

// 4. usedQuestionMap keeps the latest send time of each question.
const map = Core.usedQuestionMap([
  { createdAt: 100, questionIds: ["a", "b"] },
  { createdAt: 300, questionIds: ["b", "c"] },
  { createdAt: 200, questionIds: ["a"] },
  null, { createdAt: 50 }, { createdAt: 400, questionIds: ["", 7] }
]);
assert.deepStrictEqual({ ...map }, { a: 200, b: 300, c: 300 });
assert.ok(Core.wasUsed(map, "a") && !Core.wasUsed(map, "z") && !Core.wasUsed(null, "a"));
checks += 2;

// 5. Fresh first: one student, paper after paper with the same plan.
//    No repeat while a lesson still has unsent questions; once a lesson
//    runs out, only the shortfall repeats, oldest-sent first.
for (let student = 0; student < 300; student++) {
  const history = [];
  const rounds = 6;
  for (let r = 0; r < rounds; r++) {
    const usedAt = Core.usedQuestionMap(history);
    const result = pick((student * 7919 + r * 104729 + 1) >>> 0, usedAt);
    topics.forEach((topic) => {
      const mine = result.picked.filter((q) => q.topic === topic);
      assert.strictEqual(mine.length, plan[topic], "plan kept with history");
      const unsentBefore = pool(topic).filter((q) => !Core.wasUsed(usedAt, q.id)).length;
      const repeats = mine.filter((q) => Core.wasUsed(usedAt, q.id));
      assert.strictEqual(repeats.length, Math.max(0, plan[topic] - unsentBefore), `${topic}: repeats only when the unsent ones run out`);
      if (repeats.length) {
        // The repeats are the ones sent longest ago.
        const sentTimes = pool(topic).filter((q) => Core.wasUsed(usedAt, q.id)).map((q) => usedAt[q.id]).sort((x, y) => x - y);
        const cutoff = sentTimes[repeats.length - 1];
        repeats.forEach((q) => assert.ok(usedAt[q.id] <= cutoff, "oldest-sent come back first"));
      }
    });
    const expectRepeat = result.repeated > 0;
    assert.strictEqual(result.warnings.some((w) => w.type === "repeat"), expectRepeat, "repeat warning only when something repeats");
    history.push({ createdAt: 1000 + r, questionIds: result.picked.map((q) => q.id) });
  }
}
checks += 4;

// 6. The second paper for a student shares nothing with the first when
//    every lesson has enough questions (the teacher's exact complaint).
for (let s = 0; s < 1000; s++) {
  const first = pick(Core.randomSeed());
  const usedAt = Core.usedQuestionMap([{ createdAt: 1, questionIds: first.picked.map((q) => q.id) }]);
  const second = pick(Core.randomSeed(), usedAt);
  const overlap = second.picked.filter((q) => Core.wasUsed(usedAt, q.id));
  assert.strictEqual(overlap.length, 0, "second paper has no question from the first");
  assert.strictEqual(second.repeated, 0);
}
checks += 1;

// 7. A marks target is still never exceeded, with or without history.
for (let s = 0; s < 2000; s++) {
  const usedAt = s % 2 ? Core.usedQuestionMap([{ createdAt: 1, questionIds: pool("Quadratics").slice(0, 8).map((q) => q.id) }]) : null;
  const result = pick((s * 40503 + 11) >>> 0, usedAt, { targetMarks: 40 });
  assert.ok(result.totalMarks <= 40, `target respected (${result.totalMarks})`);
  assert.strictEqual(new Set(result.picked.map((q) => q.id)).size, result.picked.length);
}
checks += 1;

// 8. Without a plan (count only) every topic still gets its even share.
for (let s = 0; s < 500; s++) {
  const result = Core.selectAssignment({ byTopic: index.byTopic, topics, count: 8, bands, rng: Core.mulberry32(s + 99) });
  topics.forEach((topic) => assert.strictEqual(result.perTopic[topic], 2));
}
checks += 1;

console.log(`assignment fresh-first OK: ${checks} checks`);
