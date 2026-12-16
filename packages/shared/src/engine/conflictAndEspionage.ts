import { RngHandle } from "../rng.js";
import {
  CommodityId,
  makeRelationKey,
  NationTurnOrders,
  WorldState,
} from "../schema/types.js";

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export function resolveEspionage(
  world: WorldState,
  ordersByNation: Record<string, NationTurnOrders>,
  rng: RngHandle
): WorldState {
  const next = structuredClone(world);
  const turn = next.calendar.turn;
  const sortedIds = Object.keys(next.nations).sort();

  for (const actorId of sortedIds) {
    const actor = next.nations[actorId];
    const spy = ordersByNation[actorId]?.spyMission;
    if (!spy || actor.collapsed) continue;
    const target = next.nations[spy.targetNationId];
    if (!target || target.id === actorId) continue;

    // Members of the same defensePact / grandAlliance cannot spy-sabotage each other
    const sameDefenseBloc = next.blocs.some(
      (b) =>
        (b.type === "defensePact" || b.type === "grandAlliance") &&
        b.memberIds.includes(actorId) &&
        b.memberIds.includes(target.id)
    );
    if (sameDefenseBloc && spy.type !== "probeIntel") continue;

    if (actor.resources.treasury < 6) continue;
    actor.resources.treasury = Number((actor.resources.treasury - 6).toFixed(2));

    const targetHasDefenseAllies = next.blocs.some(
      (b) =>
        (b.type === "defensePact" || b.type === "grandAlliance") &&
        b.memberIds.includes(target.id) &&
        b.memberIds.length >= 2
    );
    const defenseScore =
      target.security.counterIntel + (targetHasDefenseAllies ? 15 : 0) + rng.nextInt(-10, 15);
    const attackScore = actor.resources.intelAccuracy + 14;
    const succeeded = attackScore >= defenseScore;

    if (succeeded) {
      if (spy.type === "probeIntel") {
        if (!actor.security.probedTargets.includes(target.id)) {
          actor.security.probedTargets.push(target.id);
        }
        actor.resources.intelAccuracy = clamp(actor.resources.intelAccuracy + 4, 0, 100);
        actor.log.unshift({
          turn,
          category: "military",
          text: `Điệp vụ tình báo thu thập thành công hồ sơ mật của ${target.setup.name}.`,
        });
      } else if (spy.type === "agitateBorder") {
        const targetRegions = Object.values(target.regions);
        const weakest = targetRegions.sort((a, b) => a.control - b.control)[0];
        if (weakest) {
          weakest.discontent = clamp(weakest.discontent + 9, 0, 100);
          weakest.control = clamp(weakest.control - 6, 10, 100);
        }
        target.macro.trueUnrest = clamp(target.macro.trueUnrest + 5, 0, 100);
        actor.log.unshift({
          turn,
          category: "military",
          text: `Điệp viên kích động bất ổn ngầm tại vùng biên của ${target.setup.name}.`,
        });
      } else if (spy.type === "stealTech") {
        const gain = target.industrial.coreTech > actor.industrial.coreTech ? 3.5 : 1.8;
        actor.industrial.coreTech = clamp(
          Number((actor.industrial.coreTech + gain).toFixed(2)),
          0,
          100
        );
        actor.log.unshift({
          turn,
          category: "military",
          text: `Đánh cắp thành công tài liệu công nghệ từ ${target.setup.name} (+${gain} Công nghệ lõi).`,
        });
      }
    }

    const exposed = !succeeded || rng.next() < 0.28;
    if (exposed) {
      const relKey = makeRelationKey(actorId, target.id);
      const rel = next.relations[relKey];
      if (rel) {
        rel.tension = clamp(rel.tension + 18, 0, 100);
        rel.relation = clamp(rel.relation - 15, -100, 100);
      }
      next.globalLog.unshift({
        turn,
        category: "diplomacy",
        text: `${target.setup.name} bắt giữ mạng lưới gián điệp nghi thuộc ${actor.setup.name}, căng thẳng song phương leo thang!`,
      });
    }
  }

  return next;
}

