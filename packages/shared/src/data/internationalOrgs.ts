import { InternationalOrgId } from "../schema/types.js";

export interface InternationalOrgDef {
  id: InternationalOrgId;
  nameVi: string;
  shortName: string;
  descriptionVi: string;
  joinPoliticalCost: number;
  quarterlyTreasuryCost: number;
  quarterlyPoliticalCost: number;
  benefitsVi: string[];
  drawbacksVi: string[];
  effects: {
    gdpGrowthDelta?: number;
    stabilityDelta?: number;
    approvalDelta?: number;
    inflationDelta?: number;
    diplomacyDelta?: number;
    educationDelta?: number;
    pollutionDelta?: number;
    corruptionDelta?: number;
    treasuryDelta?: number;
    politicalCapitalDelta?: number;
    tradeBalanceDelta?: number;
    unrestDelta?: number;
    combatPowerDelta?: number;
  };
  climateTaxRelief?: number;
}

export const INTERNATIONAL_ORGS: readonly InternationalOrgDef[] = [
  { id: "un", nameVi: "Liên Hợp Quốc", shortName: "UN", descriptionVi: "Diễn đàn toàn cầu về hòa bình, hợp tác và chuẩn mực quốc tế.", joinPoliticalCost: 10, quarterlyTreasuryCost: 0.6, quarterlyPoliticalCost: 0.3, benefitsVi: ["+Ngoại giao", "+Ổn định", "Tăng uy tín quốc tế"], drawbacksVi: ["Tốn phí duy trì", "Bị ràng buộc cam kết quốc tế"], effects: { diplomacyDelta: 1.6, stabilityDelta: 0.4, approvalDelta: 0.2, politicalCapitalDelta: -0.2 } },
  { id: "wto", nameVi: "Tổ chức Thương mại Thế giới", shortName: "WTO", descriptionVi: "Thúc đẩy tự do thương mại, giảm rào cản và tranh chấp thuế quan.", joinPoliticalCost: 12, quarterlyTreasuryCost: 0.4, quarterlyPoliticalCost: 0.2, benefitsVi: ["+Tăng trưởng GDP", "+Cán cân thương mại"], drawbacksVi: ["Áp lực cạnh tranh trong nước", "Giảm dư địa bảo hộ"], effects: { gdpGrowthDelta: 0.25, tradeBalanceDelta: 0.8, stabilityDelta: -0.15, approvalDelta: -0.1 } },
  { id: "imf", nameVi: "Quỹ Tiền tệ Quốc tế", shortName: "IMF", descriptionVi: "Hỗ trợ ổn định tài khóa, dự trữ và tư vấn chính sách vĩ mô.", joinPoliticalCost: 8, quarterlyTreasuryCost: 0.3, quarterlyPoliticalCost: 0.8, benefitsVi: ["+Hỗ trợ ngân khố", "+Ổn định vĩ mô"], drawbacksVi: ["Mất tự chủ chính sách", "-Ủng hộ do thắt chặt"], effects: { treasuryDelta: 1.8, stabilityDelta: 0.35, inflationDelta: -0.15, approvalDelta: -0.3, politicalCapitalDelta: -0.5 } },
  { id: "world_bank", nameVi: "Ngân hàng Thế giới", shortName: "WB", descriptionVi: "Tài trợ dự án phát triển, hạ tầng và giảm nghèo.", joinPoliticalCost: 10, quarterlyTreasuryCost: 0.4, quarterlyPoliticalCost: 0.3, benefitsVi: ["+Vốn phát triển", "+Học vấn/hạ tầng"], drawbacksVi: ["Thủ tục và điều kiện vay"], effects: { treasuryDelta: 1.2, educationDelta: 0.35, gdpGrowthDelta: 0.1, politicalCapitalDelta: -0.2 } },
  { id: "who", nameVi: "Tổ chức Y tế Thế giới", shortName: "WHO", descriptionVi: "Phối hợp y tế công, phòng dịch và chuẩn sức khỏe cộng đồng.", joinPoliticalCost: 8, quarterlyTreasuryCost: 0.8, quarterlyPoliticalCost: 0.1, benefitsVi: ["+Ủng hộ xã hội", "+Ổn định"], drawbacksVi: ["Chi phí đóng góp định kỳ"], effects: { approvalDelta: 0.5, stabilityDelta: 0.25, unrestDelta: -0.3 } },
  { id: "unesco", nameVi: "Tổ chức Giáo dục, Khoa học và Văn hóa", shortName: "UNESCO", descriptionVi: "Hợp tác giáo dục, di sản, khoa học và trao đổi tri thức.", joinPoliticalCost: 8, quarterlyTreasuryCost: 0.7, quarterlyPoliticalCost: 0.1, benefitsVi: ["+Học vấn", "+Ngoại giao văn hóa"], drawbacksVi: ["Chi phí đóng góp"], effects: { educationDelta: 0.7, diplomacyDelta: 0.5, approvalDelta: 0.15 } },
  { id: "ilo", nameVi: "Tổ chức Lao động Quốc tế", shortName: "ILO", descriptionVi: "Chuẩn lao động, bảo hộ người lao động và đối thoại xã hội.", joinPoliticalCost: 9, quarterlyTreasuryCost: 0.6, quarterlyPoliticalCost: 0.2, benefitsVi: ["+Ổn định xã hội", "+Ủng hộ lao động"], drawbacksVi: ["Chi phí tuân thủ", "-Tăng trưởng nhẹ"], effects: { stabilityDelta: 0.35, approvalDelta: 0.45, gdpGrowthDelta: -0.08, unrestDelta: -0.4 } },
  { id: "unfccc", nameVi: "Hiệp định Khí hậu Toàn cầu", shortName: "UNFCCC", descriptionVi: "Cam kết giảm phát thải, chuyển đổi xanh và báo cáo khí hậu.", joinPoliticalCost: 14, quarterlyTreasuryCost: 1.0, quarterlyPoliticalCost: 0.5, benefitsVi: ["-Ô nhiễm", "Giảm thuế carbon quốc tế"], drawbacksVi: ["Chi phí chuyển đổi", "-Tăng trưởng ngắn hạn"], effects: { pollutionDelta: -1.3, diplomacyDelta: 0.8, gdpGrowthDelta: -0.18, treasuryDelta: -0.2 }, climateTaxRelief: 0.6 },
  { id: "g20", nameVi: "Diễn đàn Kinh tế G20", shortName: "G20", descriptionVi: "Phối hợp chính sách kinh tế giữa các nền kinh tế lớn và đối tác.", joinPoliticalCost: 12, quarterlyTreasuryCost: 0.5, quarterlyPoliticalCost: 0.6, benefitsVi: ["+Ngoại giao", "+Tăng trưởng"], drawbacksVi: ["Cam kết phối hợp chính sách"], effects: { diplomacyDelta: 1.1, gdpGrowthDelta: 0.18, tradeBalanceDelta: 0.4, politicalCapitalDelta: -0.2 } },
  { id: "apec", nameVi: "Diễn đàn Hợp tác Kinh tế Châu Á - Thái Bình Dương", shortName: "APEC", descriptionVi: "Kết nối chuỗi cung ứng và xúc tiến thương mại khu vực.", joinPoliticalCost: 9, quarterlyTreasuryCost: 0.4, quarterlyPoliticalCost: 0.2, benefitsVi: ["+Thương mại", "+Tăng trưởng"], drawbacksVi: ["Cạnh tranh thị trường", "Phụ thuộc khu vực"], effects: { gdpGrowthDelta: 0.2, tradeBalanceDelta: 0.7, stabilityDelta: -0.05 } },
  { id: "asean_plus", nameVi: "Cộng đồng Khu vực ASEAN+", shortName: "ASEAN+", descriptionVi: "Cơ chế hợp tác khu vực về chính trị, kinh tế và an ninh mềm.", joinPoliticalCost: 9, quarterlyTreasuryCost: 0.3, quarterlyPoliticalCost: 0.2, benefitsVi: ["+Ổn định khu vực", "+Ngoại giao"], drawbacksVi: ["Bị kéo vào tranh chấp khu vực"], effects: { diplomacyDelta: 0.9, stabilityDelta: 0.3, tradeBalanceDelta: 0.3, unrestDelta: -0.1 } },
  { id: "iaea", nameVi: "Cơ quan Năng lượng An toàn", shortName: "IAEA", descriptionVi: "Hợp tác năng lượng an toàn, kiểm soát rủi ro và công nghệ dân sự.", joinPoliticalCost: 10, quarterlyTreasuryCost: 0.8, quarterlyPoliticalCost: 0.3, benefitsVi: ["+Công nghệ", "-Ô nhiễm rủi ro"], drawbacksVi: ["Chi phí tuân thủ", "Hạn chế một số chương trình"], effects: { educationDelta: 0.2, pollutionDelta: -0.4, stabilityDelta: 0.2, combatPowerDelta: -0.1 } },
  { id: "isa", nameVi: "Liên minh Hạ tầng và Kết nối", shortName: "ISA", descriptionVi: "Phối hợp đầu tư hạ tầng, logistics và hành lang thương mại.", joinPoliticalCost: 8, quarterlyTreasuryCost: 0.9, quarterlyPoliticalCost: 0.2, benefitsVi: ["+Tăng trưởng", "+Thương mại"], drawbacksVi: ["Chi phí đóng góp", "Nguy cơ nợ dự án"], effects: { gdpGrowthDelta: 0.22, tradeBalanceDelta: 0.5, treasuryDelta: -0.2 } },
  { id: "ida", nameVi: "Hiệp hội Phát triển Số", shortName: "IDA", descriptionVi: "Hợp tác chuyển đổi số, nhân lực công nghệ và quản trị dữ liệu.", joinPoliticalCost: 8, quarterlyTreasuryCost: 0.7, quarterlyPoliticalCost: 0.2, benefitsVi: ["+Học vấn số", "+Tăng trưởng dài hạn"], drawbacksVi: ["Chi phí đầu tư", "Rủi ro an ninh dữ liệu"], effects: { educationDelta: 0.6, gdpGrowthDelta: 0.12, approvalDelta: 0.1, stabilityDelta: -0.05 } },
  { id: "gsc", nameVi: "Hội đồng An ninh và Ổn định Toàn cầu", shortName: "GSC", descriptionVi: "Cơ chế phối hợp an ninh, chống khủng hoảng và cứu trợ nhân đạo.", joinPoliticalCost: 11, quarterlyTreasuryCost: 0.9, quarterlyPoliticalCost: 0.5, benefitsVi: ["+Ổn định", "+Hỗ trợ an ninh"], drawbacksVi: ["Chi phí và nghĩa vụ", "Áp lực can dự"], effects: { stabilityDelta: 0.6, unrestDelta: -0.4, diplomacyDelta: 0.6, politicalCapitalDelta: -0.3, approvalDelta: -0.05 } },
];

export function getInternationalOrgById(id: InternationalOrgId): InternationalOrgDef | undefined {
  return INTERNATIONAL_ORGS.find((o) => o.id === id);
}
