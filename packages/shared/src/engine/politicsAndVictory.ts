import { POLICY_CATALOG } from "../data/ministersAndLaws.js";
import { RngHandle } from "../rng.js";
import { FactionId, NationState, WorldState } from "../schema/types.js";

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function checkVictoryGoalForNation(nation: NationState, world: WorldState): boolean {
  if (nation.collapsed) return false;
  const allNations = Object.values(world.nations);
  const totalCount = allNations.length;
  const goal = nation.setup.victoryGoal;

  if (goal === "greatReformer") {
    const initialGdp = nation.history[0]?.gdp ?? nation.macro.gdp;
    const targetMult = world.calendar.maxTurns <= 16 ? 1.35 : 1.6;
    return (
      nation.core.ruleOfLaw >= 75 &&
      nation.macro.approval >= 65 &&
      nation.macro.gdp >= initialGdp * targetMult &&
      nation.macro.corruption <= 20 &&
      !nation.security.emergencyActive
    );
  }

  if (goal === "economicHegemon") {
    const maxGdp = Math.max(...allNations.map((n) => n.macro.gdp));
    const highCredit = nation.macro.creditRating === "AAA" || nation.macro.creditRating === "AA";
    return (
      nation.macro.gdp >= maxGdp &&
      nation.macro.tradeBalance > 0 &&
      nation.industrial.unicorns >= 3 &&
      highCredit
    );
  }

  if (goal === "blocLeader") {
    const ledBlocs = world.blocs.filter((b) => b.founderId === nation.id);
    const qualifiesBloc = ledBlocs.some((b) => {
      if (b.memberIds.length < Math.ceil(totalCount * 0.5)) return false;
      return b.memberIds.every((mId) => (world.nations[mId]?.macro.stability ?? 0) >= 50);
    });
    return qualifiesBloc && nation.core.diplomacy >= 80;
  }

  // ironSovereign
  const maxCombat = Math.max(...allNations.map((n) => n.security.combatPower));
  const allRegionsControlled = Object.values(nation.regions).every((r) => r.control >= 85);
  return (
    nation.macro.stability >= 80 &&
    nation.security.combatPower >= maxCombat &&
    nation.core.territory >= 95 &&
    allRegionsControlled
  );
}

function computeNationalScore(nation: NationState, world: WorldState): number {
  const initialGdp = nation.history[0]?.gdp ?? 900;
  const gdpRatioScore = clamp((nation.macro.gdp / initialGdp) * 140, 40, 260);
  const stabilityScore = nation.macro.stability * 1.4;
  const approvalScore = nation.macro.approval * 1.4;
  const ruleOfLawScore = nation.core.ruleOfLaw * 1.1;
  const techScore = nation.industrial.coreTech * 0.9 + nation.industrial.unicorns * 14;
  const militaryScore = nation.security.combatPower * 0.9;
  const blocBonus = world.blocs
    .filter((b) => b.memberIds.includes(nation.id))
    .reduce((acc, b) => acc + b.memberIds.length * 8, 0);

  const goalBonus = nation.goalAchieved ? 150 : 0;
  const collapsePenalty = nation.collapsed ? -280 : 0;

  const raw =
    gdpRatioScore +
    stabilityScore +
    approvalScore +
    ruleOfLawScore +
    techScore +
    militaryScore +
    blocBonus +
    goalBonus +
    collapsePenalty;

  return Math.round(clamp(raw, 0, 1000));
}

