import { MINISTER_POOL, POLICY_CATALOG } from "../data/ministersAndLaws.js";
import { RngHandle } from "../rng.js";
import {
  COMMODITY_IDS,
  CommodityId,
  CreditRating,
  NationState,
  NationTurnOrders,
} from "../schema/types.js";

export interface NationTradeSummary {
  exportRevenue: number;
  importCost: number;
  tariffRevenue: number;
  spotEmergencyCost: number;
  shortages: Record<CommodityId, number>;
  blocFdiBonus: number;
  reparationDelta: number;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function applyDomesticOrders(
  nation: NationState,
  orders: NationTurnOrders | undefined,
  rng: RngHandle,
  currentTurn: number
): NationState {
  if (!orders || nation.collapsed) return nation;
  const next = structuredClone(nation);

  if (orders.taxes) {
    if (orders.taxes.corporate !== undefined) {
      next.economy.taxes.corporate = clamp(orders.taxes.corporate, 0.05, 0.5);
    }
    if (orders.taxes.income !== undefined) {
      next.economy.taxes.income = clamp(orders.taxes.income, 0.05, 0.5);
    }
    if (orders.taxes.vat !== undefined) {
      next.economy.taxes.vat = clamp(orders.taxes.vat, 0.02, 0.25);
    }
    if (orders.taxes.property !== undefined) {
      next.economy.taxes.property = clamp(orders.taxes.property, 0.01, 0.2);
    }
  }

  if (orders.budget) {
    for (const key of ["finance", "interior", "defense", "justice", "foreign"] as const) {
      const val = orders.budget[key];
      if (val !== undefined) {
        next.economy.budget[key] = clamp(val, 50, 150);
      }
    }
  }

  if (orders.interestRate !== undefined) {
    next.economy.interestRate = clamp(orders.interestRate, 0.01, 0.15);
  }

  if (orders.programs) {
    for (const key of ["rd", "green", "welfare"] as const) {
      const val = orders.programs[key];
      if (val !== undefined) {
        next.economy.programs[key] = clamp(val, 0, 0.06);
      }
    }
  }

  if (orders.counterIntelDelta !== undefined) {
    const delta = clamp(orders.counterIntelDelta, -10, 15);
    if (delta > 0 && next.resources.treasury >= delta * 0.5) {
      next.resources.treasury = Number((next.resources.treasury - delta * 0.5).toFixed(2));
      next.security.counterIntel = clamp(next.security.counterIntel + delta, 0, 100);
    }
  }

  if (orders.enactPolicies) {
    for (const polId of orders.enactPolicies) {
      if (next.policies.enacted.includes(polId)) continue;
      const def = POLICY_CATALOG.find((p) => p.id === polId);
      if (!def) continue;
      if (next.resources.politicalCapital >= def.politicalCapitalCost) {
        next.resources.politicalCapital = Number(
          (next.resources.politicalCapital - def.politicalCapitalCost).toFixed(2)
        );
        next.policies.enacted.push(polId);
        next.log.unshift({
          turn: currentTurn,
          category: "policy",
          text: `Ban hành "${def.name}" (-${def.politicalCapitalCost} Vốn Chính trị).`,
        });
      }
    }
  }

  if (orders.repealPolicies) {
    for (const polId of orders.repealPolicies) {
      const idx = next.policies.enacted.indexOf(polId);
      if (idx >= 0 && next.resources.politicalCapital >= 4) {
        next.resources.politicalCapital = Number((next.resources.politicalCapital - 4).toFixed(2));
        next.policies.enacted.splice(idx, 1);
        const def = POLICY_CATALOG.find((p) => p.id === polId);
        next.log.unshift({
          turn: currentTurn,
          category: "policy",
          text: `Bãi bỏ "${def?.name ?? polId}".`,
        });
      }
    }
  }

  if (orders.ministerActions) {
    for (const act of orders.ministerActions) {
      const currentMin = next.cabinet.ministers[act.ministry];
      if (!currentMin) continue;
      if (act.action === "reward" && next.resources.treasury >= 5) {
        next.resources.treasury = Number((next.resources.treasury - 5).toFixed(2));
        currentMin.loyalty = clamp(currentMin.loyalty + 12, 0, 100);
      } else if (act.action === "replace" && next.resources.politicalCapital >= 8) {
        next.resources.politicalCapital = Number((next.resources.politicalCapital - 8).toFixed(2));
        const pool = MINISTER_POOL.filter(
          (m) => m.ministry === act.ministry && m.id !== currentMin.id
        );
        const picked =
          (act.replacementId && pool.find((m) => m.id === act.replacementId)) ||
          rng.pick(pool);
        next.cabinet.ministers[act.ministry] = { ...picked, tenureTurns: 0 };
        next.log.unshift({
          turn: currentTurn,
          category: "policy",
          text: `Bổ nhiệm ${picked.name} giữ chức ${picked.title}.`,
        });
      } else if (act.action === "purge" && next.resources.politicalCapital >= 10) {
        next.resources.politicalCapital = Number(
          (next.resources.politicalCapital - 10).toFixed(2)
        );
        const pool = MINISTER_POOL.filter(
          (m) => m.ministry === act.ministry && m.id !== currentMin.id
        );
        const picked = rng.pick(pool);
        next.cabinet.ministers[act.ministry] = {
          ...picked,
          loyalty: clamp(picked.loyalty + 10, 0, 100),
          tenureTurns: 0,
        };
        next.macro.corruption = clamp(next.macro.corruption - 3.5, 0, 100);
        next.core.ruleOfLaw = clamp(next.core.ruleOfLaw - 3, 0, 100);
        next.macro.stability = clamp(next.macro.stability + 3, 0, 100);
        next.log.unshift({
          turn: currentTurn,
          category: "policy",
          text: `Thanh trừng kỷ luật ${currentMin.name}, đưa ${picked.name} lên thay.`,
        });
      }
    }
  }

  if (orders.regionActions) {
    for (const rAct of orders.regionActions) {
      const reg = next.regions[rAct.regionId];
      if (!reg) continue;
      if (rAct.action === "invest" && next.resources.treasury >= 10) {
        next.resources.treasury = Number((next.resources.treasury - 10).toFixed(2));
        reg.development = clamp(reg.development + 7, 0, 100);
        reg.discontent = clamp(reg.discontent - 4, 0, 100);
        reg.baseOutput = Number((reg.baseOutput + 1.4).toFixed(2));
      } else if (rAct.action === "pacify" && next.resources.treasury >= 5) {
        next.resources.treasury = Number((next.resources.treasury - 5).toFixed(2));
        reg.control = clamp(reg.control + 9, 0, 100);
        reg.discontent = clamp(reg.discontent + 2, 0, 100);
        next.macro.approval = clamp(next.macro.approval - 1.5, 0, 100);
      } else if (rAct.action === "autonomy" && next.resources.politicalCapital >= 6) {
        next.resources.politicalCapital = Number((next.resources.politicalCapital - 6).toFixed(2));
        reg.discontent = clamp(reg.discontent - 9, 0, 100);
        reg.control = clamp(reg.control - 4, 0, 100);
        reg.development = clamp(reg.development + 4, 0, 100);
      }
    }
  }

  if (orders.emergencyToggle !== undefined && orders.emergencyToggle !== next.security.emergencyActive) {
    if (orders.emergencyToggle && next.resources.politicalCapital >= 12) {
      next.resources.politicalCapital = Number((next.resources.politicalCapital - 12).toFixed(2));
      next.security.emergencyActive = true;
      next.macro.stability = clamp(next.macro.stability + 8, 0, 100);
      next.core.ruleOfLaw = clamp(next.core.ruleOfLaw - 8, 0, 100);
      next.log.unshift({
        turn: currentTurn,
        category: "policy",
        text: "Ban bố Tình trạng Khẩn cấp trên toàn quốc.",
      });
    } else if (!orders.emergencyToggle) {
      next.security.emergencyActive = false;
      next.core.ruleOfLaw = clamp(next.core.ruleOfLaw + 4, 0, 100);
      next.log.unshift({
        turn: currentTurn,
        category: "policy",
        text: "Dỡ bỏ Tình trạng Khẩn cấp, khôi phục sinh hoạt hiến định.",
      });
    }
  }

  return next;
}

export function computeCommodityBalance(
  nation: NationState
): Record<CommodityId, { supply: number; demand: number; net: number }> {
  const policyBonuses: Record<CommodityId, number> = {
    food: 0,
    energy: 0,
    materials: 0,
    tech: 0,
    arms: 0,
  };

  for (const polId of nation.policies.enacted) {
    const def = POLICY_CATALOG.find((p) => p.id === polId);
    if (def?.effects.commoditySupplyBonus) {
      for (const cid of COMMODITY_IDS) {
        policyBonuses[cid] += def.effects.commoditySupplyBonus[cid] ?? 0;
      }
    }
  }

  const traitBonus: Partial<Record<CommodityId, number>> = {};
  if (nation.setup.startingTrait.includes("Cảng Biển")) {
    traitBonus.food = 3;
    traitBonus.tech = 2;
  } else if (nation.setup.startingTrait.includes("Bán dẫn")) {
    traitBonus.tech = 5;
  } else if (nation.setup.startingTrait.includes("Công nghiệp Nặng")) {
    traitBonus.materials = 4;
    traitBonus.arms = 4;
  } else if (nation.setup.startingTrait.includes("Dầu khí")) {
    traitBonus.energy = 6;
  } else if (nation.setup.startingTrait.includes("Nông Sản")) {
    traitBonus.food = 6;
  } else if (nation.setup.startingTrait.includes("Đất Hiếm")) {
    traitBonus.materials = 5;
    traitBonus.energy = 3;
  }

  const result = {} as Record<CommodityId, { supply: number; demand: number; net: number }>;

  for (const cid of COMMODITY_IDS) {
    let supply = 3 + policyBonuses[cid] + (traitBonus[cid] ?? 0);
    for (const reg of Object.values(nation.regions)) {
      if (reg.specialty === cid) {
        const controlFactor = 0.55 + 0.45 * (reg.control / 100);
        const devFactor = 0.72 + 0.5 * (reg.development / 100);
        supply += reg.baseOutput * controlFactor * devFactor;
      }
    }
    if (cid === "tech") {
      supply += nation.industrial.coreTech * 0.14 + nation.industrial.unicorns * 1.5;
    }
    if (cid === "arms") {
      supply += (nation.economy.budget.defense / 100) * 3.5;
    }

    const gdp = nation.macro.gdp;
    const demand =
      cid === "food"
        ? gdp * 0.02 + nation.core.population * 0.18
        : cid === "energy"
          ? gdp * 0.022 + nation.industrial.coreTech * 0.08
          : cid === "materials"
            ? gdp * 0.019
            : cid === "tech"
              ? gdp * 0.015 + nation.industrial.unicorns * 1.0
              : nation.security.combatPower * 0.23 + (nation.economy.budget.defense / 100) * 2.5;

    const roundedSupply = Number(Math.max(1, supply).toFixed(1));
    const roundedDemand = Number(Math.max(1, demand).toFixed(1));
    result[cid] = {
      supply: roundedSupply,
      demand: roundedDemand,
      net: Number((roundedSupply - roundedDemand).toFixed(1)),
    };
  }

  return result;
}

function deriveCreditRating(debtToGdp: number, stability: number): CreditRating {
  if (debtToGdp < 0.35 && stability >= 75) return "AAA";
  if (debtToGdp < 0.55 && stability >= 65) return "AA";
  if (debtToGdp < 0.75 && stability >= 55) return "A";
  if (debtToGdp < 1.0 && stability >= 45) return "BBB";
  if (debtToGdp < 1.3 && stability >= 35) return "BB";
  if (debtToGdp < 1.65) return "B";
  return "CCC";
}

export function resolveDomesticEconomy(
  nation: NationState,
  tradeSummary: NationTradeSummary,
  rng: RngHandle,
  eventModifiers?: { gdpGrowthDelta?: number; inflationDelta?: number }
): NationState {
  const next = structuredClone(nation);
  const { taxes, budget, interestRate, programs } = next.economy;
  const finMin = next.cabinet.ministers.finance;

  // Laffer curve tax efficiency
  const corpEff = taxes.corporate > 0.32 ? 1 - (taxes.corporate - 0.32) * 1.4 : 1;
  const incEff = taxes.income > 0.32 ? 1 - (taxes.income - 0.32) * 1.3 : 1;
  const rawTax =
    next.macro.gdp *
    0.045 *
    (taxes.corporate * 2.1 * corpEff +
      taxes.income * 1.8 * incEff +
      taxes.vat * 2.4 +
      taxes.property * 1.5);

  const finCompetenceMult = 0.92 + finMin.competence * 0.015;
  const taxRevenue = Number((rawTax * finCompetenceMult).toFixed(2));
  const corruptionLeak = Number(
    (taxRevenue * (next.macro.corruption / 100) * 0.28).toFixed(2)
  );

  const avgBudgetMult =
    (budget.finance + budget.interior + budget.defense + budget.justice + budget.foreign) /
    500;
  const ministrySpend = Number((next.macro.gdp * 0.028 * avgBudgetMult).toFixed(2));

  let policyQuarterlyCost = 0;
  let policyGrowthDelta = 0;
  let policyInflationDelta = 0;
  let policyTechDelta = 0;
  let policyPollutionDelta = 0;
  let policyEducationDelta = 0;
  let policyFertilityDelta = 0;
  for (const polId of next.policies.enacted) {
    const def = POLICY_CATALOG.find((p) => p.id === polId);
    if (!def) continue;
    policyQuarterlyCost += def.quarterlyCost;
    policyGrowthDelta += def.effects.gdpGrowthDelta ?? 0;
    policyInflationDelta += def.effects.inflationDelta ?? 0;
    policyTechDelta += def.effects.coreTechDelta ?? 0;
    policyPollutionDelta += (def.effects as any).pollutionDelta ?? 0;
    policyEducationDelta += (def.effects as any).educationDelta ?? 0;
    policyFertilityDelta += (def.effects as any).fertilityDelta ?? 0;
  }

  const programSpend = Number(
    (
      next.macro.gdp * (programs.rd + programs.green + programs.welfare) * 0.45 +
      policyQuarterlyCost
    ).toFixed(2)
  );
  const debtInterest = Number(
    (next.macro.publicDebt * (interestRate * 0.32)).toFixed(2)
  );

  const tradeNetRevenue = Number(
    (
      tradeSummary.exportRevenue -
      tradeSummary.importCost -
      tradeSummary.spotEmergencyCost
    ).toFixed(2)
  );

  const socialProgramSpend = Number(((nation.economy.lastFiscalReport as any).socialProgramSpend ?? 0).toFixed(2));
  const internationalOrgDues = Number(((nation.economy.lastFiscalReport as any).internationalOrgDues ?? 0).toFixed(2));
  const carbonTax = Number(((nation.economy.lastFiscalReport as any).carbonTax ?? 0).toFixed(2));

  const netBalance = Number(
    (
      taxRevenue -
      corruptionLeak +
      tradeNetRevenue +
      tradeSummary.tariffRevenue +
      tradeSummary.reparationDelta -
      ministrySpend -
      programSpend -
      socialProgramSpend -
      internationalOrgDues -
      carbonTax -
      debtInterest
    ).toFixed(2)
  );

  next.economy.lastFiscalReport = {
    taxRevenue,
    tradeNetRevenue,
    tariffRevenue: Number(tradeSummary.tariffRevenue.toFixed(2)),
    corruptionLeak,
    ministrySpend,
    programSpend,
    debtInterest,
    netBalance,
    internationalOrgDues,
    carbonTax,
    socialProgramSpend,
  } as any;

  next.resources.treasury = Number((next.resources.treasury + netBalance).toFixed(2));
  next.macro.tradeBalance = Number(
    (tradeSummary.exportRevenue - tradeSummary.importCost - tradeSummary.spotEmergencyCost).toFixed(2)
  );

  if (netBalance < 0) {
    next.macro.deficitStreak += 1;
    next.macro.publicDebt = Number(
      (next.macro.publicDebt + Math.abs(netBalance) * 0.85).toFixed(2)
    );
  } else {
    next.macro.deficitStreak = 0;
    next.macro.publicDebt = Number(
      Math.max(0, next.macro.publicDebt - netBalance * 0.35).toFixed(2)
    );
  }

  // Shortage penalties across the 5 commodities
  const sh = tradeSummary.shortages;
  for (const cid of COMMODITY_IDS) {
    next.commodities[cid].shortage = Number((sh[cid] ?? 0).toFixed(1));
  }

  const energyPenalty = sh.energy * 0.14;
  const materialsPenalty = sh.materials * 0.08;
  const foodInflationSpike = sh.food * 0.16;

  // FDI & CoreTech update
  next.industrial.fdiStock = Number(
    Math.max(
      10,
      next.industrial.fdiStock +
        (next.core.ruleOfLaw - 45) * 0.08 +
        tradeSummary.blocFdiBonus -
        sh.energy * 0.35
    ).toFixed(1)
  );

  const techGain =
    programs.rd * 45 +
    policyTechDelta * 0.45 +
    (finMin.ideology === "TECHNOCRAT" ? 0.5 : 0) -
    sh.tech * 0.12;
  next.industrial.coreTech = clamp(
    Number((next.industrial.coreTech + techGain).toFixed(2)),
    5,
    100
  );

  // policy side-effects (catalog): education/pollution/fertility have trade-offs
  next.macro.education = clamp(next.macro.education + policyEducationDelta * 0.25 + programs.rd * 1.5, 0, 100);
  next.macro.pollution = clamp(next.macro.pollution + policyPollutionDelta * 0.25 + Math.max(0, next.macro.gdpGrowth) * 0.08 - (next.industrial.coreTech - 40) * 0.01, 0, 100);
  next.macro.fertilityRate = clamp(next.macro.fertilityRate + policyFertilityDelta * 0.05, 0.8, 5.5);

  if (
    next.industrial.coreTech >= 52 &&
    programs.rd >= 0.02 &&
    sh.tech === 0 &&
    rng.next() < 0.24
  ) {
    next.industrial.unicorns += 1;
    const suffixes = ["Semi", "AI", "Bio", "Cloud", "Quantum", "Robotics"];
    const newName = `${next.setup.capital} ${suffixes[next.industrial.unicorns % suffixes.length]} #${next.industrial.unicorns}`;
    next.industrial.unicornNames.push(newName);
  }

  // GDP Growth & Inflation
  const taxDrag =
    (taxes.corporate - 0.2) * 5.5 +
    (taxes.income - 0.18) * 3.5 +
    (interestRate - 0.05) * 14;
  const baseGrowth =
    3.1 +
    programs.rd * 28 +
    programs.green * 12 +
    policyGrowthDelta +
    (eventModifiers?.gdpGrowthDelta ?? 0) +
    (finMin.competence - 6) * 0.16 +
    tradeSummary.blocFdiBonus * 0.08 -
    taxDrag -
    energyPenalty -
    materialsPenalty;

  next.macro.gdpGrowth = Number(clamp(baseGrowth, -6.5, 12.5).toFixed(2));
  next.macro.gdp = Number(
    Math.max(120, next.macro.gdp * (1 + next.macro.gdpGrowth / 400)).toFixed(1)
  );

  const rawInflation =
    2.6 +
    next.macro.gdpGrowth * 0.24 -
    (interestRate - 0.05) * 32 +
    foodInflationSpike +
    policyInflationDelta +
    (eventModifiers?.inflationDelta ?? 0);
  next.macro.inflation = Number(clamp(rawInflation, 0.2, 24).toFixed(2));

  if (sh.food > 0) {
    next.macro.approval = clamp(
      Number((next.macro.approval - sh.food * 0.32).toFixed(2)),
      0,
      100
    );
  }
  if (sh.arms > 0) {
    next.security.combatPower = clamp(
      Number((next.security.combatPower - sh.arms * 0.35).toFixed(2)),
      10,
      100
    );
  }

  const debtRatio = next.macro.publicDebt / Math.max(1, next.macro.gdp);
  next.macro.creditRating = deriveCreditRating(debtRatio, next.macro.stability);

  return next;
}
