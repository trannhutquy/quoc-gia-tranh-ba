import React from "react";
import { EVENT_CATALOG, VICTORY_GOAL_LABELS_VI } from "@quoc-gia/shared";
import { Award, Check, Download, Infinity as InfinityIcon, Newspaper, Skull, X } from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";
import { describeEventEffects } from "../utils/metricEffects.js";
import { MetricHelp } from "./MetricHelp.js";

const COLLAPSE_REASON_VI: Record<string, string> = {
  coup: "Đảo chính quân sự lật đổ nội các",
  revolution: "Cách mạng đường phố làm sụp đổ chính quyền",
  default: "Vỡ nợ quốc gia kiệt quệ tài khóa 3 quý liên tiếp",
  electionLoss: "Thất bại trong kỳ tổng tuyển cử quốc gia",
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
        <div className="bg-[#0b1c2e] border border-[#e7b85a]/50 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-[rgba(148,180,204,0.16)] pb-4">
            <div>
              {me.collapsed ? (
                <div className="inline-flex items-center gap-2 text-[#ff8a8a] text-xs font-bold uppercase tracking-wider">
                  <Skull className="w-4 h-4" />
                  Chính quyền sụp đổ (Lượt {me.collapsed.turn})
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 text-[#f0c86a] text-xs font-bold uppercase tracking-wider">
                  <Award className="w-4 h-4" />
                  Tổng kết nhiệm kỳ lịch sử
                </div>
              )}
              <h2 className="text-2xl font-extrabold text-[#f4f8fc] mt-1">
                {me.collapsed
                  ? COLLAPSE_REASON_VI[me.collapsed.reason]
                  : me.goalAchieved
                    ? `Hoàn thành khát vọng: ${VICTORY_GOAL_LABELS_VI[me.setup.victoryGoal].title}!`
                    : `${me.setup.name} Đứng hạng #${myRank}/${ranked.length} khu vực`}
              </h2>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#f3d489]">
              Bảng Xếp Hạng Toàn khu vực ({ranked.length} quốc gia)
            </h3>
            <div className="divide-y divide-slate-800 rounded-xl border border-[rgba(148,180,204,0.16)] bg-[#08131f]">
              {ranked.map((n, idx) => (
                <div
                  key={n.id}
                  className={`p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                    n.id === myNationId ? "bg-[#e7b85a]/10" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-extrabold text-base text-[#f0c86a] w-6">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-sm text-[#f4f8fc]">
                        {n.setup.name}{" "}
                        {n.goalAchieved && (
                          <span className="text-[#7ee2a8] text-xs">
                            ★ Đạt Khát vọng
                          </span>
                        )}
                        {n.collapsed && (
                          <span className="text-[#ff8a8a] text-xs"> (Sụp đổ)</span>
                        )}
                      </div>
                      <div className="text-[#93a8bc]">
                        GDP {n.macro.gdp.toFixed(0)} tỷ • Ổn định{" "}
                        {n.macro.stability.toFixed(0)} • Kỳ lân {n.industrial.unicorns}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-extrabold text-base text-[#f3d489]">
                    {n.macro.nationalScore} điểm
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              onClick={downloadCurrentSaveJson}
              className="px-4 py-2.5 rounded-xl bg-[#13273d] hover:bg-slate-700 text-[#f3d489] font-bold text-sm flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Xuất file lưu kỷ niệm (.JSON)
            </button>
            {!me.collapsed && (!mode.startsWith("online") || isOnlineHost) && (
              <button
                onClick={enableEndlessMode}
                className="px-4 py-2.5 rounded-xl bg-[#2f8f62] hover:bg-[#39a774] text-[#f4f8fc] font-bold text-sm flex items-center gap-2"
              >
                <InfinityIcon className="w-4 h-4" />
                Tiếp Tục Chế Độ Vô Tận (Endless)
              </button>
            )}
            <button
              onClick={resetToMenu}
              className="px-5 py-2.5 rounded-xl btn-primary font-extrabold text-sm"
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
      <div className="bg-[#0b1c2e] border border-[rgba(148,180,204,0.24)] rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[rgba(148,180,204,0.16)]">
          <div className="flex items-center gap-2 text-[#f3d489] font-bold">
            <Newspaper className="w-5 h-5" />
            Nhật báo quốc gia & hồ sơ quyết sách — Năm {world.calendar.year}, Quý{" "}
            {world.calendar.quarter}
          </div>
          <button
            onClick={() => setShowBriefingModal(false)}
            className="p-1.5 rounded-lg hover:bg-[#13273d] text-[#93a8bc]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          {/* Headlines & Fiscal Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-2">
              <div className="text-xs font-bold uppercase text-[#f0c86a]">
                Điểm báo Đầu Quý
              </div>
              {me.media.headlines.slice(0, 2).map((hl) => (
                <p key={hl.id} className="text-xs text-[#dbe8f5] leading-relaxed">
                  • <b>[{hl.outlet}]</b> {hl.text}
                </p>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] text-xs space-y-1">
              <div className="font-bold uppercase text-[#f0c86a] mb-1">
                Quyết toán tài khóa & ngoại thương
              </div>
              <div className="flex justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[#93a8bc]">
                  Thu thuế (sau thất thoát):
                  <MetricHelp metric="taxRevenue" />
                </span>
                <span className="text-[#7ee2a8] font-bold whitespace-nowrap">
                  +{(rep.taxRevenue - rep.corruptionLeak).toFixed(1)} tỷ
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[#93a8bc]">
                  Cán cân xuất nhập khẩu & thuế quan:
                  <MetricHelp metric="tradeBalance" />
                </span>
                <span
                  className={`font-bold whitespace-nowrap ${
                    rep.tradeNetRevenue + rep.tariffRevenue >= 0
                      ? "text-[#7ee2a8]"
                      : "text-[#ff8a8a]"
                  }`}
                >
                  {rep.tradeNetRevenue + rep.tariffRevenue >= 0 ? "+" : ""}
                  {(rep.tradeNetRevenue + rep.tariffRevenue).toFixed(1)} tỷ
                </span>
              </div>
              <div className="flex justify-between gap-2 border-t border-[rgba(148,180,204,0.16)] pt-1">
                <span className="inline-flex items-center gap-1 text-[#c7d8e8] font-semibold">
                  Thặng dư / Thâm hụt ròng:
                  <MetricHelp metric="fiscalNetBalance" />
                </span>
                <span
                  className={`font-extrabold whitespace-nowrap ${
                    rep.netBalance >= 0 ? "text-[#7ee2a8]" : "text-[#ff8a8a]"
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
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#f3d489]">
                  Hồ sơ trình nguyên thủ phê duyệt ({me.events.hand.length})
                </div>
                <p className="mt-1 text-[11px] text-[#93a8bc] leading-relaxed">
                  Mỗi phương án hiển thị tác động thực tế lên chỉ số. Phần sau mũi tên là ước tính nếu chọn ngay bây giờ; các phương án khác trong quý có thể cộng dồn thêm.
                </p>
              </div>
              {me.events.hand.map((card) => {
                const chosenId = draftOrders.eventChoices?.[card.eventId];
                const eventDef = EVENT_CATALOG.find(
                  (event) => event.id === card.eventId
                );
                return (
                  <div
                    key={card.eventId}
                    className="p-4 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)] space-y-3"
                  >
                    <div>
                      <h3 className="font-bold text-base text-[#f4f8fc]">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[#c7d8e8] mt-1 leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                    <div className="space-y-2">
                      {card.options.map((opt) => {
                        const isPicked = chosenId === opt.id;
                        const optionDef = eventDef?.options.find(
                          (option) => option.id === opt.id
                        );
                        const effectSummary = optionDef
                          ? describeEventEffects(me, optionDef.effects)
                          : null;
                        const hasStructuredEffects = Boolean(
                          effectSummary && effectSummary.changes.length > 0
                        );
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
                                ? "bg-[#e7b85a]/18 border-[#f0c86a] text-[#f4f8fc]"
                                : "bg-[#0b1c2e]/86 border-[rgba(148,180,204,0.16)] hover:border-[rgba(148,180,204,0.35)] text-[#dbe8f5]"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-xs md:text-sm">
                                {opt.label}
                              </div>
                              {hasStructuredEffects && effectSummary ? (
                                <div className="mt-2 space-y-1.5">
                                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#93a8bc]">
                                    Tác động dự kiến
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {effectSummary.changes.map((change) => (
                                      <span
                                        key={change.id}
                                        title={`${change.label} (${change.scale}): ${change.description} Hiện tại ${change.beforeText} → dự kiến ${change.afterText}.`}
                                        className={`inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-lg border px-2 py-1 text-[11px] leading-tight ${
                                          change.beneficial
                                            ? "border-[#62d394]/35 bg-[#62d394]/10 text-[#a5f0c7]"
                                            : "border-[#f06a6a]/35 bg-[#f06a6a]/10 text-[#ffb0b0]"
                                        }`}
                                      >
                                        <span className="font-bold">
                                          {change.label}
                                        </span>
                                        <span className="font-extrabold">
                                          {change.deltaText}
                                        </span>
                                        <span className="text-[10px] opacity-80">
                                          {change.beforeText} → {change.afterText}
                                        </span>
                                      </span>
                                    ))}
                                  </div>
                                  {effectSummary.hasHiddenOutcome && (
                                    <div className="text-[10px] text-[#9bc8ff]">
                                      Mở khóa một diễn biến mới trong các quý sau.
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="text-[11px] text-[#f0c86a]/90 mt-0.5">
                                  {opt.hintVi}
                                </div>
                              )}
                            </div>
                            {isPicked && (
                              <span className="px-2 py-0.5 rounded bg-[#e7b85a] text-[#1a1407] text-xs font-extrabold flex items-center gap-1 shrink-0">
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
            <p className="text-xs text-[#93a8bc]">
              Không có hồ sơ khẩn cấp nào tồn đọng trong quý này.
            </p>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[rgba(148,180,204,0.16)] flex justify-end">
          <button
            type="button"
            onClick={() => setShowBriefingModal(false)}
            className="px-5 py-2 rounded-xl btn-primary font-extrabold text-sm"
          >
            Vào bàn điều hành quốc gia
          </button>
        </div>
      </div>
    </div>
  );
}
