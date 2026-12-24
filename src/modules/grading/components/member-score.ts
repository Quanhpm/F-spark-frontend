import type { GradeModerationSetting } from "../types";

export function formatMatrixScore(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;

  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 4,
    minimumFractionDigits: 0,
  }).format(value);
}

function round(value: number) {
  return Math.round((value + Number.EPSILON) * 10_000) / 10_000;
}

/** Accepts "0.5", "+0,5" and "-1"; an empty field means no adjustment. Null when not allowed. */
export function parseAdjustment(raw: string, maxScore: number): number | null {
  const text = raw.trim().replace(",", ".").replace("−", "-");
  if (!text) return 0;
  if (!/^[+-]?\d+(\.\d{1,2})?$/.test(text)) return null;
  const value = Number(text);
  return Math.abs(value) <= maxScore ? value || 0 : null;
}

export function moderateGroupScore(groupScore: number, moderation: GradeModerationSetting, maxScore: number) {
  const moderated =
    moderation.type === "PERCENT"
      ? (groupScore * moderation.value) / 100
      : groupScore - (moderation.value * maxScore) / 10;
  return round(Math.max(0, moderated));
}

/** Preview of the score the server calculates: the member's share of the group score, plus the adjustment. */
export function calculateMemberScore(groupScore: number, percent: number, adjustment: number, maxScore: number) {
  const raw = round((groupScore * percent) / 100 + adjustment);
  // Only an adjustment can take the score out of range.
  const score = adjustment === 0 ? raw : Math.min(maxScore, Math.max(0, raw));
  return { limited: score !== raw, score };
}

/** "8 × 80% + 0.5 = 6.9", with a note when the result was cut to the allowed range. */
export function describeMemberScore(groupScore: number, percent: number, adjustment: number, maxScore: number) {
  const { limited, score } = calculateMemberScore(groupScore, percent, adjustment, maxScore);
  const sign = adjustment < 0 ? "−" : "+";
  return {
    formula: `${formatMatrixScore(groupScore)} × ${formatMatrixScore(percent)}%${
      adjustment === 0 ? "" : ` ${sign} ${formatMatrixScore(Math.abs(adjustment))}`
    } =`,
    note: limited ? (score === 0 ? "cannot go below 0" : `capped at ${formatMatrixScore(maxScore)}`) : null,
    score: formatMatrixScore(score),
  };
}
