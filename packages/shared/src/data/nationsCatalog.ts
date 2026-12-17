import {
  BotArchetype,
  CommodityId,
  FlagConfig,
  NationMapGeo,
  RegimeType,
  StateStructure,
  VictoryGoalId,
} from "../schema/types.js";

export interface RegionTemplate {
  id: string;
  name: string;
  shortName: string;
  description: string;
  specialty: CommodityId;
  baseOutput: number;
  population: number;
  svgPolygon: string;
  labelX: number;
  labelY: number;
}

export interface NationTemplate {
  id: string;
  name: string;
  capital: string;
  color: string;
  flag: FlagConfig;
  stateStructure: StateStructure;
  regime: RegimeType;
  victoryGoal: VictoryGoalId;
  startingTrait: string;
  traitSummaryVi: string;
  defaultArchetype: BotArchetype;
  baseGdp: number;
  baseTreasury: number;
  baseCombatPower: number;
  baseCoreTech: number;
  baseRuleOfLaw: number;
  mapGeo: NationMapGeo;
  regions: RegionTemplate[];
}

export const DOMESTIC_SVG_LAYOUT: readonly {
  slot: number;
  svgPolygon: string;
  labelX: number;
  labelY: number;
}[] = [
  { slot: 0, svgPolygon: "110,40 310,35 280,155 120,165", labelX: 205, labelY: 100 },
  { slot: 1, svgPolygon: "310,35 505,65 480,210 280,155", labelX: 395, labelY: 125 },
  { slot: 2, svgPolygon: "120,165 280,155 320,275 135,285", labelX: 215, labelY: 220 },
  { slot: 3, svgPolygon: "280,155 480,210 470,355 320,275", labelX: 395, labelY: 265 },
  { slot: 4, svgPolygon: "135,285 320,275 470,355 285,405 150,385", labelX: 280, labelY: 345 },
];

function buildRegions(
  defs: readonly [
    { id: string; name: string; shortName: string; description: string; specialty: CommodityId; baseOutput: number; population: number },
    { id: string; name: string; shortName: string; description: string; specialty: CommodityId; baseOutput: number; population: number },
    { id: string; name: string; shortName: string; description: string; specialty: CommodityId; baseOutput: number; population: number },
    { id: string; name: string; shortName: string; description: string; specialty: CommodityId; baseOutput: number; population: number },
    { id: string; name: string; shortName: string; description: string; specialty: CommodityId; baseOutput: number; population: number }
  ]
): RegionTemplate[] {
  return defs.map((item, idx) => ({
    ...item,
    svgPolygon: DOMESTIC_SVG_LAYOUT[idx].svgPolygon,
    labelX: DOMESTIC_SVG_LAYOUT[idx].labelX,
    labelY: DOMESTIC_SVG_LAYOUT[idx].labelY,
  }));
}

