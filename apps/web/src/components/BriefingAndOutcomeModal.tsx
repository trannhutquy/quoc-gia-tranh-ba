import React from "react";
import { EVENT_CATALOG, VICTORY_GOAL_LABELS_VI } from "@quoc-gia/shared";
import { Award, Download, Infinity as InfinityIcon, Newspaper, Skull, X } from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";
import { describeEventEffects } from "../utils/metricEffects.js";
import { MetricHelp } from "./MetricHelp.js";
import { metricToneClass, previousMetricValue } from "../utils/metricTone.js";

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
      <div className="fixed inset-0 z-50 bg-[#3a2e1f]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
        <div className="paper-scroll-wrap anim-unfurl scroll-sheet max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl text-[#3b2f1d]">
          <div className="flex items-start justify-between gap-4 border-b border-[#dccfae] pb-4">
            <div>
              {me.collapsed ? (
                <div className="inline-flex items-center gap-2 text-[#a63a2b] text-xs font-bold uppercase tracking-wider">
                  <Skull className="w-4 h-4" />
                  Chính quyền sụp đổ (Lượt {me.collapsed.turn})
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 text-[#8a5a16] text-xs font-bold uppercase tracking-wider">
                  <Award className="w-4 h-4" />
                  Tổng kết nhiệm kỳ lịch sử
                </div>
              )}
              <h2 className="font-display text-2xl md:text-3xl font-extrabold text-[#3b2f1d] mt-1">
                {me.collapsed
                  ? COLLAPSE_REASON_VI[me.collapsed.reason]
                  : me.goalAchieved
                    ? `Hoàn thành khát vọng: ${VICTORY_GOAL_LABELS_VI[me.setup.victoryGoal].title}!`
                    : `${me.setup.name} Đứng hạng #${myRank}/${ranked.length} khu vực`}
              </h2>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#8a5a16]">
              Bảng Xếp Hạng Toàn khu vực ({ranked.length} quốc gia)
            </h3>
            <div className="divide-y divide-[#e3d7bc] rounded-xl border border-[#d8c9a8] bg-[#fffdf7]">
              {ranked.map((n, idx) => (
                <div
                  key={n.id}
                  className={`p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                    n.id === myNationId ? "bg-[#efe0b8]/55" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-extrabold text-base text-[#a06a1f] w-6">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-sm text-[#3b2f1d]">
                        {n.setup.name}{" "}
                        {n.goalAchieved && (
                          <span className="text-[#3f6a45] text-xs">
                            ★ Đạt Khát vọng
                          </span>
                        )}
                        {n.collapsed && (
                          <span className="text-[#ff8a8a] text-xs"> (Sụp đổ)</span>
                        )}
                      </div>
                      <div className="text-[#75634c]">
                        GDP {n.macro.gdp.toFixed(0)} tỷ • Ổn định{" "}
                        {n.macro.stability.toFixed(0)} • Tập đoàn kỳ lân {n.industrial.unicorns}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-extrabold text-base text-[#8a5a16]">
                    {n.macro.nationalScore} điểm
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              onClick={downloadCurrentSaveJson}
              className="px-4 py-2.5 rounded-xl btn-secondary font-bold text-sm flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Xuất file lưu kỷ niệm (.JSON)
            </button>
            {!me.collapsed && (!mode.startsWith("online") || isOnlineHost) && (
              <button
                onClick={enableEndlessMode}
                className="px-4 py-2.5 rounded-xl bg-[#6f8f5f] hover:bg-[#5f7f50] text-[#fffaf0] font-bold text-sm flex items-center gap-2 border border-[#8aa37a]"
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
  const prevTradeBalance = previousMetricValue(me, "tradeBalance");
  const taxRevenueValue = rep.taxRevenue - rep.corruptionLeak;
  const tradeBalanceValue = rep.tradeNetRevenue + rep.tariffRevenue;

  return (
    <div className="fixed inset-0 z-40 bg-[#3a2e1f]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="paper-scroll-wrap anim-unfurl scroll-sheet max-w-3xl w-full max-h-[88vh] flex flex-col text-[#3b2f1d]">
        <div className="relative px-5 md:px-7 pt-7 pb-4 border-b border-[#dccfae] bg-[linear-gradient(180deg,rgba(255,251,242,0.95),rgba(246,238,220,0.88))]">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.28em] uppercase text-[#9a825f] font-semibold">
            Mật tấu triều đình
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 text-[#7a4e12] font-bold min-w-0">
              <div className="mt-0.5 p-2 rounded-full bg-[#efe0b8] border border-[#d8c28f] shrink-0">
                <Newspaper className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-lg md:text-xl leading-tight">Nhật báo quốc gia & hồ sơ quyết sách</div>
                <div className="text-xs md:text-sm text-[#75634c] font-semibold mt-0.5">
                  Năm {world.calendar.year}, Quý {world.calendar.quarter} • Trình nguyên thủ ký duyệt
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowBriefingModal(false)}
              className="p-2 rounded-lg hover:bg-[#efe3c7] text-[#75634c] shrink-0"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 md:p-7 overflow-y-auto space-y-5 text-sm bg-[linear-gradient(180deg,#fffdf8_0%,#fbf5e6_100%)]">
          {/* Headlines & Fiscal Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="paper-card p-3.5 rounded-xl space-y-2">
              <div className="text-xs font-bold uppercase text-[#8a5a16]">
                Điểm báo Đầu Quý
              </div>
              {me.media.headlines.slice(0, 2).map((hl) => (
                <p key={hl.id} className="text-xs text-[#4a3b28] leading-relaxed">
                  • <b>[{hl.outlet}]</b> {hl.text}
                </p>
              ))}
            </div>
            <div className="paper-card p-3.5 rounded-xl text-xs space-y-1">
              <div className="font-bold uppercase text-[#8a5a16] mb-1">
                Quyết toán tài khóa & ngoại thương
              </div>
              <div className="flex justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[#75634c]">
                  Thu thuế (sau thất thoát):
                  <MetricHelp metric="taxRevenue" />
                </span>
                <span
                  className={`font-bold whitespace-nowrap ${metricToneClass(
                    "taxRevenue",
                    taxRevenueValue
                  )}`}
                >
                  +{taxRevenueValue.toFixed(1)} tỷ
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[#75634c]">
                  Cán cân xuất nhập khẩu & thuế quan:
                  <MetricHelp metric="tradeBalance" />
                </span>
                <span
                  className={`font-bold whitespace-nowrap ${metricToneClass(
                    "tradeBalance",
                    tradeBalanceValue,
                    prevTradeBalance
                  )}`}
                >
                  {tradeBalanceValue >= 0 ? "+" : ""}
                  {tradeBalanceValue.toFixed(1)} tỷ
                </span>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#dccfae] pt-1">
                <span className="inline-flex items-center gap-1 text-[#5a4832] font-semibold">
                  Thặng dư / Thâm hụt ròng:
                  <MetricHelp metric="fiscalNetBalance" />
                </span>
                <span
                  className={`font-extrabold whitespace-nowrap ${metricToneClass(
                    "fiscalNetBalance",
                    rep.netBalance
                  )}`}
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
                <div className="text-xs font-bold uppercase tracking-wider text-[#8a5a16]">
                  Hồ sơ trình nguyên thủ phê duyệt ({me.events.hand.length})
                </div>
                <p className="mt-1 text-[11px] text-[#75634c] leading-relaxed">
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
                    className="paper-card p-4 rounded-xl space-y-3"
                  >
                    <div>
                      <h3 className="font-display font-bold text-base md:text-lg text-[#3b2f1d]">
                        {card.title}
                      </h3>
                      <p className="text-xs md:text-sm text-[#5a4832] mt-1 leading-relaxed">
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
                            className={`relative w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-3 ${
                              isPicked
                                ? "bg-[#efe0b8] border-[#c89a4a] text-[#3b2f1d] shadow-[inset_0_0_0_1px_rgba(200,154,74,0.25)]"
                                : "bg-[#fffdf7] border-[#dccfae] hover:border-[#c8a86a] hover:bg-[#fff9ec] text-[#4a3b28]"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-xs md:text-sm">
                                {opt.label}
                              </div>
                              {hasStructuredEffects && effectSummary ? (
                                <div className="mt-2 space-y-1.5">
                                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7a6a55]">
                                    Tác động dự kiến
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {effectSummary.changes.map((change) => (
                                      <span
                                        key={change.id}
                                        title={`${change.label} (${change.scale}): ${change.description} Hiện tại ${change.beforeText} → dự kiến ${change.afterText}.`}
                                        className={`inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-lg border px-2 py-1 text-[11px] leading-tight ${
                                          change.beneficial
                                            ? "border-[#8fb08a] bg-[#edf6ea] text-[#3f6a45]"
                                            : "border-[#d7a39a] bg-[#fbefed] text-[#9a3f33]"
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
                                    <div className="text-[10px] text-[#6a5a86] italic">
                                      Mở khóa một diễn biến mới trong các quý sau.
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="text-[11px] text-[#8a5a16] mt-0.5">
                                  {opt.hintVi}
                                </div>
                              )}
                            </div>
                            {isPicked && (
                              <span
                                role="img"
                                aria-label="Đã duyệt"
                                title="Đã duyệt"
                                className="approval-stamp"
                              >
                                ĐÃ DUYỆT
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
            <p className="text-xs text-[#75634c]">
              Không có hồ sơ khẩn cấp nào tồn đọng trong quý này.
            </p>
          )}
        </div>

        <div className="px-5 md:px-7 py-4 border-t border-[#dccfae] bg-[linear-gradient(180deg,rgba(246,238,220,0.7),rgba(243,232,206,0.95))] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] text-[#7a6a55] italic">Ký tên để ban hành quyết sách cho quý này.</div>
          <button
            type="button"
            onClick={() => setShowBriefingModal(false)}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl btn-primary font-extrabold text-sm"
          >
            Vào bàn điều hành quốc gia
          </button>
        </div>
      </div>
    </div>
  );
}
