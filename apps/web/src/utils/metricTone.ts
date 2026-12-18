import { NationState } from "@quoc-gia/shared";
import { METRIC_GUIDES, MetricKey } from "../data/metricGuide.js";

/**
 * Bốn trạng thái hiển thị của một con số:
 * - good: đang cải thiện hoặc ở mức tốt (xanh)
 * - acceptable: chấp nhận được (vàng)
 * - alarming: báo động (đỏ)
 * - neutral: không đổi so với quý trước, hoặc không có ngưỡng đánh giá (đen)
 */
export type MetricTone = "good" | "acceptable" | "alarming" | "neutral";

type HistoryKey = keyof NationState["history"][number];

/**
 * Ngưỡng được tính trên thang "hướng tốt": giá trị càng cao càng tốt.
 * Với chỉ số mà giảm mới là tốt (tham nhũng, lạm phát, nợ...), giá trị gốc
 * được nhân với `goodDirection` (-1) trước khi so sánh.
 */
const TONE_THRESHOLDS: Partial<Record<MetricKey, { alarming: number; good: number }>> = {
  treasury: { alarming: -10, good: 120 },
  gdp: { alarming: 700, good: 1150 },
  gdpGrowth: { alarming: 0, good: 3 },
  politicalCapital: { alarming: 8, good: 45 },
  stability: { alarming: 35, good: 65 },
  approval: { alarming: 38, good: 60 },
  ruleOfLaw: { alarming: 40, good: 75 },
  corruption: { alarming: -60, good: -20 },
  inflation: { alarming: -8, good: -1.5 },
  publicDebt: { alarming: -250, good: -60 },
  territory: { alarming: 40, good: 75 },
  diplomacy: { alarming: 40, good: 70 },
  combatPower: { alarming: 35, good: 70 },
  coreTech: { alarming: 30, good: 70 },
  nationalScore: { alarming: 350, good: 600 },
  taxRevenue: { alarming: -5, good: 25 },
  tradeBalance: { alarming: -15, good: 15 },
  fiscalNetBalance: { alarming: -15, good: 20 },
  commodityBalance: { alarming: -10, good: 5 },
  shortage: { alarming: -10, good: -1 },
  factionApproval: { alarming: 35, good: 65 },
  counterIntel: { alarming: 30, good: 70 },
  coupRisk: { alarming: -50, good: -15 },
  trueUnrest: { alarming: -60, good: -25 },
};

const HISTORY_KEYS: Partial<Record<MetricKey, HistoryKey>> = {
  treasury: "treasury",
  gdp: "gdp",
  gdpGrowth: "gdpGrowth",
  stability: "stability",
  approval: "approval",
  inflation: "inflation",
  nationalScore: "nationalScore",
  tradeBalance: "tradeBalance",
};

/** Giá trị của quý trước (snapshot cuối cùng trước quý hiện tại). */
export function previousMetricValue(
  nation: NationState,
  metric: MetricKey
): number | undefined {
  const key = HISTORY_KEYS[metric];
  if (!key || nation.history.length < 2) return undefined;
  const value = nation.history[nation.history.length - 2][key];
  return typeof value === "number" ? value : undefined;
}

/**
 * Chọn trạng thái màu cho một con số dựa trên ngưỡng tuyệt đối và chiều
 * thay đổi so với quý trước. Con số không đổi (sau khi làm tròn theo đơn vị
 * hiển thị) luôn dùng màu đen trung tính.
 */
export function toneForMetric(
  metric: MetricKey,
  current: number,
  previous?: number
): MetricTone {
  const thresholds = TONE_THRESHOLDS[metric];
  if (!thresholds || !Number.isFinite(current)) return "neutral";

  const guide = METRIC_GUIDES[metric];
  const oriented = guide.goodDirection * current;

  if (previous !== undefined && Number.isFinite(previous)) {
    const tolerance = 0.5 * Math.pow(10, -guide.valueDecimals);
    if (Math.abs(current - previous) <= tolerance) return "neutral";

    const orientedDelta = guide.goodDirection * (current - previous);
    if (orientedDelta > 0) return "good";
    if (oriented < thresholds.alarming) return "alarming";
    if (oriented >= thresholds.good) return "good";
    return "acceptable";
  }

  if (oriented >= thresholds.good) return "good";
  if (oriented < thresholds.alarming) return "alarming";
  return "acceptable";
}

const TONE_CLASSES: Record<MetricTone, string> = {
  good: "num-good",
  acceptable: "num-acceptable",
  alarming: "num-alarming",
  neutral: "num-neutral",
};

export function toneClass(tone: MetricTone): string {
  return TONE_CLASSES[tone];
}

/** Tiện ích: trả về class màu cho giá trị hiện tại của một chỉ số. */
export function metricToneClass(
  metric: MetricKey,
  current: number,
  previous?: number
): string {
  return toneClass(toneForMetric(metric, current, previous));
}
