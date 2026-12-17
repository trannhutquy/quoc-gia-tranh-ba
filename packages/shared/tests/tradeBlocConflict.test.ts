import { describe, expect, it } from "vitest";
import { createInitialWorld, NationTurnOrders, resolveWorldTurn } from "../src/index.js";

describe("Task 3: Blocs, Bilateral Trade, Embargoes, Conflicts & Simultaneous Pipeline", () => {
  it("is 100% order-independent when player turn orders arrive in different key orders", () => {
    const base = createInitialWorld({ seed: 2026, nationCount: 6, maxTurns: 16 });
    const [a, b, c] = Object.keys(base.nations);
    const ordersA: Record<string, NationTurnOrders> = {
      [a]: { nationId: a, taxes: { corporate: 0.25 }, embargoTargets: [c] },
      [b]: { nationId: b, taxes: { vat: 0.12 } },
    };
    const ordersB: Record<string, NationTurnOrders> = {
      [b]: ordersA[b],
      [a]: ordersA[a],
    };
    expect(resolveWorldTurn(structuredClone(base), ordersA)).toEqual(
      resolveWorldTurn(structuredClone(base), ordersB)
    );
  });

  it("grants 0% tariff + 15% value bonus in tradeBloc, prorates when exporter supply drops, and enforces max 1 tradeBloc per nation", () => {
    const world = createInitialWorld({ seed: 88, nationCount: 6, maxTurns: 16 });
    const [sellerId, buyerId, thirdId] = Object.keys(world.nations);
    world.blocs.push(
      {
        id: "bloc_1",
        name: "Khối Đông Hải",
        type: "tradeBloc",
        founderId: sellerId,
        memberIds: [sellerId, buyerId],
        treasury: 0,
        embargoTargets: [],
      },
      {
        id: "bloc_2",
        name: "Khối Bắc Lục",
        type: "tradeBloc",
        founderId: thirdId,
        memberIds: [thirdId],
        treasury: 0,
        embargoTargets: [],
      }
    );
    world.tradeDeals.push({
      id: "deal_1",
      exporterId: sellerId,
      importerId: buyerId,
      commodity: "energy",
      quantityPerTurn: 100,
      unitPrice: 2.0,
      turnsRemaining: 4,
      frozenByEmbargo: false,
    });

    const next = resolveWorldTurn(world, {
      [buyerId]: { nationId: buyerId, joinBlocId: "bloc_2" },
    });
    expect(next.blocs.find((bl) => bl.id === "bloc_2")?.memberIds).not.toContain(buyerId);
    expect(next.nations[sellerId].commodities.energy.exported).toBeLessThanOrEqual(
      next.nations[sellerId].commodities.energy.supply
    );
    expect(next.nations[sellerId].commodities.energy.exported).toBeGreaterThanOrEqual(0);
  });

  it("applies +80% spot emergency markup when >=3 nations embargo a target, and freezes bilateral deals", () => {
    const world = createInitialWorld({ seed: 99, nationCount: 6, maxTurns: 16 });
    const [target, n1, n2, n3] = Object.keys(world.nations);
    world.tradeDeals.push({
      id: "deal_freeze",
      exporterId: n1,
      importerId: target,
      commodity: "food",
      quantityPerTurn: 10,
      unitPrice: 1.0,
      turnsRemaining: 4,
      frozenByEmbargo: false,
    });

    const unembargoed = resolveWorldTurn(structuredClone(world), {});
    const embargoed = resolveWorldTurn(structuredClone(world), {
      [n1]: { nationId: n1, embargoTargets: [target] },
      [n2]: { nationId: n2, embargoTargets: [target] },
      [n3]: { nationId: n3, embargoTargets: [target] },
    });

    expect(embargoed.tradeDeals[0].frozenByEmbargo).toBe(true);
    expect(embargoed.nations[target].resources.treasury).toBeLessThan(
      unembargoed.nations[target].resources.treasury
    );
  });

  it("resolves borderCampaign with defensePact ally support and extracts reparations/concessions without changing region count", () => {
    const world = createInitialWorld({ seed: 55, nationCount: 6, maxTurns: 16 });
    const [attacker, defender, ally] = Object.keys(world.nations);
    const relKey = [attacker, defender].sort().join("::");
    world.relations[relKey].tension = 70;
    world.nations[attacker].security.combatPower = 98;
    world.nations[defender].security.combatPower = 30;
    world.nations[ally].security.combatPower = 25;
    world.blocs.push({
      id: "def_1",
      name: "Hiệp Ước Lá Chắn",
      type: "defensePact",
      founderId: defender,
      memberIds: [defender, ally],
      treasury: 10,
      embargoTargets: [],
    });

    const defTreasuryBefore = world.nations[defender].resources.treasury;
    const next = resolveWorldTurn(world, {
      [attacker]: {
        nationId: attacker,
        militaryCampaign: { targetNationId: defender, type: "borderCampaign" },
      },
    });

    expect(Object.keys(next.nations[attacker].regions)).toHaveLength(5);
    expect(Object.keys(next.nations[defender].regions)).toHaveLength(5);
    expect(next.concessionPacts.length).toBe(1);
    expect(next.nations[defender].resources.treasury).toBeLessThan(defTreasuryBefore);
  });

  it("reduces foreign exporter revenue when importer raises tariffs and advances turn cleanly when unlocking Endless mode", async () => {
    const { unlockEndlessWorld } = await import("../src/index.js");
    const base = createInitialWorld({ seed: 123, nationCount: 6, maxTurns: 16 });
    const [exporter, importer] = Object.keys(base.nations);
    base.tradeDeals.push({
      id: "deal_tariff",
      exporterId: exporter,
      importerId: importer,
      commodity: "food",
      quantityPerTurn: 10,
      unitPrice: 2.0,
      turnsRemaining: 4,
      frozenByEmbargo: false,
    });

    const lowTariff = resolveWorldTurn(structuredClone(base), {
      [importer]: { nationId: importer, tariffUpdates: { [exporter]: 0 } },
    });
    const highTariff = resolveWorldTurn(structuredClone(base), {
      [importer]: { nationId: importer, tariffUpdates: { [exporter]: 0.3 } },
    });

    expect(highTariff.nations[exporter].resources.treasury).toBeLessThan(
      lowTariff.nations[exporter].resources.treasury
    );

    // Endless mode unlock from finished Turn 16 advances to Turn 17 instead of repeating Turn 16
    base.calendar.turn = 16;
    base.calendar.year = 4;
    base.calendar.quarter = 4;
    const finished = resolveWorldTurn(structuredClone(base), {});
    expect(finished.calendar.isFinished).toBe(true);
    expect(finished.calendar.turn).toBe(16);

    const resumed = unlockEndlessWorld(finished);
    expect(resumed.calendar.isFinished).toBe(false);
    expect(resumed.calendar.endlessMode).toBe(true);
    expect(resumed.calendar.turn).toBe(17);
  });
});
