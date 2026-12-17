import React from "react";
import {
  BookOpen,
  Compass,
  Flag,
  Globe2,
  Info,
  Landmark,
  MessageSquare,
  Save,
  Swords,
  TrendingUp,
  X,
} from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";
import { METRIC_GUIDES, MetricKey } from "../data/metricGuide.js";

const GUIDE_METRIC_KEYS: MetricKey[] = [
  "treasury",
  "gdp",
  "gdpGrowth",
  "politicalCapital",
  "stability",
  "approval",
  "ruleOfLaw",
  "corruption",
  "inflation",
  "publicDebt",
  "nationalScore",
  "commodityBalance",
];

const STEPS = [
  {
    icon: Flag,
    title: "1. Chọn quốc gia và mục tiêu",
    text: "Chọn quy mô thế giới (6/8/10 nước), thời lượng (16 hoặc 32 quý), rồi chọn quốc gia khởi đầu. Mỗi quốc gia có đặc tính, thể chế và khát vọng chiến thắng riêng.",
  },
  {
    icon: NewspaperIcon,
    title: "2. Đọc bản tin đầu quý",
    text: "Mỗi quý có sự kiện và hồ sơ quyết sách. Chọn phương án cho từng sự kiện trước khi chốt lượt để giảm rủi ro chính trị, kinh tế hoặc ngoại giao.",
  },
  {
    icon: Landmark,
    title: "3. Điều hành nội chính",
    text: "Trong các tab Tổng quan/Kinh tế/Nội các/Luật: điều chỉnh thuế, ngân sách, chương trình, bộ trưởng, vùng nội địa và luật. Theo dõi ngân khố, GDP, ổn định, ủng hộ và vốn chính trị.",
  },
  {
    icon: TrendingUp,
    title: "4. Quản lý thương mại & liên minh",
    text: "Tab Giao thương & Khối: ký hợp đồng xuất nhập khẩu, đặt thuế quan/cấm vận, gia nhập hoặc lập khối. Cân bằng 5 hàng hóa chiến lược: lương thực, năng lượng, vật liệu, công nghệ, vũ khí.",
  },
  {
    icon: Swords,
    title: "5. Ngoại giao, tình báo, an ninh",
    text: "Dùng quan hệ song phương, đề nghị ngoại giao, tình báo và hành động quân sự khi cần. Chiến dịch biên giới/phong tỏa có lợi thế nhưng tốn tài nguyên và làm tăng căng thẳng.",
  },
  {
    icon: Compass,
    title: "6. Chốt quý và xem kết quả",
    text: "Nhấn “Kết Thúc Quý” (offline) hoặc “Chốt Quý” (online). Thế giới sẽ được mô phỏng: kinh tế, thương mại, chính trị, sự kiện và xếp hạng sẽ cập nhật.",
  },
];

function NewspaperIcon(props: React.ComponentProps<typeof BookOpen>) {
  return <BookOpen {...props} />;
}

