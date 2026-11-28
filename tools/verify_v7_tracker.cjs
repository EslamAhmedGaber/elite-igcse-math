// Run from the website root: node tools/verify_v7_tracker.cjs
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const env = {window:{}};
vm.createContext(env);
for (const f of ["data/modular-v7-lessons.js","modular-v7-bank.js"]) {
  vm.runInContext(fs.readFileSync(f,"utf8"),env,{filename:f});
}
const {courses,worked} = env.window.EliteModularV7;
// 2026-11-28 rebuild: practice questions sit under the one Modular lesson list (topic-normalizer.js
// ELITE_MODULAR_LESSONS); there is no second "V7 ..." lesson list any more.
const block = fs.readFileSync("topic-normalizer.js","utf8").match(/window\.ELITE_MODULAR_LESSONS = (\{.*?\});\r?\n/s);
const LESSONS = JSON.parse(block[1]).lessons;
const ids = new Set();
for (const [u,topics,total] of [[1,32,492],[2,28,444]]) {
  const bank = courses["modular-"+u];
  assert.equal(bank.lessons.length,0);
  assert.equal(bank.questions.length,total);
  const names = new Set(LESSONS.filter(l=>l.unit==="Unit "+u).map(l=>l.title));
  assert.equal(names.size,topics);
  assert.equal(new Set(bank.questions.map(q=>q.topic)).size,topics);
  for (const q of bank.questions) {
    assert(q.id.startsWith("V7-U"+u+"T") && !ids.has(q.id));
    ids.add(q.id);
    assert(names.has(q.topic) && q.modular_unit==="Unit "+u);
    assert(q.marks>0 && q.question_text.trim());
    for (const path of [q.image,worked[q.id].steps[0].figures[0].src]) {
      const bytes=fs.readFileSync(path);
      assert.equal(bytes.subarray(1,4).toString(),"PNG");
      assert(bytes.readUInt32BE(16)>0 && bytes.readUInt32BE(20)>0);
    }
  }
}
assert.equal(ids.size,Object.keys(worked).length);
console.log("Verified 60 lessons (32 + 28), 936 question IDs and 1,872 matched images.");
