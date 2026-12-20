import { INTERNATIONAL_ORGS, getInternationalOrgById } from "../data/internationalOrgs.js";
import {
  EthnicPolicyAction,
  InternationalOrgId,
  NationState,
  NationTurnOrders,
  ReligionPolicyAction,
} from "../schema/types.js";

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

const ETHNIC_IDS = ["kinh_do", "mien_nui", "hai_dao"] as const;
const RELIGION_IDS = ["thuan_nhien", "tin_nguong_dan_gian", "khai_sang"] as const;

export interface SocialTurnReport {
  joined: string[];
  left: string[];
  orgDues: number;
  carbonTax: number;
  socialProgramSpend: number;
  notesVi: string[];
}

export function ensureSocialState(n: NationState): void {
  if (!n.international) n.international = { memberships: [] };
  if (!Array.isArray(n.international.memberships)) n.international.memberships = [];
  if (!n.social) {
    n.social = {
      ethnicGroups: [
        { id: "kinh_do", nameVi: "Nhóm Kinh Đô", populationShare: 0.58, satisfaction: 62 },
        { id: "mien_nui", nameVi: "Nhóm Miền Núi", populationShare: 0.24, satisfaction: 58 },
        { id: "hai_dao", nameVi: "Nhóm Hải Đảo", populationShare: 0.18, satisfaction: 60 },
      ],
      religions: [
        { id: "thuan_nhien", nameVi: "Đạo Thuần Nhiên", populationShare: 0.46, satisfaction: 63 },
        { id: "tin_nguong_dan_gian", nameVi: "Tín ngưỡng Dân gian", populationShare: 0.34, satisfaction: 60 },
        { id: "khai_sang", nameVi: "Giáo hội Khai Sáng", populationShare: 0.20, satisfaction: 57 },
      ],
      lastEthnicPolicy: "balanced",
      lastReligionPolicy: "balanced",
    };
  }
  // backfill macro social fields for old saves
  const m = n.macro as any;
  if (typeof m.population !== "number") m.population = Math.max(5, Object.values(n.regions).reduce((a,r)=>a+(r.population||0),0)/1000);
  if (typeof m.populationGrowth !== "number") m.populationGrowth = 0.8;
  if (typeof m.fertilityRate !== "number") m.fertilityRate = 2.1;
  if (typeof m.education !== "number") m.education = 52;
  if (typeof m.pollution !== "number") m.pollution = 38;
  if (typeof m.gdpPerCapita !== "number") m.gdpPerCapita = Number((n.macro.gdp / Math.max(1, m.population)).toFixed(2));
  if (typeof m.ppp !== "number") m.ppp = Number((n.macro.gdp * 0.95).toFixed(1));
  const fr = n.economy.lastFiscalReport as any;
  if (typeof fr.internationalOrgDues !== "number") fr.internationalOrgDues = 0;
  if (typeof fr.carbonTax !== "number") fr.carbonTax = 0;
  if (typeof fr.socialProgramSpend !== "number") fr.socialProgramSpend = 0;
}

