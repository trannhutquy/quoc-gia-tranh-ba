import { EVENT_CATALOG } from "../data/eventsCatalog.js";
import { POLICY_CATALOG } from "../data/ministersAndLaws.js";
import { computeCommodityBalance } from "../engine/commoditiesAndEconomy.js";
import { canNationJoinBlocType } from "../engine/tradeAndBlocs.js";
import {
  COMMODITY_IDS,
  CommodityId,
  DiplomaticProposal,
  makeRelationKey,
  NationState,
  NationTurnOrders,
  WorldState,
} from "../schema/types.js";

function scoreEventOptionForArchetype(
  nation: NationState,
  eventId: string,
  optionId: string
): number {
  const ev = EVENT_CATALOG.find((e) => e.id === eventId);
  const opt = ev?.options.find((o) => o.id === optionId);
  if (!opt) return 0;
  const eff = opt.effects;
  const arch = nation.botArchetype;

  let score =
    (eff.treasuryDelta ?? 0) * (nation.resources.treasury < 50 ? 1.4 : 0.6) +
    (eff.gdpGrowthDelta ?? 0) * 18 +
    (eff.approvalDelta ?? 0) * 1.8 +
    (eff.stabilityDelta ?? 0) * 1.6 -
    (eff.corruptionDelta ?? 0) * 1.2;

  if (arch === "merchant") {
    score += (eff.gdpGrowthDelta ?? 0) * 20 + (eff.treasuryDelta ?? 0) * 0.8;
  } else if (arch === "hawk") {
    score += (eff.combatPowerDelta ?? 0) * 5 + (eff.territoryDelta ?? 0) * 4;
  } else if (arch === "reformer") {
    score += (eff.ruleOfLawDelta ?? 0) * 5 + (eff.approvalDelta ?? 0) * 2;
  } else {
    score += (eff.diplomacyDelta ?? 0) * 3.5 + (eff.politicalCapitalDelta ?? 0) * 2;
  }
  return score;
}

export function generateBotTurnOrders(
  world: WorldState,
  nationId: string
): NationTurnOrders {
  const nation = world.nations[nationId];
  if (!nation) return { nationId };

  const orders: NationTurnOrders = { nationId, eventChoices: {} };

  // 1. Choose dilemma options
  for (const card of nation.events.hand) {
    let bestId = card.options[0]?.id ?? "";
    let bestScore = -Infinity;
    for (const opt of card.options) {
      const sc = scoreEventOptionForArchetype(nation, card.eventId, opt.id);
      if (sc > bestScore) {
        bestScore = sc;
        bestId = opt.id;
      }
    }
    if (bestId && orders.eventChoices) {
      orders.eventChoices[card.eventId] = bestId;
    }
  }

  if (nation.collapsed) {
    return orders;
  }

  // 2. Fiscal & welfare balancing
  if (nation.macro.deficitStreak >= 2 || nation.resources.treasury < 30) {
    orders.taxes = {
      vat: Math.min(0.14, Number((nation.economy.taxes.vat + 0.01).toFixed(2))),
    };
  }
  if (nation.macro.approval < 45) {
    orders.programs = {
      welfare: Math.min(0.04, Number((nation.economy.programs.welfare + 0.005).toFixed(3))),
    };
  }

  // 3. Enact an archetype-aligned policy when politicalCapital is healthy
  if (nation.resources.politicalCapital >= 22 && nation.resources.treasury >= 60) {
    const preferredPillars =
      nation.botArchetype === "merchant"
        ? ["economy", "diplomacy"]
        : nation.botArchetype === "hawk"
          ? ["military", "regions"]
          : nation.botArchetype === "reformer"
            ? ["society", "cabinet"]
            : ["diplomacy", "economy"];

    const candidate = POLICY_CATALOG.find(
      (p) =>
        !nation.policies.enacted.includes(p.id) &&
        preferredPillars.includes(p.pillar) &&
        p.politicalCapitalCost <= nation.resources.politicalCapital - 6
    );
    if (candidate) {
      orders.enactPolicies = [candidate.id];
    }
  }

  // 4. Regional development or pacification
  const regions = Object.values(nation.regions);
  const restless = regions.find((r) => r.control < 65);
  if (restless && nation.resources.treasury >= 40) {
    orders.regionActions = [{ regionId: restless.id, action: "pacify" }];
  } else if (nation.resources.treasury >= 120) {
    const lowestDev = [...regions].sort((a, b) => a.development - b.development)[0];
    if (lowestDev && lowestDev.development < 85) {
      orders.regionActions = [{ regionId: lowestDev.id, action: "invest" }];
    }
  }

  // 5. Counter-bloc geopolitical balancing
  const totalNations = Object.keys(world.nations).length;
  const bigBloc = world.blocs.find(
    (b) => b.memberIds.length >= Math.ceil(totalNations * 0.4) && !b.memberIds.includes(nationId)
  );
  if (bigBloc) {
    const joinableCounter = world.blocs.find(
      (b) =>
        b.id !== bigBloc.id &&
        !b.memberIds.includes(nationId) &&
        canNationJoinBlocType(world, nationId, b.type)
    );
    if (joinableCounter) {
      orders.joinBlocId = joinableCounter.id;
    } else if (
      world.blocs.length < 3 &&
      nation.resources.politicalCapital >= 20 &&
      nation.resources.treasury >= 65 &&
      canNationJoinBlocType(world, nationId, "defensePact")
    ) {
      orders.createBloc = {
        name: `Liên minh Cân bằng ${nation.setup.capital}`,
        type: nation.botArchetype === "merchant" ? "tradeBloc" : "defensePact",
      };
    }
  }

  // 6. Hawk border coercion when high tension and clear military superiority
  if (nation.botArchetype === "hawk" && nation.resources.politicalCapital >= 18) {
    const targetId = Object.keys(world.nations)
      .sort()
      .find((otherId) => {
        if (otherId === nationId) return false;
        const other = world.nations[otherId];
        if (!other || other.collapsed) return false;
        const rel = world.relations[makeRelationKey(nationId, otherId)];
        if (!rel || rel.tension < 58) return false;
        return nation.security.combatPower > other.security.combatPower * 1.3;
      });
    if (targetId) {
      orders.militaryCampaign = {
        targetNationId: targetId,
        type: "borderCampaign",
      };
    }
  }

  return orders;
}

