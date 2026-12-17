# Metric Clarity (Chú giải chỉ số & Dự kiến thay đổi) — 2026-12-17

## Intent & Why
Người chơi mới gặp khó khi đọc các chỉ số trong game, đặc biệt là các dòng cộng/trừ khi chọn phương án ở Bản tin/Hồ sơ quyết sách (`hintVi` viết tay như `+4 Pháp quyền`, `+3 Ổn định`). Họ không biết chỉ số nghĩa là gì, thang đo bao nhiêu, tăng/giảm như vậy là tốt hay xấu, và mức hiện tại sẽ thành bao nhiêu sau khi chọn.

Mục tiêu: giúp người chơi hiểu chỉ số ngay tại chỗ và ra quyết định có cơ sở, không thay đổi luật chơi/engine.

## Goals
1. **A — Chú giải tại chỗ:** mỗi chỉ số quan trọng có tooltip/help ngắn gọn: tên, ý nghĩa, thang đo/đơn vị, hướng tốt (tăng hay giảm là tốt). Thêm mục “Cẩm nang chỉ số” trong Hướng dẫn chơi.
2. **B — Dự kiến thay đổi trong Bản tin:** với mỗi phương án sự kiện, hiển thị các chip tác động có cấu trúc: nhãn chỉ số, mức cộng/trừ có màu (xanh = có lợi, đỏ = bất lợi), và ước tính `hiện tại → sau khi chọn` (tôn trọng clamp của engine). Vẫn giữ `hintVi` làm fallback nếu không tìm thấy định nghĩa sự kiện.

## Non-goals
- Không thay đổi công thức, số liệu cân bằng hay hành vi engine.
- Không thêm thư viện runtime mới.
- Không phá vỡ `data-testid` hiện có (`event-opt-*`, `save-modal-error`, `nation-poly-*`, `region-poly-*`).

## Approaches Considered
- **A. Chú giải tại chỗ (chọn):** dictionary chỉ số dùng chung + component `MetricHelp` (tooltip mở bằng hover/focus/click, hỗ trợ bàn phím) gắn ở TopCommandBar, tab Tổng quan/Kinh tế và Hướng dẫn chơi. Rủi ro thấp, giải quyết trực tiếp “khó hiểu chỉ số”.
- **B. Dự kiến thay đổi trong Bản tin (chọn):** dùng `EVENT_CATALOG` để lấy `effects` gốc thay vì parse chuỗi `hintVi`; helper `describeEventEffects` tính delta, màu lợi/hại và trước→sau. Chính xác theo engine, dễ test.
- **C. Trợ lý nhân quả đầy đủ (chưa chọn):** panel giải thích chuỗi nhân quả sâu, cần thêm mapping và nhiều thời gian hơn; để sau.

## Chosen Design
- `apps/web/src/data/metricGuide.ts`: `MetricKey`, `METRIC_GUIDES` (label, description, scale, goodDirection, format), `FACTION_LABELS_VI`.
- `apps/web/src/utils/metricEffects.ts`: `describeEventEffects(nation, effects)` → danh sách thay đổi có cấu trúc; format số/đơn vị; clamp theo `resolveEventChoicesForNation`.
- `apps/web/src/components/MetricHelp.tsx`: nút info nhỏ + popover tooltip qua portal, đóng bằng Escape/click ngoài/cuộn.
- Gắn tooltip ở TopCommandBar (5 KPI), GovernanceTabs (khối chỉ số tổng quan, Cung–Cầu, Đứt gãy), GuideModal (cẩm nang chỉ số).
- BriefingAndOutcomeModal: tìm option definition trong `EVENT_CATALOG`, render chip tác động + `hiện tại → dự kiến`; fallback `hintVi`.
- Giữ nguyên store/gameplay; chỉ thêm dữ liệu hiển thị.

## Verification
- `npm run build --workspace=@quoc-gia/web`
- `npm test` — bao gồm test mới cho `describeEventEffects`, chip dự kiến trong briefing modal, và tooltip `MetricHelp`.
