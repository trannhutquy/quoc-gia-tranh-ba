import { mulberry32 } from "../rng.js";
import { DiplomaticProposal, NationTurnOrders, WorldState } from "../schema/types.js";
import { applyDomesticOrders, resolveDomesticEconomy } from "./commoditiesAndEconomy.js";
import { resolveEspionage, resolveMilitaryCampaigns } from "./conflictAndEspionage.js";
import {
  EventMacroModifiers,
  refreshNextTurnEvents,
  resolveEventChoicesForNation,
} from "./eventResolver.js";
import { resolvePoliticsAndScoring } from "./politicsAndVictory.js";
import { resolveSocialAndInternationalTurn } from "./socialAndInternational.js";
import { canNationJoinBlocType, resolveBlocsAndTrade } from "./tradeAndBlocs.js";

export function canApplyProposal(
  world: WorldState,
  proposal: DiplomaticProposal
): { ok: boolean; reasonVi?: string } {
  if (proposal.type === "tradeDeal") {
    const { exporterId, importerId } = proposal.deal;
    if (!world.nations[exporterId] || !world.nations[importerId]) {
      return { ok: false, reasonVi: "Quốc gia tham gia hợp đồng không tồn tại." };
    }
    return { ok: true };
  }
  if (proposal.type === "blocInvite") {
    const bloc = world.blocs.find((b) => b.id === proposal.blocId);
    if (!bloc) return { ok: false, reasonVi: "Khối liên minh không còn tồn tại." };
    if (bloc.memberIds.includes(proposal.toNationId)) {
      return { ok: false, reasonVi: "Quốc gia đã là thành viên của khối." };
    }
    if (!canNationJoinBlocType(world, proposal.toNationId, bloc.type)) {
      return {
        ok: false,
        reasonVi: "Không thể gia nhập do đã tham gia một khối liên minh cùng tính chất.",
      };
    }
    return { ok: true };
  }
  const bloc = world.blocs.find((b) => b.id === proposal.blocId);
  if (!bloc || bloc.treasury < proposal.amount) {
    return { ok: false, reasonVi: "Quỹ liên minh không đủ ngân sách giải ngân." };
  }
  return { ok: true };
}

export function unlockEndlessWorld(world: WorldState): WorldState {
  let next = structuredClone(world);
  const wasFinished = next.calendar.isFinished;
  next.calendar.endlessMode = true;
  next.calendar.isFinished = false;
  if (wasFinished) {
    const nextTurn = next.calendar.turn + 1;
    next.calendar.turn = nextTurn;
    next.calendar.quarter = ((nextTurn - 1) % 4) + 1;
    next.calendar.year = Math.floor((nextTurn - 1) / 4) + 1;
    const rng = mulberry32(next.rngState);
    next = refreshNextTurnEvents(next, rng);
    next.rngState = rng.getState();
  }
  return next;
}

export function applyAcceptedProposal(
  world: WorldState,
  proposal: DiplomaticProposal
): WorldState {
  const next = structuredClone(world);
  const turn = next.calendar.turn;

  if (proposal.type === "tradeDeal") {
    const { exporterId, importerId, commodity, quantityPerTurn, unitPrice, durationTurns } =
      proposal.deal;
    if (!next.nations[exporterId] || !next.nations[importerId]) return next;

    next.tradeDeals.push({
      id: `deal_t${turn}_${next.tradeDeals.length + 1}_${exporterId}_${importerId}`,
      exporterId,
      importerId,
      commodity,
      quantityPerTurn,
      unitPrice,
      turnsRemaining: durationTurns,
      frozenByEmbargo: false,
    });

    next.globalLog.unshift({
      turn,
      category: "trade",
      text: `${next.nations[exporterId].setup.name} ký hợp đồng xuất khẩu ${quantityPerTurn} đơn vị ${commodity}/quý sang ${next.nations[importerId].setup.name}.`,
    });
  } else if (proposal.type === "blocInvite") {
    const bloc = next.blocs.find((b) => b.id === proposal.blocId);
    if (
      bloc &&
      !bloc.memberIds.includes(proposal.toNationId) &&
      canNationJoinBlocType(next, proposal.toNationId, bloc.type)
    ) {
      bloc.memberIds.push(proposal.toNationId);
      next.globalLog.unshift({
        turn,
        category: "diplomacy",
        text: `${next.nations[proposal.toNationId].setup.name} chính thức gia nhập liên minh "${bloc.name}".`,
      });
    }
  } else if (proposal.type === "blocAid") {
    const bloc = next.blocs.find((b) => b.id === proposal.blocId);
    const recipient = next.nations[proposal.toNationId];
    if (bloc && recipient && bloc.treasury >= proposal.amount) {
      bloc.treasury = Number((bloc.treasury - proposal.amount).toFixed(2));
      recipient.resources.treasury = Number(
        (recipient.resources.treasury + proposal.amount).toFixed(2)
      );
      next.globalLog.unshift({
        turn,
        category: "diplomacy",
        text: `Quỹ liên minh "${bloc.name}" giải ngân ${proposal.amount} tỷ cứu trợ ${recipient.setup.name}.`,
      });
    }
  }

  next.pendingProposals = next.pendingProposals.filter((p) => p.id !== proposal.id);
  return next;
}

