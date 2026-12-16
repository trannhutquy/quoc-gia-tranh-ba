# Tài Liệu Thiết Kế Hệ Thống & Gameplay (GDD & Technical Spec)

**Dự án:** Đại Chiến Lược: Quốc Gia Tranh Bá (`quoc-gia-tranh-ba`)  
**Thư mục dự án:** `d:\TONG_HOP\quoc-gia-tranh-ba` *(Đề xuất của BA)*  
**Kiến trúc:** Monorepo Shared World Engine + Node.js WebSocket Server (Phương án A)

---

## 1. Tầm nhìn & Mục đích (Intent & The Why)

Xây dựng một Web Game **Mô phỏng Chính trị, Kinh tế Vĩ mô & Địa chính trị Đa Quốc gia theo lượt (Turn-based Grand Strategy & Political Sim)** chạy mượt trên cả máy tính và điện thoại (PWA), ngôn ngữ Tiếng Việt 100%.

Điểm cốt lõi tạo nên sức hút riêng của trò chơi:
1. **Thế giới 6–10 Quốc gia sống động:** Mỗi quốc gia chỉ do **1 người chơi duy nhất** điều hành (các quốc gia còn lại do AI nắm giữ). Chơi Offline 1 mình hay chơi Online 6–10 người đều vận hành trên cùng một mô hình thế giới.
2. **Ngoại thương, Liên minh & Cưỡng ép Địa chính trị:** Không quốc gia nào tự cung tự cấp đủ mọi nguồn lực. Các nước phải **xuất nhập khẩu 5 nhóm hàng chiến lược**, đánh thuế quan, lập **Khối Liên minh / Phe phái**, cấm vận tập thể, hoặc phát động **Xung đột Biên giới / Phong tỏa Hàng hải** để ép đối thủ nhượng bộ.
3. **Lưu trữ Kép (Dual-Save):** Vừa tự động lưu trên máy (`IndexedDB`) để chơi offline mọi lúc, vừa cho phép **Xuất / Nhập file `.json` tường minh** (dùng cho cả ván chơi đơn lẫn Chủ phòng lưu/khôi phục phòng chơi Online 6–10 người).

> [!IMPORTANT]
> Đây là dự án xây mới hoàn toàn (**100% Greenfield**) với cấu trúc dữ liệu đa quốc gia `quoc-gia-tranh-ba-save` (`saveVersion: 1`), lấy cảm hứng từ sự rõ ràng của file save mẫu nhưng tối ưu hóa tốc độ ra quyết định để 6–10 người chơi có thể chốt lượt đồng bộ trong 90–180 giây.

---

## 2. Phạm vi Dự án (Goals, Non-Goals & Anti-Goals)

### 2.1. Mục tiêu Phiên bản 1.0 (Goals)
- **Tùy chọn Thế giới & Nhịp độ:** Bản đồ `6`, `8`, hoặc `10` quốc gia; thời lượng **Ván Nhanh (16 lượt - 4 năm)** hoặc **Ván Chuẩn (32 lượt - 8 năm)**, mở khóa **Chế độ Vô tận (Endless)** sau khi hoàn thành nhiệm kỳ.
- **6 Trụ cột Nội trị cô đọng:** Kinh tế & Ngân sách; Nội các (5 Bộ trưởng) & 5 Phe phái; Bản đồ Vùng miền nội địa (5 vùng cố định/nước); Thể chế - Chính sách (24 đạo luật) & Báo chí; Quân sự & Tình báo; Ngoại giao - Thương mại - Liên minh.
- **Sàn Giao thương 5 Nhóm Hàng Chiến Lược:** *Lương thực, Năng lượng, Khoáng sản/Công nghiệp, Bán dẫn/Công nghệ, Khí tài Quốc phòng* với Hợp đồng song phương, Thuế quan, Cấm vận và Chợ thế giới dự phòng.
- **Liên minh & Phe phái (Blocs):** Thành lập Khối Thị trường Chung, Hiệp ước Phòng thủ, hoặc Liên bang Toàn diện; bỏ phiếu Cấm vận Tập thể, Quỹ cứu trợ nội khối và Kênh chat mật liên minh.
- **Xung đột Biên giới & Phong tỏa Cưỡng ép:** Chiến dịch quân sự không cắt đất xóa sổ bản đồ nhưng buộc nước bại trận bồi thường ngân sách, nhượng bộ tài nguyên/thuế quan và đối mặt nguy cơ sụp đổ chính quyền.
- **Phòng Online (Room Code 6 ký tự):** Đi lượt đồng bộ có đồng hồ đếm ngược, tự kết nối lại khi F5 (`reconnectToken`), AI lấp chỗ trống, Chủ phòng tải/nạp file `.json` của cả phòng.

