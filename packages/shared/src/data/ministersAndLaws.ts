import { CommodityId, FactionId, Minister, MinistryId } from "../schema/types.js";

export const MINISTER_POOL: readonly Omit<Minister, "tenureTurns">[] = [
  // FINANCE (5)
  {
    id: "min_fin_khoi",
    ministry: "finance",
    name: "TS. Trần Minh Khôi",
    title: "Bộ trưởng Tài chính",
    bio: "Kỹ trị thị trường từng tu nghiệp tại ngân hàng trung ương quốc tế. Thúc đẩy tăng trưởng và FDI cực tốt.",
    competence: 9,
    loyalty: 52,
    ambition: 8,
    corrupt: 12,
    ideology: "MARKET",
  },
  {
    id: "min_fin_dung",
    ministry: "finance",
    name: "Ông Phạm Quốc Dũng",
    title: "Bộ trưởng Tài chính",
    bio: "Chuyên gia thuế vụ kỳ cựu, kỷ luật ngân sách thép và ưu tiên giảm nợ công.",
    competence: 8,
    loyalty: 68,
    ambition: 5,
    corrupt: 18,
    ideology: "TECHNOCRAT",
  },
  {
    id: "min_fin_lan",
    ministry: "finance",
    name: "Bà Hoàng Phương Lan",
    title: "Bộ trưởng Tài chính",
    bio: "Theo đuổi kinh tế phúc lợi bao trùm, giảm bất bình đẳng và bình ổn giá lương thực.",
    competence: 7,
    loyalty: 75,
    ambition: 4,
    corrupt: 10,
    ideology: "WELFARE",
  },
  {
    id: "min_fin_thanh",
    ministry: "finance",
    name: "Ông Ngô Đức Thành",
    title: "Bộ trưởng Tài chính",
    bio: "Thân hữu với các tập đoàn công nghiệp lớn, huy động vốn nhanh nhưng dễ phát sinh lợi ích nhóm.",
    competence: 7,
    loyalty: 82,
    ambition: 7,
    corrupt: 38,
    ideology: "MARKET",
  },
  {
    id: "min_fin_bach",
    ministry: "finance",
    name: "GS. Lê Xuân Bách",
    title: "Bộ trưởng Tài chính",
    bio: "Kiến trúc sư cải cách tài khóa minh bạch và chuyển đổi số kho bạc nhà nước.",
    competence: 9,
    loyalty: 58,
    ambition: 6,
    corrupt: 6,
    ideology: "REFORM",
  },

  // INTERIOR (5)
  {
    id: "min_int_ha",
    ministry: "interior",
    name: "Bà Nguyễn Thu Hà",
    title: "Bộ trưởng Nội vụ",
    bio: "Tuyệt đối trung thành và khéo lấy lòng dân qua các gói an sinh vùng sâu vùng xa.",
    competence: 6,
    loyalty: 88,
    ambition: 3,
    corrupt: 28,
    ideology: "WELFARE",
  },
  {
    id: "min_int_son",
    ministry: "interior",
    name: "Ông Vũ Thái Sơn",
    title: "Bộ trưởng Nội vụ",
    bio: "Cựu tổng thanh tra hành chính, mạnh tay tinh giản biên chế và dẹp tệ quan liêu.",
    competence: 8,
    loyalty: 62,
    ambition: 6,
    corrupt: 10,
    ideology: "REFORM",
  },
  {
    id: "min_int_kien",
    ministry: "interior",
    name: "Tướng Đặng Trung Kiên",
    title: "Bộ trưởng Nội vụ",
    bio: "Chuyên gia an ninh nội địa, giữ trật tự vùng biên cực tốt nhưng dễ gây bức xúc xã hội dân sự.",
    competence: 8,
    loyalty: 74,
    ambition: 7,
    corrupt: 20,
    ideology: "HAWK",
  },
  {
    id: "min_int_mai",
    ministry: "interior",
    name: "TS. Đỗ Ngọc Mai",
    title: "Bộ trưởng Nội vụ",
    bio: "Tiên phong mô hình Chính phủ điện tử và tuyển dụng công chức theo thực tài.",
    competence: 9,
    loyalty: 56,
    ambition: 5,
    corrupt: 8,
    ideology: "TECHNOCRAT",
  },
  {
    id: "min_int_phuc",
    ministry: "interior",
    name: "Ông Bùi Hồng Phúc",
    title: "Bộ trưởng Nội vụ",
    bio: "Chính khách lão luyện hòa giải phe phái địa phương, giữ ghế bền bỉ qua nhiều nhiệm kỳ.",
    competence: 6,
    loyalty: 80,
    ambition: 6,
    corrupt: 34,
    ideology: "WELFARE",
  },

  // DEFENSE (5)
  {
    id: "min_def_vu",
    ministry: "defense",
    name: "Đại tướng Lê Vũ",
    title: "Bộ trưởng Quốc phòng",
    bio: "Chỉ huy thiết giáp danh tiếng theo đường lối cứng rắn. Bảo vệ vững chắc biên giới và hải phận.",
    competence: 9,
    loyalty: 54,
    ambition: 8,
    corrupt: 18,
    ideology: "HAWK",
  },
  {
    id: "min_def_hai",
    ministry: "defense",
    name: "Đô đốc Trần Đông Hải",
    title: "Bộ trưởng Quốc phòng",
    bio: "Chiến lược gia hải quân hiện đại, chuyên gia chống phong tỏa hàng hải và bảo vệ thương thuyền.",
    competence: 8,
    loyalty: 66,
    ambition: 6,
    corrupt: 14,
    ideology: "TECHNOCRAT",
  },
  {
    id: "min_def_long",
    ministry: "defense",
    name: "Thượng tướng Phan Bảo Long",
    title: "Bộ trưởng Quốc phòng",
    bio: "Tướng lĩnh cận vệ trung thành tuyệt đối với Nguyên thủ, giảm mạnh nguy cơ binh biến.",
    competence: 7,
    loyalty: 90,
    ambition: 4,
    corrupt: 24,
    ideology: "HAWK",
  },
  {
    id: "min_def_tri",
    ministry: "defense",
    name: "Trung tướng Nguyễn Minh Trí",
    title: "Bộ trưởng Quốc phòng",
    bio: "Đẩy mạnh công nghiệp quốc phòng tự chủ và xuất khẩu khí tài công nghệ cao.",
    competence: 8,
    loyalty: 64,
    ambition: 7,
    corrupt: 15,
    ideology: "MARKET",
  },
  {
    id: "min_def_quang",
    ministry: "defense",
    name: "Tướng Hồ Nhật Quang",
    title: "Bộ trưởng Quốc phòng",
    bio: "Ủng hộ quân đội chuyên nghiệp hóa phi chính trị, cắt bỏ doanh nghiệp sân sau quân đội.",
    competence: 8,
    loyalty: 60,
    ambition: 5,
    corrupt: 7,
    ideology: "REFORM",
  },

  // JUSTICE (5)
  {
    id: "min_jus_chau",
    ministry: "justice",
    name: "Thẩm phán Tạ Bảo Châu",
    title: "Bộ trưởng Tư pháp",
    bio: "Biểu tượng của Nhà nước Pháp quyền và tư pháp độc lập, khắc tinh của tham nhũng cấp cao.",
    competence: 9,
    loyalty: 50,
    ambition: 6,
    corrupt: 4,
    ideology: "REFORM",
  },
  {
    id: "min_jus_hung",
    ministry: "justice",
    name: "Công tố viên Lý Việt Hùng",
    title: "Bộ trưởng Tư pháp",
    bio: "Bàn tay sắt trong các chiến dịch đại án kinh tế, thu hồi tài sản thất thoát về ngân khố.",
    competence: 8,
    loyalty: 72,
    ambition: 7,
    corrupt: 10,
    ideology: "HAWK",
  },
  {
    id: "min_jus_thao",
    ministry: "justice",
    name: "LS. Trịnh Thanh Thảo",
    title: "Bộ trưởng Tư pháp",
    bio: "Chuyên gia luật thương mại quốc tế, củng cố niềm tin nhà đầu tư FDI và bảo hộ sở hữu trí tuệ.",
    competence: 8,
    loyalty: 63,
    ambition: 5,
    corrupt: 8,
    ideology: "MARKET",
  },
  {
    id: "min_jus_nam",
    ministry: "justice",
    name: "Ông Lương Hoài Nam",
    title: "Bộ trưởng Tư pháp",
    bio: "Thực thi pháp luật linh hoạt theo ý chí hành pháp, giúp thông qua sắc lệnh khẩn cấp dễ dàng.",
    competence: 6,
    loyalty: 86,
    ambition: 5,
    corrupt: 30,
    ideology: "TECHNOCRAT",
  },
  {
    id: "min_jus_anh",
    ministry: "justice",
    name: "PGS. Mai Vân Anh",
    title: "Bộ trưởng Tư pháp",
    bio: "Bảo vệ quyền lợi người lao động và công bằng xã hội, nâng cao uy tín pháp quyền dài hạn.",
    competence: 8,
    loyalty: 65,
    ambition: 4,
    corrupt: 6,
    ideology: "WELFARE",
  },

  // FOREIGN (5)
  {
    id: "min_for_vy",
    ministry: "foreign",
    name: "Bà Lê Tường Vy",
    title: "Bộ trưởng Ngoại giao",
    bio: "Nhà ngoại giao đa phương dày dạn kinh nghiệm, bậc thầy đi dây giữa các liên minh lớn.",
    competence: 9,
    loyalty: 58,
    ambition: 7,
    corrupt: 9,
    ideology: "REFORM",
  },
  {
    id: "min_for_khanh",
    ministry: "foreign",
    name: "Đại sứ Đinh Quốc Khánh",
    title: "Bộ trưởng Ngoại giao",
    bio: "Kiến trúc sư các hiệp định thương mại tự do, mở rộng thị trường xuất khẩu chiến lược.",
    competence: 9,
    loyalty: 64,
    ambition: 6,
    corrupt: 11,
    ideology: "MARKET",
  },
  {
    id: "min_for_binh",
    ministry: "foreign",
    name: "Ông Võ Thanh Bình",
    title: "Bộ trưởng Ngoại giao",
    bio: "Ngoại giao pháo hạm cứng rắn, không khoan nhượng trước mọi sức ép cấm vận.",
    competence: 7,
    loyalty: 78,
    ambition: 7,
    corrupt: 16,
    ideology: "HAWK",
  },
  {
    id: "min_for_linh",
    ministry: "foreign",
    name: "TS. Chu Mỹ Linh",
    title: "Bộ trưởng Ngoại giao",
    bio: "Chuyên gia ngoại giao văn hóa và viện trợ nhân đạo, nâng cao sức mạnh mềm quốc gia.",
    competence: 8,
    loyalty: 70,
    ambition: 4,
    corrupt: 7,
    ideology: "WELFARE",
  },
  {
    id: "min_for_minh",
    ministry: "foreign",
    name: "Ông Hà Quang Minh",
    title: "Bộ trưởng Ngoại giao",
    bio: "Chuyên gia đàm phán mật và xây dựng liên minh phòng thủ khu vực.",
    competence: 8,
    loyalty: 69,
    ambition: 6,
    corrupt: 12,
    ideology: "TECHNOCRAT",
  },
];