export function resolveMilitaryCampaigns(
  world: WorldState,
  ordersByNation: Record<string, NationTurnOrders>,
  _rng: RngHandle
): {
  world: WorldState;
  blockadedNations: Set<string>;
  reparationDeltas: Record<string, number>;
} {
  const next = structuredClone(world);
  const turn = next.calendar.turn;
  const blockadedNations = new Set<string>();
  const reparationDeltas: Record<string, number> = {};

  for (const rel of Object.values(next.relations)) {
    rel.activeConflict = null;
  }

  const sortedIds = Object.keys(next.nations).sort();
  for (const attackerId of sortedIds) {
    const attacker = next.nations[attackerId];
    const camp = ordersByNation[attackerId]?.militaryCampaign;
    if (!camp || attacker.collapsed) continue;

    const defender = next.nations[camp.targetNationId];
    if (!defender || defender.id === attackerId) continue;

    const relKey = makeRelationKey(attackerId, defender.id);
    const rel = next.relations[relKey];
    if (!rel || rel.tension < 45) continue;
    if (attacker.resources.politicalCapital < 10) continue;

    attacker.resources.politicalCapital = Number(
      (attacker.resources.politicalCapital - 10).toFixed(2)
    );
    attacker.resources.treasury = Number((attacker.resources.treasury - 8).toFixed(2));

    const armsFactor = attacker.commodities.arms.shortage > 0 ? 0.78 : 1.05;
    const energyFactor = attacker.commodities.energy.shortage > 0 ? 0.85 : 1.0;
    const loyaltyFactor = 0.8 + 0.2 * (attacker.security.militaryLoyalty / 100);
    const attackerPower =
      attacker.security.combatPower * armsFactor * energyFactor * loyaltyFactor;

    const defenseBlocs = next.blocs.filter(
      (b) =>
        (b.type === "defensePact" || b.type === "grandAlliance") &&
        b.memberIds.includes(defender.id) &&
        !b.memberIds.includes(attackerId)
    );

    let allySupportPower = 0;
    const shieldMult = defenseBlocs.length > 0 ? 1.2 : 1.0;
    for (const bloc of defenseBlocs) {
      for (const allyId of bloc.memberIds) {
        if (allyId === defender.id) continue;
        const ally = next.nations[allyId];
        if (!ally || ally.collapsed) continue;
        allySupportPower += ally.security.combatPower * 0.25;
        // Allies automatically embargo the aggressor
        const allyRel = next.relations[makeRelationKey(allyId, attackerId)];
        if (allyRel && !allyRel.embargoedBy.includes(allyId)) {
          allyRel.embargoedBy.push(allyId);
        }
      }
    }

    const defenderPower = defender.security.combatPower * 1.1 * shieldMult + allySupportPower;
    rel.tension = clamp(rel.tension + 20, 0, 100);
    rel.relation = clamp(rel.relation - 28, -100, 100);

    if (camp.type === "borderCampaign") {
      const attackerWon = attackerPower > defenderPower;
      rel.activeConflict = {
        attackerId,
        defenderId: defender.id,
        type: "borderCampaign",
        turn,
        attackerWon,
      };

      if (attackerWon) {
        const reparation = Math.round(clamp(defender.macro.gdp * 0.024, 15, 30));
        reparationDeltas[attackerId] = (reparationDeltas[attackerId] ?? 0) + reparation;
        reparationDeltas[defender.id] = (reparationDeltas[defender.id] ?? 0) - reparation;

        // Top commodity of defender becomes 4-quarter 20% concession tribute
        const topCommodity = (
          Object.entries(defender.commodities) as [CommodityId, { supply: number }][]
        ).sort((a, b) => b[1].supply - a[1].supply)[0][0];

        next.concessionPacts.push({
          id: `pact_${turn}_${attackerId}_${defender.id}`,
          winnerId: attackerId,
          loserId: defender.id,
          tributeCommodity: topCommodity,
          tributeRatio: 0.2,
          turnsRemaining: 4,
        });

        // Force 0% tariff on attacker exports to defender
        rel.tariffs[defender.id] = 0;

        attacker.core.territory = clamp(attacker.core.territory + 6, 0, 100);
        attacker.macro.approval = clamp(attacker.macro.approval + 5, 0, 100);
        defender.core.territory = clamp(defender.core.territory - 6, 0, 100);
        defender.macro.stability = clamp(defender.macro.stability - 15, 0, 100);
        defender.macro.approval = clamp(defender.macro.approval - 12, 0, 100);

        next.globalLog.unshift({
          turn,
          category: "military",
          text: `Xung đột Biên giới: ${attacker.setup.name} áp đảo ${defender.setup.name}, buộc bồi thường ${reparation} tỷ và ký Thỏa ước Nhượng bộ 4 Quý!`,
        });
      } else {
        attacker.core.diplomacy = clamp(attacker.core.diplomacy - 12, 0, 100);
        attacker.macro.approval = clamp(attacker.macro.approval - 10, 0, 100);
        attacker.security.coupRisk = clamp(attacker.security.coupRisk + 15, 0, 100);
        attacker.factions.military.approval = clamp(
          attacker.factions.military.approval - 8,
          0,
          100
        );
        defender.macro.approval = clamp(defender.macro.approval + 6, 0, 100);

        next.globalLog.unshift({
          turn,
          category: "military",
          text: `Chiến dịch Biên giới thất bại: ${defender.setup.name} (cùng đồng minh) đẩy lùi đợt tiến công của ${attacker.setup.name}!`,
        });
      }
    } else {
      // navalBlockade
      const attackerWon = attackerPower > defenderPower * 0.95;
      rel.activeConflict = {
        attackerId,
        defenderId: defender.id,
        type: "navalBlockade",
        turn,
        attackerWon,
      };
      if (attackerWon) {
        blockadedNations.add(defender.id);
        defender.macro.stability = clamp(defender.macro.stability - 7, 0, 100);
        next.globalLog.unshift({
          turn,
          category: "military",
          text: `Phong tỏa Hàng hải: Hải quân ${attacker.setup.name} siết chặt luồng tàu buôn của ${defender.setup.name}!`,
        });
      } else {
        attacker.core.diplomacy = clamp(attacker.core.diplomacy - 8, 0, 100);
        attacker.macro.approval = clamp(attacker.macro.approval - 5, 0, 100);
        next.globalLog.unshift({
          turn,
          category: "military",
          text: `${defender.setup.name} phá vỡ âm mưu phong tỏa biển của ${attacker.setup.name}.`,
        });
      }
    }
  }

  return { world: next, blockadedNations, reparationDeltas };
}
