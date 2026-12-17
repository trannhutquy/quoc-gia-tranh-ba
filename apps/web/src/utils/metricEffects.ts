import {
  EventOptionEffect,
  FactionId,
  NationState,
} from "@quoc-gia/shared";
import {
  FACTION_LABELS_VI,
  METRIC_GUIDES,
  MetricKey,
} from "../data/metricGuide.js";

type ScalarEffectKey = Exclude<
  keyof EventOptionEffect,
  "factionApprovalDelta" | "setFlag"
>;

interface ScalarSpec {
  metric: MetricKey;
  read: (nation: NationState) => number;
  min?: number;
  max?: number;
}

const SCALAR_ORDER: ScalarEffectKey[] = [
  "treasuryDelta",
  "politicalCapitalDelta",
  "gdpGrowthDelta",
  "inflationDelta",
  "stabilityDelta",
  "approvalDelta",
  "corruptionDelta",
  "ruleOfLawDelta",
  "diplomacyDelta",
  "coreTechDelta",
  "combatPowerDelta",
  "territoryDelta",
  "trueUnrestDelta",
];

const SCALAR_SPECS: Record<ScalarEffectKey, ScalarSpec> = {
  treasuryDelta: {
    metric: "treasury",
    read: (n) => n.resources.treasury,
  },
  politicalCapitalDelta: {
    metric: "politicalCapital",
    read: (n) => n.resources.politicalCapital,
    min: 0,
    max: 120,
  },
  gdpGrowthDelta: {
    metric: "gdpGrowth",
    read: (n) => n.macro.gdpGrowth,
  },
  inflationDelta: {
    metric: "inflation",
    read: (n) => n.macro.inflation,
    min: 0.1,
    max: 25,
  },
  stabilityDelta: {
    metric: "stability",
    read: (n) => n.macro.stability,
    min: 0,
    max: 100,
  },
  approvalDelta: {
    metric: "approval",
    read: (n) => n.macro.approval,
    min: 0,
    max: 100,
  },
  corruptionDelta: {
    metric: "corruption",
    read: (n) => n.macro.corruption,
    min: 0,
    max: 100,
  },
  ruleOfLawDelta: {
    metric: "ruleOfLaw",
    read: (n) => n.core.ruleOfLaw,
    min: 0,
    max: 100,
  },
  diplomacyDelta: {
    metric: "diplomacy",
    read: (n) => n.core.diplomacy,
    min: 0,
    max: 100,
  },
  coreTechDelta: {
    metric: "coreTech",
    read: (n) => n.industrial.coreTech,
    min: 0,
    max: 100,
  },
  combatPowerDelta: {
    metric: "combatPower",
    read: (n) => n.security.combatPower,
    min: 10,
    max: 100,
  },
  territoryDelta: {
    metric: "territory",
    read: (n) => n.core.territory,
    min: 0,
    max: 100,
  },
  trueUnrestDelta: {
    metric: "trueUnrest",
    read: (n) => n.macro.trueUnrest,
    min: 0,
    max: 100,
  },
};

export interface EffectView {
  id: string;
  metric: MetricKey;
  label: string;
  delta: number;
  deltaText: string;
  beforeText: string;
  afterText: string;
  /** true nếu thay đổi có lợi cho người chơi. */
  beneficial: boolean;
  description: string;
  scale: string;
}

export interface EventEffectSummary {
  changes: EffectView[];
  /** Có cờ ẩn/lựa chọn mở khóa diễn biến về sau hay không. */
  hasHiddenOutcome: boolean;
}

function clampValue(value: number, min?: number, max?: number): number {
  if (min !== undefined && value < min) return min;
  if (max !== undefined && value > max) return max;
  return value;
}

function trimFixed(value: number, decimals: number): string {
  const fixed = value.toFixed(decimals);
  if (!fixed.includes(".")) return fixed;
  return fixed.replace(/0+$/, "").replace(/\.$/, "");
}

function formatValue(value: number, metric: MetricKey): string {
  const guide = METRIC_GUIDES[metric];
  return `${trimFixed(value, guide.valueDecimals)}${guide.valueSuffix}`;
}

function formatDelta(delta: number, metric: MetricKey): string {
  const guide = METRIC_GUIDES[metric];
  const sign = delta > 0 ? "+" : "-";
  const abs = trimFixed(Math.abs(delta), guide.deltaDecimals);
  return guide.unit ? `${sign}${abs} ${guide.unit}` : `${sign}${abs}`;
}

function buildEffectView(
  id: string,
  metric: MetricKey,
  label: string,
  delta: number,
  before: number,
  after: number
): EffectView {
  const guide = METRIC_GUIDES[metric];
  const beneficial =
    guide.goodDirection > 0 ? delta > 0 : delta < 0;
  return {
    id,
    metric,
    label,
    delta,
    deltaText: formatDelta(delta, metric),
    beforeText: formatValue(before, metric),
    afterText: formatValue(after, metric),
    beneficial,
    description: guide.description,
    scale: guide.scale,
  };
}

/**
 * Chuyển `effects` gốc của một phương án sự kiện thành các dòng thay đổi
 * dễ đọc cho người chơi, kèm ước tính giá trị trước/sau khi chọn.
 * Không làm thay đổi engine; chỉ mô phỏng cùng phép cộng + clamp.
 */
export function describeEventEffects(
  nation: NationState,
  effects: EventOptionEffect
): EventEffectSummary {
  const changes: EffectView[] = [];

  for (const key of SCALAR_ORDER) {
    const delta = effects[key];
    if (typeof delta !== "number" || !Number.isFinite(delta) || delta === 0) {
      continue;
    }
    const spec = SCALAR_SPECS[key];
    const guide = METRIC_GUIDES[spec.metric];
    const before = spec.read(nation);
    const after = clampValue(before + delta, spec.min, spec.max);
    changes.push(
      buildEffectView(
        key,
        spec.metric,
        guide.label,
        delta,
        before,
        after
      )
    );
  }

  if (effects.factionApprovalDelta) {
    for (const fid of Object.keys(effects.factionApprovalDelta) as FactionId[]) {
      const delta = effects.factionApprovalDelta[fid];
      if (typeof delta !== "number" || !Number.isFinite(delta) || delta === 0) {
        continue;
      }
      const faction = nation.factions[fid];
      if (!faction) continue;
      const before = faction.approval;
      const after = clampValue(before + delta, 0, 100);
      changes.push(
        buildEffectView(
          `faction-${fid}`,
          "factionApproval",
          `Ủng hộ ${FACTION_LABELS_VI[fid]}`,
          delta,
          before,
          after
        )
      );
    }
  }

  return {
    changes,
    hasHiddenOutcome: Boolean(effects.setFlag),
  };
}