export function resolveWorldTurn(
  world: WorldState,
  ordersByNation: Record<string, NationTurnOrders>
): WorldState {
  if (world.calendar.isFinished && !world.calendar.endlessMode) {
    return world;
  }

  let current = structuredClone(world);
  const rng = mulberry32(current.rngState);
  const turn = current.calendar.turn;
  const sortedIds = Object.keys(current.nations).sort();

  // Step 0: Resolve dilemma cards (defaulting missing choices to option 0) & apply domestic levers
  const eventModifiersByNation: Record<string, EventMacroModifiers> = {};
  for (const id of sortedIds) {
    const ord = ordersByNation[id];
    const evRes = resolveEventChoicesForNation(
      current.nations[id],
      ord?.eventChoices,
      turn
    );
    current.nations[id] = evRes.nation;
    eventModifiersByNation[id] = evRes.modifiers;
    current.nations[id] = applyDomesticOrders(current.nations[id], ord, rng, turn);
    const socialRes = resolveSocialAndInternationalTurn(current.nations[id], ord, turn);
    // function mutates nation state in place
    if (socialRes.report.joined.length > 0) {
      current.nations[id] .log.unshift({ turn, category: "diplomacy", text: `Gia nhập tổ chức quốc tế: ${socialRes.report.joined.join(", ")}.` });
    }
    if (socialRes.report.left.length > 0) {
      current.nations[id] .log.unshift({ turn, category: "diplomacy", text: `Rút khỏi tổ chức quốc tế: ${socialRes.report.left.join(", ")}.` });
    }
    for (const note of socialRes.report.notesVi.slice(0,2)) {
      const cat = note.includes("thuế carbon") ? "economy" : "policy";
      current.nations[id] .log.unshift({ turn, category: cat as any, text: note });
    }
  }

  // Step 1: Espionage & Counter-intelligence
  current = resolveEspionage(current, ordersByNation, rng);

  // Step 2: Border Campaigns & Naval Blockades
  const {
    world: afterMilitary,
    blockadedNations,
    reparationDeltas,
  } = resolveMilitaryCampaigns(current, ordersByNation, rng);
  current = afterMilitary;

  // Step 3: Alliances, Embargoes & Bilateral/Spot Commodity Trade
  const { world: afterTrade, tradeSummaries } = resolveBlocsAndTrade(
    current,
    ordersByNation,
    blockadedNations,
    reparationDeltas
  );
  current = afterTrade;

  // Step 4: Domestic Macro Economy, Shortages & Unicorns
  for (const id of sortedIds) {
    current.nations[id] = resolveDomesticEconomy(
      current.nations[id],
      tradeSummaries[id],
      rng,
      eventModifiersByNation[id]
    );
  }

  // Step 5: Cabinet, Factions, Regions, Elections, Collapse & Victory Scoring
  current = resolvePoliticsAndScoring(current, rng);

  // Step 6: Record history snapshots, advance calendar & draw next quarter events
  const nextTurn = turn + 1;
  const nextQuarter = ((nextTurn - 1) % 4) + 1;
  const nextYear = Math.floor((nextTurn - 1) / 4) + 1;
  const isFinished = !current.calendar.endlessMode && turn >= current.calendar.maxTurns;

  current.calendar = {
    ...current.calendar,
    turn: isFinished ? turn : nextTurn,
    year: isFinished ? current.calendar.year : nextYear,
    quarter: isFinished ? current.calendar.quarter : nextQuarter,
    isFinished,
  };

  for (const id of sortedIds) {
    const n = current.nations[id];
    n.history.push({
      turn: current.calendar.turn,
      gdp: n.macro.gdp,
      gdpGrowth: n.macro.gdpGrowth,
      inflation: n.macro.inflation,
      treasury: n.resources.treasury,
      stability: n.macro.stability,
      approval: n.macro.approval,
      nationalScore: n.macro.nationalScore,
      tradeBalance: n.macro.tradeBalance,
    });
    n.log = n.log.slice(0, 40);
  }
  current.globalLog = current.globalLog.slice(0, 50);
  current.pendingProposals = [];

  current = refreshNextTurnEvents(current, rng);
  current.rngState = rng.getState();

  return current;
}
