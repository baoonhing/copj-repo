export type RatingInfo = {
  score: number;
  rank: "đồng" | "bạc" | "vàng" | "kim cương";
  label: string;
  color: string;
};

/**
 * Returns formatted rating label and rank color based on star score:
 * 0 -> <1: đồng, 1 -> <2: bạc, 2 -> <4: vàng, 4 -> 5: kim cương.
 */
export function getRatingInfo(rawRating: number | string | null | undefined): RatingInfo {
  const parsed = rawRating != null ? Number(rawRating) : 0;
  const score = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;

  const fixed2 = score.toFixed(2);
  const scoreText = fixed2.endsWith(".00") ? score.toFixed(1) : fixed2;

  if (score >= 4) {
    return { score, rank: "kim cương", label: `${scoreText} (kim cương)`, color: "#38BDF8" };
  }
  if (score >= 2) {
    return { score, rank: "vàng", label: `${scoreText} (vàng)`, color: "#F59E0B" };
  }
  if (score >= 1) {
    return { score, rank: "bạc", label: `${scoreText} (bạc)`, color: "#9CA3AF" };
  }
  return { score, rank: "đồng", label: `${scoreText} (đồng)`, color: "#CD7F32" };
}
