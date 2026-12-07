const test = require("node:test");
const assert = require("node:assert");
const { SCENES, currentSlot, activityName } = require("../util/presence");

const HOUR = 60 * 60 * 1000;

test("same time gives the same scene (shards agree)", () => {
  const t = Date.UTC(2026, 11, 3, 14, 0);
  assert.deepStrictEqual(currentSlot(t), currentSlot(t));
});

test("slots last 2 to 6 hours and never repeat back to back", () => {
  let t = Date.UTC(2026, 11, 1);
  let prev = currentSlot(t);
  for (let i = 0; i < 200; i++) {
    const next = currentSlot(prev.endsAt + 1);
    const length = next.endsAt - prev.endsAt;
    assert.ok(length >= 2 * HOUR && length <= 6 * HOUR, `slot length ${length}`);
    assert.notStrictEqual(next.scene, prev.scene);
    prev = next;
  }
});

test("every scene shows up over a week", () => {
  const seen = new Set();
  let t = Date.UTC(2026, 11, 1);
  const end = t + 7 * 24 * HOUR;
  while (t < end) {
    const s = currentSlot(t);
    seen.add(s.scene);
    t = s.endsAt + 1;
  }
  assert.strictEqual(seen.size, SCENES.length);
});

test("activity name format", () => {
  assert.strictEqual(activityName(null), "Grand Theft Auto VI");
  assert.strictEqual(activityName("Cruising Vice City"), "Grand Theft Auto VI: Cruising Vice City");
});