export function applyInternationalOrders(
  n: NationState,
  orders: NationTurnOrders | undefined,
  turn: number
): SocialTurnReport {
  ensureSocialState(n);
  const report: SocialTurnReport = { joined: [], left: [], orgDues: 0, carbonTax: 0, socialProgramSpend: 0, notesVi: [] };
  if (!orders || n.collapsed) return report;
  const joinedSet = new Set(n.international.memberships.map((m) => m.orgId));

  for (const orgId of orders.leaveInternationalOrgIds ?? []) {
    if (!joinedSet.has(orgId)) continue;
    const def = getInternationalOrgById(orgId);
    n.international.memberships = n.international.memberships.filter((m) => m.orgId !== orgId);
    joinedSet.delete(orgId);
    // leaving costs a bit of political capital and diplomacy
    n.resources.politicalCapital = clamp(n.resources.politicalCapital - 2, 0, 120);
    n.core.diplomacy = clamp(n.core.diplomacy - 1.5, 0, 100);
    report.left.push(def?.shortName ?? orgId);
  }

  for (const orgId of orders.joinInternationalOrgIds ?? []) {
    if (joinedSet.has(orgId)) continue;
    const def = getInternationalOrgById(orgId);
    if (!def) continue;
    if (n.resources.politicalCapital < def.joinPoliticalCost) {
      report.notesVi.push(`Không đủ vốn chính trị để gia nhập ${def.shortName}.`);
      continue;
    }
    n.resources.politicalCapital = clamp(n.resources.politicalCapital - def.joinPoliticalCost, 0, 120);
    n.international.memberships.push({ orgId, joinedTurn: turn });
    joinedSet.add(orgId);
    n.core.diplomacy = clamp(n.core.diplomacy + 1, 0, 100);
    report.joined.push(def.shortName);
  }

  // social/ethnic/religion policy choices (store for turn resolution)
  if (orders.ethnicPolicy) n.social.lastEthnicPolicy = orders.ethnicPolicy;
  if (orders.religionPolicy) n.social.lastReligionPolicy = orders.religionPolicy;

  return report;
}

function applyOrgEffects(n: NationState): { dues: number; notes: string[] } {
  let dues = 0;
  const notes: string[] = [];
  for (const m of n.international.memberships) {
    const def = getInternationalOrgById(m.orgId);
    if (!def) continue;
    dues += def.quarterlyTreasuryCost;
    n.resources.politicalCapital = clamp(n.resources.politicalCapital - def.quarterlyPoliticalCost, 0, 120);
    const e = def.effects;
    if (e.gdpGrowthDelta) n.macro.gdpGrowth = Number((n.macro.gdpGrowth + e.gdpGrowthDelta).toFixed(2));
    if (e.stabilityDelta) n.macro.stability = clamp(n.macro.stability + e.stabilityDelta, 0, 100);
    if (e.approvalDelta) n.macro.approval = clamp(n.macro.approval + e.approvalDelta, 0, 100);
    if (e.inflationDelta) n.macro.inflation = clamp(n.macro.inflation + e.inflationDelta, 0.1, 30);
    if (e.diplomacyDelta) n.core.diplomacy = clamp(n.core.diplomacy + e.diplomacyDelta, 0, 100);
    if (e.educationDelta) n.macro.education = clamp(n.macro.education + e.educationDelta, 0, 100);
    if (e.pollutionDelta) n.macro.pollution = clamp(n.macro.pollution + e.pollutionDelta, 0, 100);
    if (e.corruptionDelta) n.macro.corruption = clamp(n.macro.corruption + e.corruptionDelta, 0, 100);
    if (e.treasuryDelta) n.resources.treasury = Number((n.resources.treasury + e.treasuryDelta).toFixed(2));
    if (e.politicalCapitalDelta) n.resources.politicalCapital = clamp(n.resources.politicalCapital + e.politicalCapitalDelta, 0, 120);
    if (e.tradeBalanceDelta) n.macro.tradeBalance = Number((n.macro.tradeBalance + e.tradeBalanceDelta).toFixed(2));
    if (e.unrestDelta) n.macro.trueUnrest = clamp(n.macro.trueUnrest + e.unrestDelta, 0, 100);
    if (e.combatPowerDelta) n.security.combatPower = clamp(n.security.combatPower + e.combatPowerDelta, 10, 100);
  }
  // dues are accounted in fiscal report (economy resolve) to avoid double-deduction
  return { dues, notes };
}

