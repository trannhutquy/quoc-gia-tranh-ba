import { EVENT_CATALOG } from "../data/eventsCatalog.js";
import { RngHandle } from "../rng.js";
import { FactionId, NationState, WorldState } from "../schema/types.js";
import { drawEventCardsForNation } from "./createWorld.js";

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

export interface EventMacroModifiers {
  gdpGrowthDelta: number;
  inflationDelta: number;
}

export function resolveEventChoicesForNation(
  nation: NationState,
  eventChoices: Record<string, string> | undefined,
  currentTurn: number
): { nation: NationState; modifiers: EventMacroModifiers } {
  const modifiers: EventMacroModifiers = { gdpGrowthDelta: 0, inflationDelta: 0 };
  if (nation.collapsed || nation.events.hand.length === 0) {
    return { nation, modifiers };
  }
  const next = structuredClone(nation);

  for (const card of next.events.hand) {
    const def = EVENT_CATALOG.find((e) => e.id === card.eventId);
    if (!def) continue;

    const pickedOptionId = eventChoices?.[card.eventId];
    const chosenOpt =
      def.options.find((o) => o.id === pickedOptionId) ?? def.options[0];

    const eff = chosenOpt.effects;
    if (eff.treasuryDelta) {
      next.resources.treasury = Number(
        (next.resources.treasury + eff.treasuryDelta).toFixed(2)
      );
    }
    if (eff.politicalCapitalDelta) {
      next.resources.politicalCapital = clamp(
        Number((next.resources.politicalCapital + eff.politicalCapitalDelta).toFixed(2)),
        0,
        120
      );
    }
    if (eff.gdpGrowthDelta) {
      modifiers.gdpGrowthDelta = Number(
        (modifiers.gdpGrowthDelta + eff.gdpGrowthDelta).toFixed(2)
      );
      next.macro.gdpGrowth = Number(
        (next.macro.gdpGrowth + eff.gdpGrowthDelta).toFixed(2)
      );
    }
    if (eff.inflationDelta) {
      modifiers.inflationDelta = Number(
        (modifiers.inflationDelta + eff.inflationDelta).toFixed(2)
      );
      next.macro.inflation = clamp(
        Number((next.macro.inflation + eff.inflationDelta).toFixed(2)),
        0.1,
        25
      );
    }
    if (eff.stabilityDelta) {
      next.macro.stability = clamp(next.macro.stability + eff.stabilityDelta, 0, 100);
    }
    if (eff.approvalDelta) {
      next.macro.approval = clamp(next.macro.approval + eff.approvalDelta, 0, 100);
    }
    if (eff.corruptionDelta) {
      next.macro.corruption = clamp(next.macro.corruption + eff.corruptionDelta, 0, 100);
    }
    if (eff.ruleOfLawDelta) {
      next.core.ruleOfLaw = clamp(next.core.ruleOfLaw + eff.ruleOfLawDelta, 0, 100);
    }
    if (eff.diplomacyDelta) {
      next.core.diplomacy = clamp(next.core.diplomacy + eff.diplomacyDelta, 0, 100);
    }
    if (eff.coreTechDelta) {
      next.industrial.coreTech = clamp(
        Number((next.industrial.coreTech + eff.coreTechDelta).toFixed(2)),
        0,
        100
      );
    }
    if (eff.combatPowerDelta) {
      next.security.combatPower = clamp(
        next.security.combatPower + eff.combatPowerDelta,
        10,
        100
      );
    }
    if (eff.territoryDelta) {
      next.core.territory = clamp(next.core.territory + eff.territoryDelta, 0, 100);
    }
    if (eff.trueUnrestDelta) {
      next.macro.trueUnrest = clamp(next.macro.trueUnrest + eff.trueUnrestDelta, 0, 100);
    }
    if (eff.factionApprovalDelta) {
      for (const [fKey, fVal] of Object.entries(eff.factionApprovalDelta)) {
        const fk = fKey as FactionId;
        if (next.factions[fk] && fVal !== undefined) {
          next.factions[fk].approval = clamp(next.factions[fk].approval + fVal, 0, 100);
        }
      }
    }
    if (eff.setFlag) {
      next.events.flags[eff.setFlag] = true;
    }

    next.events.cooldowns[def.id] = def.cooldown;
    next.events.resolvedLog.push({
      eventId: def.id,
      optionId: chosenOpt.id,
      turn: currentTurn,
    });
    next.log.unshift({
      turn: currentTurn,
      category: "event",
      text: `${def.title}: Chọn "${chosenOpt.label}".`,
    });
  }

  next.events.hand = [];
  return { nation: next, modifiers };
}

export function refreshNextTurnEvents(world: WorldState, rng: RngHandle): WorldState {
  const next = structuredClone(world);
  for (const id of Object.keys(next.nations).sort()) {
    const n = next.nations[id];
    for (const evId of Object.keys(n.events.cooldowns)) {
      if (n.events.cooldowns[evId] > 0) {
        n.events.cooldowns[evId] -= 1;
      }
      if (n.events.cooldowns[evId] <= 0) {
        delete n.events.cooldowns[evId];
      }
    }
    if (!n.collapsed && !next.calendar.isFinished) {
      n.events.hand = drawEventCardsForNation(n, rng, 2);
    } else {
      n.events.hand = [];
    }
  }
  return next;
}
