import assert from "node:assert/strict";
import test from "node:test";
import { BEST_SCORE_KEY, loadBestScore, saveBestScore } from "../src/scoreStorage";

function memoryStorage(initial: string | null = null) {
  const values = new Map<string, string>();
  if (initial !== null) values.set(BEST_SCORE_KEY, initial);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

test("new devices have no record, while zero is a valid saved score", () => {
  const storage = memoryStorage();
  assert.equal(loadBestScore(() => storage), null);
  assert.deepEqual(saveBestScore(0, null, () => storage), { bestScore: 0, saved: true });
  assert.equal(loadBestScore(() => storage), 0);
});

test("records survive reloads and lower results never replace the best score", () => {
  const storage = memoryStorage();
  saveBestScore(10000, null, () => storage);
  assert.equal(loadBestScore(() => storage), 10000);
  saveBestScore(200, 10000, () => storage);
  assert.equal(loadBestScore(() => storage), 10000);
  saveBestScore(12000, 10000, () => storage);
  assert.equal(loadBestScore(() => storage), 12000);
});

test("a record written by another tab is preserved even with stale app state", () => {
  const storage = memoryStorage("15000");
  assert.deepEqual(saveBestScore(5000, 1000, () => storage), { bestScore: 15000, saved: true });
  assert.equal(loadBestScore(() => storage), 15000);
});

test("missing or damaged records cannot produce negative or invalid score displays", () => {
  for (const raw of [null, "", " ", "-1", "1.5", "NaN", "Infinity", "1e4", "{}", "9007199254740992"]) {
    const storage = memoryStorage(raw);
    assert.equal(loadBestScore(() => storage), null, String(raw));
    assert.deepEqual(saveBestScore(200, null, () => storage), { bestScore: 200, saved: true });
  }
});

test("denied storage access does not crash and reports that saving failed", () => {
  const denied = () => { throw new Error("SecurityError"); };
  assert.equal(loadBestScore(denied), null);
  assert.deepEqual(saveBestScore(200, 1000, denied), { bestScore: 1000, saved: false });
});

test("write failures retain the best known score and report the failure", () => {
  const storage = { getItem: () => "15000", setItem: () => { throw new Error("QuotaExceededError"); } };
  assert.deepEqual(saveBestScore(5000, 1000, () => storage), { bestScore: 15000, saved: false });
});