### 2.2. Ngoài phạm vi V1.0 (Non-Goals)
- Không làm hệ thống tài khoản/mật khẩu phức tạp hay bảng xếp hạng toàn cầu (dùng Tên hiển thị + Mã phòng + Khóa phiên cục bộ).
- Không điều khiển lính thời gian thực (RTS) hay cắt đất sáp nhập vùng miền giữa các nước.
- Không gọi API AI/LLM bên ngoài để đảm bảo tốc độ xử lý 0 độ trễ, không tốn chi phí API và đồng bộ tuyệt đối.

### 2.3. Điều tối kỵ (Anti-Goals)
- **Không biến thành bảng Excel khô khan:** Mọi biến động số liệu phải hiển thị trực quan qua Bản đồ SVG, Đường vận chuyển hàng hóa, Tít báo đầu quý và Cảnh báo Bộ trưởng.
- **Không tách 2 bộ code Offline và Online:** Toàn bộ luật mô phỏng nằm chung trong package `@quoc-gia/shared`.
- **Không để 1 người treo làm đứng phòng 10 người:** Hết giờ đếm ngược hệ thống tự chốt lệnh hiện tại; người mất kết nối quá 2 lượt được AI tạm giữ ghế bảo toàn cho tới khi quay lại.

---

## 3. Phương án Kiến trúc Đã Chọn

```mermaid
flowchart LR
    subgraph Shared["packages/shared (TypeScript + Zod)"]
        Engine["WorldEngine & TurnResolver"]
        Trade["Trade, Bloc & Conflict Logic"]
        Bot["BotController (4 AI Archetypes)"]
        Schema["JSON Save Schema & Validator"]
    end

    subgraph Web["apps/web (React + Vite + Tailwind + PWA)"]
        UI["Bản đồ SVG + Bàn Điều Hành + Sàn Giao Thương"]
        IDB["IndexedDB (Autosave + 10 Slots)"]
        JSON["Export / Import File .json"]
    end

    subgraph Server["apps/server (Node.js HTTP + WebSocket)"]
        Room["RoomManager (6–10 Nations, Room Code)"]
        Timer["Turn Timer & Reconnect Token"]
        Disk["Auto-Snapshot (data/rooms/*.json)"]
    end

    Shared --> Web
    Shared --> Server
    Web <-->|"Chế độ Online (WebSocket /ws)"| Server
    Web ---|"Chế độ Offline (100% Trình duyệt)"| IDB
    Web --- JSON
```

- **Lý do chọn Phương án A** *(thay vì WebRTC P2P hay Supabase)*: Giữ kết nối ổn định nhất khi phòng đông **6–10 người**, không sợ tường lửa 4G chặn như WebRTC, không phụ thuộc dịch vụ đám mây bên thứ ba, chống gian lận sửa file JSON khi chơi Online, đồng thời vẫn cho phép chơi Offline 100% không cần bật server.

---

## 4. Thiết kế Chi tiết Gameplay & Quy tắc Mô phỏng