export function GuideModal() {
  const showGuideModal = useGameStore((s) => s.showGuideModal);
  const setShowGuideModal = useGameStore((s) => s.setShowGuideModal);

  if (!showGuideModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="panel panel-glow rounded-2xl max-w-5xl w-full max-h-[88vh] flex flex-col shadow-2xl anim-rise border-[#e7b85a]/25">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(148,180,204,0.16)]">
          <div>
            <div className="inline-flex items-center gap-2 text-[#f3d489] font-display font-bold text-lg">
              <BookOpen className="w-5 h-5" />
              Hướng dẫn chơi
            </div>
            <p className="text-xs text-[#93a8bc] mt-1">
              Cách điều hành quốc gia trong Đại Chiến Lược: Quốc Gia Tranh Bá
            </p>
          </div>
          <button
            onClick={() => setShowGuideModal(false)}
            className="p-2 rounded-lg hover:bg-[#1a3552] text-[#93a8bc]"
            aria-label="Đóng hướng dẫn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="panel-soft rounded-xl p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#93a8bc] font-bold mb-1">Mục tiêu</div>
              <p className="text-sm text-[#dbe8f5] leading-relaxed">
                Giữ quốc gia ổn định, phát triển kinh tế và ảnh hưởng ngoại giao. Thắng bằng điểm quốc gia/khát vọng, hoặc sống sót qua các khủng hoảng.
              </p>
            </div>
            <div className="panel-soft rounded-xl p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#93a8bc] font-bold mb-1">Nhịp chơi</div>
              <p className="text-sm text-[#dbe8f5] leading-relaxed">
                Game theo <span className="text-[#f3d489] font-semibold">lượt/quý</span>. Bạn ra quyết định, AI/các người chơi khác cũng vậy, rồi hệ thống mô phỏng kết quả của cả thế giới.
              </p>
            </div>
            <div className="panel-soft rounded-xl p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#93a8bc] font-bold mb-1">Chế độ</div>
              <p className="text-sm text-[#dbe8f5] leading-relaxed">
                <span className="text-[#7ee2a8] font-semibold">Offline</span>: chơi đơn với AI. <span className="text-[#9bc8ff] font-semibold">Online</span>: tạo/join phòng bằng mã 6 ký tự, chơi cùng người thật.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="panel-soft rounded-xl p-4 hover-lift">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#e7b85a]/12 border border-[#e7b85a]/25 flex items-center justify-center shrink-0">
                      <Icon className="w-4.5 h-4.5 text-[#f3d489]" />
                    </div>
                    <div>
                      <div className="font-bold text-[#f4f8fc] text-sm">{step.title}</div>
                      <p className="text-xs text-[#b7c9da] mt-1 leading-relaxed">{step.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#62d394]/20 bg-[#163126]/35 p-4">
              <div className="flex items-center gap-2 font-bold text-[#a5f0c7] text-sm mb-2">
                <Save className="w-4 h-4" /> Lưu & tiếp tục
              </div>
              <ul className="text-xs text-[#cfe3d8] space-y-1.5 leading-relaxed">
                <li>• Autosave tự lưu cuối mỗi quý (offline).</li>
                <li>• Có 10 ô lưu thủ công trong trình duyệt (IndexedDB).</li>
                <li>• Có thể xuất/nhập file <span className="font-mono text-[#f3d489]">.json</span> để sao lưu hoặc chuyển máy.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-[#4ea1ff]/20 bg-[#12263a]/45 p-4">
              <div className="flex items-center gap-2 font-bold text-[#9bc8ff] text-sm mb-2">
                <Globe2 className="w-4 h-4" /> Mẹo nhanh
              </div>
              <ul className="text-xs text-[#d2e3f3] space-y-1.5 leading-relaxed">
                <li>• Thiếu hàng hóa sẽ kéo tăng lạm phát và giảm ổn định.</li>
                <li>• Thuế quan/cấm vận ảnh hưởng cả quan hệ lẫn chuỗi cung ứng.</li>
                <li>• Theo dõi “Bản tin” để xử lý sự kiện trước khi chốt quý.</li>
                <li>• Online: bấm “Chốt Quý” để hệ thống biết bạn đã sẵn sàng.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-[#f3d489] text-sm">
              <Info className="w-4 h-4" /> Cẩm nang chỉ số
            </div>
            <p className="text-[11px] text-[#93a8bc] leading-relaxed">
              Các chỉ số thường gặp và thang đo tương ứng. Rê chuột hoặc bấm biểu tượng ⓘ cạnh chỉ số trong game để xem giải thích nhanh.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {GUIDE_METRIC_KEYS.map((key) => {
                const metric = METRIC_GUIDES[key];
                return (
                  <div key={key} className="panel-soft rounded-xl p-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#f4f8fc]">
                        {metric.label}
                      </span>
                      <span className="rounded-full border border-[rgba(148,180,204,0.24)] bg-[#13273d] px-2 py-0.5 text-[10px] font-semibold text-[#9bc8ff]">
                        {metric.scale}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#b7c9da]">
                      {metric.description}
                    </p>
                    <p className="mt-1.5 text-[10px] font-semibold text-[#93a8bc]">
                      {metric.goodDirection > 0
                        ? "↑ Tăng là tốt, giảm là bất lợi"
                        : "↓ Giảm là tốt, tăng là bất lợi"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 border-t border-[rgba(148,180,204,0.12)]">
            <div className="text-[11px] text-[#93a8bc] flex items-center gap-2">
              <MessageSquare className="w-3.5 h-3.5" />
              Trong game có thể mở lại hướng dẫn từ thanh lệnh trên cùng.
            </div>
            <button
              onClick={() => setShowGuideModal(false)}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm"
            >
              Bắt đầu điều hành
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