export const NATION_TEMPLATES: readonly NationTemplate[] = [
  {
    id: "dai_viet",
    name: "Cộng hòa Đại Việt",
    capital: "Long Phủ",
    color: "#dc2626",
    flag: { layout: "horizontal", colors: ["#991b1b", "#dc2626", "#991b1b"], emblem: "star" },
    stateStructure: "unitary",
    regime: "oneParty",
    victoryGoal: "greatReformer",
    startingTrait: "Cảng Biển Chiến lược",
    traitSummaryVi: "+15% sản lượng Lương thực & Bán dẫn xuất cảng, thiếu hụt Năng lượng công nghiệp.",
    defaultArchetype: "reformer",
    baseGdp: 940,
    baseTreasury: 145,
    baseCombatPower: 66,
    baseCoreTech: 44,
    baseRuleOfLaw: 42,
    mapGeo: {
      polygon: "310,210 470,195 510,305 435,385 305,345",
      centerX: 405,
      centerY: 288,
      portX: 495,
      portY: 315,
      neighbors: ["bac_son", "van_xuan", "hai_dong", "nam_hai", "cao_nguyen"],
    },
    regions: buildRegions([
      { id: "vu_son", name: "Miền núi Vụ Sơn", shortName: "Vụ Sơn", description: "Miền sơn cước giàu quặng đất hiếm và tinh thần độc lập.", specialty: "materials", baseOutput: 15, population: 1900 },
      { id: "long_phu", name: "Thủ đô Long Phủ", shortName: "Long Phủ", description: "Trung tâm hành chính, tài chính và khu công nghệ bán dẫn.", specialty: "tech", baseOutput: 22, population: 4300 },
      { id: "thien_dinh", name: "Cao nguyên Thiên Đỉnh", shortName: "Thiên Đỉnh", description: "Thủy điện đầu nguồn nhưng sản lượng điện chưa đủ tải công nghiệp.", specialty: "energy", baseOutput: 9, population: 2100 },
      { id: "thanh_loan", name: "Duyên hải Thanh Loan", shortName: "Thanh Loan", description: "Cụm cảng nước sâu và xưởng đóng tàu hải quân.", specialty: "arms", baseOutput: 13, population: 3400 },
      { id: "kim_dien", name: "Đồng bằng Kim Điền", shortName: "Kim Điền", description: "Vựa lúa châu thổ trù phú xuất khẩu khắp lục địa.", specialty: "food", baseOutput: 28, population: 4900 },
    ]),
  },
  {
    id: "van_xuan",
    name: "Liên bang Vạn Xuân",
    capital: "Hoa Lư Đô",
    color: "#2563eb",
    flag: { layout: "horizontal", colors: ["#1e3a8a", "#eff6ff", "#2563eb"], emblem: "lotus" },
    stateStructure: "federal",
    regime: "parliamentary",
    victoryGoal: "economicHegemon",
    startingTrait: "Thung lũng Bán dẫn",
    traitSummaryVi: "Đầu tàu Công nghệ & Bán dẫn khu vực, nhưng phụ thuộc nhập khẩu Lương thực và Khoáng sản.",
    defaultArchetype: "merchant",
    baseGdp: 1080,
    baseTreasury: 165,
    baseCombatPower: 55,
    baseCoreTech: 62,
    baseRuleOfLaw: 68,
    mapGeo: {
      polygon: "470,195 655,170 680,295 510,305",
      centerX: 580,
      centerY: 242,
      portX: 668,
      portY: 270,
      neighbors: ["dai_viet", "bac_son", "kim_thanh", "hai_dong"],
    },
    regions: buildRegions([
      { id: "hoa_lu", name: "Đô thị Hoa Lư", shortName: "Hoa Lư", description: "Siêu đô thị tài chính và thiết kế vi mạch.", specialty: "tech", baseOutput: 30, population: 4600 },
      { id: "quang_minh", name: "Đặc khu Quang Minh", shortName: "Quang Minh", description: "Tổ hợp phòng sạch đúc chip thế hệ mới.", specialty: "tech", baseOutput: 20, population: 2900 },
      { id: "lam_giang", name: "Bán đảo Lam Giang", shortName: "Lam Giang", description: "Điện gió ngoài khơi cung ứng năng lượng sạch.", specialty: "energy", baseOutput: 15, population: 2400 },
      { id: "binh_nguyen", name: "Thung lũng Bình Nguyên", shortName: "Bình Nguyên", description: "Vùng nông nghiệp công nghệ cao diện tích hẹp.", specialty: "food", baseOutput: 10, population: 2100 },
      { id: "tan_cang", name: "Khu công nghiệp Tân Cảng", shortName: "Tân Cảng", description: "Nhà máy cơ khí chính xác và tự động hóa.", specialty: "materials", baseOutput: 10, population: 2700 },
    ]),
  },
  {
    id: "bac_son",
    name: "Cộng hòa Bắc Sơn",
    capital: "Thiết Thành",
    color: "#475569",
    flag: { layout: "solid", colors: ["#334155", "#f59e0b", "#334155"], emblem: "shield" },
    stateStructure: "unitary",
    regime: "oneParty",
    victoryGoal: "ironSovereign",
    startingTrait: "Pháo đài Công nghiệp Nặng",
    traitSummaryVi: "Dư thừa Khoáng sản & Khí tài Quốc phòng, rất khát Lương thực và Bán dẫn.",
    defaultArchetype: "hawk",
    baseGdp: 910,
    baseTreasury: 135,
    baseCombatPower: 80,
    baseCoreTech: 36,
    baseRuleOfLaw: 38,
    mapGeo: {
      polygon: "285,60 545,55 470,195 310,210 220,140",
      centerX: 375,
      centerY: 130,
      portX: 250,
      portY: 105,
      neighbors: ["dai_viet", "van_xuan", "kim_thanh", "thien_truong", "cao_nguyen"],
    },
    regions: buildRegions([
      { id: "thiet_thanh", name: "Thủ đô Thiết Thành", shortName: "Thiết Thành", description: "Đại bản doanh quân giới và luyện kim.", specialty: "arms", baseOutput: 27, population: 3800 },
      { id: "hac_linh", name: "Dãy núi Hắc Lĩnh", shortName: "Hắc Lĩnh", description: "Mỏ sắt, đồng và titan trữ lượng khổng lồ.", specialty: "materials", baseOutput: 29, population: 2600 },
      { id: "bac_ha", name: "Mỏ than Bắc Hà", shortName: "Bắc Hà", description: "Nhiệt điện than truyền thống cung cấp điện nền.", specialty: "energy", baseOutput: 18, population: 2300 },
      { id: "dong_phong", name: "Thảo nguyên Đông Phong", shortName: "Đông Phong", description: "Mùa đông lạnh giá khiến canh tác lương thực hạn chế.", specialty: "food", baseOutput: 9, population: 2000 },
      { id: "khoa_vien", name: "Viện Nghiên cứu Quân giới", shortName: "Khoa Viện", description: "Trung tâm radar và điện tử quốc phòng.", specialty: "tech", baseOutput: 8, population: 1700 },
    ]),
  },
  {
    id: "hai_dong",
    name: "Liên minh Hải Đông",
    capital: "Bích Hải",
    color: "#0d9488",
    flag: { layout: "horizontal", colors: ["#0f766e", "#99f6e4", "#115e59"], emblem: "sun" },
    stateStructure: "federal",
    regime: "presidential",
    victoryGoal: "blocLeader",
    startingTrait: "Trữ lượng Dầu khí Biển sâu",
    traitSummaryVi: "Ông vua xuất khẩu Năng lượng dầu khí, nhưng thiếu Khoáng sản và Khí tài.",
    defaultArchetype: "opportunist",
    baseGdp: 990,
    baseTreasury: 175,
    baseCombatPower: 60,
    baseCoreTech: 45,
    baseRuleOfLaw: 56,
    mapGeo: {
      polygon: "510,305 680,295 715,430 535,450 435,385",
      centerX: 585,
      centerY: 375,
      portX: 695,
      portY: 385,
      neighbors: ["dai_viet", "van_xuan", "nam_hai", "dong_hai", "ngoc_chau"],
    },
    regions: buildRegions([
      { id: "bich_hai", name: "Thủ đô Bích Hải", shortName: "Bích Hải", description: "Trung tâm tài chính hàng hải và sàn giao dịch dầu thô.", specialty: "energy", baseOutput: 25, population: 3500 },
      { id: "bach_ho", name: "Thềm lục địa Bạch Hổ", shortName: "Bạch Hổ", description: "Dàn khoan khí đốt và dầu mỏ ngoài khơi.", specialty: "energy", baseOutput: 24, population: 1800 },
      { id: "hai_an", name: "Ngư trường Hải An", shortName: "Hải An", description: "Đánh bắt và chế biến hải sản xuất khẩu.", specialty: "food", baseOutput: 17, population: 2900 },
      { id: "minh_chau", name: "Khu Công nghệ Minh Châu", shortName: "Minh Châu", description: "Trung tâm cáp quang biển và dữ liệu đám mây.", specialty: "tech", baseOutput: 13, population: 2200 },
      { id: "vinh_cam", name: "Quân cảng Vịnh Cam", shortName: "Vịnh Cam", description: "Căn cứ tàu tuần tra bảo vệ giàn khoan.", specialty: "arms", baseOutput: 9, population: 1900 },
    ]),
  },
  {
    id: "nam_hai",
    name: "Cộng hòa Nam Hải",
    capital: "Phú Xuân Thành",
    color: "#16a34a",
    flag: { layout: "vertical", colors: ["#15803d", "#fef08a", "#166534"], emblem: "lotus" },
    stateStructure: "unitary",
    regime: "presidential",
    victoryGoal: "greatReformer",
    startingTrait: "Vựa Nông Sản Nhiệt Đới",
    traitSummaryVi: "Siêu cường xuất khẩu Lương thực & Nông nghiệp xanh, cần nhập Bán dẫn và Khí tài.",
    defaultArchetype: "merchant",
    baseGdp: 860,
    baseTreasury: 130,
    baseCombatPower: 54,
    baseCoreTech: 38,
    baseRuleOfLaw: 52,
    mapGeo: {
      polygon: "260,365 435,385 535,450 455,560 270,535",
      centerX: 385,
      centerY: 470,
      portX: 485,
      portY: 530,
      neighbors: ["dai_viet", "hai_dong", "cao_nguyen", "ngoc_chau"],
    },
    regions: buildRegions([
      { id: "phu_xuan", name: "Thủ đô Phú Xuân Thành", shortName: "Phú Xuân", description: "Đô thị sinh thái ven sông lớn.", specialty: "food", baseOutput: 22, population: 3900 },
      { id: "cuu_long", name: "Châu thổ Chín Rồng", shortName: "Chín Rồng", description: "Cánh đồng lúa và trái cây xuất khẩu quanh năm.", specialty: "food", baseOutput: 28, population: 5200 },
      { id: "phu_quang", name: "Rừng cao su Phú Quang", shortName: "Phú Quang", description: "Nguyên liệu sinh học và chế biến gỗ công nghiệp.", specialty: "materials", baseOutput: 16, population: 2600 },
      { id: "nam_con", name: "Vùng biển Nam Côn", shortName: "Nam Côn", description: "Điện mặt trời nổi và khí thiên nhiên.", specialty: "energy", baseOutput: 13, population: 2100 },
      { id: "tan_binh", name: "Khu phần mềm Tân Bình", shortName: "Tân Bình", description: "Trung tâm khởi nghiệp công nghệ nông nghiệp.", specialty: "tech", baseOutput: 9, population: 2400 },
    ]),
  },
  {
    id: "cao_nguyen",
    name: "Liên bang Cao Nguyên",
    capital: "Đà Lĩnh",
    color: "#d97706",
    flag: { layout: "horizontal", colors: ["#b45309", "#fde68a", "#78350f"], emblem: "sun" },
    stateStructure: "federal",
    regime: "parliamentary",
    victoryGoal: "ironSovereign",
    startingTrait: "Kho Báu Đất Hiếm & Thủy Điện",
    traitSummaryVi: "Giàu Khoáng sản Bauxite/Đất hiếm & Thủy điện, nhưng thiếu Bán dẫn và Lương thực đồng bằng.",
    defaultArchetype: "opportunist",
    baseGdp: 830,
    baseTreasury: 125,
    baseCombatPower: 64,
    baseCoreTech: 35,
    baseRuleOfLaw: 49,
    mapGeo: {
      polygon: "115,215 310,210 305,345 260,365 130,395 85,295",
      centerX: 205,
      centerY: 295,
      portX: 120,
      portY: 380,
      neighbors: ["dai_viet", "bac_son", "nam_hai", "thien_truong"],
    },
    regions: buildRegions([
      { id: "da_linh", name: "Thủ phủ Đà Lĩnh", shortName: "Đà Lĩnh", description: "Thành phố cao nguyên khí hậu ôn hòa.", specialty: "food", baseOutput: 12, population: 2500 },
      { id: "hong_thach", name: "Mỏ đất hiếm Hồng Thạch", shortName: "Hồng Thạch", description: "Nguyên liệu sống còn cho ngành sản xuất chip thế giới.", specialty: "materials", baseOutput: 27, population: 2200 },
      { id: "thac_bac", name: "Bậc thang Thủy điện Thác Bạc", shortName: "Thác Bạc", description: "Chuỗi đập thủy điện công suất lớn xuất khẩu điện.", specialty: "energy", baseOutput: 23, population: 1900 },
      { id: "tay_thanh", name: "Căn cứ Tây Thành", shortName: "Tây Thành", description: "Pháo đài phòng thủ địa hình đồi núi hiểm trở.", specialty: "arms", baseOutput: 15, population: 2100 },
      { id: "thong_xanh", name: "Viện Sinh thái Thông Xanh", shortName: "Thông Xanh", description: "Nghiên cứu vật liệu mới và luyện kim.", specialty: "tech", baseOutput: 8, population: 1500 },
    ]),
  },
  {
    id: "kim_thanh",
    name: "Thương quốc Kim Thành",
    capital: "Kim Đô",
    color: "#ca8a04",
    flag: { layout: "vertical", colors: ["#a16207", "#fef9c3", "#ca8a04"], emblem: "dragon" },
    stateStructure: "unitary",
    regime: "parliamentary",
    victoryGoal: "economicHegemon",
    startingTrait: "Trung tâm Tài chính Tự do",
    traitSummaryVi: "Ngân khố dồi dào, mạnh Bán dẫn & Khí tài cao cấp, nhưng rất thiếu Lương thực và Năng lượng.",
    defaultArchetype: "merchant",
    baseGdp: 1120,
    baseTreasury: 195,
    baseCombatPower: 63,
    baseCoreTech: 58,
    baseRuleOfLaw: 71,
    mapGeo: {
      polygon: "545,55 775,65 785,190 655,170 470,195",
      centerX: 655,
      centerY: 125,
      portX: 780,
      portY: 145,
      neighbors: ["bac_son", "van_xuan", "dong_hai"],
    },
    regions: buildRegions([
      { id: "kim_do", name: "Đặc khu Tài chính Kim Đô", shortName: "Kim Đô", description: "Trung tâm ngân hàng và sàn chứng khoán khu vực.", specialty: "tech", baseOutput: 26, population: 4100 },
      { id: "hoang_cang", name: "Cảng Tự do Hoàng Cảng", shortName: "Hoàng Cảng", description: "Trạm trung chuyển container quốc tế.", specialty: "arms", baseOutput: 19, population: 3100 },
      { id: "ngoc_son", name: "Khu chế xuất Ngọc Sơn", shortName: "Ngọc Sơn", description: "Chế tác linh kiện quang học và robot.", specialty: "materials", baseOutput: 16, population: 2600 },
      { id: "thanh_binh", name: "Vành đai Nông trại Thanh Bình", shortName: "Thanh Bình", description: "Đất chật người đông, cung không đủ cầu.", specialty: "food", baseOutput: 8, population: 1900 },
      { id: "phu_dien", name: "Trạm điện Phú Điện", shortName: "Phú Điện", description: "Phải nhập khẩu nhiên liệu khí hóa lỏng để phát điện.", specialty: "energy", baseOutput: 8, population: 1800 },
    ]),
  },
  {
    id: "thien_truong",
    name: "Cộng hòa Thiên Trường",
    capital: "Vân Thành",
    color: "#7c3aed",
    flag: { layout: "horizontal", colors: ["#5b21b6", "#ede9fe", "#6d28d9"], emblem: "star" },
    stateStructure: "unitary",
    regime: "presidential",
    victoryGoal: "greatReformer",
    startingTrait: "Giao lộ Lục địa",
    traitSummaryVi: "Cân bằng Lương thực & Khoáng sản, có biên giới thuận lợi buôn bán đa chiều.",
    defaultArchetype: "reformer",
    baseGdp: 890,
    baseTreasury: 140,
    baseCombatPower: 62,
    baseCoreTech: 41,
    baseRuleOfLaw: 54,
    mapGeo: {
      polygon: "65,75 285,60 220,140 310,210 115,215",
      centerX: 175,
      centerY: 145,
      portX: 80,
      portY: 150,
      neighbors: ["bac_son", "cao_nguyen"],
    },
    regions: buildRegions([
      { id: "van_thanh", name: "Thủ đô Vân Thành", shortName: "Vân Thành", description: "Đầu mối đường sắt xuyên lục địa.", specialty: "materials", baseOutput: 22, population: 3600 },
      { id: "an_phong", name: "Đồng bằng An Phong", shortName: "An Phong", description: "Vùng trồng lúa mì và ngô rộng lớn.", specialty: "food", baseOutput: 23, population: 3800 },
      { id: "tay_giang", name: "Lưu vực Tây Giang", shortName: "Tây Giang", description: "Trạm thủy điện và lọc hóa dầu nội địa.", specialty: "energy", baseOutput: 14, population: 2300 },
      { id: "hung_vu", name: "Quân khu Hùng Vũ", shortName: "Hùng Vũ", description: "Nhà máy lắp ráp xe bọc thép.", specialty: "arms", baseOutput: 14, population: 2100 },
      { id: "bach_khoa", name: "Đô thị Đại học Bách Khoa", shortName: "Bách Khoa", description: "Đào tạo kỹ sư phần mềm và viễn thông.", specialty: "tech", baseOutput: 11, population: 2200 },
    ]),
  },
  {
    id: "dong_hai",
    name: "Đông Hải Liên Minh",
    capital: "Hải Vân Đô",
    color: "#0284c7",
    flag: { layout: "horizontal", colors: ["#0369a1", "#e0f2fe", "#0284c7"], emblem: "shield" },
    stateStructure: "federal",
    regime: "presidential",
    victoryGoal: "blocLeader",
    startingTrait: "Hạm đội Viễn dương",
    traitSummaryVi: "Hải quân & Khí tài mạnh, giàu Năng lượng gió biển nhưng thiếu Lương thực trầm trọng.",
    defaultArchetype: "hawk",
    baseGdp: 960,
    baseTreasury: 150,
    baseCombatPower: 76,
    baseCoreTech: 48,
    baseRuleOfLaw: 58,
    mapGeo: {
      polygon: "655,170 785,190 925,220 905,365 680,295",
      centerX: 795,
      centerY: 260,
      portX: 895,
      portY: 310,
      neighbors: ["kim_thanh", "van_xuan", "hai_dong", "ngoc_chau"],
    },
    regions: buildRegions([
      { id: "hai_van_do", name: "Thủ đô Hải Vân Đô", shortName: "Hải Vân", description: "Tổng hành dinh hạm đội biển Đông.", specialty: "arms", baseOutput: 26, population: 3700 },
      { id: "phong_hai", name: "Trường điện gió Phong Hải", shortName: "Phong Hải", description: "Cánh đồng tuabin gió ngoài khơi quy mô lớn.", specialty: "energy", baseOutput: 22, population: 2100 },
      { id: "cang_sat", name: "Tổ hợp Đóng tàu Cảng Sắt", shortName: "Cảng Sắt", description: "Luyện thép đóng tàu trọng tải lớn.", specialty: "materials", baseOutput: 17, population: 2700 },
      { id: "quang_dien", name: " Trung tâm Sonar Quang Điện", shortName: "Quang Điện", description: "Cảm biến hàng hải và dẫn đường vệ tinh.", specialty: "tech", baseOutput: 15, population: 2300 },
      { id: "dao_xanh", name: "Vùng nuôi biển Đảo Xanh", shortName: "Đảo Xanh", description: "Đất canh tác ít, phụ thuộc nhập khẩu ngũ cốc.", specialty: "food", baseOutput: 8, population: 1800 },
    ]),
  },
  {
    id: "ngoc_chau",
    name: "Quần đảo Ngọc Châu",
    capital: "Trân Châu Cảng",
    color: "#db2777",
    flag: { layout: "solid", colors: ["#be185d", "#fbcfe8", "#9d174d"], emblem: "dragon" },
    stateStructure: "federal",
    regime: "parliamentary",
    victoryGoal: "blocLeader",
    startingTrait: "Thiên đường Hàng hải & Sinh học",
    traitSummaryVi: "Mạnh Công nghệ Sinh học/Bán dẫn & Dầu khí thềm lục địa, cần nhập Khoáng sản và Khí tài.",
    defaultArchetype: "opportunist",
    baseGdp: 920,
    baseTreasury: 160,
    baseCombatPower: 57,
    baseCoreTech: 55,
    baseRuleOfLaw: 65,
    mapGeo: {
      polygon: "715,430 905,365 935,515 735,565 535,450",
      centerX: 775,
      centerY: 475,
      portX: 745,
      portY: 435,
      neighbors: ["hai_dong", "dong_hai", "nam_hai"],
    },
    regions: buildRegions([
      { id: "tran_chau", name: "Thủ đô Trân Châu Cảng", shortName: "Trân Châu", description: "Đảo quốc tài chính, du lịch và công nghệ cao.", specialty: "tech", baseOutput: 25, population: 3400 },
      { id: "san_ho", name: "Mỏ khí San Hô", shortName: "San Hô", description: "Trữ lượng khí hóa lỏng LNG dồi dào.", specialty: "energy", baseOutput: 23, population: 1900 },
      { id: "ngoc_linh_dao", name: "Đảo Nông sinh Ngọc Linh", shortName: "Ngọc Linh", description: "Thủy sản và dược liệu biển giá trị cao.", specialty: "food", baseOutput: 18, population: 2600 },
      { id: "da_ban", name: "Cảng trung chuyển Đá Bàn", shortName: "Đá Bàn", description: "Kho vận nguyên liệu thô hạn chế.", specialty: "materials", baseOutput: 8, population: 1700 },
      { id: "hai_phao", name: "Đảo phòng vệ Hải Pháo", shortName: "Hải Pháo", description: "Hệ thống tên lửa bờ biển tầm trung.", specialty: "arms", baseOutput: 10, population: 1600 },
    ]),
  },
];