### 4.1. Khởi tạo Quốc gia & Cơ chế Thể chế
- Mỗi quốc gia sở hữu: Tên nước, Thủ đô, Quốc kỳ tùy chỉnh, Lợi thế khởi đầu (`startingTrait`), 5 Vùng miền cố định và 1 trong 3 Chế độ chính trị có cơ chế vận hành riêng:
  - **Tổng thống chế (`presidential`) & Đại nghị (`parliamentary`):** Định kỳ **16 lượt (4 năm)** diễn ra **Tổng tuyển cử** dựa trên `approval`, `media.trust` và `ruleOfLaw`. Thắng cử giúp hồi mạnh Vốn Chính trị; nếu Ủng hộ < 38% mà không ban bố Tình trạng Khẩn cấp sẽ thất cử!
  - **Đơn đảng / Tập quyền (`oneParty`):** Không có rủi ro thất cử định kỳ và tốc độ tích lũy Vốn Chính trị ổn định hơn, nhưng áp lực bất ổn ngầm (`trueUnrest`), tham nhũng hệ thống và sức ép phe Quân đội cao hơn khi kinh tế suy giảm.

### 4.2. Điều kiện Thắng, Thua & Xếp hạng (6–10 Nước)
Người chơi chọn 1 trong 4 **Khát vọng Quốc gia (`victoryGoal`)** khi vào ván:
1. **Nhà Cải cách Vĩ đại (`greatReformer`):** Pháp quyền ≥ 75, Ủng hộ ≥ 65%, GDP tăng ≥ +60% so với đầu game, Tham nhũng ≤ 20, không thiết quân luật ở lượt cuối.
2. **Siêu cường Kinh tế (`economicHegemon`):** GDP đứng **#1 thế giới**, Cán cân thương mại dương, ≥ 3 Kỳ lân công nghệ, Tín nhiệm ≥ `AA`.
3. **Minh chủ Liên minh (`blocLeader`):** Lãnh đạo một Khối Liên minh quy tụ ≥ 50% số quốc gia trên bản đồ, Uy tín Ngoại giao ≥ 80, không thành viên nào trong khối có Ổn định < 50.
4. **Cường quốc Tự cường (`ironSovereign`):** Ổn định ≥ 80, Sức mạnh Quân sự **#1 thế giới**, Chủ quyền Lãnh thổ ≥ 95, Kiểm soát mọi vùng nội địa ≥ 85.

- **Bảng Xếp hạng Điểm Quốc gia (`nationalScore` 0–1000):** Xếp hạng toàn bộ 6–10 nước cuối ván (hoàn thành `victoryGoal` cộng +150 điểm thưởng).
- **Thất bại Sớm (Sụp đổ chính quyền):** Đảo chính quân sự (`stability < 25` & Quân đội bất mãn), Bạo loạn lật đổ (`approval < 15%` & `trueUnrest > 85` trong 2 quý), Thất cử, hoặc Vỡ nợ sụp đổ (Ngân khố < 0 & Nợ công > 180% GDP trong 3 quý liên tiếp). Trong phòng Online, nước sụp đổ chuyển sang *"Chính phủ Lâm thời (AI)"* để không làm hỏng chuỗi cung ứng của các nước còn lại.

### 4.3. Xuất Nhập Khẩu 5 Nhóm Hàng Chiến Lược
Mỗi quý, từng quốc gia có **Sản lượng (`supply`)** và **Nhu cầu (`demand`)** cho 5 mặt hàng:
1. **Lương thực (`food`):** Thiếu gây lạm phát cao & giảm hài lòng dân sinh.
2. **Năng lượng (`energy`):** Thiếu làm nghẽn tăng trưởng GDP công nghiệp & hậu cần quân sự.
3. **Khoáng sản & Công nghiệp (`materials`):** Đầu vào cho hạ tầng vùng miền và sản xuất quốc phòng.
4. **Bán dẫn & Công nghệ cao (`tech`):** Đẩy mạnh `coreTech`, hiệu suất hành chính và sinh Kỳ lân mới.
5. **Khí tài Quốc phòng (`arms`):** Duy trì `combatPower` và cung cấp đạn dược cho Chiến dịch Biên giới.

