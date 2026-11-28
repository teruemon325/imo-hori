export const BEST_SCORE_KEY = "imo-hori:best-score";

type ScoreStorage = Pick<Storage, "getItem" | "setItem">;
const browserStorage = () => window.localStorage;

function parseScore(raw: string | null): number | null {
  if (raw === null || !/^\d+$/.test(raw)) return null;
  const score = Number(raw);
  return Number.isSafeInteger(score) ? score : null;
}

export function loadBestScore(getStorage: () => ScoreStorage = browserStorage) {
  try {
    return parseScore(getStorage().getItem(BEST_SCORE_KEY));
  } catch {
    return null;
  }
}

export function saveBestScore(
  score: number,
  previousBest: number | null,
  getStorage: () => ScoreStorage = browserStorage,
) {
  let bestScore = Math.max(score, previousBest ?? 0);
  try {
    const storage = getStorage();
    // Read again so a lower result cannot overwrite a record set in another tab.
    bestScore = Math.max(bestScore, parseScore(storage.getItem(BEST_SCORE_KEY)) ?? 0);
    storage.setItem(BEST_SCORE_KEY, String(bestScore));
    return { bestScore, saved: true };
  } catch {
    return { bestScore, saved: false };
  }
}