export function generateBotDiplomaticProposals(
  world: WorldState,
  nationId: string
): DiplomaticProposal[] {
  const bot = world.nations[nationId];
  if (!bot) return [];

  const bal = computeCommodityBalance(bot);
  const proposals: DiplomaticProposal[] = [];

  // Calculate remaining net after existing active deals
  const committedOut: Record<CommodityId, number> = {
    food: 0,
    energy: 0,
    materials: 0,
    tech: 0,
    arms: 0,
  };
  const committedIn: Record<CommodityId, number> = {
    food: 0,
    energy: 0,
    materials: 0,
    tech: 0,
    arms: 0,
  };
  for (const d of world.tradeDeals) {
    if (d.frozenByEmbargo) continue;
    if (d.exporterId === nationId) committedOut[d.commodity] += d.quantityPerTurn;
    if (d.importerId === nationId) committedIn[d.commodity] += d.quantityPerTurn;
  }

  // Find top exportable surplus
  const surplusCid = [...COMMODITY_IDS]
    .map((cid) => ({ cid, freeNet: bal[cid].net - committedOut[cid] }))
    .sort((a, b) => b.freeNet - a.freeNet)[0];

  if (surplusCid && surplusCid.freeNet >= 4) {
    const cid = surplusCid.cid;
    // Find best buyer (prefer non-bots first so human players get lively offers!)
    const candidates = Object.values(world.nations)
      .filter((other) => {
        if (other.id === nationId) return false;
        const rel = world.relations[makeRelationKey(nationId, other.id)];
        if (!rel || rel.embargoedBy.length > 0 || rel.tension >= 60) return false;
        const alreadyTrading = world.tradeDeals.some(
          (d) =>
            d.commodity === cid &&
            d.exporterId === nationId &&
            d.importerId === other.id
        );
        if (alreadyTrading) return false;
        const otherBal = computeCommodityBalance(other);
        return otherBal[cid].net < -2;
      })
      .sort((a, b) => Number(a.isBot) - Number(b.isBot));

    const partner = candidates[0];
    if (partner) {
      const qty = Math.max(3, Math.min(12, Math.floor(surplusCid.freeNet * 0.65)));
      const unitPrice = Number((world.worldMarket.basePrices[cid] * 1.02).toFixed(2));
      proposals.push({
        id: `prop_t${world.calendar.turn}_${nationId}_${partner.id}_${cid}`,
        type: "tradeDeal",
        fromNationId: nationId,
        toNationId: partner.id,
        deal: {
          exporterId: nationId,
          importerId: partner.id,
          commodity: cid,
          quantityPerTurn: qty,
          unitPrice,
          durationTurns: 4,
        },
        noteVi: `${bot.setup.name} đề nghị cung ứng ổn định ${qty} đơn vị ${cid}/quý.`,
      });
    }
  }

  return proposals;
}

