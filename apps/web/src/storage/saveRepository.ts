import {
  parseAndValidateSaveFile,
  SaveValidationResult,
  WorldSaveFile,
} from "@quoc-gia/shared";

const DB_NAME = "quoc_gia_tranh_ba_db";
const DB_VERSION = 1;
const STORE_NAME = "save_slots";

export interface SaveSlotRecord {
  slotId: string;
  label: string;
  savedAt: string;
  turn: number;
  year: number;
  quarter: number;
  nationCount: number;
  focusNationName: string;
  save: WorldSaveFile;
}

export type SaveSlotMeta = Omit<SaveSlotRecord, "save">;

function openSaveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "slotId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveToSlot(
  slotId: string,
  save: WorldSaveFile
): Promise<SaveSlotMeta> {
  const db = await openSaveDb();
  const focusNation = save.world.nations[save.focusNationId];
  const record: SaveSlotRecord = {
    slotId,
    label: save.label,
    savedAt: save.savedAt,
    turn: save.world.calendar.turn,
    year: save.world.calendar.year,
    quarter: save.world.calendar.quarter,
    nationCount: Object.keys(save.world.nations).length,
    focusNationName: focusNation?.setup.name ?? save.focusNationId,
    save: structuredClone(save),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();

  const { save: _omit, ...meta } = record;
  return meta;
}

export async function listSaveSlots(): Promise<SaveSlotMeta[]> {
  const db = await openSaveDb();
  const records = await new Promise<SaveSlotRecord[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as SaveSlotRecord[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  db.close();

  return records
    .map(({ save: _omit, ...meta }) => meta)
    .sort((a, b) => {
      if (a.slotId === "autosave") return -1;
      if (b.slotId === "autosave") return 1;
      return b.savedAt.localeCompare(a.savedAt);
    });
}

export async function loadFromSlot(slotId: string): Promise<WorldSaveFile | null> {
  const db = await openSaveDb();
  const record = await new Promise<SaveSlotRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(slotId);
    req.onsuccess = () => resolve(req.result as SaveSlotRecord | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return record ? structuredClone(record.save) : null;
}

export async function deleteSaveSlot(slotId: string): Promise<void> {
  const db = await openSaveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(slotId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function clearAllSaveSlotsForTest(): Promise<void> {
  const db = await openSaveDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function exportSaveToJsonString(save: WorldSaveFile): string {
  return JSON.stringify(save, null, 2);
}

export function importSaveFromJsonString(rawJson: string): SaveValidationResult {
  return parseAndValidateSaveFile(rawJson);
}

export function triggerJsonDownload(filename: string, jsonContent: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