- **Hợp đồng Song phương (`TradeDeal`):** Đàm phán trực tiếp giữa 2 nước (Mặt hàng, Số lượng/Quý, Đơn giá, Thời hạn 4–8 quý). Miễn 100% thuế quan và +15% giá trị thương mại nếu cùng **Khối Thị trường Chung**.
- **Thuế quan & Cấm vận:** Áp thuế nhập khẩu `0%–30%` hoặc Cấm vận hoàn toàn. Phần hàng thiếu hụt không mua được qua hợp đồng song phương phải mua trên **Chợ Thế giới** với phí đắt hơn `+35%` (tăng lên `+80%` nếu đang bị ≥ 3 nước cấm vận hoặc bị Phong tỏa Hàng hải).

### 4.4. Liên minh & Phe phái Quốc tế (Blocs)
- Trong phòng 6–10 nước, các quốc gia có thể thành lập/gia nhập các Khối (mỗi nước tối đa tham gia 1 Khối Thương mại và 1 Hiệp ước Phòng thủ, buộc bản đồ phân cực thành 2–3 phe cạnh tranh):
  - **Khối Thị trường Chung (`tradeBloc`):** Thuế nội khối 0%, thưởng FDI và ưu tiên khớp lệnh xuất nhập khẩu.
  - **Hiệp ước Phòng thủ (`defensePact`):** Chia sẻ lưới Tình báo, tự động cộng sức mạnh phòng thủ liên minh khi 1 thành viên bị tấn công biên giới/phong tỏa.
  - **Liên bang Chiến lược (`grandAlliance`):** Tích hợp cả Thương mại & Phòng thủ, có **Quỹ Liên minh** để viện trợ khẩn cấp cho đồng minh và công cụ bỏ phiếu **Cấm vận Tập thể**.

### 4.5. Xung đột Biên giới & Phong tỏa Cưỡng ép (Không Cắt Đất)
- Khi Căng thẳng song phương `tension ≥ 45`, một quốc gia có thể phát động 1 trong 2 chiến dịch quân sự (tiêu tốn Vốn Chính trị, `arms` và `energy`, không làm thay đổi ranh giới 5 vùng nội địa):
  1. **Chiến dịch Biên giới (`borderCampaign`):** Đọ sức mạnh tác chiến trực diện (có tính hỗ trợ từ Hiệp ước Phòng thủ của bên phòng ngự).
     - *Bên tấn công thắng:* Thu chiến phí bồi thường (`15–30 tỷ`) từ ngân khố đối phương, áp đặt **Thỏa ước Nhượng bộ 4 Quý** (nhận 20% sản lượng tài nguyên xuất khẩu của bên thua với giá 0 đồng và miễn thuế hàng xuất khẩu sang nước thua), tăng Chủ quyền (`+6`), đồng thời đánh sập `stability` (`-15`) và `approval` (`-12`) của chính quyền bại trận.
     - *Bên tấn công thất bại (bị đẩy lùi):* Mất chi phí chiến dịch, tụt Uy tín Ngoại giao (`-12`), giảm `approval` (`-10`) và tăng mạnh rủi ro tướng lĩnh đảo chính (`coupRisk +15`).
  2. **Phong tỏa Hàng hải (`navalBlockade`):** Cắt giảm 50% khối lượng giao thương ngoài khối và đẩy giá nhập khẩu khẩn cấp của mục tiêu tăng vọt trong quý đó nếu hải quân/quân lực vượt trội mục tiêu + đồng minh.

### 4.6. Thứ tự Quyết toán Đồng bộ Cuối Quý (`Turn Resolution Pipeline`)
Khi tất cả người chơi chốt lượt (hoặc hết giờ đếm ngược), `WorldEngine.resolveTurn` xử lý tất định qua 6 bước:
1. **Điệp vụ Tình báo & Phản gián** (do thám, kích động vùng biên, đánh cắp công nghệ).
2. **Xung đột Biên giới & Phong tỏa Hàng hải** (tính kết quả đối đầu, hỗ trợ Hiệp ước Phòng thủ, bồi thường & nhượng bộ).
3. **Liên minh, Cấm vận & Khớp lệnh Xuất Nhập Khẩu** (hợp đồng song phương → thuế quan → chợ thế giới).
4. **Kinh tế Vĩ mô, Ngân sách & Kỳ lân Công nghệ** (tác động thiếu/dư hàng hóa lên GDP, lạm phát, thu chi, nợ công, tham nhũng).
5. **Nội các, Phe phái, Vùng miền & Tuyển cử** (cập nhật lòng trung thành bộ trưởng, bất mãn vùng, xét bầu cử nếu đến kỳ).
6. **Kiểm tra Thắng/Thua, Chấm điểm Xếp hạng & Sinh Sự kiện Quý mới** (bằng Seeded PRNG `mulberry32`).

