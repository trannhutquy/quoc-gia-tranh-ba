import React, { useState } from "react";
import {
  FlagConfig,
  NATION_TEMPLATES,
  RegimeType,
  StateStructure,
  VICTORY_GOAL_LABELS_VI,
  VictoryGoalId,
} from "@quoc-gia/shared";
import {
  BookOpen,
  FolderOpen,
  Globe2,
  Play,
  Server,
  Shield,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";

export function FlagBadge({
  flag,
  size = "md",
}: {
  flag: FlagConfig;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "sm" ? "w-7 h-5" : size === "lg" ? "w-14 h-9" : "w-10 h-7";
  const emblemChar =
    flag.emblem === "star"
      ? "★"
      : flag.emblem === "sun"
        ? "☀"
        : flag.emblem === "shield"
          ? "🛡"
          : flag.emblem === "lotus"
            ? "❀"
            : flag.emblem === "dragon"
              ? "🐉"
              : "";

  return (
    <div
      className={`${dims} relative overflow-hidden rounded border border-[rgba(148,180,204,0.35)] shadow-sm shrink-0 flex items-center justify-center`}
    >
      {flag.layout === "horizontal" ? (
        <div className="absolute inset-0 flex flex-col">
          <div className="flex-1" style={{ backgroundColor: flag.colors[0] }} />
          <div className="flex-1" style={{ backgroundColor: flag.colors[1] }} />
          <div className="flex-1" style={{ backgroundColor: flag.colors[2] }} />
        </div>
      ) : flag.layout === "vertical" ? (
        <div className="absolute inset-0 flex flex-row">
          <div className="flex-1" style={{ backgroundColor: flag.colors[0] }} />
          <div className="flex-1" style={{ backgroundColor: flag.colors[1] }} />
          <div className="flex-1" style={{ backgroundColor: flag.colors[2] }} />
        </div>
      ) : (
        <div
          className="absolute inset-0"
          style={{ backgroundColor: flag.colors[0] }}
        />
      )}
      {emblemChar && (
        <span className="relative z-10 text-xs font-bold text-[#f3d489] drop-shadow">
          {emblemChar}
        </span>
      )}
    </div>
  );
}

export function HomeAndLobby() {
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const myNationId = useGameStore((s) => s.myNationId);
  const onlineRoomMeta = useGameStore((s) => s.onlineRoomMeta);
  const isOnlineHost = useGameStore((s) => s.isOnlineHost);
  const customServerUrl = useGameStore((s) => s.customServerUrl);
  const errorBannerVi = useGameStore((s) => s.errorBannerVi);
  const showAppIntroModal = useGameStore((s) => s.showAppIntroModal);
  const dismissAppIntro = useGameStore((s) => s.dismissAppIntro);
  const setCustomServerUrl = useGameStore((s) => s.setCustomServerUrl);
  const setShowSaveModal = useGameStore((s) => s.setShowSaveModal);
  const setShowGuideModal = useGameStore((s) => s.setShowGuideModal);
  const startOfflineMatch = useGameStore((s) => s.startOfflineMatch);
  const createOnlineRoom = useGameStore((s) => s.createOnlineRoom);
  const joinOnlineRoom = useGameStore((s) => s.joinOnlineRoom);
  const restoreOnlineRoomFromJson = useGameStore((s) => s.restoreOnlineRoomFromJson);
  const getSavedOnlineSession = useGameStore((s) => s.getSavedOnlineSession);
  const selectOnlineSeat = useGameStore((s) => s.selectOnlineSeat);
  const customizeOnlineNation = useGameStore((s) => s.customizeOnlineNation);
  const startOnlineMatch = useGameStore((s) => s.startOnlineMatch);
  const resetToMenu = useGameStore((s) => s.resetToMenu);

  const [menuSection, setMenuSection] = useState<"single" | "online">("single");
  const [nationCount, setNationCount] = useState<6 | 8 | 10>(8);
  const [maxTurns, setMaxTurns] = useState<16 | 32>(32);
  const [selectedTplId, setSelectedTplId] = useState<string>("dai_viet");

  const tpl =
    NATION_TEMPLATES.find((t) => t.id === selectedTplId) ?? NATION_TEMPLATES[0];
  const [customName, setCustomName] = useState<string>(tpl.name);
  const [customCapital, setCustomCapital] = useState<string>(tpl.capital);
  const [customRegime, setCustomRegime] = useState<RegimeType>(tpl.regime);
  const [customStructure, setCustomStructure] = useState<StateStructure>(
    tpl.stateStructure
  );
  const [customGoal, setCustomGoal] = useState<VictoryGoalId>(tpl.victoryGoal);
  const [flagEmblem, setFlagEmblem] = useState<FlagConfig["emblem"]>(
    tpl.flag.emblem
  );

  // Online form states
  const [displayName, setDisplayName] = useState("Nguyên Thủ");
  const [joinCode, setJoinCode] = useState("");
  const [turnTimerSeconds, setTurnTimerSeconds] = useState<number>(120);
  const [showAdvancedServer, setShowAdvancedServer] = useState(false);

  const handleSelectTemplate = (id: string) => {
    setSelectedTplId(id);
    const found = NATION_TEMPLATES.find((t) => t.id === id);
    if (found) {
      setCustomName(found.name);
      setCustomCapital(found.capital);
      setCustomRegime(found.regime);
      setCustomStructure(found.stateStructure);
      setCustomGoal(found.victoryGoal);
      setFlagEmblem(found.flag.emblem);
    }
  };

  const handleRestoreRoomFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? "");
      restoreOnlineRoomFromJson({
        displayName,
        rawSaveJson: content,
      });
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  if (mode === "online-lobby" && world && onlineRoomMeta) {
    const myNation = world.nations[myNationId];
    return (
      <div className="min-h-screen text-[var(--text)] p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0b1c2e]/86 border border-[#e7b85a]/40 rounded-2xl p-5 shadow-xl">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#f0c86a] font-semibold">
                Sảnh Chờ Đa Quốc Gia ({Object.keys(world.nations).length} Nước • Năm{" "}
                {world.calendar.year}, Quý {world.calendar.quarter})
              </p>
              <h1 className="text-2xl md:text-3xl font-bold mt-1 flex items-center gap-3">
                Mã Phòng:{" "}
                <span className="px-3 py-1 rounded-lg bg-[#e7b85a]/18 border border-[#f0c86a] text-[#f3d489] font-mono tracking-widest">
                  {onlineRoomMeta.roomCode}
                </span>
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={resetToMenu}
                className="px-4 py-2.5 rounded-xl bg-[#13273d] hover:bg-slate-700 text-[#dbe8f5] text-sm font-medium"
              >
                Rời Phòng
              </button>
              {isOnlineHost && (
                <button
                  onClick={startOnlineMatch}
                  className="px-6 py-2.5 rounded-xl btn-primary font-bold text-sm flex items-center gap-2 shadow-lg shadow-[0_10px_30px_rgba(231,184,90,0.2)]"
                >
                  <Play className="w-4 h-4" />
                  Bắt Đầu Thế Giới
                </button>
              )}
            </div>
          </div>

          {errorBannerVi && (
            <div className="p-3 rounded-xl bg-[#3a1218]/82 border border-[#f06a6a]/45 text-[#ffd6d6] text-sm">
              {errorBannerVi}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#0b1c2e]/78 border border-[rgba(148,180,204,0.16)] rounded-2xl p-5 space-y-4">
              <h2 className="text-lg font-bold text-[#f3d489] flex items-center gap-2">
                <Globe2 className="w-5 h-5" />
                Chọn Quốc Gia Trên Bản Đồ ({onlineRoomMeta.seats.length}/
                {Object.keys(world.nations).length} Người chơi — Còn lại do AI điều khiển)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.values(world.nations).map((n) => {
                  const seat = onlineRoomMeta.seats.find((s) => s.nationId === n.id);
                  const isMine = n.id === myNationId;
                  return (
                    <div
                      key={n.id}
                      className={`p-3.5 rounded-xl border transition ${
                        isMine
                          ? "bg-[#e7b85a]/12 border-[#f0c86a]"
                          : seat
                            ? "bg-[#13273d]/72 border-[rgba(148,180,204,0.24)]"
                            : "bg-[#0b1c2e] border-[rgba(148,180,204,0.16)] hover:border-[rgba(148,180,204,0.35)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <FlagBadge flag={n.setup.flag} />
                          <div>
                            <div className="font-bold text-sm">{n.setup.name}</div>
                            <div className="text-xs text-[#93a8bc]">
                              Thủ đô: {n.setup.capital} • GDP {n.macro.gdp} tỷ
                            </div>
                          </div>
                        </div>
                        {isMine ? (
                          <span className="text-xs px-2 py-1 rounded bg-[#e7b85a] text-[#1a1407] font-bold">
                            Của bạn
                          </span>
                        ) : seat ? (
                          <span className="text-xs px-2 py-1 rounded bg-[#4ea1ff]/15 text-[#9bc8ff] border border-[#4ea1ff]/30">
                            {seat.displayName}
                          </span>
                        ) : (
                          <button
                            onClick={() => selectOnlineSeat(n.id)}
                            className="text-xs px-2.5 py-1 rounded bg-[#13273d] hover:bg-slate-700 text-[#f3d489] border border-[rgba(148,180,204,0.24)]"
                          >
                            Chọn nước này
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-[#93a8bc] mt-2">{n.setup.startingTrait}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {myNation && (
              <div className="bg-[#0b1c2e]/78 border border-[rgba(148,180,204,0.16)] rounded-2xl p-5 space-y-4">
                <h2 className="text-lg font-bold text-[#f3d489]">
                  Tùy Chỉnh Quốc Gia Của Bạn
                </h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Tên Quốc gia
                    </label>
                    <input
                      value={myNation.setup.name}
                      onChange={(e) =>
                        customizeOnlineNation({ name: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Thủ đô
                    </label>
                    <input
                      value={myNation.setup.capital}
                      onChange={(e) =>
                        customizeOnlineNation({ capital: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Chế độ Chính trị
                    </label>
                    <select
                      value={myNation.setup.regime}
                      onChange={(e) =>
                        customizeOnlineNation({
                          regime: e.target.value as RegimeType,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value="presidential">Tổng thống chế (Bầu cử 4 năm)</option>
                      <option value="parliamentary">Đại nghị chế (Bầu cử 4 năm)</option>
                      <option value="oneParty">Đơn đảng Tập quyền</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Khát vọng Chiến thắng
                    </label>
                    <select
                      value={myNation.setup.victoryGoal}
                      onChange={(e) =>
                        customizeOnlineNation({
                          victoryGoal: e.target.value as VictoryGoalId,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    >
                      {Object.entries(VICTORY_GOAL_LABELS_VI).map(([gid, info]) => (
                        <option key={gid} value={gid}>
                          {info.title}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-[#93a8bc] mt-1">
                      {VICTORY_GOAL_LABELS_VI[myNation.setup.victoryGoal].summary}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const activeTemplates = NATION_TEMPLATES.slice(0, nationCount);

  return (
    <div className="min-h-screen px-4 md:px-8 py-6 md:py-10 text-[#eef6ff]">
      {showAppIntroModal && (
        <div className="fixed inset-0 z-50 bg-[#08131f]/78 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="panel panel-glow rounded-2xl max-w-2xl w-full p-6 md:p-8 anim-rise text-center">
            <div className="mx-auto mb-4 w-20 h-20 rounded-2xl overflow-hidden border border-[#e7b85a]/40 shadow-lg shadow-[#e7b85a]/10">
              <img src="/icon-192.png" alt="Biểu tượng Quốc Gia Tranh Bá" className="w-full h-full object-cover" />
            </div>
            <div className="text-[11px] uppercase tracking-[0.24em] text-[#f3d489] font-bold mb-2">Grand Strategy Simulation</div>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-[#f4f8fc] leading-tight">
              ĐẠI CHIẾN LƯỢC<br />
              <span className="text-[#f0c86a]">QUỐC GIA TRANH BÁ</span>
            </h2>
            <p className="mt-4 text-sm md:text-base text-[#b9cbdb] leading-relaxed max-w-xl mx-auto">
              Bước vào vai nguyên thủ quốc gia. Cân bằng kinh tế, chính trị, ngoại giao, thương mại và xã hội qua từng quý. Mỗi quyết định đều có lợi ích và đánh đổi.
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-left">
              <div className="panel-soft rounded-xl p-3"><div className="font-bold text-[#f4f8fc] mb-1">Điều hành</div><div className="text-[#a9bdd0]">Thuế, ngân sách, luật, nội các, ổn định xã hội.</div></div>
              <div className="panel-soft rounded-xl p-3"><div className="font-bold text-[#f4f8fc] mb-1">Ngoại giao</div><div className="text-[#a9bdd0]">Thương mại, liên minh, tổ chức quốc tế, áp lực.</div></div>
              <div className="panel-soft rounded-xl p-3"><div className="font-bold text-[#f4f8fc] mb-1">Thắng cuộc</div><div className="text-[#a9bdd0]">Hoàn thành khát vọng hoặc dẫn đầu điểm quốc gia.</div></div>
            </div>
            <button onClick={dismissAppIntro} className="mt-6 btn-primary px-7 py-3 rounded-xl font-extrabold text-sm">Bắt đầu</button>
          </div>
        </div>
      )}
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="panel rounded-2xl p-5 md:p-7 relative overflow-hidden anim-rise">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#4fd1c5]/10 blur-2xl pointer-events-none" />
          <div className="absolute right-20 -bottom-20 w-72 h-72 rounded-full bg-[#e7b85a]/10 blur-2xl pointer-events-none" />
          <div className="relative flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#e7b85a]/10 border border-[#e7b85a]/30 text-[#f3d489] text-[11px] font-bold tracking-[0.08em] uppercase mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Mô phỏng chính trị • Kinh tế • Ngoại giao • 6-10 quốc gia
              </div>
              <p className="text-[#93a8bc] text-xs md:text-sm font-semibold tracking-[0.18em] uppercase mb-2 font-display">Grand Strategy Simulation</p>
              <h1 className="font-display text-4xl md:text-6xl font-bold leading-[0.95] tracking-tight text-[#f4f8fc]">
                ĐẠI CHIẾN LƯỢC
                <span className="block text-[#f0c86a] mt-1">QUỐC GIA TRANH BÁ</span>
              </h1>
              <p className="mt-4 text-sm md:text-base text-[#b9cbdb] max-w-2xl leading-relaxed">
                Điều hành quốc gia theo từng quý: cân bằng ngân sách, thương mại, liên minh và ổn định nội bộ. Mỗi quyết định đều đẩy thế giới sang một hướng khác.
              </p>
            </div>
            <div className="flex flex-col items-start md:items-end gap-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="panel-soft rounded-xl px-3 py-2 min-w-[84px]"><div className="font-display text-xl font-bold text-[#f3d489]">6-10</div><div className="text-[10px] uppercase tracking-wider text-[#93a8bc]">Quốc gia</div></div>
                <div className="panel-soft rounded-xl px-3 py-2 min-w-[84px]"><div className="font-display text-xl font-bold text-[#7ee2a8]">5</div><div className="text-[10px] uppercase tracking-wider text-[#93a8bc]">Hàng hóa</div></div>
                <div className="panel-soft rounded-xl px-3 py-2 min-w-[84px]"><div className="font-display text-xl font-bold text-[#9bc8ff]">AI</div><div className="text-[10px] uppercase tracking-wider text-[#93a8bc]">Đối thủ</div></div>
              </div>
              <div className="flex flex-wrap gap-2 justify-start md:justify-end">
                <button
                  onClick={() => setShowGuideModal(true)}
                  className="btn-primary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  Hướng dẫn chơi
                </button>
                <button
                  onClick={() => setShowSaveModal(true)}
                  className="btn-secondary px-4 py-2.5 rounded-xl text-[#f3d489] font-semibold text-sm flex items-center gap-2"
                >
                  <FolderOpen className="w-4 h-4" />
                  Nạp lưu trữ / File JSON
                </button>
              </div>
            </div>
          </div>
        </header>

        {errorBannerVi && (
          <div className="p-3.5 rounded-xl bg-[#3a1218]/82 border border-[#f06a6a]/45 text-[#ffd6d6] text-sm anim-rise">
            {errorBannerVi}
          </div>
        )}

        <div data-testid="quick-guide" className="panel-soft rounded-2xl p-4 md:p-5 anim-rise delay-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[#f3d489] font-display font-bold text-base">
                <BookOpen className="w-4 h-4" />
                Cách chơi nhanh
              </div>
              <p className="text-xs text-[#93a8bc] mt-1 max-w-2xl">
                Điều hành quốc gia theo từng quý: ra quyết sách nội chính, thương mại và ngoại giao, rồi chốt lượt để xem thế giới phản ứng.
              </p>
            </div>
            <button
              onClick={() => setShowGuideModal(true)}
              className="btn-secondary px-3.5 py-2 rounded-xl text-xs font-semibold text-[#dbe8f5]"
            >
              Xem hướng dẫn đầy đủ
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#08131f]/55 border border-[rgba(148,180,204,0.14)] p-3">
              <div className="font-bold text-[#f4f8fc] mb-1">1. Thiết lập ván</div>
              <p className="text-[#a9bdd0] leading-relaxed">Chọn quốc gia, thể chế, khát vọng và quy mô thế giới 6–10 nước.</p>
            </div>
            <div className="rounded-xl bg-[#08131f]/55 border border-[rgba(148,180,204,0.14)] p-3">
              <div className="font-bold text-[#f4f8fc] mb-1">2. Ra quyết định</div>
              <p className="text-[#a9bdd0] leading-relaxed">Xử lý sự kiện, ngân sách, thuế, thương mại, liên minh và nội chính.</p>
            </div>
            <div className="rounded-xl bg-[#08131f]/55 border border-[rgba(148,180,204,0.14)] p-3">
              <div className="font-bold text-[#f4f8fc] mb-1">3. Chốt quý</div>
              <p className="text-[#a9bdd0] leading-relaxed">Kết thúc lượt để mô phỏng kết quả và theo đuổi mục tiêu chiến thắng.</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setMenuSection("single")}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition ${
              menuSection === "single"
                ? "bg-[#e7b85a] text-[#1a1407] shadow-lg shadow-[0_10px_30px_rgba(231,184,90,0.2)]"
                : "bg-[#0b1c2e] text-[#c7d8e8] border border-[rgba(148,180,204,0.16)] hover:bg-[#13273d]"
            }`}
          >
            <Shield className="w-4 h-4" />
            Chơi Đơn (Offline + AI)
          </button>
          <button
            onClick={() => setMenuSection("online")}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition ${
              menuSection === "online"
                ? "bg-[#e7b85a] text-[#1a1407] shadow-lg shadow-[0_10px_30px_rgba(231,184,90,0.2)]"
                : "bg-[#0b1c2e] text-[#c7d8e8] border border-[rgba(148,180,204,0.16)] hover:bg-[#13273d]"
            }`}
          >
            <Users className="w-4 h-4" />
            Phòng Online (6–10 Quốc Gia)
          </button>
        </div>

        {menuSection === "single" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#0b1c2e]/78 border border-[rgba(148,180,204,0.16)] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#f3d489]">
                  1. Chọn Quy Mô Thế Giới & Quốc Gia Khởi Đầu
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#93a8bc]">Số nước:</span>
                  {([6, 8, 10] as const).map((cnt) => (
                    <button
                      key={cnt}
                      onClick={() => {
                        setNationCount(cnt);
                        if (
                          !NATION_TEMPLATES.slice(0, cnt).some(
                            (t) => t.id === selectedTplId
                          )
                        ) {
                          handleSelectTemplate(NATION_TEMPLATES[0].id);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold ${
                        nationCount === cnt
                          ? "bg-[#e7b85a] text-[#1a1407]"
                          : "bg-[#13273d] text-[#c7d8e8]"
                      }`}
                    >
                      {cnt} Nước
                    </button>
                  ))}
                  <span className="text-[#93a8bc] ml-2">Thời lượng:</span>
                  {([16, 32] as const).map((turns) => (
                    <button
                      key={turns}
                      onClick={() => setMaxTurns(turns)}
                      className={`px-3 py-1.5 rounded-lg font-bold ${
                        maxTurns === turns
                          ? "bg-[#e7b85a] text-[#1a1407]"
                          : "bg-[#13273d] text-[#c7d8e8]"
                      }`}
                    >
                      {turns} Quý ({turns / 4} Năm)
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeTemplates.map((item) => {
                  const active = item.id === selectedTplId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTemplate(item.id)}
                      className={`text-left p-3.5 rounded-xl border transition ${
                        active
                          ? "bg-[#e7b85a]/12 border-[#f0c86a] shadow-md"
                          : "bg-[#07131f]/65 border-[rgba(148,180,204,0.16)] hover:border-[rgba(148,180,204,0.35)]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <FlagBadge flag={item.flag} />
                        <div>
                          <div className="font-bold text-sm text-[#f4f8fc]">
                            {item.name}
                          </div>
                          <div className="text-xs text-[#f0c86a]/90">
                            {item.startingTrait}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-[#93a8bc] mt-2 line-clamp-2">
                        {item.traitSummaryVi}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#0b1c2e]/78 border border-[rgba(148,180,204,0.16)] rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3.5 text-sm">
                <h2 className="text-lg font-bold text-[#f3d489]">
                  2. Hiến Pháp & Cờ Quốc Gia
                </h2>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
                  <FlagBadge
                    flag={{ ...tpl.flag, emblem: flagEmblem }}
                    size="lg"
                  />
                  <div>
                    <div className="font-bold">{customName}</div>
                    <div className="text-xs text-[#93a8bc]">
                      Thủ đô: {customCapital}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#93a8bc] mb-1">
                    Tên Quốc gia
                  </label>
                  <input
                    aria-label="Tên Quốc gia"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Thủ đô
                    </label>
                    <input
                      aria-label="Thủ đô"
                      value={customCapital}
                      onChange={(e) => setCustomCapital(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Biểu tượng Cờ
                    </label>
                    <select
                      value={flagEmblem}
                      onChange={(e) =>
                        setFlagEmblem(e.target.value as FlagConfig["emblem"])
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value="star">Ngôi sao ★</option>
                      <option value="lotus">Hoa sen ❀</option>
                      <option value="sun">Mặt trời ☀</option>
                      <option value="shield">Khiên đồng 🛡</option>
                      <option value="dragon">Rồng thiêng 🐉</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Chế độ
                    </label>
                    <select
                      value={customRegime}
                      onChange={(e) =>
                        setCustomRegime(e.target.value as RegimeType)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value="oneParty">Đơn đảng</option>
                      <option value="presidential">Tổng thống</option>
                      <option value="parliamentary">Đại nghị</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Cấu trúc
                    </label>
                    <select
                      value={customStructure}
                      onChange={(e) =>
                        setCustomStructure(e.target.value as StateStructure)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value="unitary">Đơn nhất</option>
                      <option value="federal">Liên bang</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#93a8bc] mb-1">
                    Khát vọng Chiến thắng
                  </label>
                  <select
                    value={customGoal}
                    onChange={(e) =>
                      setCustomGoal(e.target.value as VictoryGoalId)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                  >
                    {Object.entries(VICTORY_GOAL_LABELS_VI).map(([gid, info]) => (
                      <option key={gid} value={gid}>
                        {info.title}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-[#93a8bc] mt-1">
                    {VICTORY_GOAL_LABELS_VI[customGoal].summary}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  startOfflineMatch({
                    nationCount,
                    maxTurns,
                    playerNationId: tpl.id,
                    customSetup: {
                      name: customName.trim() || tpl.name,
                      capital: customCapital.trim() || tpl.capital,
                      regime: customRegime,
                      stateStructure: customStructure,
                      victoryGoal: customGoal,
                      flag: { ...tpl.flag, emblem: flagEmblem },
                    },
                  })
                }
                className="w-full py-3.5 rounded-xl btn-primary font-extrabold text-base flex items-center justify-center gap-2 shadow-lg shadow-[0_10px_30px_rgba(231,184,90,0.25)]"
              >
                <Play className="w-5 h-5" />
                Khởi Động Nhiệm Kỳ Mới
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0b1c2e]/78 border border-[rgba(148,180,204,0.16)] rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#f3d489]">
                Tạo Phòng Đa Quốc Gia Mới (Host)
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs text-[#93a8bc] mb-1">
                    Danh xưng Nguyên thủ của bạn
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Số quốc gia
                    </label>
                    <select
                      value={nationCount}
                      onChange={(e) =>
                        setNationCount(Number(e.target.value) as 6 | 8 | 10)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value={6}>6 Quốc gia</option>
                      <option value={8}>8 Quốc gia</option>
                      <option value={10}>10 Quốc gia</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Số lượt
                    </label>
                    <select
                      value={maxTurns}
                      onChange={(e) =>
                        setMaxTurns(Number(e.target.value) as 16 | 32)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value={16}>16 Quý (4 Năm)</option>
                      <option value={32}>32 Quý (8 Năm)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#93a8bc] mb-1">
                      Đồng hồ lượt
                    </label>
                    <select
                      value={turnTimerSeconds}
                      onChange={(e) =>
                        setTurnTimerSeconds(Number(e.target.value))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                    >
                      <option value={90}>90 giây</option>
                      <option value={120}>120 giây</option>
                      <option value={180}>180 giây</option>
                      <option value={0}>Không giới hạn</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={() =>
                    createOnlineRoom({
                      displayName,
                      nationCount,
                      maxTurns,
                      turnTimerSeconds,
                    })
                  }
                  className="w-full py-3 rounded-xl btn-primary font-extrabold"
                >
                  Mở Phòng Online Mới
                </button>

                <div className="pt-3 border-t border-[rgba(148,180,204,0.16)]">
                  <label className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#13273d] hover:bg-slate-700 border border-[rgba(148,180,204,0.24)] text-[#f3d489] font-semibold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Khôi Phục Phòng Từ Tệp Lưu (.json)
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleRestoreRoomFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="bg-[#0b1c2e]/78 border border-[rgba(148,180,204,0.16)] rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#f3d489]">
                Tham Gia Phòng Bằng Mã 6 Ký Tự
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs text-[#93a8bc] mb-1">
                    Danh xưng Nguyên thủ
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#93a8bc] mb-1">
                    Mã Phòng (Ví dụ: DV8899)
                  </label>
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="NHẬP MÃ 6 KÝ TỰ"
                    maxLength={6}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)] font-mono text-lg tracking-widest uppercase text-[#f3d489]"
                  />
                </div>
                <button
                  disabled={joinCode.trim().length < 4}
                  onClick={() =>
                    joinOnlineRoom({
                      roomCode: joinCode,
                      displayName,
                    })
                  }
                  className="w-full py-3 rounded-xl bg-[#2f6ea6] hover:bg-[#3a82c2] disabled:opacity-40 text-[#f4f8fc] font-extrabold"
                >
                  Vào Phòng Ngay
                </button>

                {(() => {
                  const savedSess = getSavedOnlineSession();
                  if (!savedSess) return null;
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        joinOnlineRoom({
                          roomCode: savedSess.roomCode,
                          displayName,
                          reconnectToken: savedSess.reconnectToken,
                        })
                      }
                      className="w-full py-2.5 rounded-xl bg-[#2f8f62]/25 hover:bg-[#39a774]/35 border border-[#62d394]/35 text-[#a5f0c7] font-bold text-xs"
                    >
                      Kết nối lại Phòng vừa chơi ({savedSess.roomCode})
                    </button>
                  );
                })()}

                <div className="pt-3 border-t border-[rgba(148,180,204,0.16)]">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedServer(!showAdvancedServer)}
                    className="text-xs text-[#93a8bc] hover:text-[#dbe8f5] flex items-center gap-1.5"
                  >
                    <Server className="w-3.5 h-3.5" />
                    Địa chỉ Máy chủ Tùy chỉnh (Nâng cao)
                  </button>
                  {showAdvancedServer && (
                    <input
                      value={customServerUrl}
                      onChange={(e) => setCustomServerUrl(e.target.value)}
                      placeholder="Mặc định tự nhận diện (hoặc nhập wss://ten-mien.com)"
                      className="mt-2 w-full px-3 py-2 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.24)] text-xs"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
