import { FactionId, NationState } from "../schema/types.js";

export interface EventOptionEffect {
  treasuryDelta?: number;
  politicalCapitalDelta?: number;
  gdpGrowthDelta?: number;
  inflationDelta?: number;
  stabilityDelta?: number;
  approvalDelta?: number;
  corruptionDelta?: number;
  ruleOfLawDelta?: number;
  diplomacyDelta?: number;
  coreTechDelta?: number;
  combatPowerDelta?: number;
  territoryDelta?: number;
  trueUnrestDelta?: number;
  factionApprovalDelta?: Partial<Record<FactionId, number>>;
  setFlag?: string;
}

export interface EventOptionDefinition {
  id: string;
  label: string;
  hintVi: string;
  effects: EventOptionEffect;
}

export interface EventDefinition {
  id: string;
  title: string;
  category: "economy" | "politics" | "military" | "diplomacy" | "society";
  description: string;
  cooldown: number;
  requiresFlag?: string;
  minTurn?: number;
  condition?: (nation: NationState) => boolean;
  options: [EventOptionDefinition, EventOptionDefinition, ...EventOptionDefinition[]];
}

const RAW_EVENTS: readonly EventDefinition[] = [
  {
    id: "ev_military_business_audit",
    title: "Kiểm toán Tập đoàn Kinh tế Quân đội",
    category: "military",
    description: "Thanh tra Chính phủ phát hiện các tổng công ty trực thuộc Bộ Quốc phòng nắm giữ nhiều khu đất vàng nhưng nộp ngân sách rất thấp.",
    cooldown: 8,
    options: [
      {
        id: "audit_full",
        label: "Kiểm toán toàn diện & Thu hồi thuế về kho bạc",
        hintVi: "+22 tỷ Ngân khố, +4 Pháp quyền, Quân đội phẫn nộ",
        effects: { treasuryDelta: 22, ruleOfLawDelta: 4, corruptionDelta: -3, factionApprovalDelta: { military: -10, middleClass: 6 }, setFlag: "audited_military" },
      },
      {
        id: "compromise_share",
        label: "Thỏa hiệp trích 40% lợi nhuận cho hiện đại hóa vũ khí",
        hintVi: "+10 tỷ Ngân khố, +3 Quân lực",
        effects: { treasuryDelta: 10, combatPowerDelta: 3, factionApprovalDelta: { military: 3 } },
      },
    ],
  },
  {
    id: "ev_coal_phaseout_ultimatum",
    title: "Tối hậu thư Chuyển dịch Điện than",
    category: "economy",
    description: "Các quỹ đầu tư quốc tế đề nghị gói tín dụng ưu đãi nếu quốc gia cam kết đóng cửa dần các nhà máy nhiệt điện than cũ kỹ.",
    cooldown: 9,
    options: [
      {
        id: "commit_green",
        label: "Ký cam kết Chuyển dịch Xanh & Nhận vốn ưu đãi",
        hintVi: "+18 tỷ Ngân khố, +5 Ngoại giao, ngắn hạn chững tốc độ công nghiệp",
        effects: { treasuryDelta: 18, diplomacyDelta: 5, gdpGrowthDelta: -0.2, approvalDelta: 3, setFlag: "green_pledge" },
      },
      {
        id: "keep_coal_security",
        label: "Ưu tiên an ninh điện nền cho các khu công nghiệp",
        hintVi: "+0.4% Tăng trưởng GDP, -4 Ngoại giao",
        effects: { gdpGrowthDelta: 0.4, diplomacyDelta: -4, factionApprovalDelta: { oligarchs: 5, labor: 3 } },
      },
    ],
  },
  {
    id: "ev_cross_border_bridge",
    title: "Dự án Cầu Hữu nghị & Hải quan Xuyên Biên giới",
    category: "diplomacy",
    description: "Các doanh nghiệp xuất nhập khẩu kiến nghị xây cầu lớn kèm trạm thông quan điện tử liên hợp để thay thế bến phà truyền thống.",
    cooldown: 8,
    options: [
      {
        id: "build_joint_bridge",
        label: "Đầu tư cầu mới & Thông quan minh bạch",
        hintVi: "-15 tỷ Ngân khố, +0.5% Tăng trưởng, +4 Ngoại giao",
        effects: { treasuryDelta: -15, gdpGrowthDelta: 0.5, diplomacyDelta: 4, corruptionDelta: -1.5 },
      },
      {
        id: "keep_ferry_control",
        label: "Giữ trạm kiểm soát truyền thống để thắt chặt an ninh",
        hintVi: "+3 Ổn định, tiết kiệm ngân sách",
        effects: { stabilityDelta: 3, politicalCapitalDelta: 3 },
      },
    ],
  },
  {
    id: "ev_vertical_customs_clash",
    title: "Xung đột Ngành dọc: Quản lý Hải quan Cửa khẩu",
    category: "politics",
    description: "Chính quyền các tỉnh biên giới muốn nắm quyền điều phối hải quan địa phương, trong khi Bộ Tài chính yêu cầu giữ kỷ luật ngành dọc.",
    cooldown: 7,
    options: [
      {
        id: "central_customs",
        label: "Giữ nguyên kỷ luật Hải quan Trung ương",
        hintVi: "-2.5 Tham nhũng, +8 tỷ Ngân khố",
        effects: { corruptionDelta: -2.5, treasuryDelta: 8, ruleOfLawDelta: 2, factionApprovalDelta: { bureaucracy: -4 } },
      },
      {
        id: "delegate_province",
        label: "Phân quyền linh hoạt cho các tỉnh biên giới",
        hintVi: "+3 Ổn định vùng miền, +2 Tham nhũng",
        effects: { stabilityDelta: 3, corruptionDelta: 2, factionApprovalDelta: { bureaucracy: 6 } },
      },
    ],
  },
  {
    id: "ev_semiconductor_fab_bid",
    title: "Cuộc đua Thu hút Nhà máy Đúc Chip Tỷ Đô",
    category: "economy",
    description: "Một tập đoàn bán dẫn hàng đầu đang cân nhắc đặt nhà máy đóng gói vi mạch tiên tiến tại Thủ đô nếu được miễn thuế 4 năm.",
    cooldown: 10,
    options: [
      {
        id: "grant_incentive",
        label: "Chấp thuận gói ưu đãi đất sạch & Điện ưu tiên",
        hintVi: "-18 tỷ Ngân khố, +5 Công nghệ lõi, +0.6% Tăng trưởng",
        effects: { treasuryDelta: -18, coreTechDelta: 5, gdpGrowthDelta: 0.6, factionApprovalDelta: { middleClass: 5 } },
      },
      {
        id: "invest_domestic_lab",
        label: "Từ chối ưu đãi ngoại, rót vốn cho Viện Vi mạch Nội địa",
        hintVi: "-12 tỷ Ngân khố, +3.5 Công nghệ lõi, +4 Vốn Chính trị",
        effects: { treasuryDelta: -12, coreTechDelta: 3.5, politicalCapitalDelta: 4 },
      },
    ],
  },
  {
    id: "ev_port_dockworkers_strike",
    title: "Đình công Lớn tại Cụm Cảng Container",
    category: "society",
    description: "Công đoàn bốc xếp cảng biển đồng loạt ngừng việc phản đối lạm phát sinh hoạt và ca kíp kéo dài, làm ứ đọng hàng xuất khẩu.",
    cooldown: 6,
    options: [
      {
        id: "raise_wage_negotiate",
        label: "Đàm phán tăng phụ cấp & Bảo hộ lao động",
        hintVi: "-10 tỷ Ngân khố, +5 Ủng hộ, Lao động hài lòng",
        effects: { treasuryDelta: -10, approvalDelta: 5, stabilityDelta: 3, factionApprovalDelta: { labor: 10, oligarchs: -4 } },
      },
      {
        id: "enforce_port_order",
        label: "Điều lực lượng an ninh mở lại luồng cảng khẩn cấp",
        hintVi: "-5 Ủng hộ, giữ nhịp xuất khẩu, tăng bất ổn ngầm",
        effects: { approvalDelta: -5, trueUnrestDelta: 7, gdpGrowthDelta: 0.2, factionApprovalDelta: { labor: -10, oligarchs: 5 } },
      },
    ],
  },
  {
    id: "ev_minister_scandal_leak",
    title: "Hồ sơ Mật về Biệt phủ Quan chức",
    category: "politics",
    description: "Báo chí phanh phui hình ảnh khu biệt thự xa hoa đứng tên người thân một Thứ trưởng phụ trách đấu thầu hạ tầng.",
    cooldown: 6,
    options: [
      {
        id: "prosecute_publicly",
        label: "Khởi tố công khai & Phong tỏa tài sản",
        hintVi: "+5 Pháp quyền, +4 Ủng hộ, Quan chức e ngại",
        effects: { ruleOfLawDelta: 5, approvalDelta: 4, corruptionDelta: -3.5, factionApprovalDelta: { bureaucracy: -7, middleClass: 7 } },
      },
      {
        id: "quiet_dismissal",
        label: "Cho thôi chức âm thầm để giữ ổn định nội bộ",
        hintVi: "+2 Ổn định, -3 Pháp quyền, -2 Ủng hộ",
        effects: { stabilityDelta: 2, ruleOfLawDelta: -3, approvalDelta: -2, factionApprovalDelta: { bureaucracy: 4 } },
      },
    ],
  },
  {
    id: "ev_rare_earth_smuggling",
    title: "Đường dây Buôn lậu Quặng Đất hiếm Qua Biên giới",
    category: "military",
    description: "Trinh sát biên phòng phát hiện hàng đoàn xe tải chở quặng thô chưa qua chế biến xuất lậu ban đêm.",
    cooldown: 7,
    options: [
      {
        id: "crackdown_border",
        label: "Chuyên án truy quét & Tịch thu toàn bộ lô quặng",
        hintVi: "+14 tỷ Ngân khố, +3 Chủ quyền, đụng chạm nhóm lợi ích",
        effects: { treasuryDelta: 14, territoryDelta: 3, corruptionDelta: -2, factionApprovalDelta: { oligarchs: -6 } },
      },
      {
        id: "legalize_quota_tax",
        label: "Áp hạn ngạch xuất khẩu chịu thuế tài nguyên 25%",
        hintVi: "+11 tỷ Ngân khố, giữ hòa khí doanh nghiệp",
        effects: { treasuryDelta: 11, gdpGrowthDelta: 0.2, factionApprovalDelta: { oligarchs: 3 } },
      },
    ],
  },
  {
    id: "ev_fishing_fleet_standoff",
    title: "Va chạm Tàu cá tại Ngư trường Giáp ranh",
    category: "diplomacy",
    description: "Đội tàu đánh bắt xa bờ của ngư dân báo cáo bị tàu tuần tra nước láng giềng phun vòi rồng xua đuổi.",
    cooldown: 6,
    options: [
      {
        id: "dispatch_coast_guard",
        label: "Điều tàu Cảnh sát biển hộ tống ngư dân",
        hintVi: "+4 Chủ quyền, +4 Ủng hộ, -6 tỷ Ngân khố",
        effects: { territoryDelta: 4, approvalDelta: 4, treasuryDelta: -6, combatPowerDelta: 2, factionApprovalDelta: { military: 5 } },
      },
      {
        id: "hotline_joint_patrol",
        label: "Kích hoạt đường dây nóng ký quy chế đánh bắt chung",
        hintVi: "+5 Ngoại giao, +2 Ổn định, phe cứng rắn chê trách",
        effects: { diplomacyDelta: 5, stabilityDelta: 2, factionApprovalDelta: { military: -4 } },
      },
    ],
  },
  {
    id: "ev_food_price_fever",
    title: "Cơn sốt Giá Lương thực Đô thị",
    category: "economy",
    condition: (n) => n.macro.inflation > 3.5,
    description: "Giá gạo và thực phẩm tươi sống tại các chợ đầu mối tăng nhanh khiến người thu nhập thấp lo lắng.",
    cooldown: 6,
    options: [
      {
        id: "release_grain_reserve",
        label: "Xả kho dự trữ bình ổn giá & Giảm phí vận tải",
        hintVi: "-9 tỷ Ngân khố, -0.8% Lạm phát, +4 Ủng hộ",
        effects: { treasuryDelta: -9, inflationDelta: -0.8, approvalDelta: 4 },
      },
      {
        id: "let_market_adjust",
        label: "Giữ giá thị trường để khuyến khích nông dân tăng vụ",
        hintVi: "+0.3% Tăng trưởng, -4 Ủng hộ ngắn hạn",
        effects: { gdpGrowthDelta: 0.3, approvalDelta: -4, inflationDelta: 0.3 },
      },
    ],
  },
  {
    id: "ev_housing_bubble_warning",
    title: "Bong bóng Bất động sản Vùng Ven Thủ đô",
    category: "economy",
    description: "Đầu cơ đất nền đẩy giá nhà vượt 25 lần thu nhập trung bình của giới trẻ đô thị.",
    cooldown: 8,
    options: [
      {
        id: "social_housing_tax",
        label: "Đánh thuế nhà bỏ hoang & Xây 100.000 căn hộ xã hội",
        hintVi: "-14 tỷ Ngân khố, +6 Ủng hộ, Tài phiệt phản đối",
        effects: { treasuryDelta: -14, approvalDelta: 6, stabilityDelta: 3, factionApprovalDelta: { middleClass: 8, labor: 6, oligarchs: -8 } },
      },
      {
        id: "credit_soft_landing",
        label: "Nới room tín dụng có kiểm soát để tránh vỡ nợ dây chuyền",
        hintVi: "+0.4% Tăng trưởng, Tài phiệt ủng hộ, Trung lưu thất vọng",
        effects: { gdpGrowthDelta: 0.4, factionApprovalDelta: { oligarchs: 7, middleClass: -5 } },
      },
    ],
  },
  {
    id: "ev_cyber_ransomware_bank",
    title: "Tấn công Mạng Nhắm vào Hệ thống Thanh toán Liên ngân hàng",
    category: "military",
    description: "Một nhóm tin tặc xuyên biên giới làm gián đoạn giao dịch chuyển khoản trong 6 giờ và đòi tiền chuộc.",
    cooldown: 8,
    options: [
      {
        id: "emergency_cyber_shield",
        label: "Kích hoạt Lá chắn Mạng Quân đội & Nâng cấp hạ tầng lõi",
        hintVi: "-11 tỷ Ngân khố, +3 Công nghệ, +3 Quân lực",
        effects: { treasuryDelta: -11, coreTechDelta: 3, combatPowerDelta: 3, stabilityDelta: 2 },
      },
      {
        id: "hire_foreign_cert",
        label: "Mời liên minh chuyên gia an ninh mạng quốc tế phối hợp",
        hintVi: "-6 tỷ Ngân khố, +4 Ngoại giao",
        effects: { treasuryDelta: -6, diplomacyDelta: 4, coreTechDelta: 1.5 },
      },
    ],
  },
  {
    id: "ev_university_autonomy_bill",
    title: "Đề án Tự chủ Đại học & Thu hút Nhân tài Hải ngoại",
    category: "society",
    description: "Các trường đại học kỹ thuật hàng đầu xin cơ chế tự chủ tài chính và miễn thuế thu nhập cho giáo sư đầu ngành hồi hương.",
    cooldown: 9,
    options: [
      {
        id: "approve_talent_grant",
        label: "Phê duyệt Quỹ Tinh hoa Khoa học Quốc gia",
        hintVi: "-12 tỷ Ngân khố, +4.5 Công nghệ lõi, Trung lưu hoan nghênh",
        effects: { treasuryDelta: -12, coreTechDelta: 4.5, factionApprovalDelta: { middleClass: 6 } },
      },
      {
        id: "keep_tuition_cap",
        label: "Giữ trần học phí thấp để ưu tiên sinh viên nghèo",
        hintVi: "+4 Ủng hộ đại chúng, +1.5 Công nghệ",
        effects: { approvalDelta: 4, coreTechDelta: 1.5, factionApprovalDelta: { labor: 5 } },
      },
    ],
  },
  {
    id: "ev_drought_hydro_shortage",
    title: "Hạn hán Kỷ lục tại Các Hồ Thủy điện Đầu nguồn",
    category: "economy",
    description: "Mực nước các hồ thủy điện xuống gần mực nước chết đúng cao điểm nắng nóng mùa hè.",
    cooldown: 7,
    options: [
      {
        id: "import_emergency_lng",
        label: "Chi ngân sách nhập khẩn cấp khí LNG chạy điện bù đắp",
        hintVi: "-14 tỷ Ngân khố, giữ vững sản xuất công nghiệp",
        effects: { treasuryDelta: -14, gdpGrowthDelta: 0.25, stabilityDelta: 2 },
      },
      {
        id: "rotating_power_cut",
        label: "Cắt điện luân phiên giờ cao điểm để bảo toàn nước tưới tiêu",
        hintVi: "Tiết kiệm tiền, -0.4% Tăng trưởng, -4 Ủng hộ",
        effects: { gdpGrowthDelta: -0.4, approvalDelta: -4, stabilityDelta: -2 },
      },
    ],
  },
  {
    id: "ev_biotech_unicorn_patent",
    title: "Đột phá Bằng sáng chế Dược phẩm Sinh học",
    category: "economy",
    description: "Một startup công nghệ sinh học trong nước bào chế thành công vắc-xin thế hệ mới và nhận lời chào mua lại từ tập đoàn ngoại.",
    cooldown: 10,
    options: [
      {
        id: "keep_national_champion",
        label: "Tài trợ vốn đối ứng giữ bản quyền làm Kỳ lân Quốc gia",
        hintVi: "-13 tỷ Ngân khố, +5 Công nghệ lõi, +0.4% Tăng trưởng",
        effects: { treasuryDelta: -13, coreTechDelta: 5, gdpGrowthDelta: 0.4, politicalCapitalDelta: 5 },
      },
      {
        id: "allow_ma_tax_windfall",
        label: "Cho phép thương vụ M&A và thu thuế chuyển nhượng vốn",
        hintVi: "+20 tỷ Ngân khố, +3 Ngoại giao",
        effects: { treasuryDelta: 20, diplomacyDelta: 3 },
      },
    ],
  },
  {
    id: "ev_judiciary_constitutional_review",
    title: "Kiến nghị Giám sát Hiến pháp đối với Sắc lệnh Hành pháp",
    category: "politics",
    description: "Đoàn Luật sư và các thẩm phán đề xuất quy trình rà soát tính hợp hiến đối với mọi nghị định kinh tế khẩn cấp.",
    cooldown: 9,
    options: [
      {
        id: "accept_review",
        label: "Chấp nhận cơ chế rà soát độc lập",
        hintVi: "+6 Pháp quyền, -5 Vốn Chính trị, +3 Ủng hộ",
        effects: { ruleOfLawDelta: 6, politicalCapitalDelta: -5, approvalDelta: 3, factionApprovalDelta: { middleClass: 6 } },
      },
      {
        id: "assert_executive_primacy",
        label: "Khẳng định quyền ưu tiên điều hành của Chính phủ",
        hintVi: "+6 Vốn Chính trị, -4 Pháp quyền",
        effects: { politicalCapitalDelta: 6, ruleOfLawDelta: -4 },
      },
    ],
  },
  {
    id: "ev_sovereign_bond_issuance",
    title: "Phát hành Trái phiếu Chính phủ Quốc tế",
    category: "economy",
    description: "Lãi suất thị trường vốn quốc tế hạ nhiệt, Bộ Tài chính trình phương án phát hành trái phiếu ngoại tệ kỳ hạn 10 năm.",
    cooldown: 7,
    options: [
      {
        id: "issue_infra_bond",
        label: "Huy động vốn lớn đầu tư ngay vào cảng & khu công nghiệp",
        hintVi: "+25 tỷ Ngân khố, +0.45% Tăng trưởng, tăng áp lực lạm phát nhẹ",
        effects: { treasuryDelta: 25, gdpGrowthDelta: 0.45, inflationDelta: 0.3 },
      },
      {
        id: "conservative_debt",
        label: "Không vay ngoại tệ để giữ trần nợ công an toàn",
        hintVi: "+3 Ổn định vĩ mô, -0.2% Lạm phát",
        effects: { stabilityDelta: 3, inflationDelta: -0.2 },
      },
    ],
  },
  {
    id: "ev_regional_minority_festival",
    title: "Lễ hội Văn hóa Bản địa Vùng Cao nguyên",
    category: "society",
    description: "Các già làng và cộng đồng vùng cao đề nghị công nhận ngày lễ truyền thống thành lễ hội cấp quốc gia kèm quỹ bảo tồn.",
    cooldown: 8,
    options: [
      {
        id: "sponsor_heritage",
        label: "Tài trợ trọng thể & Phát triển du lịch văn hóa vùng cao",
        hintVi: "-6 tỷ Ngân khố, +5 Ổn định, +4 Ủng hộ",
        effects: { treasuryDelta: -6, stabilityDelta: 5, approvalDelta: 4, trueUnrestDelta: -5 },
      },
      {
        id: "modest_local_event",
        label: "Tổ chức gọn trong phạm vi địa phương",
        hintVi: "+2 Vốn Chính trị",
        effects: { politicalCapitalDelta: 2 },
      },
    ],
  },
  {
    id: "ev_arms_export_controversy",
    title: "Đơn Đặt hàng Vũ khí Giá trị Lớn từ Nước Láng giềng",
    category: "diplomacy",
    description: "Một quốc gia trong khu vực đề nghị mua lô lớn UAV trinh sát và đạn pháo với giá cao gấp rưỡi thị trường.",
    cooldown: 8,
    options: [
      {
        id: "approve_arms_sale",
        label: "Phê duyệt hợp đồng xuất khẩu quốc phòng",
        hintVi: "+24 tỷ Ngân khố, +3 Quân lực, -4 Ngoại giao đa phương",
        effects: { treasuryDelta: 24, combatPowerDelta: 3, diplomacyDelta: -4, factionApprovalDelta: { military: 6 } },
      },
      {
        id: "civilian_tech_only",
        label: "Chỉ bán thiết bị cứu hộ dân sự để giữ hình ảnh hòa bình",
        hintVi: "+8 tỷ Ngân khố, +5 Ngoại giao",
        effects: { treasuryDelta: 8, diplomacyDelta: 5 },
      },
    ],
  },
  {
    id: "ev_tax_haven_leak",
    title: "Hồ sơ Trốn thuế Chuyển giá của Các Tập đoàn Đa quốc gia",
    category: "economy",
    description: "Cục Thuế phát hiện nhiều doanh nghiệp lớn báo lỗ giả tạo suốt 5 năm để chuyển lợi nhuận ra đảo quốc hải ngoại.",
    cooldown: 7,
    options: [
      {
        id: "retroactive_tax_collection",
        label: "Truy thu thuế mạnh tay & Phạt vi phạm",
        hintVi: "+21 tỷ Ngân khố, +3 Pháp quyền, FDI chững nhẹ",
        effects: { treasuryDelta: 21, ruleOfLawDelta: 3, gdpGrowthDelta: -0.15, factionApprovalDelta: { oligarchs: -7, labor: 5 } },
      },
      {
        id: "negotiate_reinvestment",
        label: "Miễn phạt nếu cam kết tái đầu tư dây chuyền mới trong nước",
        hintVi: "+8 tỷ Ngân khố, +0.35% Tăng trưởng",
        effects: { treasuryDelta: 8, gdpGrowthDelta: 0.35, factionApprovalDelta: { oligarchs: 4 } },
      },
    ],
  },
];

