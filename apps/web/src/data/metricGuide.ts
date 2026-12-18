import { FactionId } from "@quoc-gia/shared";

export type MetricKey =
  | "treasury"
  | "gdp"
  | "gdpGrowth"
  | "politicalCapital"
  | "stability"
  | "approval"
  | "ruleOfLaw"
  | "corruption"
  | "inflation"
  | "publicDebt"
  | "territory"
  | "diplomacy"
  | "combatPower"
  | "coreTech"
  | "trueUnrest"
  | "nationalScore"
  | "taxRevenue"
  | "tradeBalance"
  | "fiscalNetBalance"
  | "commodityBalance"
  | "shortage"
  | "factionApproval"
  | "counterIntel"
  | "coupRisk";

export interface MetricGuide {
  label: string;
  description: string;
  /** Thang đo / đơn vị hiển thị ngắn gọn trong tooltip. */
  scale: string;
  /** 1: tăng là tốt; -1: giảm là tốt. */
  goodDirection: 1 | -1;
  /** Hậu tố khi hiển thị giá trị hiện tại. */
  valueSuffix: string;
  valueDecimals: number;
  /** Đơn vị khi hiển thị mức thay đổi. */
  unit: string;
  deltaDecimals: number;
}

export const METRIC_GUIDES: Record<MetricKey, MetricGuide> = {
  treasury: {
    label: "Ngân khố",
    description:
      "Tiền mặt quốc gia dùng để chi tiêu, trả nợ và ứng phó khủng hoảng. Ngân khố âm kéo dài có thể dẫn tới vỡ nợ.",
    scale: "Đơn vị: tỷ",
    goodDirection: 1,
    valueSuffix: " tỷ",
    valueDecimals: 1,
    unit: "tỷ",
    deltaDecimals: 0,
  },
  gdp: {
    label: "GDP",
    description:
      "Tổng sản lượng kinh tế của quốc gia. GDP càng cao càng đóng góp nhiều vào điểm quốc gia và khả năng chịu nợ.",
    scale: "Đơn vị: tỷ",
    goodDirection: 1,
    valueSuffix: " tỷ",
    valueDecimals: 0,
    unit: "tỷ",
    deltaDecimals: 1,
  },
  gdpGrowth: {
    label: "Tăng trưởng GDP",
    description:
      "Tốc độ tăng trưởng kinh tế trong quý. Dương là đang mở rộng; âm là suy giảm.",
    scale: "% mỗi quý",
    goodDirection: 1,
    valueSuffix: "%",
    valueDecimals: 1,
    unit: "điểm %",
    deltaDecimals: 2,
  },
  politicalCapital: {
    label: "Vốn chính trị",
    description:
      "Nguồn lực để thay đổi nội các, ban hành đạo luật hoặc áp dụng biện pháp khẩn cấp. Hồi lại mỗi quý, tối đa 120.",
    scale: "Thang 0–120",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 1,
    unit: "điểm",
    deltaDecimals: 1,
  },
  stability: {
    label: "Ổn định",
    description:
      "Mức ổn định xã hội và chính trị. Quá thấp có thể dẫn tới đảo chính, cách mạng hoặc sụp đổ chính quyền.",
    scale: "Thang 0–100",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "điểm",
    deltaDecimals: 0,
  },
  approval: {
    label: "Ủng hộ",
    description:
      "Tỷ lệ người dân ủng hộ chính phủ. Thấp kéo dài dễ mất ghế qua bầu cử hoặc gây bất ổn.",
    scale: "0–100%",
    goodDirection: 1,
    valueSuffix: "%",
    valueDecimals: 0,
    unit: "điểm %",
    deltaDecimals: 0,
  },
  ruleOfLaw: {
    label: "Pháp quyền",
    description:
      "Chất lượng thể chế và pháp luật. Cao giúp tăng trưởng bền vững và hạn chế tham nhũng.",
    scale: "Thang 0–100",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 1,
    unit: "điểm",
    deltaDecimals: 1,
  },
  corruption: {
    label: "Tham nhũng",
    description:
      "Mức thất thoát ngân sách do tham nhũng. Càng thấp càng tốt.",
    scale: "0–100%",
    goodDirection: -1,
    valueSuffix: "%",
    valueDecimals: 1,
    unit: "điểm %",
    deltaDecimals: 1,
  },
  inflation: {
    label: "Lạm phát",
    description:
      "Tốc độ tăng giá. Quá cao làm giảm ủng hộ và ổn định; quá thấp cũng không tốt cho nền kinh tế.",
    scale: "% mỗi quý",
    goodDirection: -1,
    valueSuffix: "%",
    valueDecimals: 2,
    unit: "điểm %",
    deltaDecimals: 2,
  },
  publicDebt: {
    label: "Nợ công",
    description:
      "Tổng nợ chính phủ. Tỷ lệ nợ/GDP càng cao thì xếp hạng tín nhiệm càng thấp.",
    scale: "Đơn vị: tỷ",
    goodDirection: -1,
    valueSuffix: " tỷ",
    valueDecimals: 0,
    unit: "tỷ",
    deltaDecimals: 1,
  },
  territory: {
    label: "Chủ quyền",
    description:
      "Mức kiểm soát lãnh thổ và ảnh hưởng chủ quyền quốc gia.",
    scale: "Thang 0–100",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "điểm",
    deltaDecimals: 0,
  },
  diplomacy: {
    label: "Ngoại giao",
    description:
      "Uy tín và năng lực đối ngoại. Cao giúp dễ thương lượng liên minh và thương mại.",
    scale: "Thang 0–100",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "điểm",
    deltaDecimals: 0,
  },
  combatPower: {
    label: "Quân lực",
    description:
      "Sức mạnh quân sự dùng khi xung đột hoặc phòng thủ.",
    scale: "Thang 10–100",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "điểm",
    deltaDecimals: 0,
  },
  coreTech: {
    label: "Công nghệ lõi",
    description:
      "Năng lực công nghệ quốc gia, giúp tăng trưởng và tạo tập đoàn kỳ lân.",
    scale: "Thang 0–100",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "điểm",
    deltaDecimals: 1,
  },
  trueUnrest: {
    label: "Bất mãn ngầm",
    description:
      "Mức bất mãn thực sự của người dân (khó thấy qua chỉ số bề mặt). Tăng cao dễ gây bất ổn.",
    scale: "Thang 0–100",
    goodDirection: -1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "điểm",
    deltaDecimals: 0,
  },
  nationalScore: {
    label: "Điểm quốc gia",
    description:
      "Điểm tổng hợp xếp hạng từ GDP, ổn định, ủng hộ, pháp quyền, công nghệ, quân lực và ảnh hưởng khối liên minh.",
    scale: "Thang 0–1000",
    goodDirection: 1,
    valueSuffix: " điểm",
    valueDecimals: 0,
    unit: "điểm",
    deltaDecimals: 0,
  },
  taxRevenue: {
    label: "Thu thuế ròng",
    description:
      "Thuế thu được sau khi trừ thất thoát tham nhũng.",
    scale: "Đơn vị: tỷ mỗi quý",
    goodDirection: 1,
    valueSuffix: " tỷ",
    valueDecimals: 1,
    unit: "tỷ",
    deltaDecimals: 1,
  },
  tradeBalance: {
    label: "Cán cân thương mại",
    description:
      "Chênh lệch xuất khẩu trừ nhập khẩu. Dương là xuất siêu, âm là nhập siêu.",
    scale: "Đơn vị: tỷ mỗi quý",
    goodDirection: 1,
    valueSuffix: " tỷ",
    valueDecimals: 1,
    unit: "tỷ",
    deltaDecimals: 1,
  },
  fiscalNetBalance: {
    label: "Thặng dư / Thâm hụt ròng",
    description:
      "Tổng thu (thuế, thương mại, thuế quan) trừ tổng chi (bộ ngành, chương trình, lãi nợ, thất thoát). Dương là thặng dư.",
    scale: "Đơn vị: tỷ mỗi quý",
    goodDirection: 1,
    valueSuffix: " tỷ",
    valueDecimals: 1,
    unit: "tỷ",
    deltaDecimals: 1,
  },
  commodityBalance: {
    label: "Cung - Cầu hàng hóa",
    description:
      "So sánh nguồn cung và nhu cầu trong nước cho từng nhóm hàng. Dư giúp ổn định giá; thiếu nhiều gây lạm phát và suy giảm sản xuất.",
    scale: "Đơn vị nội bộ",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "đơn vị",
    deltaDecimals: 0,
  },
  shortage: {
    label: "Đứt gãy cung ứng",
    description:
      "Phần nhu cầu không được đáp ứng sau khi tính cả nhập khẩu. Càng cao càng gây lạm phát và giảm ổn định.",
    scale: "Đơn vị nội bộ",
    goodDirection: -1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "đơn vị",
    deltaDecimals: 0,
  },
  factionApproval: {
    label: "Ủng hộ phe phái",
    description:
      "Mức ủng hộ của nhóm lợi ích. Ủng hộ thấp có thể làm tăng rủi ro đảo chính hoặc cản trở cải cách.",
    scale: "0–100%",
    goodDirection: 1,
    valueSuffix: "%",
    valueDecimals: 0,
    unit: "điểm %",
    deltaDecimals: 0,
  },
  counterIntel: {
    label: "Phản gián",
    description:
      "Năng lực chống tình báo nước ngoài; cao giúp chặn điệp vụ của đối thủ.",
    scale: "Thang 0–100",
    goodDirection: 1,
    valueSuffix: "",
    valueDecimals: 0,
    unit: "điểm",
    deltaDecimals: 0,
  },
  coupRisk: {
    label: "Rủi ro đảo chính",
    description:
      "Xác suất quân đội lật đổ chính quyền. Tăng khi ủng hộ thấp, bất ổn cao hoặc bộ trưởng quốc phòng thiếu trung thành.",
    scale: "%",
    goodDirection: -1,
    valueSuffix: "%",
    valueDecimals: 1,
    unit: "điểm %",
    deltaDecimals: 0,
  },
};

export const FACTION_LABELS_VI: Record<FactionId, string> = {
  military: "Giới Quân sự",
  bureaucracy: "Bộ máy Quan chức",
  oligarchs: "Tập đoàn Tài phiệt",
  labor: "Công đoàn Lao động",
  middleClass: "Tầng lớp Trung lưu",
};
