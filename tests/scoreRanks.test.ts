import assert from "node:assert/strict";
import test from "node:test";
import { getScoreRank, scoreRankRange } from "../src/scoreRanks";

test("rank boundaries match the five existing score tiers", () => {
  for (const [score, rank] of [
    [0, "みならい農家"],
    [999, "みならい農家"],
    [1000, "いもほり農家"],
    [4999, "いもほり農家"],
    [5000, "いもほり職人"],
    [7999, "いもほり職人"],
    [8000, "いもほりキング"],
    [9999, "いもほりキング"],
    [10000, "伝説のいもほり神"],
    [20000, "伝説のいもほり神"],
  ] as const)
    assert.equal(getScoreRank(score).name, rank);
});

test("the home guide ranges include every score without gaps or overlaps", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(scoreRankRange), [
    "0〜999点",
    "1,000〜4,999点",
    "5,000〜7,999点",
    "8,000〜9,999点",
    "10,000点以上",
  ]);
});