function applySocialPrograms(n: NationState, orders: NationTurnOrders | undefined): { spend: number; notesVi: string[] } {
  let spend = 0;
  const notesVi: string[] = [];
  const sp = orders?.socialPrograms;
  if (sp?.familySupport) {
    spend += 2.5;
    n.macro.fertilityRate = clamp(n.macro.fertilityRate + 0.06, 0.8, 3.5);
    n.macro.approval = clamp(n.macro.approval + 0.6, 0, 100);
    n.macro.stability = clamp(n.macro.stability + 0.2, 0, 100);
    notesVi.push("Gói hỗ trợ gia đình: +tỷ lệ sinh/ủng hộ, nhưng tốn ngân sách.");
  }
  if (sp?.educationBoost) {
    spend += 3.0;
    n.macro.education = clamp(n.macro.education + 0.9, 0, 100);
    n.macro.gdpGrowth = Number((n.macro.gdpGrowth + 0.08).toFixed(2));
    n.macro.corruption = clamp(n.macro.corruption - 0.1, 0, 100);
    notesVi.push("Đầu tư giáo dục: +học vấn/năng suất dài hạn, nhưng tốn ngân sách.");
  }
  if (sp?.greenTransition) {
    spend += 2.8;
    n.macro.pollution = clamp(n.macro.pollution - 1.6, 0, 100);
    n.macro.gdpGrowth = Number((n.macro.gdpGrowth - 0.05).toFixed(2));
    n.macro.approval = clamp(n.macro.approval + 0.2, 0, 100);
    notesVi.push("Chuyển đổi xanh: -ô nhiễm/thuế carbon, nhưng chi phí chuyển đổi và giảm tăng trưởng ngắn hạn.");
  }
  // spend accounted in fiscal report (economy resolve)
  return { spend, notesVi };
}

function applyEthnicReligionPolicy(n: NationState): string[] {
  const notes: string[] = [];
  const ep = n.social.lastEthnicPolicy;
  const rp = n.social.lastReligionPolicy;
  const ethnic = n.social.ethnicGroups;
  const rel = n.social.religions;

  const adjustGroup = (groups: any[], favoredId: string | null, label: string) => {
    if (!favoredId) { // balanced small boost
      for (const g of groups) g.satisfaction = clamp(g.satisfaction + 0.1, 0, 100);
      return;
    }
    for (const g of groups) {
      if (g.id === favoredId) g.satisfaction = clamp(g.satisfaction + 1.6, 0, 100);
      else g.satisfaction = clamp(g.satisfaction - 1.0, 0, 100);
    }
    notes.push(`${label}: ưu tiên ${favoredId} (+hài lòng nhóm được ưu tiên, -hài lòng nhóm khác).`);
  };

  if (ep === "balanced") adjustGroup(ethnic as any[], null, "Dân tộc");
  else adjustGroup(ethnic as any[], ep.replace("support_", ""), "Dân tộc");

  if (rp === "balanced") adjustGroup(rel as any[], null, "Tôn giáo");
  else adjustGroup(rel as any[], rp.replace("support_", ""), "Tôn giáo");

  // tension penalty
  const minEth = Math.min(...ethnic.map((g) => g.satisfaction), 100);
  const minRel = Math.min(...rel.map((g) => g.satisfaction), 100);
  if (minEth < 35) {
    n.macro.stability = clamp(n.macro.stability - (35 - minEth) * 0.12, 0, 100);
    n.macro.trueUnrest = clamp(n.macro.trueUnrest + (35 - minEth) * 0.15, 0, 100);
    notes.push("Căng thẳng dân tộc cao làm giảm ổn định.");
  }
  if (minRel < 35) {
    n.macro.stability = clamp(n.macro.stability - (35 - minRel) * 0.1, 0, 100);
    n.macro.approval = clamp(n.macro.approval - (35 - minRel) * 0.08, 0, 100);
    notes.push("Căng thẳng tôn giáo cao làm giảm ổn định/ủng hộ.");
  }
  // neglect: if both balanced but satisfaction already low and no action, mild drift down
  return notes;
}

