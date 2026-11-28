/** Shared by the home guide and the game-over result. */
export const SCORE_RANKS = [
  {
    minScore: 0,
    name: "みならい農家",
    color: "#5D4037",
    desc: "まだまだこれから！",
  },
  {
    minScore: 1000,
    name: "いもほり農家",
    color: "#2E7D32",
    desc: "なかなかの腕前！",
  },
  {
    minScore: 5000,
    name: "いもほり職人",
    color: "#3F51B5",
    desc: "すごい！プロ顔負け！",
  },
  {
    minScore: 8000,
    name: "いもほり名人",
    color: "#9C27B0",
    desc: "すばらしい！名人の腕前！",
  },
  {
    minScore: 9000,
    name: "いもほり仙人",
    color: "#EF6C00",
    desc: "おいもを知りつくした仙人！",
  },
  {
    minScore: 10000,
    name: "いもほり神",
    color: "#FFB300",
    desc: "あなたこそが、いもほりの神！",
  },
] as const;

export function getScoreRank(score: number) {
  for (let i = SCORE_RANKS.length - 1; i >= 0; i--) {
    if (score >= SCORE_RANKS[i].minScore) return SCORE_RANKS[i];
  }
  return SCORE_RANKS[0];
}

export function scoreRankRange(index: number) {
  const start = SCORE_RANKS[index].minScore.toLocaleString("ja-JP");
  const next = SCORE_RANKS[index + 1];
  return next
    ? `${start}〜${(next.minScore - 1).toLocaleString("ja-JP")}点`
    : `${start}点以上`;
}