export interface PolicyDefinition {
  id: string;
  name: string;
  pillar: "economy" | "cabinet" | "regions" | "society" | "military" | "diplomacy";
  description: string;
  politicalCapitalCost: number;
  quarterlyCost: number;
  effects: {
    gdpGrowthDelta?: number;
    inflationDelta?: number;
    corruptionDelta?: number;
    ruleOfLawDelta?: number;
    approvalDelta?: number;
    stabilityDelta?: number;
    diplomacyDelta?: number;
    coreTechDelta?: number;
    combatPowerDelta?: number;
    counterIntelDelta?: number;
    mediaTrustDelta?: number;
    commoditySupplyBonus?: Partial<Record<CommodityId, number>>;
    factionApprovalDelta?: Partial<Record<FactionId, number>>;
  };
}

export const POLICY_CATALOG: readonly PolicyDefinition[] = [
  // ECONOMY (4)
  {
    id: "pol_semi_subsidy",
    name: "Đạo luật Trợ cấp Bán dẫn & AI",
    pillar: "economy",
    description: "Ưu đãi thuế và vốn mồi cho các tổ hợp thiết kế vi mạch, thúc đẩy Kỳ lân công nghệ.",
    politicalCapitalCost: 14,
    quarterlyCost: 6,
    effects: {
      gdpGrowthDelta: 0.45,
      coreTechDelta: 2.2,
      commoditySupplyBonus: { tech: 6 },
      factionApprovalDelta: { oligarchs: 4, middleClass: 5 },
    },
  },
  {
    id: "pol_central_bank_indep",
    name: "Ngân hàng Trung ương Độc lập",
    pillar: "economy",
    description: "Tách bạch chính sách tiền tệ khỏi áp lực chính trị ngắn hạn, kìm cương lạm phát.",
    politicalCapitalCost: 16,
    quarterlyCost: 1,
    effects: {
      inflationDelta: -0.65,
      ruleOfLawDelta: 1.5,
      gdpGrowthDelta: 0.2,
      factionApprovalDelta: { middleClass: 4, bureaucracy: -3 },
    },
  },
  {
    id: "pol_swf_fund",
    name: "Quỹ Đầu tư Quốc gia (SWF)",
    pillar: "economy",
    description: "Trích thặng dư tài nguyên đầu tư dài hạn, tăng sức chống chịu tài khóa.",
    politicalCapitalCost: 12,
    quarterlyCost: -4,
    effects: {
      gdpGrowthDelta: 0.25,
      stabilityDelta: 1.0,
      corruptionDelta: -0.4,
    },
  },
  {
    id: "pol_green_energy_grid",
    name: "Quy hoạch Lưới điện Xanh Quốc gia",
    pillar: "economy",
    description: "Mở rộng điện tái tạo và truyền tải siêu cao áp, tăng nguồn cung Năng lượng nội địa.",
    politicalCapitalCost: 13,
    quarterlyCost: 5,
    effects: {
      commoditySupplyBonus: { energy: 7 },
      approvalDelta: 1.2,
      gdpGrowthDelta: 0.3,
    },
  },

  // CABINET & ANTI-CORRUPTION (4)
  {
    id: "pol_indep_anticorruption",
    name: "Ủy ban Chống Tham nhũng Độc lập",
    pillar: "cabinet",
    description: "Trao quyền điều tra độc lập đối với quan chức cấp cao và doanh nghiệp sân sau.",
    politicalCapitalCost: 18,
    quarterlyCost: 3,
    effects: {
      corruptionDelta: -2.4,
      ruleOfLawDelta: 2.2,
      approvalDelta: 1.5,
      factionApprovalDelta: { bureaucracy: -6, oligarchs: -5, middleClass: 6 },
    },
  },
  {
    id: "pol_merit_civil_service",
    name: "Thi tuyển Công chức Thực tài",
    pillar: "cabinet",
    description: "Xóa bỏ bổ nhiệm thân hữu, nâng cao hiệu suất bộ máy hành chính.",
    politicalCapitalCost: 14,
    quarterlyCost: 2,
    effects: {
      corruptionDelta: -1.2,
      ruleOfLawDelta: 1.4,
      gdpGrowthDelta: 0.25,
      factionApprovalDelta: { middleClass: 4, bureaucracy: -3 },
    },
  },
  {
    id: "pol_egov_portal",
    name: "Chính phủ Số & Một cửa Quốc gia",
    pillar: "cabinet",
    description: "Số hóa 100% thủ tục thuế, hải quan và đất đai để giảm tham nhũng vặt.",
    politicalCapitalCost: 12,
    quarterlyCost: 3,
    effects: {
      corruptionDelta: -1.5,
      coreTechDelta: 1.0,
      gdpGrowthDelta: 0.3,
    },
  },
  {
    id: "pol_civil_pay_reform",
    name: "Cải cách Tiền lương Công vụ",
    pillar: "cabinet",
    description: "Đãi ngộ cạnh tranh cho công chức liêm chính, tăng lòng trung thành bộ máy.",
    politicalCapitalCost: 10,
    quarterlyCost: 5,
    effects: {
      corruptionDelta: -1.0,
      stabilityDelta: 1.2,
      factionApprovalDelta: { bureaucracy: 7 },
    },
  },

  // REGIONS & PRODUCTION (4)
  {
    id: "pol_agrotech_irrigation",
    name: "Đại dự án Thủy lợi & Giống mới",
    pillar: "regions",
    description: "Đảm bảo an ninh lương thực và tăng sản lượng nông sản xuất khẩu.",
    politicalCapitalCost: 11,
    quarterlyCost: 4,
    effects: {
      commoditySupplyBonus: { food: 8 },
      inflationDelta: -0.35,
      approvalDelta: 1.4,
      factionApprovalDelta: { labor: 5 },
    },
  },
  {
    id: "pol_strategic_mining",
    name: "Tổ hợp Khai khoáng & Luyện kim",
    pillar: "regions",
    description: "Khai thác sâu đất hiếm và quặng công nghiệp phục vụ chế tạo.",
    politicalCapitalCost: 12,
    quarterlyCost: 4,
    effects: {
      commoditySupplyBonus: { materials: 8 },
      gdpGrowthDelta: 0.35,
      approvalDelta: -0.4,
      factionApprovalDelta: { oligarchs: 5, labor: 2 },
    },
  },
  {
    id: "pol_fiscal_decentralization",
    name: "Phân cấp Ngân sách Địa phương",
    pillar: "regions",
    description: "Cho phép các vùng giữ lại tỷ lệ thu cao hơn để tự đầu tư hạ tầng đặc thù.",
    politicalCapitalCost: 13,
    quarterlyCost: 3,
    effects: {
      stabilityDelta: 1.6,
      approvalDelta: 1.2,
      gdpGrowthDelta: 0.2,
    },
  },
  {
    id: "pol_high_speed_corridor",
    name: "Hành lang Đường sắt Cao tốc Bắc - Nam",
    pillar: "regions",
    description: "Kết nối các vùng nguyên liệu với cảng nước sâu, thúc đẩy lưu thông hàng hóa.",
    politicalCapitalCost: 16,
    quarterlyCost: 7,
    effects: {
      gdpGrowthDelta: 0.55,
      stabilityDelta: 1.0,
      commoditySupplyBonus: { materials: 3, food: 3 },
    },
  },

  // SOCIETY, LAW & MEDIA (4)
  {
    id: "pol_free_press_charter",
    name: "Luật Báo chí Minh bạch",
    pillar: "society",
    description: "Bảo vệ báo chí điều tra, nâng cao niềm tin công chúng và điểm Pháp quyền.",
    politicalCapitalCost: 15,
    quarterlyCost: 1,
    effects: {
      ruleOfLawDelta: 2.4,
      mediaTrustDelta: 3.5,
      corruptionDelta: -1.1,
      approvalDelta: 1.0,
    },
  },
  {
    id: "pol_state_media_control",
    name: "Kiểm soát Thông tin Không gian mạng",
    pillar: "society",
    description: "Giảm biến động dư luận ngắn hạn nhưng làm giảm niềm tin báo chí và Pháp quyền.",
    politicalCapitalCost: 10,
    quarterlyCost: 2,
    effects: {
      stabilityDelta: 1.8,
      ruleOfLawDelta: -2.0,
      mediaTrustDelta: -2.5,
    },
  },
  {
    id: "pol_universal_healthcare",
    name: "Bảo hiểm Y tế & Học đường Toàn dân",
    pillar: "society",
    description: "Mạng lưới an sinh rộng khắp giúp tăng mạnh sự ủng hộ của tầng lớp lao động và trung lưu.",
    politicalCapitalCost: 14,
    quarterlyCost: 7,
    effects: {
      approvalDelta: 2.6,
      stabilityDelta: 1.4,
      factionApprovalDelta: { labor: 7, middleClass: 5 },
    },
  },
  {
    id: "pol_judicial_independence",
    name: "Hiến chương Độc lập Tư pháp",
    pillar: "society",
    description: "Tòa án xét xử độc lập theo thượng tôn pháp luật, trụ cột cho danh hiệu Nhà Cải cách.",
    politicalCapitalCost: 18,
    quarterlyCost: 2,
    effects: {
      ruleOfLawDelta: 3.0,
      corruptionDelta: -1.3,
      diplomacyDelta: 1.2,
      factionApprovalDelta: { middleClass: 6, oligarchs: -4 },
    },
  },

  // MILITARY & SECURITY (4)
  {
    id: "pol_defense_industrial_base",
    name: "Tổ hợp Công nghiệp Quốc phòng Tự chủ",
    pillar: "military",
    description: "Tự sản xuất đạn dược, UAV và tên lửa phòng thủ, tăng sản lượng Khí tài.",
    politicalCapitalCost: 14,
    quarterlyCost: 6,
    effects: {
      commoditySupplyBonus: { arms: 8 },
      combatPowerDelta: 2.2,
      factionApprovalDelta: { military: 6 },
    },
  },
  {
    id: "pol_professional_military",
    name: "Hiện đại hóa Quân đội Chuyên nghiệp",
    pillar: "military",
    description: "Tinh nhuệ hóa lực lượng tác chiến và đặt quân đội dưới sự giám sát hiến định.",
    politicalCapitalCost: 16,
    quarterlyCost: 5,
    effects: {
      combatPowerDelta: 2.5,
      ruleOfLawDelta: 1.2,
      stabilityDelta: 1.0,
    },
  },
  {
    id: "pol_cyber_counterintel",
    name: "Bộ Tư lệnh Tác chiến Không gian mạng",
    pillar: "military",
    description: "Chặn đứng gián điệp đánh cắp công nghệ và kích động bạo loạn từ nước ngoài.",
    politicalCapitalCost: 12,
    quarterlyCost: 3,
    effects: {
      counterIntelDelta: 4.0,
      coreTechDelta: 0.8,
    },
  },
  {
    id: "pol_maritime_guard",
    name: "Hải đoàn Bảo vệ Tuyến Hàng hải",
    pillar: "military",
    description: "Tăng năng lực chống phong tỏa biển và bảo vệ tàu buôn xuất nhập khẩu.",
    politicalCapitalCost: 13,
    quarterlyCost: 4,
    effects: {
      combatPowerDelta: 1.8,
      diplomacyDelta: 0.8,
      stabilityDelta: 0.8,
    },
  },

  // DIPLOMACY & TRADE (4)
  {
    id: "pol_free_trade_ports",
    name: "Hệ thống Khu Thương mại Tự do",
    pillar: "diplomacy",
    description: "Thu hút vốn FDI và giảm chi phí logistics xuất nhập khẩu quốc tế.",
    politicalCapitalCost: 12,
    quarterlyCost: 2,
    effects: {
      gdpGrowthDelta: 0.4,
      diplomacyDelta: 1.8,
      factionApprovalDelta: { oligarchs: 4, middleClass: 3 },
    },
  },
  {
    id: "pol_anti_coercion_act",
    name: "Đạo luật Chống Cưỡng ép Kinh tế",
    pillar: "diplomacy",
    description: "Dự trữ chiến lược và đa dạng hóa nguồn cung, giảm thiệt hại khi bị cấm vận.",
    politicalCapitalCost: 13,
    quarterlyCost: 3,
    effects: {
      stabilityDelta: 1.5,
      diplomacyDelta: 1.2,
      commoditySupplyBonus: { food: 2, energy: 2 },
    },
  },
  {
    id: "pol_cultural_soft_power",
    name: "Chiến lược Ngoại giao Văn hóa & Học bổng",
    pillar: "diplomacy",
    description: "Gia tăng uy tín quốc tế, tạo thuận lợi khi vận động thành lập Liên minh.",
    politicalCapitalCost: 10,
    quarterlyCost: 3,
    effects: {
      diplomacyDelta: 2.6,
      approvalDelta: 0.8,
    },
  },
  {
    id: "pol_strategic_reserve",
    name: "Kho Dự trữ Dầu khí & Lương thực Quốc gia",
    pillar: "diplomacy",
    description: "Đệm an toàn cho nền kinh tế trước các cú sốc đứt gãy chuỗi cung ứng khu vực.",
    politicalCapitalCost: 11,
    quarterlyCost: 4,
    effects: {
      commoditySupplyBonus: { food: 3, energy: 3 },
      stabilityDelta: 1.4,
      inflationDelta: -0.25,
    },
  },
];

export function getInitialCabinetForNation(seedOffset: number): Record<MinistryId, Minister> {
  const ministries: MinistryId[] = ["finance", "interior", "defense", "justice", "foreign"];
  const result = {} as Record<MinistryId, Minister>;
  for (let m = 0; m < ministries.length; m++) {
    const ministry = ministries[m];
    const candidates = MINISTER_POOL.filter((item) => item.ministry === ministry);
    const chosen = candidates[(seedOffset + m) % candidates.length];
    result[ministry] = {
      ...chosen,
      tenureTurns: 1,
    };
  }
  return result;
}
