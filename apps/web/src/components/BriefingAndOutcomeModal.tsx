import React from "react";
import { VICTORY_GOAL_LABELS_VI } from "@quoc-gia/shared";
import { Award, Check, Download, Infinity as InfinityIcon, Newspaper, Skull, X } from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";

const COLLAPSE_REASON_VI: Record<string, string> = {
  coup: "Đảo chính Quân sự lật đổ Nội các",
  revolution: "Cách mạng đường phố làm sụp đổ chính quyền",
  default: "Vỡ nợ Quốc gia kiệt quệ tài khóa 3 quý liên tiếp",
  electionLoss: "Thất bại trong kỳ Tổng tuyển cử Quốc gia",
};

export function BriefingAndOutcomeModal() {
  const world = useGameStore((s) => s.world);
  const mode = useGameStore((s) => s.mode);
  const isOnlineHost = useGameStore((s) => s.isOnlineHost);
  const myNationId = useGameStore((s) => s.myNationId);
  const showBriefingModal = useGameStore((s) => s.showBriefingModal);
  const draftOrders = useGameStore((s) => s.draftOrders);
  const chooseDilemmaOption = useGameStore((s) => s.chooseDilemmaOption);
  const setShowBriefingModal = useGameStore((s) => s.setShowBriefingModal);
  const downloadCurrentSaveJson = useGameStore((s) => s.downloadCurrentSaveJson);
  const enableEndlessMode = useGameStore((s) => s.enableEndlessMode);
  const resetToMenu = useGameStore((s) => s.resetToMenu);

  if (!world) return null;
  const me = world.nations[myNationId];
  if (!me) return null;

  const isGameOverScreen = world.calendar.isFinished || Boolean(me.collapsed);

  if (isGameOverScreen) {
    const ranked = Object.values(world.nations).sort(
      (a, b) => b.macro.nationalScore - a.macro.nationalScore
    );
    const myRank = ranked.findIndex((n) => n.id === myNationId) + 1;

    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-amber-500/50 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              {me.collapsed ? (
                <div className="inline-flex items-center gap-2 text-red-400 text-xs font-bold uppercase tracking-wider">
                  <Skull className="w-4 h-4" />
                  Chính Quyền Sụp Đổ (Lượt {me.collapsed.turn})
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                  <Award className="w-4 h-4" />
                  Tổng Kết Nhiệm Kỳ Lịch Sử
                </div>
              )}
              <h2 className="text-2xl font-extrabold text-white mt-1">
                {me.collapsed
                  ? COLLAPSE_REASON_VI[me.collapsed.reason]
                  : me.goalAchieved
                    ? `Hoàn Thành Khát Vọng: ${VICTORY_GOAL_LABELS_VI[me.setup.victoryGoal].title}!`
                    : `${me.setup.name} Đứng Hạng #${myRank}/${ranked.length} Khu Vực`}
              </h2>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-amber-300">
              Bảng Xếp Hạng Toàn Khu Vực ({ranked.length} Quốc Gia)
            </h3>
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950">
              {ranked.map((n, idx) => (
                <div
                  key={n.id}
                  className={`p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                    n.id === myNationId ? "bg-amber-500/10" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-extrabold text-base text-amber-400 w-6">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-sm text-white">
                        {n.setup.name}{" "}
                        {n.goalAchieved && (
                          <span className="text-emerald-400 text-xs">
                            ★ Đạt Khát vọng
                          </span>
                        )}
                        {n.collapsed && (
                          <span className="text-red-400 text-xs"> (Sụp đổ)</span>
                        )}
                      </div>
                      <div className="text-slate-400">
                        GDP {n.macro.gdp.toFixed(0)} tỷ • Ổn định{" "}
                        {n.macro.stability.toFixed(0)} • Kỳ lân {n.industrial.unicorns}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-extrabold text-base text-amber-300">
                    {n.macro.nationalScore} điểm
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              onClick={downloadCurrentSaveJson}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-sm flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Xuất File Lưu Kỷ Niệm (.JSON)
            </button>
            {!me.collapsed && (!mode.startsWith("online") || isOnlineHost) && (
              <button
                onClick={enableEndlessMode}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-2"
              >
                <InfinityIcon className="w-4 h-4" />
                Tiếp Tục Chế Độ Vô Tận (Endless)
              </button>
            )}
            <button
              onClick={resetToMenu}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm"
            >
              Về Màn Hình Chính
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!showBriefingModal) return null;

  const rep = me.economy.lastFiscalReport;

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2 text-amber-300 font-bold">
            <Newspaper className="w-5 h-5" />
            NHẬT BÁO QUỐC GIA & HỒ SƠ QUYẾT SÁCH — Năm {world.calendar.year}, Quý{" "}
            {world.calendar.quarter}
          </div>
          <button
            onClick={() => setShowBriefingModal(false)}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          {/* Headlines & Fiscal Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-bold uppercase text-amber-400">
                Điểm báo Đầu Quý
              </div>
              {me.media.headlines.slice(0, 2).map((hl) => (
                <p key={hl.id} className="text-xs text-slate-200 leading-relaxed">
                  • <b>[{hl.outlet}]</b> {hl.text}
                </p>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
              <div className="font-bold uppercase text-amber-400 mb-1">
                Quyết toán Tài khóa & Ngoại thương
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Thu thuế (sau thất thoát):</span>
                <span className="text-emerald-400 font-bold">
                  +{(rep.taxRevenue - rep.corruptionLeak).toFixed(1)} tỷ
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cán cân Xuất nhập khẩu & Thuế quan:</span>
                <span
                  className={`font-bold ${
                    rep.tradeNetRevenue + rep.tariffRevenue >= 0
                      ? "text-emerald-400"
                      : "text-red-400"
                  }`}
                >
                  {rep.tradeNetRevenue + rep.tariffRevenue >= 0 ? "+" : ""}
                  {(rep.tradeNetRevenue + rep.tariffRevenue).toFixed(1)} tỷ
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-1">
                <span className="text-slate-300 font-semibold">Thặng dư / Thâm hụt ròng:</span>
                <span
                  className={`font-extrabold ${
                    rep.netBalance >= 0 ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {rep.netBalance >= 0 ? "+" : ""}
                  {rep.netBalance.toFixed(1)} tỷ
                </span>
              </div>
            </div>
          </div>

          {/* Dilemma Cards */}
          {me.events.hand.length > 0 ? (
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Hồ Sơ Trình Nguyên Thủ Phê Duyệt ({me.events.hand.length})
              </div>
              {me.events.hand.map((card) => {
                const chosenId = draftOrders.eventChoices?.[card.eventId];
                return (
                  <div
                    key={card.eventId}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                  >
                    <div>
                      <h3 className="font-bold text-base text-white">
                        {card.title}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                    <div className="space-y-2">
                      {card.options.map((opt) => {
                        const isPicked = chosenId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`event-opt-${card.eventId}-${opt.id}`}
                            onClick={() =>
                              chooseDilemmaOption(card.eventId, opt.id)
                            }
                            className={`w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-3 ${
                              isPicked
                                ? "bg-amber-500/20 border-amber-400 text-white"
                                : "bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-200"
                            }`}
                          >
                            <div>
                              <div className="font-bold text-xs md:text-sm">
                                {opt.label}
                              </div>
                              <div className="text-[11px] text-amber-300/90 mt-0.5">
                                {opt.hintVi}
                              </div>
                            </div>
                            {isPicked && (
                              <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1 shrink-0">
                                <Check className="w-3.5 h-3.5" />
                                Đã ký
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Không có hồ sơ khẩn cấp nào tồn đọng trong quý này.
            </p>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={() => setShowBriefingModal(false)}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm"
          >
            Vào Bàn Điều Hành Quốc Gia
          </button>
        </div>
      </div>
    </div>
  );
}
