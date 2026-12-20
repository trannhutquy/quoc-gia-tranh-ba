import React from "react";
import { Compass, Flag, Landmark, Newspaper, TrendingUp } from "lucide-react";
import { VICTORY_GOAL_LABELS_VI } from "@quoc-gia/shared";
import { useGameStore } from "../store/useGameStore.js";

export function IntroModal() {
  const world = useGameStore((s) => s.world);
  const myNationId = useGameStore((s) => s.myNationId);
  const showIntroModal = useGameStore((s) => s.showIntroModal);
  const dismissIntro = useGameStore((s) => s.dismissIntro);

  if (!showIntroModal || !world) return null;
  const me = world.nations[myNationId];
  if (!me) return null;

  const goal = VICTORY_GOAL_LABELS_VI[me.setup.victoryGoal];

  return (
    <div className="fixed inset-0 z-50 bg-[#3a2e1f]/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="paper-scroll-wrap anim-unfurl scroll-sheet max-w-3xl w-full max-h-[88vh] flex flex-col text-[#3b2f1d]">
        <div className="relative px-5 md:px-7 pt-7 pb-4 border-b border-[#dccfae] bg-[linear-gradient(180deg,rgba(255,251,242,0.96),rgba(246,238,220,0.9))]">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.28em] uppercase text-[#9a825f] font-semibold">
            Hồ sơ mật quốc gia
          </div>
          <div className="flex items-start gap-3">
            <div className="mt-0.5 p-2 rounded-full bg-[#efe0b8] border border-[#d8c28f] shrink-0 text-[#7a4e12]">
              <Flag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-xl md:text-2xl leading-tight text-[#3b2f1d]">
                Nhiệm kỳ của bạn bắt đầu
              </div>
              <div className="text-xs md:text-sm text-[#75634c] font-semibold mt-1">
                {me.setup.name} • Năm {world.calendar.year}, Quý {world.calendar.quarter} • Khát vọng: {goal.title}
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 md:p-7 overflow-y-auto space-y-4 text-sm bg-[linear-gradient(180deg,#fffdf8_0%,#fbf5e6_100%)]">
          <div className="paper-card p-4 rounded-xl">
            <p className="text-[#4a3b28] leading-relaxed">
              Bạn vừa tiếp nhận chiếc ghế lãnh đạo giữa một khu vực đầy biến động. Mỗi quý là một lượt quyết sách:
              cân bằng ngân khố, tăng trưởng, ổn định xã hội, ngoại giao và an ninh. Mỗi lựa chọn đều có cả{" "}
              <span className="font-semibold text-[#3f6a45]">lợi ích</span> lẫn{" "}
              <span className="font-semibold text-[#9a3f33]">đánh đổi</span> — không có quyết định nào miễn phí.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="paper-card p-3.5 rounded-xl">
              <div className="flex items-center gap-2 font-bold text-[#8a5a16] mb-1">
                <Newspaper className="w-4 h-4" />1. Đọc tình hình
              </div>
              <p className="text-xs text-[#5a4832] leading-relaxed">
                Xem bản tin quý và hồ sơ quyết sách. Màu chỉ số: <span className="text-emerald-700 font-semibold">xanh</span> = ổn/tốt, <span className="text-amber-700 font-semibold">vàng</span> = cần chú ý, <span className="text-rose-700 font-semibold">đỏ</span> = đáng lo, <span className="text-slate-700 font-semibold">đen</span> = chưa đổi.
              </p>
            </div>
            <div className="paper-card p-3.5 rounded-xl">
              <div className="flex items-center gap-2 font-bold text-[#8a5a16] mb-1">
                <Landmark className="w-4 h-4" />2. Ra quyết định
              </div>
              <p className="text-xs text-[#5a4832] leading-relaxed">
                Điều chỉnh thuế, ngân sách, luật, thương mại, ngoại giao, tổ chức quốc tế, xã hội, dân tộc và tôn giáo. Mỗi chính sách đều có mặt lợi và mặt hại.
              </p>
            </div>
            <div className="paper-card p-3.5 rounded-xl">
              <div className="flex items-center gap-2 font-bold text-[#8a5a16] mb-1">
                <Compass className="w-4 h-4" />3. Chốt quý
              </div>
              <p className="text-xs text-[#5a4832] leading-relaxed">
                Nhấn "Kết thúc quý" để thế giới phản ứng. Theo đuổi khát vọng của bạn hoặc giành điểm quốc gia cao nhất.
              </p>
            </div>
          </div>

          <div className="paper-card p-3.5 rounded-xl text-xs text-[#5a4832] flex gap-2 items-start">
            <TrendingUp className="w-4 h-4 text-[#8a5a16] mt-0.5 shrink-0" />
            <div>
              <span className="font-bold text-[#3b2f1d]">Mẹo mở đầu:</span> Giữ ngân khố dương, ổn định cao; theo dõi dân số, tỷ lệ sinh và ô nhiễm. Gia nhập tổ chức quốc tế tốn Vốn chính trị nhưng có thể mang lại lợi thế dài hạn.
            </div>
          </div>
        </div>

        <div className="px-5 md:px-7 py-4 border-t border-[#dccfae] bg-[linear-gradient(180deg,rgba(246,238,220,0.7),rgba(243,232,206,0.95))] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] text-[#7a6a55] italic">Chúc nhiệm kỳ của bạn vững vàng.</div>
          <button
            type="button"
            onClick={dismissIntro}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl btn-primary font-extrabold text-sm"
          >
            Bắt đầu điều hành
          </button>
        </div>
      </div>
    </div>
  );
}