function applyPopulationEducationEnvironment(n: NationState): string[] {
  const notes: string[] = [];
  const m = n.macro;
  // fertility drifts toward replacement depending on welfare/approval/education
  const welfare = n.economy.programs.welfare;
  const targetFertility = 2.1 + (welfare - 0.02) * 4 + (m.approval - 50) * 0.003 - (m.education - 55) * 0.004;
  m.fertilityRate = clamp(m.fertilityRate + (targetFertility - m.fertilityRate) * 0.12, 0.8, 3.8);
  // population growth (quarterly, percent-like)
  m.populationGrowth = Number(clamp((m.fertilityRate - 2.1) * 0.45 + 0.15, -1.2, 2.5).toFixed(2));
  m.population = Number(clamp(m.population * (1 + m.populationGrowth / 400), 1, 5000).toFixed(2)); // quarterly

  // education influenced by spending
  const eduBudgetFactor = (n.economy.budget.finance - 100) * 0.002;
  m.education = clamp(m.education + eduBudgetFactor - m.corruption * 0.002 + (m.gdpPerCapita > 30 ? 0.05 : 0), 0, 100);

  // pollution: grows with GDP growth/industry, reduced by green program and UNFCCC
  const green = n.economy.programs.green;
  const pollutionPressure = Math.max(0, m.gdpGrowth) * 0.18 + 0.25 - green * 8;
  m.pollution = clamp(m.pollution + pollutionPressure, 0, 100);

  // carbon tax when pollution high (international climate pressure)
  let relief = 0;
  for (const mem of n.international.memberships) {
    const def = getInternationalOrgById(mem.orgId);
    relief = Math.max(relief, def?.climateTaxRelief ?? 0);
  }
  const over = Math.max(0, m.pollution - 55);
  const carbonTax = over > 0 ? Number((over * 0.08 * (1 - relief)).toFixed(2)) : 0;
  if (carbonTax > 0) {
    // carbon tax accounted in fiscal report (economy resolve)
    n.macro.approval = clamp(n.macro.approval - Math.min(0.6, carbonTax * 0.02), 0, 100);
    n.macro.gdpGrowth = Number((n.macro.gdpGrowth - Math.min(0.15, carbonTax * 0.01)).toFixed(2));
    notes.push(`Ô nhiễm cao (${m.pollution.toFixed(0)}): chịu thuế carbon quốc tế -${carbonTax.toFixed(2)} tỷ.`);
  }

  // education affects productivity/gdp growth small
  const eduEffect = (m.education - 50) * 0.003;
  m.gdpGrowth = Number(clamp(m.gdpGrowth + eduEffect, -15, 20).toFixed(2));
  // pollution feedback
  if (m.pollution > 70) {
    m.approval = clamp(m.approval - 0.4, 0, 100);
    m.stability = clamp(m.stability - 0.2, 0, 100);
  }

  // recompute gdp per capita & ppp
  m.gdpPerCapita = Number((m.gdp / Math.max(1, m.population)).toFixed(2));
  m.ppp = Number((m.gdp * (1 + (m.education - 50) / 220) * (1 - Math.max(0, m.inflation - 3) * 0.01)).toFixed(1));

  (n.economy.lastFiscalReport as any).carbonTax = carbonTax;
  return notes;
}

export function resolveSocialAndInternationalTurn(
  n: NationState,
  orders: NationTurnOrders | undefined,
  turn: number
): { report: SocialTurnReport } {
  ensureSocialState(n);
  const report = applyInternationalOrders(n, orders, turn);
  const prog = applySocialPrograms(n, orders);
  report.socialProgramSpend = prog.spend;
  report.notesVi.push(...prog.notesVi);

  const org = applyOrgEffects(n);
  report.orgDues = org.dues;

  const policyNotes = applyEthnicReligionPolicy(n);
  report.notesVi.push(...policyNotes);

  const envNotes = applyPopulationEducationEnvironment(n);
  report.notesVi.push(...envNotes);

  (n.economy.lastFiscalReport as any).internationalOrgDues = report.orgDues;
  (n.economy.lastFiscalReport as any).socialProgramSpend = report.socialProgramSpend;
  return { report };
}
