import { describe, expect, it } from "vitest";
import {
  applyAcceptedProposal,
  createInitialWorld,
  evaluateProposalForBot,
  generateBotDiplomaticProposals,
  generateBotTurnOrders,
  resolveWorldTurn,
} from "../src/index.js";

describe("Task 4: BotController AI Archetypes & Full Match Stability", () => {
  it("runs a full 16-turn 8-nation match with bots proposing trades and zero NaN values", () => {
    let world = createInitialWorld({ seed: 777, nationCount: 8, maxTurns: 16 });
    let totalProposals = 0;

    for (let t = 0; t < 16; t++) {
      const orders: Record<string, ReturnType<typeof generateBotTurnOrders>> = {};
      for (const id of Object.keys(world.nations)) {
        const proposals = generateBotDiplomaticProposals(world, id);
        totalProposals += proposals.length;
        for (const prop of proposals) {
          const decision = evaluateProposalForBot(world, prop.toNationId, prop);
          if (decision.accepted) {
            world = applyAcceptedProposal(world, prop);
          }
        }
        orders[id] = generateBotTurnOrders(world, id);
      }
      world = resolveWorldTurn(world, orders);
    }

    expect(world.calendar.isFinished).toBe(true);
    expect(totalProposals).toBeGreaterThan(0);
    for (const n of Object.values(world.nations)) {
      expect(Number.isNaN(n.macro.gdp)).toBe(false);
      expect(Number.isNaN(n.resources.treasury)).toBe(false);
      expect(Number.isNaN(n.macro.nationalScore)).toBe(false);
    }
  });

  it("accepts mutually beneficial trade proposals for deficit commodities and rejects underpriced exports", () => {
    const world = createInitialWorld({ seed: 333, nationCount: 6, maxTurns: 16 });
    const [botId, playerId] = Object.keys(world.nations);
    // Ensure bot has huge energy surplus via region baseOutput
    const firstReg = Object.values(world.nations[botId].regions)[0];
    firstReg.specialty = "energy";
    firstReg.baseOutput = 45;

    const fair = evaluateProposalForBot(world, botId, {
      id: "prop_1",
      type: "tradeDeal",
      fromNationId: playerId,
      toNationId: botId,
      deal: {
        exporterId: botId,
        importerId: playerId,
        commodity: "energy",
        quantityPerTurn: 8,
        unitPrice: 2.0,
        durationTurns: 4,
      },
    });
    const ripoff = evaluateProposalForBot(world, botId, {
      id: "prop_2",
      type: "tradeDeal",
      fromNationId: playerId,
      toNationId: botId,
      deal: {
        exporterId: botId,
        importerId: playerId,
        commodity: "energy",
        quantityPerTurn: 8,
        unitPrice: 0.3,
        durationTurns: 4,
      },
    });
    expect(fair.accepted).toBe(true);
    expect(ripoff.accepted).toBe(false);

    // Bot already has huge energy surplus -> must reject player dumping 35 units of energy onto it even at 0.85x basePrice!
    const dumpSurplus = evaluateProposalForBot(world, botId, {
      id: "prop_dump",
      type: "tradeDeal",
      fromNationId: playerId,
      toNationId: botId,
      deal: {
        exporterId: playerId,
        importerId: botId,
        commodity: "energy",
        quantityPerTurn: 35,
        unitPrice: 1.7,
        durationTurns: 8,
      },
    });
    expect(dumpSurplus.accepted).toBe(false);
  });
});