export function evaluateProposalForBot(
  world: WorldState,
  botNationId: string,
  proposal: DiplomaticProposal
): { accepted: boolean; reasonVi: string } {
  const bot = world.nations[botNationId];
  if (!bot) {
    return { accepted: false, reasonVi: "Quốc gia không tồn tại." };
  }

  const rel = world.relations[makeRelationKey(botNationId, proposal.fromNationId)];
  if (rel && (rel.embargoedBy.length > 0 || rel.tension >= 68)) {
    return {
      accepted: false,
      reasonVi: `${bot.setup.name} từ chối đàm phán do căng thẳng ngoại giao hoặc lệnh cấm vận.`,
    };
  }

  if (proposal.type === "tradeDeal") {
    const { exporterId, importerId, commodity, quantityPerTurn, unitPrice } = proposal.deal;
    const basePrice = world.worldMarket.basePrices[commodity];
    const bal = computeCommodityBalance(bot);

    if (exporterId === botNationId) {
      const committedOut = world.tradeDeals
        .filter((d) => !d.frozenByEmbargo && d.exporterId === botNationId && d.commodity === commodity)
        .reduce((acc, d) => acc + d.quantityPerTurn, 0);
      const freeSurplus = bal[commodity].net - committedOut;

      if (unitPrice < basePrice * 0.8) {
        return {
          accepted: false,
          reasonVi: `${bot.setup.name} từ chối vì mức giá mua ${unitPrice} quá thấp so với giá sàn khu vực (${basePrice}).`,
        };
      }
      if (freeSurplus < Math.min(2, quantityPerTurn * 0.35)) {
        return {
          accepted: false,
          reasonVi: `${bot.setup.name} không còn đủ sản lượng dư thừa để xuất khẩu thêm mặt hàng này.`,
        };
      }
      return {
        accepted: true,
        reasonVi: `${bot.setup.name} đồng ý ký hợp đồng xuất khẩu thương mại.`,
      };
    }

    if (importerId === botNationId) {
      if (unitPrice > basePrice * 1.28) {
        return {
          accepted: false,
          reasonVi: `${bot.setup.name} từ chối vì đơn giá chào bán (${unitPrice}) quá đắt đỏ.`,
        };
      }
      const committedIn = world.tradeDeals
        .filter((d) => !d.frozenByEmbargo && d.importerId === botNationId && d.commodity === commodity)
        .reduce((acc, d) => acc + d.quantityPerTurn, 0);
      const remainingNeed = -(bal[commodity].net + committedIn);
      if (remainingNeed <= 0) {
        return {
          accepted: false,
          reasonVi: `${bot.setup.name} hiện đã tự chủ đủ nguồn cung mặt hàng này, không có nhu cầu nhập thêm.`,
        };
      }
      if (quantityPerTurn > Math.ceil(remainingNeed + 4)) {
        return {
          accepted: false,
          reasonVi: `${bot.setup.name} chỉ cần nhập tối đa khoảng ${Math.ceil(remainingNeed + 4)} đơn vị/quý.`,
        };
      }
      return {
        accepted: true,
        reasonVi: `${bot.setup.name} chấp thuận nhập khẩu để củng cố chuỗi cung ứng.`,
      };
    }
  }

  if (proposal.type === "blocInvite") {
    const bloc = world.blocs.find((b) => b.id === proposal.blocId);
    if (!bloc) {
      return { accepted: false, reasonVi: "Khối liên minh không tồn tại." };
    }
    if (!canNationJoinBlocType(world, botNationId, bloc.type)) {
      return {
        accepted: false,
        reasonVi: `${bot.setup.name} đã có cam kết liên minh cùng tính chất.`,
      };
    }
    if ((rel?.relation ?? 50) < 35) {
      return {
        accepted: false,
        reasonVi: `${bot.setup.name} chưa đủ tin cậy chính trị để gia nhập khối "${bloc.name}".`,
      };
    }
    return {
      accepted: true,
      reasonVi: `${bot.setup.name} hân hạnh gia nhập liên minh "${bloc.name}"!`,
    };
  }

  return { accepted: true, reasonVi: `${bot.setup.name} ghi nhận khoản hỗ trợ từ đồng minh.` };
}
