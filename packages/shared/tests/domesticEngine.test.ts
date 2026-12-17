import { describe, expect, it } from "vitest";
import {
  applyDomesticOrders,
  computeCommodityBalance,
  createInitialWorld,
  mulberry32,
  resolveDomesticEconomy,
  resolvePoliticsAndScoring,
} from "../src/index.js";

describe("Task 2: Domestic Economy, Commodities, Elections & Collapse", () => {
  it("applies domestic orders (law enactment, regional investment, minister reward) and computes 5-commodity balance", () => {
    const world = createInitialWorld({ seed: 5, nationCount: 6, maxTurns: 16 });
    const id = Object.keys(world.nations)[0];
    const regId = Object.keys(world.nations[id].regions)[0];
    const beforeCap = world.nations[id].resources.politicalCapital;

    const updated = applyDomesticOrders(
      structuredClone(world.nations[id]),
      {
        nationId: id,
        enactPolicies: ["pol_agrotech_irrigation"],
        regionActions: [{ regionId: regId, action: "invest" }],
        ministerActions: [{ ministry: "finance", action: "reward" }],
      },
      mulberry32(5),
      1
    );
    expect(updated.policies.enacted).toContain("pol_agrotech_irrigation");
    expect(updated.resources.politicalCapital).toBeLessThan(beforeCap);
    const bal = computeCommodityBalance(updated);
    expect(bal.food.supply).toBeGreaterThan(0);
  });

  it("penalizes GDP growth on energy shortage and raises inflation on food shortage", () => {
    const world = createInitialWorld({ seed: 7, nationCount: 6, maxTurns: 16 });
    const nation = world.nations[Object.keys(world.nations)[0]];
    const noShortage = resolveDomesticEconomy(
      structuredClone(nation),
      {
        exportRevenue: 10,
        importCost: 8,
        tariffRevenue: 1,
        spotEmergencyCost: 0,
        shortages: { food: 0, energy: 0, materials: 0, tech: 0, arms: 0 },
        blocFdiBonus: 0,
        reparationDelta: 0,
      },
      mulberry32(1)
    );
    const severeShortage = resolveDomesticEconomy(
      structuredClone(nation),
      {
        exportRevenue: 0,
        importCost: 8,
        tariffRevenue: 0,
        spotEmergencyCost: 12,
        shortages: { food: 18, energy: 20, materials: 5, tech: 0, arms: 0 },
        blocFdiBonus: 0,
        reparationDelta: 0,
      },
      mulberry32(1)
    );
    expect(severeShortage.macro.gdpGrowth).toBeLessThan(noShortage.macro.gdpGrowth);
    expect(severeShortage.macro.inflation).toBeGreaterThan(noShortage.macro.inflation);
  });

  it("triggers electionLoss on turn 16 for presidential regime with approval < 38% and no emergency", () => {
    const world = createInitialWorld({ seed: 9, nationCount: 6, maxTurns: 32 });
    const id = Object.keys(world.nations)[0];
    world.calendar.turn = 16;
    world.nations[id].setup.regime = "presidential";
    world.nations[id].macro.approval = 31;
    world.nations[id].security.emergencyActive = false;

    const next = resolvePoliticsAndScoring(world, mulberry32(9));
    expect(next.nations[id].collapsed).toEqual({ turn: 16, reason: "electionLoss" });
    expect(next.nations[id].isBot).toBe(true);
  });

  it("triggers debt default collapse after 3 consecutive quarters of treasury < 0 and debt > 180% GDP", () => {
    const world = createInitialWorld({ seed: 11, nationCount: 6, maxTurns: 16 });
    const id = Object.keys(world.nations)[0];
    const n = world.nations[id];
    n.resources.treasury = -25;
    n.macro.gdp = 500;
    n.macro.publicDebt = 950;
    n.macro.bankruptStreak = 2;

    const next = resolvePoliticsAndScoring(world, mulberry32(11));
    expect(next.nations[id].collapsed).toEqual({ turn: world.calendar.turn, reason: "default" });
  });

  it("computes nationalScore in [0, 1000] and awards +150 bonus when greatReformer goal is met", () => {
    const world = createInitialWorld({ seed: 15, nationCount: 6, maxTurns: 16 });
    const id = Object.keys(world.nations)[0];
    const n = world.nations[id];
    n.setup.victoryGoal = "greatReformer";
    n.core.ruleOfLaw = 80;
    n.macro.approval = 72;
    n.macro.gdp = n.history[0].gdp * 1.7;
    n.macro.corruption = 14;
    n.security.emergencyActive = false;

    const next = resolvePoliticsAndScoring(world, mulberry32(15));
    expect(next.nations[id].macro.nationalScore).toBeGreaterThan(600);
    expect(next.nations[id].macro.nationalScore).toBeLessThanOrEqual(1000);
    expect(next.nations[id].goalAchieved).toBe(true);
  });

  it("preserves dilemma event gdpGrowthDelta through resolveWorldTurn, applies pol_cyber_counterintel, and supports 16-turn greatReformer", async () => {
    const { resolveWorldTurn } = await import("../src/index.js");
    const world = createInitialWorld({ seed: 25, nationCount: 6, maxTurns: 16 });
    const id = Object.keys(world.nations)[0];

    // Inject ev_coal_phaseout_ultimatum (-0.2% vs +0.4% gdpGrowthDelta)
    world.nations[id].events.hand = [
      {
        eventId: "ev_coal_phaseout_ultimatum",
        title: "Test Coal",
        category: "economy",
        description: "Test",
        options: [
          { id: "commit_green", label: "Green", hintVi: "-0.2%" },
          { id: "keep_coal_security", label: "Coal", hintVi: "+0.4%" },
        ],
      },
    ];
    world.nations[id].policies.enacted = ["pol_cyber_counterintel"];
    const ciBefore = world.nations[id].security.counterIntel;

    const resGreen = resolveWorldTurn(structuredClone(world), {
      [id]: { nationId: id, eventChoices: { ev_coal_phaseout_ultimatum: "commit_green" } },
    });
    const resCoal = resolveWorldTurn(structuredClone(world), {
      [id]: { nationId: id, eventChoices: { ev_coal_phaseout_ultimatum: "keep_coal_security" } },
    });

    expect(resCoal.nations[id].macro.gdpGrowth).toBeGreaterThan(
      resGreen.nations[id].macro.gdpGrowth
    );
    expect(resCoal.nations[id].security.counterIntel).toBeGreaterThan(ciBefore);

    // 16-turn fast match greatReformer feasible at +35% GDP
    const fastWorld = createInitialWorld({ seed: 26, nationCount: 6, maxTurns: 16 });
    const fn = fastWorld.nations[id];
    fn.setup.victoryGoal = "greatReformer";
    fn.core.ruleOfLaw = 78;
    fn.macro.approval = 68;
    fn.macro.gdp = fn.history[0].gdp * 1.38;
    fn.macro.corruption = 16;
    const scoredFast = resolvePoliticsAndScoring(fastWorld, mulberry32(26));
    expect(scoredFast.nations[id].goalAchieved).toBe(true);
  });
});
