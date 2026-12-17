import {
  BlocType,
  COMMODITY_IDS,
  CommodityId,
  makeRelationKey,
  NationTurnOrders,
  WorldState,
} from "../schema/types.js";
import { computeCommodityBalance, NationTradeSummary } from "./commoditiesAndEconomy.js";

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function canNationJoinBlocType(
  world: WorldState,
  nationId: string,
  targetType: BlocType
): boolean {
  const currentBlocs = world.blocs.filter((b) => b.memberIds.includes(nationId));
  const hasTrade = currentBlocs.some(
    (b) => b.type === "tradeBloc" || b.type === "grandAlliance"
  );
  const hasDefense = currentBlocs.some(
    (b) => b.type === "defensePact" || b.type === "grandAlliance"
  );

  if (targetType === "tradeBloc") return !hasTrade;
  if (targetType === "defensePact") return !hasDefense;
  return !hasTrade && !hasDefense;
}

function shareTradeBloc(world: WorldState, a: string, b: string): boolean {
  return world.blocs.some(
    (bl) =>
      (bl.type === "tradeBloc" || bl.type === "grandAlliance") &&
      bl.memberIds.includes(a) &&
      bl.memberIds.includes(b)
  );
}

function isPairEmbargoed(world: WorldState, a: string, b: string): boolean {
  const rel = world.relations[makeRelationKey(a, b)];
  if (rel && rel.embargoedBy.length > 0) return true;
  for (const bl of world.blocs) {
    if (bl.memberIds.includes(a) && bl.embargoTargets.includes(b)) return true;
    if (bl.memberIds.includes(b) && bl.embargoTargets.includes(a)) return true;
  }
  return false;
}

function countEmbargoersAgainst(world: WorldState, targetId: string): number {
  const embargoers = new Set<string>();
  for (const otherId of Object.keys(world.nations)) {
    if (otherId === targetId) continue;
    const rel = world.relations[makeRelationKey(otherId, targetId)];
    if (rel?.embargoedBy.includes(otherId)) {
      embargoers.add(otherId);
    }
  }
  for (const bl of world.blocs) {
    if (bl.embargoTargets.includes(targetId)) {
      for (const mId of bl.memberIds) {
        if (mId !== targetId) embargoers.add(mId);
      }
    }
  }
  return embargoers.size;
}

