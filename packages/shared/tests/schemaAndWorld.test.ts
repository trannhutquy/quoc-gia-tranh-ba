import { describe, expect, it } from "vitest";
import {
  createInitialWorld,
  EVENT_CATALOG,
  MINISTER_POOL,
  mulberry32,
  NATION_TEMPLATES,
  parseAndValidateSaveFile,
  POLICY_CATALOG,
  serializeWorldSave,
} from "../src/index.js";

describe("Task 1: PRNG, Catalogs, World Creation & Save Validation", () => {
  it("produces deterministic sequences from mulberry32 state", () => {
    const a = mulberry32(101162);
    const b = mulberry32(101162);
    expect([a.next(), a.next(), a.getState()]).toEqual([b.next(), b.next(), b.getState()]);
  });

  it("ships complete Vietnamese catalogs (10 nations, >=25 ministers, 24 policies, >=65 events)", () => {
    expect(NATION_TEMPLATES).toHaveLength(10);
    expect(MINISTER_POOL.length).toBeGreaterThanOrEqual(25);
    expect(POLICY_CATALOG.length).toBeGreaterThanOrEqual(29);
    expect(EVENT_CATALOG.length).toBeGreaterThanOrEqual(65);
  });

  it("creates valid 6, 8, and 10 nation worlds with 5 regions and 5 ministers per nation", () => {
    for (const count of [6, 8, 10] as const) {
      const world = createInitialWorld({ seed: 42, nationCount: count, maxTurns: 32 });
      const ids = Object.keys(world.nations);
      expect(ids).toHaveLength(count);
      for (const id of ids) {
        expect(Object.keys(world.nations[id].regions)).toHaveLength(5);
        expect(Object.keys(world.nations[id].cabinet.ministers)).toHaveLength(5);
      }
    }
  });

  it("round-trips JSON save, flags hand-edited stats as sandbox, and rejects invalid references in Vietnamese", () => {
    const world = createInitialWorld({ seed: 101162, nationCount: 8, maxTurns: 16 });
    const firstId = Object.keys(world.nations)[0];
    const save = serializeWorldSave({ world, mode: "single", focusNationId: firstId });
    const clean = parseAndValidateSaveFile(JSON.stringify(save, null, 2));
    expect(clean.ok && clean.isSandboxModified).toBe(false);

    const edited = structuredClone(save);
    edited.world.nations[firstId].resources.treasury = 99999;
    edited.world.nations[firstId].macro.approval = 150;
    const sandboxRes = parseAndValidateSaveFile(JSON.stringify(edited));
    expect(sandboxRes.ok).toBe(true);
    if (sandboxRes.ok) {
      expect(sandboxRes.isSandboxModified).toBe(true);
      expect(sandboxRes.save.world.nations[firstId].macro.approval).toBe(100);
    }

    const broken = structuredClone(save);
    broken.focusNationId = "khong_ton_tai";
    const brokenRes = parseAndValidateSaveFile(JSON.stringify(broken));
    expect(brokenRes.ok).toBe(false);
    if (!brokenRes.ok) {
      expect(brokenRes.errorVi).toContain("Quốc gia");
    }
  });

  it("rejects pendingProposals with invalid nation references and clamps negative GDP / out-of-range taxes", () => {
    const world = createInitialWorld({ seed: 12, nationCount: 6, maxTurns: 16 });
    const firstId = Object.keys(world.nations)[0];
    const save = serializeWorldSave({ world, mode: "single", focusNationId: firstId });

    const badProp = structuredClone(save);
    badProp.world.pendingProposals.push({
      id: "bad_p1",
      type: "blocInvite",
      fromNationId: firstId,
      toNationId: "ghost_nation",
      blocId: "ghost_bloc",
    });
    const badRes = parseAndValidateSaveFile(JSON.stringify(badProp));
    expect(badRes.ok).toBe(false);

    const wildNums = structuredClone(save);
    wildNums.world.nations[firstId].macro.gdp = -500;
    wildNums.world.nations[firstId].economy.taxes.corporate = 5.0;
    const clampedRes = parseAndValidateSaveFile(JSON.stringify(wildNums));
    expect(clampedRes.ok).toBe(true);
    if (clampedRes.ok) {
      expect(clampedRes.save.world.nations[firstId].macro.gdp).toBeGreaterThanOrEqual(100);
      expect(clampedRes.save.world.nations[firstId].economy.taxes.corporate).toBeLessThanOrEqual(0.5);
    }
  });
});
