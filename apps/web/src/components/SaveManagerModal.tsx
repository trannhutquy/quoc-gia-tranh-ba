import React, { useEffect, useState } from "react";
import { Download, FileJson, HardDrive, Trash2, Upload, X } from "lucide-react";
import {
  deleteSaveSlot,
  listSaveSlots,
  SaveSlotMeta,
} from "../storage/saveRepository.js";
import { useGameStore } from "../store/useGameStore.js";

const MANUAL_SLOT_IDS = [
  "slot_1",
  "slot_2",
  "slot_3",
  "slot_4",
  "slot_5",
  "slot_6",
  "slot_7",
  "slot_8",
  "slot_9",
  "slot_10",
];

export function SaveManagerModal() {
  const showSaveModal = useGameStore((s) => s.showSaveModal);
  const world = useGameStore((s) => s.world);
  const mode = useGameStore((s) => s.mode);
  const errorBannerVi = useGameStore((s) => s.errorBannerVi);
  const clearBanners = useGameStore((s) => s.clearBanners);
  const setShowSaveModal = useGameStore((s) => s.setShowSaveModal);
  const saveManualSlot = useGameStore((s) => s.saveManualSlot);
  const loadIndexedDbSlot = useGameStore((s) => s.loadIndexedDbSlot);
  const downloadCurrentSaveJson = useGameStore((s) => s.downloadCurrentSaveJson);
  const exportCurrentSaveJson = useGameStore((s) => s.exportCurrentSaveJson);
  const importJsonSaveToOffline = useGameStore((s) => s.importJsonSaveToOffline);

  const [tab, setTab] = useState<"local" | "json">("local");
  const [slots, setSlots] = useState<SaveSlotMeta[]>([]);
  const [jsonPasteText, setJsonPasteText] = useState("");

  const refreshSlots = async () => {
    try {
      const data = await listSaveSlots();
      setSlots(data);
    } catch {
      setSlots([]);
    }
  };

  useEffect(() => {
    if (showSaveModal) {
      void refreshSlots();
      const preview = exportCurrentSaveJson();
      setJsonPasteText(preview ?? "");
    }
  }, [showSaveModal]);

  if (!showSaveModal) return null;

  const slotMap = new Map(slots.map((s) => [s.slotId, s]));
  const autosaveMeta = slotMap.get("autosave");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? "");
      importJsonSaveToOffline(content);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)] rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(148,180,204,0.16)]">
          <h2 className="text-lg font-bold text-[#f3d489] flex items-center gap-2">
            <HardDrive className="w-5 h-5" />
            Trung Tâm Lưu Trữ Kép (Trên Máy & Tệp JSON)
          </h2>
          <button
            onClick={() => setShowSaveModal(false)}
            className="p-1.5 rounded-lg hover:bg-[#13273d] text-[#93a8bc]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2 px-5 pt-3 border-b border-[rgba(148,180,204,0.16)] pb-3">
          <button
            onClick={() => setTab("local")}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 ${
              tab === "local"
                ? "bg-[#e7b85a] text-[#1a1407]"
                : "bg-[#13273d] text-[#c7d8e8]"
            }`}
          >
            <HardDrive className="w-4 h-4" />
            Ô Lưu Trình Duyệt (IndexedDB)
          </button>
          <button
            onClick={() => setTab("json")}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 ${
              tab === "json"
                ? "bg-[#e7b85a] text-[#1a1407]"
                : "bg-[#13273d] text-[#c7d8e8]"
            }`}
          >
            <FileJson className="w-4 h-4" />
            Xuất / Nhập File .JSON
          </button>
        </div>

        <div className="p-4 md:p-5 overflow-y-auto space-y-4 flex-1 text-sm">
          {errorBannerVi && (
            <div
              data-testid="save-modal-error"
              onClick={clearBanners}
              className="p-3 rounded-xl bg-[#3a1218]/90 border border-[#f06a6a]/55 text-[#ffd6d6] text-xs font-semibold cursor-pointer"
            >
              {errorBannerVi}
            </div>
          )}
          {tab === "local" ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#08131f] border border-[#e7b85a]/30 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-[#f3d489]">
                    Lưu Tự Động (Autosave Cuối Mỗi Quý)
                  </div>
                  {autosaveMeta ? (
                    <div className="text-xs text-[#93a8bc] mt-0.5">
                      {autosaveMeta.label} •{" "}
                      {new Date(autosaveMeta.savedAt).toLocaleString("vi-VN")}
                    </div>
                  ) : (
                    <div className="text-xs text-[#7f95aa]">Chưa có bản lưu tự động</div>
                  )}
                </div>
                {autosaveMeta && (
                  <button
                    onClick={() => void loadIndexedDbSlot("autosave")}
                    className="px-3 py-1.5 rounded-lg bg-[#2f6ea6] hover:bg-[#3a82c2] text-[#f4f8fc] font-semibold text-xs"
                  >
                    Nạp Bản Lưu
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MANUAL_SLOT_IDS.map((slotId, idx) => {
                  const meta = slotMap.get(slotId);
                  return (
                    <div
                      key={slotId}
                      className="p-3 rounded-xl bg-[#07131f]/75 border border-[rgba(148,180,204,0.16)] flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[#dbe8f5]">
                          Ô Lưu #{idx + 1}
                        </div>
                        {meta ? (
                          <div className="text-xs text-[#93a8bc] mt-0.5">
                            {meta.label}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-600">Còn trống</div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {world && !mode.startsWith("online") && (
                          <button
                            onClick={async () => {
                              await saveManualSlot(slotId);
                              await refreshSlots();
                            }}
                            className="px-2.5 py-1 rounded bg-[#e7b85a]/18 hover:bg-[#e7b85a]/30 text-[#f3d489] border border-[#e7b85a]/40 text-xs font-semibold"
                          >
                            Lưu Vào Đây
                          </button>
                        )}
                        {meta && (
                          <>
                            <button
                              onClick={() => void loadIndexedDbSlot(slotId)}
                              className="px-2.5 py-1 rounded bg-[#2f6ea6] hover:bg-[#3a82c2] text-[#f4f8fc] text-xs font-semibold"
                            >
                              Nạp
                            </button>
                            <button
                              onClick={async () => {
                                await deleteSaveSlot(slotId);
                                await refreshSlots();
                              }}
                              className="p-1 rounded bg-[#13273d] hover:bg-red-900/60 text-[#93a8bc] hover:text-[#ffb0b0]"
                              title="Xóa ô lưu"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                {world && (
                  <button
                    onClick={downloadCurrentSaveJson}
                    className="px-4 py-2.5 rounded-xl btn-primary font-bold flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Tải Tệp Lưu .JSON Về Máy
                  </button>
                )}
                <label className="px-4 py-2.5 rounded-xl bg-[#2f6ea6] hover:bg-[#3a82c2] text-[#f4f8fc] font-bold flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Chọn File .JSON Từ Máy Để Nạp
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs text-[#93a8bc] mb-1.5">
                  Xem trước / Dán trực tiếp cấu trúc JSON (`quoc-gia-tranh-ba-save`):
                </label>
                <textarea
                  rows={10}
                  value={jsonPasteText}
                  onChange={(e) => setJsonPasteText(e.target.value)}
                  placeholder='{"format": "quoc-gia-tranh-ba-save", ...}'
                  className="w-full p-3 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] font-mono text-xs text-[#c7d8e8]"
                />
                <button
                  disabled={!jsonPasteText.trim()}
                  onClick={() => importJsonSaveToOffline(jsonPasteText)}
                  className="mt-2 px-4 py-2 rounded-xl bg-[#13273d] hover:bg-slate-700 disabled:opacity-40 text-[#f3d489] font-semibold text-xs"
                >
                  Nạp Nội Dung JSON Ở Trên Vào Chế Độ Chơi Đơn
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