export function resolvePoliticsAndScoring(world: WorldState, rng: RngHandle): WorldState {
  const next = structuredClone(world);
  const turn = next.calendar.turn;

  for (const id of Object.keys(next.nations).sort()) {
    const n = next.nations[id];

    // Passive policy effects on governance/society/military
    let polRuleDelta = 0;
    let polCorrDelta = 0;
    let polAppDelta = 0;
    let polStabDelta = 0;
    let polDipDelta = 0;
    let polCombatDelta = 0;
    let polCounterIntelDelta = 0;
    let polMediaTrustDelta = 0;
    const polFactionDeltas: Partial<Record<FactionId, number>> = {};

    for (const polId of n.policies.enacted) {
      const def = POLICY_CATALOG.find((p) => p.id === polId);
      if (!def) continue;
      polRuleDelta += def.effects.ruleOfLawDelta ?? 0;
      polCorrDelta += def.effects.corruptionDelta ?? 0;
      polAppDelta += def.effects.approvalDelta ?? 0;
      polStabDelta += def.effects.stabilityDelta ?? 0;
      polDipDelta += def.effects.diplomacyDelta ?? 0;
      polCombatDelta += def.effects.combatPowerDelta ?? 0;
      polCounterIntelDelta += def.effects.counterIntelDelta ?? 0;
      polMediaTrustDelta += def.effects.mediaTrustDelta ?? 0;
      if (def.effects.factionApprovalDelta) {
        for (const [fKey, fVal] of Object.entries(def.effects.factionApprovalDelta)) {
          const fk = fKey as FactionId;
          polFactionDeltas[fk] = (polFactionDeltas[fk] ?? 0) + (fVal ?? 0) * 0.35;
        }
      }
    }

    // Political capital regeneration by regime
    const pcRegen =
      n.setup.regime === "oneParty"
        ? 6.2
        : 4.8 + (n.macro.approval - 50) * 0.05;
    n.resources.politicalCapital = Number(
      clamp(n.resources.politicalCapital + pcRegen, 0, 120).toFixed(1)
    );

    // Cabinet effects & loyalty drift
    let cabinetCorrDrift = 0;
    for (const min of Object.values(n.cabinet.ministers)) {
      min.tenureTurns += 1;
      cabinetCorrDrift += (min.corrupt - 18) * 0.025;
      const budgetVal = n.economy.budget[min.ministry];
      if (budgetVal < 85) {
        min.loyalty = clamp(min.loyalty - 4, 0, 100);
      } else if (budgetVal > 110) {
        min.loyalty = clamp(min.loyalty + 2, 0, 100);
      }
    }

    const jusMin = n.cabinet.ministers.justice;
    const defMin = n.cabinet.ministers.defense;
    const forMin = n.cabinet.ministers.foreign;

    n.core.ruleOfLaw = clamp(
      Number((n.core.ruleOfLaw + polRuleDelta * 0.4 + (jusMin.competence - 6) * 0.25).toFixed(2)),
      0,
      100
    );
    n.macro.corruption = clamp(
      Number(
        (
          n.macro.corruption +
          polCorrDelta * 0.45 +
          cabinetCorrDrift -
          (n.economy.budget.justice - 100) * 0.02
        ).toFixed(2)
      ),
      0,
      100
    );
    n.core.diplomacy = clamp(
      Number((n.core.diplomacy + polDipDelta * 0.4 + (forMin.competence - 6) * 0.25).toFixed(2)),
      0,
      100
    );
    n.security.combatPower = clamp(
      Number(
        (
          n.security.combatPower +
          polCombatDelta * 0.4 +
          (n.economy.budget.defense - 100) * 0.035 +
          (defMin.competence - 6) * 0.2
        ).toFixed(2)
      ),
      10,
      100
    );
    n.media.trust = clamp(
      Number((n.media.trust + polMediaTrustDelta * 0.4).toFixed(2)),
      5,
      100
    );
    n.security.counterIntel = clamp(
      Number((n.security.counterIntel + polCounterIntelDelta * 0.4).toFixed(2)),
      0,
      100
    );

    // Approval, stability & trueUnrest
    const econApprovalSignal =
      (n.macro.gdpGrowth - 2.8) * 0.65 -
      Math.max(0, n.macro.inflation - 3.5) * 0.75 +
      n.economy.programs.welfare * 35;
    n.macro.approval = clamp(
      Number((n.macro.approval + econApprovalSignal + polAppDelta * 0.4).toFixed(2)),
      0,
      100
    );

    // Regions drift
    let avgDiscontent = 0;
    const regionList = Object.values(n.regions);
    for (const reg of regionList) {
      const regDrift = (50 - n.macro.approval) * 0.06 - (n.economy.budget.interior - 100) * 0.03;
      reg.discontent = clamp(Number((reg.discontent + regDrift).toFixed(2)), 0, 100);
      if (reg.discontent > 65) {
        reg.control = clamp(Number((reg.control - 2.2).toFixed(2)), 10, 100);
      } else if (reg.discontent < 30) {
        reg.control = clamp(Number((reg.control + 1.0).toFixed(2)), 10, 100);
      }
      avgDiscontent += reg.discontent;
    }
    avgDiscontent /= Math.max(1, regionList.length);

    const regimeUnrestFactor =
      n.setup.regime === "oneParty" && n.macro.approval < 48 ? 1.8 : 0.6;
    n.macro.trueUnrest = clamp(
      Number(
        (
          n.macro.trueUnrest +
          (avgDiscontent - 32) * 0.08 +
          regimeUnrestFactor -
          n.economy.programs.welfare * 25
        ).toFixed(2)
      ),
      0,
      100
    );

    n.macro.stability = clamp(
      Number(
        (
          n.macro.stability +
          polStabDelta * 0.4 +
          (n.macro.approval - 50) * 0.07 -
          Math.max(0, n.macro.trueUnrest - 45) * 0.08
        ).toFixed(2)
      ),
      0,
      100
    );

    // Factions drift
    n.factions.military.approval = clamp(
      Number(
        (
          n.factions.military.approval +
          (n.economy.budget.defense - 100) * 0.06 +
          (polFactionDeltas.military ?? 0)
        ).toFixed(1)
      ),
      0,
      100
    );
    n.factions.bureaucracy.approval = clamp(
      Number(
        (
          n.factions.bureaucracy.approval +
          (n.economy.budget.interior - 100) * 0.04 +
          (polFactionDeltas.bureaucracy ?? 0)
        ).toFixed(1)
      ),
      0,
      100
    );
    n.factions.oligarchs.approval = clamp(
      Number(
        (
          n.factions.oligarchs.approval +
          (0.22 - n.economy.taxes.corporate) * 14 +
          (polFactionDeltas.oligarchs ?? 0)
        ).toFixed(1)
      ),
      0,
      100
    );
    n.factions.labor.approval = clamp(
      Number(
        (
          n.factions.labor.approval +
          n.economy.programs.welfare * 30 -
          Math.max(0, n.macro.inflation - 3.5) * 0.5 +
          (polFactionDeltas.labor ?? 0)
        ).toFixed(1)
      ),
      0,
      100
    );
    n.factions.middleClass.approval = clamp(
      Number(
        (
          n.factions.middleClass.approval +
          (n.core.ruleOfLaw - 50) * 0.05 +
          (n.macro.gdpGrowth - 3) * 0.4 +
          (polFactionDeltas.middleClass ?? 0)
        ).toFixed(1)
      ),
      0,
      100
    );

    n.security.coupRisk = clamp(
      Number(
        (
          (60 - n.factions.military.approval) * 0.55 +
          (55 - n.macro.stability) * 0.45 +
          (65 - defMin.loyalty) * 0.25
        ).toFixed(1)
      ),
      0,
      100
    );

    // Streak updates for collapse evaluation
    if (n.resources.treasury < 0 && n.macro.publicDebt > 1.8 * n.macro.gdp) {
      n.macro.bankruptStreak += 1;
    } else {
      n.macro.bankruptStreak = 0;
    }

    if (n.macro.approval < 15 && n.macro.trueUnrest > 85) {
      n.macro.lowApprovalStreak += 1;
    } else {
      n.macro.lowApprovalStreak = 0;
    }

    // Periodic General Election every 16 turns for democratic regimes
    if (
      !n.collapsed &&
      turn >= 16 &&
      turn % 16 === 0 &&
      (n.setup.regime === "presidential" || n.setup.regime === "parliamentary")
    ) {
      const electoralScore =
        n.macro.approval * 0.75 + n.media.trust * 0.15 + n.core.ruleOfLaw * 0.1;
      if (electoralScore < 38 && !n.security.emergencyActive) {
        n.collapsed = { turn, reason: "electionLoss" };
        n.isBot = true;
        n.log.unshift({
          turn,
          category: "election",
          text: `Chính phủ thất cử trong kỳ Tổng tuyển cử (Tín nhiệm cử tri chỉ đạt ${electoralScore.toFixed(1)}%). Chính phủ mới tiếp quản!`,
        });
        next.globalLog.unshift({
          turn,
          category: "election",
          text: `Đổi ngôi chính trị tại ${n.setup.name}: Chính quyền đương nhiệm thất bại trong kỳ Tổng tuyển cử.`,
        });
      } else {
        n.resources.politicalCapital = clamp(n.resources.politicalCapital + 22, 0, 120);
        n.macro.stability = clamp(n.macro.stability + 4, 0, 100);
        n.log.unshift({
          turn,
          category: "election",
          text: `Thắng lợi Tổng tuyển cử nhiệm kỳ mới (+22 Vốn Chính trị)!`,
        });
      }
    }

    // Early collapse checks (default, coup, revolution)
    if (!n.collapsed) {
      if (n.macro.bankruptStreak >= 3) {
        n.collapsed = { turn, reason: "default" };
        n.isBot = true;
        n.log.unshift({
          turn,
          category: "economy",
          text: "Quốc gia tuyên bố vỡ nợ toàn diện sau 3 quý kiệt quệ tài khóa. Chính phủ lâm thời tiếp quản!",
        });
        next.globalLog.unshift({
          turn,
          category: "economy",
          text: `Khủng hoảng tài chính: Chính phủ ${n.setup.name} sụp đổ do vỡ nợ công.`,
        });
      } else if (
        (n.macro.stability < 25 && n.factions.military.approval < 30) ||
        n.security.coupRisk >= 92
      ) {
        n.collapsed = { turn, reason: "coup" };
        n.isBot = true;
        n.log.unshift({
          turn,
          category: "military",
          text: "Thiết giáp tiến vào Thủ đô! Hội đồng Quân nhân đảo chính lật đổ chính phủ.",
        });
        next.globalLog.unshift({
          turn,
          category: "military",
          text: `Binh biến tại ${n.setup.name}: Quân đội đảo chính nắm quyền điều hành lâm thời.`,
        });
      } else if (n.macro.lowApprovalStreak >= 2) {
        n.collapsed = { turn, reason: "revolution" };
        n.isBot = true;
        n.log.unshift({
          turn,
          category: "event",
          text: "Biểu tình toàn quốc bùng nổ thành cách mạng đường phố, buộc Nội các từ chức!",
        });
        next.globalLog.unshift({
          turn,
          category: "event",
          text: `Chính biến đường phố tại ${n.setup.name} làm sụp đổ chính quyền đương nhiệm.`,
        });
      }
    }

    // Generate quarterly headline
    const headlineText =
      n.collapsed && n.collapsed.turn === turn
        ? `Biến động lịch sử tại ${n.setup.capital}: Chính quyền sụp đổ, ủy ban lâm thời lập lại trật tự!`
        : n.macro.gdpGrowth >= 4.5
          ? `Kinh tế ${n.setup.name} tăng tốc ấn tượng ở mức ${n.macro.gdpGrowth}%/năm.`
          : n.macro.inflation >= 6
            ? `Áp lực giá cả leo thang (${n.macro.inflation}%), người dân mong chờ gói bình ổn mới.`
            : `Hoạt động điều hành và thương mại của ${n.setup.name} duy trì ổn định trong Quý ${next.calendar.quarter}.`;

    n.media.headlines.unshift({
      id: `hl-${turn}-${rng.nextInt(100, 999)}`,
      outlet: "Nhật báo Quốc gia",
      text: headlineText,
      tone:
        n.collapsed && n.collapsed.turn === turn
          ? "urgent"
          : n.macro.gdpGrowth >= 4.5
            ? "praise"
            : n.macro.inflation >= 6
              ? "critical"
              : "neutral",
      turn,
    });
    n.media.headlines = n.media.headlines.slice(0, 8);
  }

  // Victory goal & National Score pass across all nations
  for (const id of Object.keys(next.nations).sort()) {
    const n = next.nations[id];
    n.goalAchieved = checkVictoryGoalForNation(n, next);
    n.macro.nationalScore = computeNationalScore(n, next);
  }

  return next;
}