---

## 5. Giao diện, Lưu trữ JSON & Triển khai Mạng

### 5.1. Bố cục Giao diện & Âm thanh
- **Trung tâm là Bản đồ SVG Kép:** Chuyển đổi mượt giữa **Bản đồ Khu vực 6–10 Quốc gia** (hiển thị màu Phe phái, tuyến hàng hóa xuất nhập khẩu động, cảnh báo xung đột biên giới) và **Bản đồ 5 Vùng miền Nội địa**.
- **Ngăn Điều hành & Bản tin:** Đầu quý mở *Nhật báo Quốc gia & Tình huống Khẩn*; trong quý điều hành qua 5 tab gọn gàng + Khung Chat Ngoại giao / Liên minh (hỗ trợ cả Desktop ngang và Mobile dọc).
- **Âm thanh Web Audio:** Hiệu ứng đóng dấu sắc lệnh, lật báo giấy, chuông đề nghị thương mại và cảnh báo khủng hoảng (không phụ thuộc file âm thanh nặng, bật/tắt 1 chạm).

### 5.2. Định dạng Lưu trữ Kép (`IndexedDB` + File `.json`)
- **Trên máy (Local):** Tự động lưu cuối mỗi quý + 10 ô lưu thủ công trong `IndexedDB`.
- **File `.json` (`quoc-gia-tranh-ba-save`, `saveVersion: 1`):** Xuất file JSON định dạng đẹp chứa toàn bộ `world` (6–10 quốc gia, hợp đồng thương mại, khối liên minh, lịch sử chỉ số, nhật ký sự kiện).
  - *Chơi Đơn:* Nạp lại bất kỳ lúc nào; nếu người chơi chỉnh sửa tay thông số trong file JSON, bộ kiểm tra `Zod` vẫn cho nạp an toàn (miễn đúng cấu trúc) và gắn nhãn `"Sandbox"`.
  - *Chơi Online:* Chủ phòng tải file `.json` lưu toàn bộ phòng bất cứ lúc nào và có thể dùng file đó để **Mở lại Phòng** vào hôm sau cho cả nhóm 6–10 người vào nhận lại đúng quốc gia chơi tiếp.

### 5.3. Vận hành Server & PWA
- `apps/server` phục vụ chung cả giao diện Web tĩnh đã build và cổng WebSocket `/ws` trên cùng một cổng (mặc định `4500`), đồng thời **tự động ghi snapshot phòng chơi xuống `data/rooms/*.json` mỗi lượt** để tự phục hồi nếu server khởi động lại.
- Sảnh Online mặc định kết nối thẳng cùng máy chủ, kèm tùy chọn nâng cao nhập URL máy chủ rời (nếu người dùng muốn host Web tĩnh riêng trên Vercel/GitHub Pages và trỏ về server/tunnel khác).

---

## 6. Phần giao cho Kỹ sư Phát triển quyết định (Left to the Builder)
- Hệ số toán học chi tiết trong các công thức cân bằng (độ co giãn thuế Laffer, biến động giá chợ thế giới, trọng số chấm điểm AI đàm phán).
- Tọa độ hình học SVG của bản đồ 6/8/10 quốc gia và 5 vùng nội địa.
- Danh sách chi tiết 10 Quốc gia mẫu, 25 Bộ trưởng, 24 Đạo luật và 65+ Sự kiện Tiếng Việt.
- Cấu trúc gói tin WebSocket chi tiết và hiệu ứng chuyển cảnh UI.