export function resolveBlocsAndTrade(
  world: WorldState,
  ordersByNation: Record<string, NationTurnOrders>,
  blockadedNations: Set<string>,
  reparationDeltas: Record<string, number>
): {
  world: WorldState;
  tradeSummaries: Record<string, NationTradeSummary>;
} {
  const next = structuredClone(world);
  const turn = next.calendar.turn;
  const sortedIds = Object.keys(next.nations).sort();

  // 1. Leave / Create / Join Blocs + Tariffs + Embargoes
  for (const nationId of sortedIds) {
    const nation = next.nations[nationId];
    const ord = ordersByNation[nationId];
    if (!ord || nation.collapsed) continue;

    if (ord.leaveBlocId) {
      const bl = next.blocs.find((b) => b.id === ord.leaveBlocId);
      if (bl && bl.memberIds.includes(nationId)) {
        bl.memberIds = bl.memberIds.filter((m) => m !== nationId);
        if (bl.founderId === nationId && bl.memberIds.length > 0) {
          bl.founderId = bl.memberIds[0];
        }
      }
    }

    if (ord.createBloc && canNationJoinBlocType(next, nationId, ord.createBloc.type)) {
      if (nation.resources.politicalCapital >= 15 && nation.resources.treasury >= 20) {
        nation.resources.politicalCapital = Number(
          (nation.resources.politicalCapital - 15).toFixed(2)
        );
        nation.resources.treasury = Number((nation.resources.treasury - 20).toFixed(2));
        const newBlocId = `bloc_t${turn}_${nationId}`;
        next.blocs.push({
          id: newBlocId,
          name: ord.createBloc.name.trim(),
          type: ord.createBloc.type,
          founderId: nationId,
          memberIds: [nationId],
          treasury: 20,
          embargoTargets: [],
        });
        next.globalLog.unshift({
          turn,
          category: "diplomacy",
          text: `${nation.setup.name} chính thức sáng lập liên minh "${ord.createBloc.name.trim()}".`,
        });
      }
    }

    if (ord.joinBlocId) {
      const targetBloc = next.blocs.find((b) => b.id === ord.joinBlocId);
      if (
        targetBloc &&
        !targetBloc.memberIds.includes(nationId) &&
        canNationJoinBlocType(next, nationId, targetBloc.type)
      ) {
        targetBloc.memberIds.push(nationId);
        next.globalLog.unshift({
          turn,
          category: "diplomacy",
          text: `${nation.setup.name} gia nhập khối "${targetBloc.name}".`,
        });
      }
    }

    if (ord.blocContribution) {
      const bl = next.blocs.find((b) => b.id === ord.blocContribution?.blocId);
      const amt = ord.blocContribution.amount;
      if (
        bl &&
        Number.isFinite(amt) &&
        amt > 0 &&
        bl.memberIds.includes(nationId) &&
        nation.resources.treasury >= amt
      ) {
        nation.resources.treasury = Number((nation.resources.treasury - amt).toFixed(2));
        bl.treasury = Number((bl.treasury + amt).toFixed(2));
      }
    }

    if (ord.blocAidGrant) {
      const bl = next.blocs.find((b) => b.id === ord.blocAidGrant?.blocId);
      const recipient = next.nations[ord.blocAidGrant.recipientNationId];
      const amt = ord.blocAidGrant.amount;
      if (
        bl &&
        Number.isFinite(amt) &&
        amt > 0 &&
        bl.founderId === nationId &&
        recipient &&
        bl.memberIds.includes(recipient.id) &&
        bl.treasury >= amt
      ) {
        bl.treasury = Number((bl.treasury - amt).toFixed(2));
        recipient.resources.treasury = Number((recipient.resources.treasury + amt).toFixed(2));
      }
    }

    if (ord.collectiveEmbargoTarget) {
      const bl = next.blocs.find((b) => b.id === ord.collectiveEmbargoTarget?.blocId);
      const tId = ord.collectiveEmbargoTarget.targetNationId;
      if (
        bl &&
        bl.memberIds.includes(nationId) &&
        !bl.memberIds.includes(tId) &&
        next.nations[tId] &&
        !bl.embargoTargets.includes(tId)
      ) {
        bl.embargoTargets.push(tId);
        next.globalLog.unshift({
          turn,
          category: "diplomacy",
          text: `Khối "${bl.name}" thông qua Nghị quyết Cấm vận Tập thể đối với ${next.nations[tId].setup.name}!`,
        });
      }
    }

    if (ord.tariffUpdates) {
      for (const [otherId, rate] of Object.entries(ord.tariffUpdates)) {
        if (otherId === nationId || !next.nations[otherId]) continue;
        const rel = next.relations[makeRelationKey(nationId, otherId)];
        if (rel) {
          rel.tariffs[nationId] = clamp(rate, 0, 0.3);
        }
      }
    }

    if (ord.revokeEmbargoTargets) {
      for (const targetId of ord.revokeEmbargoTargets) {
        const rel = next.relations[makeRelationKey(nationId, targetId)];
        if (rel) {
          rel.embargoedBy = rel.embargoedBy.filter((id) => id !== nationId);
        }
      }
    }

    if (ord.embargoTargets) {
      for (const targetId of ord.embargoTargets) {
        if (targetId === nationId || !next.nations[targetId]) continue;
        const rel = next.relations[makeRelationKey(nationId, targetId)];
        if (rel && !rel.embargoedBy.includes(nationId)) {
          rel.embargoedBy.push(nationId);
          rel.relation = clamp(rel.relation - 16, -100, 100);
          rel.tension = clamp(rel.tension + 12, 0, 100);
        }
      }
    }
  }

  // Remove empty blocs and apply grandAlliance quarterly upkeep (5B into bloc treasury)
  next.blocs = next.blocs.filter((b) => b.memberIds.length > 0);
  for (const bl of next.blocs) {
    if (bl.type === "grandAlliance") {
      for (const mId of bl.memberIds) {
        const member = next.nations[mId];
        if (member && !member.collapsed) {
          member.resources.treasury = Number((member.resources.treasury - 3).toFixed(2));
          bl.treasury = Number((bl.treasury + 3).toFixed(2));
        }
      }
    }
  }

  // 2. Initialize commodity supply/demand and trade summaries
  const availableSupply: Record<string, Record<CommodityId, number>> = {};
  const tradeSummaries: Record<string, NationTradeSummary> = {};

  for (const nationId of sortedIds) {
    const n = next.nations[nationId];
    const bal = computeCommodityBalance(n);
    availableSupply[nationId] = {} as Record<CommodityId, number>;
    for (const cid of COMMODITY_IDS) {
      n.commodities[cid] = {
        supply: bal[cid].supply,
        demand: bal[cid].demand,
        imported: 0,
        exported: 0,
        shortage: 0,
      };
      availableSupply[nationId][cid] = bal[cid].supply;
    }

    const tradeBlocCount = next.blocs.filter(
      (b) =>
        (b.type === "tradeBloc" || b.type === "grandAlliance") &&
        b.memberIds.includes(nationId) &&
        b.memberIds.length >= 2
    ).length;

    tradeSummaries[nationId] = {
      exportRevenue: 0,
      importCost: 0,
      tariffRevenue: 0,
      spotEmergencyCost: 0,
      shortages: { food: 0, energy: 0, materials: 0, tech: 0, arms: 0 },
      blocFdiBonus: tradeBlocCount > 0 ? 2.4 : 0,
      reparationDelta: reparationDeltas[nationId] ?? 0,
    };
  }

  // 3. Concession Pact tributes (free 20% commodity transfer for 4 quarters)
  for (const pact of next.concessionPacts) {
    if (pact.turnsRemaining <= 0) continue;
    const loser = next.nations[pact.loserId];
    const winner = next.nations[pact.winnerId];
    if (loser && winner) {
      const cid = pact.tributeCommodity;
      const tributeQty = Number(
        Math.min(availableSupply[loser.id][cid], loser.commodities[cid].supply * pact.tributeRatio).toFixed(1)
      );
      if (tributeQty > 0) {
        availableSupply[loser.id][cid] = Number(
          (availableSupply[loser.id][cid] - tributeQty).toFixed(1)
        );
        loser.commodities[cid].exported = Number(
          (loser.commodities[cid].exported + tributeQty).toFixed(1)
        );
        winner.commodities[cid].imported = Number(
          (winner.commodities[cid].imported + tributeQty).toFixed(1)
        );
      }
    }
    pact.turnsRemaining -= 1;
  }
  next.concessionPacts = next.concessionPacts.filter((p) => p.turnsRemaining > 0);

  // 4. Bilateral Trade Deals (freeze if embargoed, prorate when exporter supply drops)
  for (const deal of next.tradeDeals) {
    deal.frozenByEmbargo = isPairEmbargoed(next, deal.exporterId, deal.importerId);
  }

  for (const exporterId of sortedIds) {
    for (const cid of COMMODITY_IDS) {
      const matchingDeals = next.tradeDeals.filter(
        (d) =>
          d.exporterId === exporterId &&
          d.commodity === cid &&
          !d.frozenByEmbargo &&
          d.turnsRemaining > 0
      );
      if (matchingDeals.length === 0) continue;

      const totalRequested = matchingDeals.reduce((acc, d) => acc + d.quantityPerTurn, 0);
      const maxExportCap = Math.max(0, availableSupply[exporterId][cid]);
      const prorateRatio =
        totalRequested > maxExportCap ? maxExportCap / totalRequested : 1;

      for (const deal of matchingDeals) {
        const inSameTradeBloc = shareTradeBloc(next, deal.exporterId, deal.importerId);
        const blockadeFactor =
          !inSameTradeBloc &&
          (blockadedNations.has(deal.exporterId) || blockadedNations.has(deal.importerId))
            ? 0.5
            : 1.0;

        const delivered = Number(
          Math.min(
            availableSupply[exporterId][cid],
            deal.quantityPerTurn * prorateRatio * blockadeFactor
          ).toFixed(2)
        );
        if (delivered <= 0) continue;

        availableSupply[exporterId][cid] = Number(
          Math.max(0, availableSupply[exporterId][cid] - delivered).toFixed(2)
        );
        next.nations[deal.exporterId].commodities[cid].exported = Number(
          (next.nations[deal.exporterId].commodities[cid].exported + delivered).toFixed(2)
        );
        next.nations[deal.importerId].commodities[cid].imported = Number(
          (next.nations[deal.importerId].commodities[cid].imported + delivered).toFixed(2)
        );

        const baseVal = delivered * deal.unitPrice;
        const rel = next.relations[makeRelationKey(deal.exporterId, deal.importerId)];
        const tariffRate = inSameTradeBloc
          ? 0
          : rel?.tariffs[deal.importerId] ?? 0.05;
        const blocValueMult = inSameTradeBloc ? 1.15 : 1.0;

        // Tariffs tax foreign exporter proceeds while yielding customs revenue to importer
        tradeSummaries[deal.exporterId].exportRevenue +=
          baseVal * blocValueMult * (1 - tariffRate * 0.6);
        tradeSummaries[deal.importerId].importCost += baseVal * (1 + tariffRate * 0.25);
        tradeSummaries[deal.importerId].tariffRevenue += baseVal * tariffRate * 0.75;

        if (rel) {
          rel.relation = clamp(rel.relation + 1.5, -100, 100);
        }
      }
    }
  }

  for (const deal of next.tradeDeals) {
    deal.turnsRemaining -= 1;
  }
  next.tradeDeals = next.tradeDeals.filter((d) => d.turnsRemaining > 0);

  // 5. Global Spot Market fallback for remaining deficits & surplus world sales
  for (const nationId of sortedIds) {
    const n = next.nations[nationId];
    const embargoCount = countEmbargoersAgainst(next, nationId);
    const isIsolated = embargoCount >= 3 || blockadedNations.has(nationId);
    const spotMarkup = isIsolated ? 1.8 : 1.35;

    for (const cid of COMMODITY_IDS) {
      const basePrice = next.worldMarket.basePrices[cid];
      const totalAvailable = availableSupply[nationId][cid] + n.commodities[cid].imported;
      const demand = n.commodities[cid].demand;

      if (totalAvailable >= demand) {
        // Sell 40% of unsold surplus onto global spot market at 75% base price
        const unsoldSurplus = totalAvailable - demand;
        const spotExport = isIsolated ? unsoldSurplus * 0.15 : unsoldSurplus * 0.4;
        tradeSummaries[nationId].exportRevenue += spotExport * basePrice * 0.75;
      } else {
        const deficit = demand - totalAvailable;
        const maxFillRatio = isIsolated
          ? 0.62
          : n.resources.treasury < -35
            ? 0.55
            : 0.88;
        const spotBought = deficit * maxFillRatio;
        const residualShortage = deficit - spotBought;

        tradeSummaries[nationId].spotEmergencyCost += spotBought * basePrice * spotMarkup;
        tradeSummaries[nationId].shortages[cid] = Number(residualShortage.toFixed(2));
      }
    }
  }

  return { world: next, tradeSummaries };
}