const GENERATED_TOPICAL_EVENTS: EventDefinition[] = [
  ["ev_metro_line_overrun", "Đội vốn Tuyến Tàu điện Ngầm Thủ đô", "economy", "Tuyến metro trung tâm đội vốn 18% do vướng giải phóng mặt bằng.", "Cấp vốn hoàn tất thần tốc trong năm nay", -14, 0.4, 4, "Tạm dừng rà soát lại toàn bộ nhà thầu", 0, -0.1, 2],
  ["ev_digital_id_privacy", "Tranh luận về Căn cước Số Tích hợp Sinh trắc", "society", "Hệ thống định danh số giúp giảm tội phạm nhưng giới trí thức lo ngại quyền riêng tư.", "Ban hành kèm Luật Bảo vệ Dữ liệu Cá nhân", -6, 0.2, 4, "Triển khai bắt buộc toàn diện ưu tiên an ninh", -2, 0.1, -2],
  ["ev_fertilizer_export_curb", "Thiếu hụt Phân bón Vụ Đông Xuân", "economy", "Giá phân bón nhập khẩu tăng 30% đe dọa chi phí sản xuất nông nghiệp.", "Trợ giá vật tư nông nghiệp cho nông dân", -10, 0.25, 5, "Khuyến khích chuyển sang phân bón hữu cơ nội địa", -4, 0.15, 2],
  ["ev_naval_shipyard_launch", "Hạ thủy Khu trục hạm Nội địa Đầu tiên", "military", "Nhà máy đóng tàu hải quân hoàn tất nguyên mẫu tàu hộ vệ tên lửa tự thiết kế.", "Đặt đóng tiếp biên đội 3 chiếc", -16, 0.2, 4, "Dừng ở tàu mẫu và tập trung tàu tuần tra nhẹ", -5, 0.1, 1],
  ["ev_foreign_ngo_funding", "Quản lý Nguồn Tài trợ Phi chính phủ Nước ngoài", "politics", "Cơ quan an ninh cảnh báo một số quỹ tài trợ nước ngoài can thiệp dư luận chính sách.", "Yêu cầu minh bạch kiểm toán mọi khoản tài trợ", 0, 0.0, 2, "Mở cửa khuyến khích hợp tác xã hội dân sự", 4, 0.15, 3],
  ["ev_high_tech_brain_drain", "Chảy máu Chất xám Kỹ sư AI Trẻ", "economy", "Các tập đoàn nước ngoài trả lương gấp 4 lần để săn đón kỹ sư phần mềm giỏi trong nước.", "Giảm 50% thuế thu nhập cá nhân cho nhân lực R&D", -8, 0.45, 4, "Mở rộng chỉ tiêu đào tạo bù đắp số lượng", -5, 0.2, 2],
  ["ev_typhoon_coastal_dyke", "Siêu bão Đổ bộ Vùng Duyên hải", "society", "Bão cấp 14 gây ngập lụt nhiều khu nuôi trồng thủy sản và xói lở đê biển.", "Chi gói cứu trợ khẩn cấp & Đắp đê bê tông cốt thép", -15, 0.1, 6, "Huy động công trái và sức dân khắc phục dần", -4, -0.2, -2],
  ["ev_anti_monopoly_telecom", "Thâu tóm Độc quyền Thị trường Viễn thông", "economy", "Hai nhà mạng lớn nhất xin sáp nhập, chiếm tới 82% thị phần dữ liệu di động.", "Chặn thương vụ để bảo vệ cạnh tranh lành mạnh", 0, 0.25, 4, "Cho phép sáp nhập tạo Tập đoàn Viễn thông Quốc gia", 10, 0.15, -2],
  ["ev_border_free_economic_zone", "Đề xuất Đặc khu Thương mại Biên mậu", "diplomacy", "Thương nhân hai bên biên giới muốn mở chợ miễn thuế hoạt động 24/7.", "Phê duyệt Đặc khu kèm hạ tầng logistics", -11, 0.45, 3, "Thí điểm quy mô nhỏ tại 1 cửa khẩu", -3, 0.15, 1],
  ["ev_pension_fund_reform", "Cân đối Quỹ Hưu trí Dài hạn", "society", "Báo cáo dự báo quỹ bảo hiểm xã hội cần cải cách để bền vững trong 20 năm tới.", "Bổ sung ngân sách nhà nước hỗ trợ quỹ hưu trí", -12, 0.0, 5, "Tăng lộ trình đóng góp của doanh nghiệp & người lao động", 8, -0.15, -4],
  ["ev_police_bodycam_mandate", "Trang bị Camera Giám sát Tuần tra Giao thông", "politics", "Đề án gắn camera minh bạch hóa toàn bộ hoạt động tuần tra xử phạt hành chính.", "Triển khai toàn quốc ngay trong quý này", -7, 0.1, 5, "Thí điểm tại Thủ đô trước", -2, 0.05, 2],
  ["ev_industrial_park_wastewater", "Sự cố Xả thải Khu Công nghiệp Dệt nhuộm", "society", "Người dân ven sông phát hiện cá chết hàng loạt nghi do nhà máy FDI xả trộm ban đêm.", "Đình chỉ nhà máy & Phạt nặng làm gương", 6, -0.2, 6, "Yêu cầu khắc phục kín để giữ môi trường đầu tư", 0, 0.2, -5],
  ["ev_central_bank_gold_auction", "Biến động Chênh lệch Giá Vàng Nội địa", "economy", "Tâm lý tích trữ vàng làm dòng vốn nhàn rỗi không chảy vào sản xuất kinh doanh.", "Đấu thầu bình ổn & Khuyến khích gửi tiết kiệm sản xuất", 9, 0.25, 3, "Cấm giao dịch vàng miếng tự do", 2, -0.1, -3],
  ["ev_veteran_housing_program", "Chính sách Nhà ở cho Cựu chiến binh Biên giới", "military", "Hội Cựu chiến binh đề xuất chương trình đất ở ưu đãi cho sĩ quan phục viên.", "Cấp ngân sách xây khu đô thị nghĩa tình", -9, 0.1, 4, "Ưu tiên vay lãi suất thấp qua ngân hàng chính sách", -3, 0.05, 2],
  ["ev_regional_film_expo", "Đăng cai Liên hoan Văn hóa & Triển lãm Khu vực", "diplomacy", "Cơ hội quảng bá hình ảnh quốc gia năng động tới toàn bộ các nước láng giềng.", "Đầu tư tổ chức hoành tráng mang tầm châu lục", -10, 0.2, 4, "Tổ chức tiết kiệm theo hình thức xã hội hóa", -2, 0.1, 1],
  ["ev_deepwater_transshipment", "Nạo vét Luồng Cảng Trung chuyển Quốc tế", "economy", "Siêu tàu mẹ 200.000 tấn cần độ sâu luồng mới để cập cảng trực tiếp không qua trung gian.", "Chi đầu tư nạo vét & Lắp cẩu tự động", -14, 0.5, 3, "Thu hút tư nhân BOT thu phí luồng cảng", -2, 0.25, 1],
  ["ev_medical_supply_bidding", "Ách tắc Đấu thầu Thuốc & Vật tư Bệnh viện Công", "society", "Nhiều bệnh viện lớn thiếu vật tư y tế do quy định giá trần đấu thầu quá sát.", "Sửa luật ngay, mở cơ chế mua sắm nhanh minh bạch", -8, 0.1, 6, "Giữ quy trình kiểm soát chặt để phòng tham nhũng", 0, 0.0, -4],
  ["ev_reserve_officer_training", "Huấn luyện Lực lượng Dự bị Động viên Kỹ thuật cao", "military", "Bộ Tổng tham mưu muốn gọi huấn luyện định kỳ các kỹ sư drone và viễn thông dân sự.", "Phê duyệt chương trình Dự bị Tác chiến Số", -7, -0.05, 2, "Chỉ tuyển tình nguyện viên có trả phụ cấp cao", -10, 0.05, 3],
  ["ev_startup_sandbox_fintech", "Cơ chế Thử nghiệm Sandbox cho Ngân hàng Số", "economy", "Các công ty Fintech xin cấp phép thanh toán xuyên biên giới phí thấp cho tiểu thương.", "Mở Sandbox pháp lý 3 năm", -2, 0.4, 3, "Quản lý chặt như ngân hàng truyền thống", 0, 0.05, 1],
  ["ev_local_governor_dismissal", "Bê bối Chậm Giải ngân Đầu tư Công Địa phương", "politics", "Ba tỉnh trưởng để vốn hạ tầng nằm im trong kho bạc suốt cả năm vì sợ trách nhiệm.", "Cách chức lãnh đạo yếu kém, điều cán bộ trẻ về thay", 0, 0.35, 4, "Gia hạn thêm 1 quý và cử tổ công tác hướng dẫn", 0, 0.15, 1],
  ["ev_lithium_battery_plant", "Liên doanh Nhà máy Pin Xe điện Xuất khẩu", "economy", "Đối tác ngoại đề nghị góp 50% vốn xây tổ hợp pin năng lượng dùng khoáng sản nội địa.", "Góp vốn nhà nước nắm cổ phần chi phối", -15, 0.55, 3, "Cấp phép 100% vốn tư nhân và thu thuế đất", 12, 0.3, 1],
  ["ev_judicial_ai_digitization", "Số hóa Án lệ & Xét xử Trực tuyến", "politics", "Tòa án Tối cao trình đề án công khai bản án trực tuyến để người dân giám sát.", "Tài trợ toàn bộ và bắt buộc công khai bản án", -6, 0.1, 5, "Công khai chọn lọc các án thương mại trước", -2, 0.1, 2],
  ["ev_maritime_cable_cut", "Đứt Tuyến Cáp quang Biển Quốc tế", "diplomacy", "Ba tuyến cáp ngầm nối ra biển lớn gặp sự cố khiến băng thông quốc tế giảm 40%.", "Đầu tư đội tàu sửa cáp riêng & Tuyến cáp đất liền dự phòng", -13, 0.3, 4, "Thuê tàu quốc tế sửa chữa theo hợp đồng thường", -4, -0.1, 0],
  ["ev_rural_clinic_doctors", "Đưa Bác sĩ Trẻ về Trạm Y tế Vùng Núi", "society", "Chênh lệch y tế giữa Thủ đô và miền núi gây bức xúc cho cử tri vùng xa.", "Tăng gấp đôi phụ cấp vùng cao & Xóa nợ học phí", -9, 0.05, 5, "Luân chuyển nghĩa vụ 18 tháng đối với bác sĩ mới ra trường", -2, 0.0, 2],
  ["ev_grain_export_tariff_debate", "Tranh cãi Thuế Xuất khẩu Lương thực Mùa Giáp hạt", "economy", "Giá ngũ cốc thế giới tăng cao, doanh nghiệp muốn xuất tối đa nhưng Bộ Nội vụ lo giá trong nước.", "Áp hạn ngạch giữ 30% sản lượng cho thị trường nội địa", 4, 0.1, 4, "Tự do xuất khẩu thu ngoại tệ tối đa", 16, 0.3, -3],
  ["ev_satellite_earth_obs", "Phóng Vệ tinh Quan sát Tài nguyên & Biên giới", "military", "Viện Hàng không Vũ trụ hoàn tất thiết kế vệ tinh quang học độ phân giải cao.", "Chi ngân sách phóng ngay trong quý tới", -16, 0.2, 4, "Mua ảnh vệ tinh thương mại tiết kiệm chi phí", -4, 0.05, 1],
  ["ev_whistleblower_reward", "Cơ chế Thưởng Tiền cho Người Tố giác Tham nhũng", "politics", "Thanh tra đề xuất trích 10% tài sản thu hồi được để thưởng và bảo vệ người tố cáo.", "Thông qua quy chế thưởng & Bảo vệ nhân chứng", -2, 0.15, 5, "Giữ cơ chế khen thưởng danh dự truyền thống", 0, 0.0, 0],
  ["ev_vocational_chip_workers", "Đào tạo Cấp tốc 50.000 Kỹ thuật viên Phòng sạch", "economy", "Các nhà máy điện tử thiếu trầm trọng công nhân vận hành thiết bị bán dẫn.", "Mở chương trình học nghề miễn phí toàn quốc", -10, 0.4, 4, "Đồng tài trợ 50/50 cùng hiệp hội doanh nghiệp", -4, 0.25, 2],
  ["ev_border_radar_network", "Lưới Radar Cảnh giới Tầm thấp Vùng Biên", "military", "Phát hiện nhiều thiết bị bay không người lái lạ xâm nhập khảo sát khu vực biên giới.", "Lắp đặt chuỗi trạm radar & Tác chiến điện tử", -12, 0.0, 3, "Tăng cường tuần tra cơ động và gửi công hàm phản đối", -3, 0.0, 1],
  ["ev_tourism_visa_waiver", "Chính sách Miễn Thị thực Mở rộng", "diplomacy", "Ngành dịch vụ đề xuất miễn visa 45 ngày cho công dân các nước đối tác thương mại.", "Mở cửa thị thực toàn diện kích cầu du lịch", 9, 0.35, 3, "Chỉ miễn visa theo nguyên tắc có đi có lại", 3, 0.1, 2],
  ["ev_strategic_oil_refinery", "Nâng cấp Nhà máy Lọc hóa Dầu Quốc gia", "economy", "Nhà máy lọc dầu số 1 cần đại tu để chế biến được nhiều nguồn dầu thô khác nhau.", "Rót vốn nâng cấp tăng 30% công suất", -15, 0.4, 3, "Bảo dưỡng định kỳ giữ nguyên công suất hiện tại", -4, 0.05, 1],
  ["ev_public_procurement_auction", "Đấu giá Công khai Quyền Khai thác Khoáng sản", "politics", "Thay vì cấp phép xin - cho, Bộ Tài chính muốn đấu giá trực tuyến mọi mỏ vật liệu mới.", "Áp dụng đấu giá trực tuyến bắt buộc", 15, 0.2, 4, "Giữ xét duyệt hồ sơ năng lực cho doanh nghiệp quen", 5, 0.1, -2],
  ["ev_youth_housing_loan", "Gói Tín dụng Mua Nhà Đầu đời cho Gia đình Trẻ", "society", "Tỷ lệ kết hôn tại các đô thị lớn giảm mạnh do áp lực chi phí an cư.", "Trợ cấp lãi suất cố định 4.5% trong 10 năm", -11, 0.2, 6, "Miễn lệ phí trước bạ cho căn nhà đầu tiên", -4, 0.1, 3],
  ["ev_national_ai_cloud", "Xây dựng Trung tâm Siêu máy tính Quốc gia", "economy", "Các viện nghiên cứu và doanh nghiệp trong nước đang phải thuê hạ tầng GPU đắt đỏ ở nước ngoài.", "Đầu tư Cụm Siêu máy tính Dùng chung", -17, 0.45, 3, "Trợ giá 30% chi phí thuê đám mây cho startup", -6, 0.2, 2],
  ["ev_coast_pollution_treaty", "Hiệp ước Bảo vệ Môi trường Biển Chung", "diplomacy", "Các nước ven biển đề xuất quỹ chung xử lý rác thải nhựa và tràn dầu trên luồng hàng hải.", "Tham gia sáng lập & Đóng góp quỹ tiên phong", -7, 0.1, 4, "Tham gia với tư cách quan sát viên", 0, 0.0, 1],
  ["ev_state_enterprise_ipo", "Cổ phần hóa Tổng công ty Vận tải Quốc doanh", "economy", "Doanh nghiệp vận tải nhà nước hoạt động kém hiệu quả nhưng nắm nhiều bến bãi đắc địa.", "IPO minh bạch 49% cổ phần trên sàn chứng khoán", 22, 0.3, 2, "Tái cơ cấu bộ máy quản lý, giữ 100% vốn nhà nước", -4, 0.1, 1],
  ["ev_independent_ombudsman", "Thiết lập Cơ quan Thanh tra Dân nguyện Quốc hội", "politics", "Cử tri mong muốn có kênh độc lập tiếp nhận khiếu nại đất đai và hành chính.", "Thành lập Văn phòng Dân nguyện có thực quyền", -5, 0.1, 5, "Tăng cường ban tiếp dân thuộc Bộ Nội vụ", -2, 0.0, 2],
  ["ev_drone_agriculture_subsidy", "Cơ giới hóa Nông nghiệp Bằng Máy bay Không người lái", "economy", "Hợp tác xã đồng bằng muốn vay ưu đãi để trang bị đội drone gieo sạ và phun sinh học.", "Hỗ trợ 40% vốn mua thiết bị nội địa", -8, 0.35, 4, "Miễn thuế nhập khẩu linh kiện nông cụ", -3, 0.2, 2],
  ["ev_military_academy_exchange", "Chương trình Trao đổi Sĩ quan Tham mưu Khu vực", "diplomacy", "Một số nước đề nghị cử học viên sĩ quan sang giao lưu học thuật quốc phòng.", "Mở chương trình đối thoại quốc phòng minh bạch", -4, 0.0, 3, "Từ chối để giữ tuyệt đối bí mật học thuyết quân sự", 0, 0.0, 1],
  ["ev_minimum_wage_adjustment", "Đàm phán Tăng Lương tối thiểu Vùng Năm Tới", "society", "Tổng liên đoàn lao động đề xuất tăng lương tối thiểu 8%, giới chủ doanh nghiệp chỉ muốn tăng 3%.", "Chốt mức tăng 7% bảo vệ sức mua người lao động", -3, 0.1, 5, "Chốt mức 4% giữ sức cạnh tranh xuất khẩu", 2, 0.3, -2],
  ["ev_rare_book_cultural_fund", "Phục dựng Di sản Kiến trúc Cổ Đô", "society", "Quần thể di tích lịch sử quốc gia xuống cấp, cần trùng tu lớn để đón du khách.", "Cấp ngân sách trùng tu chuẩn quốc tế", -8, 0.15, 4, "Kêu gọi doanh nghiệp tài trợ đổi quyền khai thác dịch vụ", 2, 0.15, 1],
  ["ev_smuggled_fuel_ring", "Triệt phá Đường dây Pha chế Xăng dầu Giả", "politics", "Cảnh sát kinh tế phát hiện đường dây buôn lậu xăng dầu kém chất lượng quy mô liên tỉnh.", "Mở rộng điều tra tận gốc cả người bảo kê", 12, 0.1, 5, "Xử phạt kinh tế nhanh để ổn định thị trường bán lẻ", 7, 0.05, 0],
  ["ev_export_credit_agency", "Thành lập Ngân hàng Tín dụng Xuất nhập khẩu", "diplomacy", "Doanh nghiệp nội địa cần bảo lãnh tín dụng để ký các hợp đồng cung ứng dài hạn với nước ngoài.", "Cấp vốn điều lệ mở Ngân hàng Exim Quốc gia", -16, 0.5, 3, "Ủy thác qua các ngân hàng thương mại hiện có", -4, 0.2, 1],
  ["ev_flood_reservoir_automation", "Tự động hóa Hệ thống Cảnh báo Lũ Thượng nguồn", "society", "Mưa cực đoan bất thường đòi hỏi mạng lưới trạm đo mưa tự động thời gian thực.", "Lắp đặt toàn bộ mạng cảm biến & Cảnh báo sớm", -7, 0.1, 4, "Nâng cấp dần tại các lưu vực trọng điểm", -3, 0.05, 2],
  ["ev_strategic_chip_minerals_ban", "Hạn chế Xuất thô Khoáng sản Chiến lược", "economy", "Các chuyên gia khuyên cấm xuất khẩu quặng thô để buộc đối tác đặt nhà máy tinh luyện trong nước.", "Áp thuế xuất quặng thô 35%, ưu đãi tinh luyện sâu", 8, 0.35, 3, "Giữ thương mại khoáng sản tự do để thu ngoại tệ nhanh", 13, 0.15, 1],
  ["ev_press_debate_live", "Truyền hình Trực tiếp Phiên Chất vấn Bộ trưởng", "politics", "Đài truyền hình quốc gia xin phát sóng trực tiếp không cắt ghép toàn bộ phiên chất vấn Nội các.", "Cho phép phát sóng trực tiếp minh bạch 100%", 0, 0.1, 5, "Phát bản tin tổng hợp đã biên tập vào buổi tối", 0, 0.0, -2],
  ["ev_coastal_rail_link", "Tuyến Đường sắt Chuyên dụng Nối Mỏ Khoáng sản Ra Cảng", "economy", "Chi phí vận tải đường bộ đang ăn mòn 22% lợi nhuận xuất khẩu công nghiệp.", "Khởi công tuyến đường sắt hàng hóa khổ đôi", -15, 0.5, 3, "Nâng cấp mở rộng quốc lộ hiện hữu", -6, 0.2, 2],
  ["ev_emergency_grain_aid_neighbor", "Lời Kêu gọi Viện trợ Lương thực Nhân đạo Khu vực", "diplomacy", "Một vùng biên giới láng giềng mất mùa nặng, đề nghị mua gạo trả chậm kèm viện trợ nhân đạo.", "Gửi đoàn tàu lương thực cứu trợ hữu nghị", -8, 0.05, 4, "Chỉ bán thương mại theo giá niêm yết thanh toán ngay", 9, 0.05, 0],
].map(
  ([
    id,
    title,
    category,
    description,
    opt1Label,
    t1,
    g1,
    a1,
    opt2Label,
    t2,
    g2,
    a2,
  ]): EventDefinition => ({
    id: id as string,
    title: title as string,
    category: category as EventDefinition["category"],
    description: description as string,
    cooldown: 8,
    options: [
      {
        id: `${id}_a`,
        label: opt1Label as string,
        hintVi: `${(t1 as number) >= 0 ? "+" : ""}${t1} tỷ Ngân khố, ${(g1 as number) >= 0 ? "+" : ""}${g1}% Tăng trưởng, ${(a1 as number) >= 0 ? "+" : ""}${a1} Ủng hộ`,
        effects: {
          treasuryDelta: t1 as number,
          gdpGrowthDelta: g1 as number,
          approvalDelta: a1 as number,
          ruleOfLawDelta: category === "politics" ? 2 : 0,
          diplomacyDelta: category === "diplomacy" ? 3 : 0,
          combatPowerDelta: category === "military" ? 2.5 : 0,
        },
      },
      {
        id: `${id}_b`,
        label: opt2Label as string,
        hintVi: `${(t2 as number) >= 0 ? "+" : ""}${t2} tỷ Ngân khố, ${(g2 as number) >= 0 ? "+" : ""}${g2}% Tăng trưởng, ${(a2 as number) >= 0 ? "+" : ""}${a2} Ủng hộ`,
        effects: {
          treasuryDelta: t2 as number,
          gdpGrowthDelta: g2 as number,
          approvalDelta: a2 as number,
          stabilityDelta: 1.5,
        },
      },
    ],
  })
);

export const EVENT_CATALOG: readonly EventDefinition[] = [
  ...RAW_EVENTS,
  ...GENERATED_TOPICAL_EVENTS,
];
