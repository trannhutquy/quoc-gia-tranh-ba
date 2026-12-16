// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { createInitialWorld, serializeWorldSave } from "@quoc-gia/shared";
import {
  clearAllSaveSlotsForTest,
  deleteSaveSlot,
  exportSaveToJsonString,
  importSaveFromJsonString,
  listSaveSlots,
  loadFromSlot,
  saveToSlot,
} from "../src/storage/saveRepository.js";
import { useGameStore } from "../src/store/useGameStore.js";

describe("Task 6: Dual-Save Repository (IndexedDB + JSON) & Unified Game Store", () => {
  beforeEach(async () => {
    await clearAllSaveSlotsForTest();
    useGameStore.getState().resetToMenu();
  });

  it("persists autosave + manual slots in IndexedDB, lists metadata, loads, and deletes", async () => {
    const world = createInitialWorld({ seed: 101, nationCount: 8, maxTurns: 16 });
    const save = serializeWorldSave({ world, mode: "single", focusNationId: "dai_viet" });

    await saveToSlot("autosave", save);
    await saveToSlot("slot_1", { ...save, label: "Bản lưu thử nghiệm 1" });

    const slots = await listSaveSlots();
    expect(slots).toHaveLength(2);

    const loaded = await loadFromSlot("slot_1");
    expect(loaded?.label).toBe("Bản lưu thử nghiệm 1");
    expect(loaded?.world.nations.dai_viet.setup.name).toBe("Cộng hòa Đại Việt");

    await deleteSaveSlot("slot_1");
    expect(await listSaveSlots()).toHaveLength(1);
  });

  it("exports human-readable JSON, detects hand-edited Sandbox JSON, and surfaces Vietnamese errors on corrupt JSON", () => {
    const world = createInitialWorld({ seed: 202, nationCount: 6, maxTurns: 16 });
    const save = serializeWorldSave({ world, mode: "single", focusNationId: "dai_viet" });
    const json = exportSaveToJsonString(save);
    expect(json).toContain('"format": "quoc-gia-tranh-ba-save"');

    const editedObj = JSON.parse(json);
    editedObj.world.nations.dai_viet.resources.treasury = 88888;
    const imported = importSaveFromJsonString(JSON.stringify(editedObj));
    expect(imported.ok).toBe(true);

    useGameStore.getState().importJsonSaveToOffline(JSON.stringify(editedObj));
    expect(useGameStore.getState().mode).toBe("offline");
    expect(useGameStore.getState().isSandboxModified).toBe(true);
    expect(useGameStore.getState().world?.nations.dai_viet.resources.treasury).toBe(88888);

    useGameStore.getState().importJsonSaveToOffline("{ broken json");
    expect(useGameStore.getState().errorBannerVi).toContain("JSON");
  });

  it("runs a complete Offline turn cycle in useGameStore and writes IndexedDB autosave", async () => {
    useGameStore.getState().startOfflineMatch({
      nationCount: 8,
      maxTurns: 16,
      playerNationId: "dai_viet",
      customSetup: { name: "Đại Việt Tự Cường" },
    });

    expect(useGameStore.getState().mode).toBe("offline");
    expect(useGameStore.getState().world?.nations.dai_viet.setup.name).toBe(
      "Đại Việt Tự Cường"
    );

    useGameStore.getState().updateDraftOrders({
      taxes: { vat: 0.12 },
    });

    await useGameStore.getState().endOfflineTurn();
    expect(useGameStore.getState().world?.calendar.turn).toBe(2);

    const autosaved = await loadFromSlot("autosave");
    expect(autosaved?.world.calendar.turn).toBe(2);
  });
});
