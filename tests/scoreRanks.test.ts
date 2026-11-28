import assert from "node:assert/strict";
import test from "node:test";
import { getScoreRank, scoreRankRange } from "../src/scoreRanks";

test("rank boundaries match the six score tiers", () => {
  for (const [score, rank] of [
    [0, "みならい農家"],
    [999, "みならい農家"],
    [1000, "いもほり農家"],
    [4999, "いもほり農家"],
    [5000, "いもほり職人"],
    [7999, "いもほり職人"],
    [8000, "いもほり名人"],
    [8999, "いもほり名人"],
    [9000, "いもほり仙人"],
    [9999, "いもほり仙人"],
    [10000, "いもほり神"],
    [20000, "いもほり神"],
  ] as const)
    assert.equal(getScoreRank(score).name, rank);
});

test("the home guide ranges include every score without gaps or overlaps", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(scoreRankRange), [
    "0〜999点",
    "1,000〜4,999点",
    "5,000〜7,999点",
    "8,000〜8,999点",
    "9,000〜9,999点",
    "10,000点以上",
  ]);
});
