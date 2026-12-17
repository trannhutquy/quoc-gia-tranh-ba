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
      className={`${dims} relative overflow-hidden rounded border border-slate-600 shadow-sm shrink-0 flex items-center justify-center`}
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
        <span className="relative z-10 text-xs font-bold text-amber-300 drop-shadow">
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
  const setCustomServerUrl = useGameStore((s) => s.setCustomServerUrl);
  const setShowSaveModal = useGameStore((s) => s.setShowSaveModal);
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
      <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/90 border border-amber-500/40 rounded-2xl p-5 shadow-xl">
            <div>
              <p className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
                Sảnh Chờ Đa Quốc Gia ({Object.keys(world.nations).length} Nước • Năm{" "}
                {world.calendar.year}, Quý {world.calendar.quarter})
              </p>
              <h1 className="text-2xl md:text-3xl font-bold mt-1 flex items-center gap-3">
                Mã Phòng:{" "}
                <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-300 font-mono tracking-widest">
                  {onlineRoomMeta.roomCode}
                </span>
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={resetToMenu}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
              >
                Rời Phòng
              </button>
              {isOnlineHost && (
                <button
                  onClick={startOnlineMatch}
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg shadow-amber-500/20"
                >
                  <Play className="w-4 h-4" />
                  Bắt Đầu Thế Giới
                </button>
              )}
            </div>
          </div>

          {errorBannerVi && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-sm">
              {errorBannerVi}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h2 className="text-lg font-bold text-amber-300 flex items-center gap-2">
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
                          ? "bg-amber-500/15 border-amber-400"
                          : seat
                            ? "bg-slate-800/70 border-slate-700"
                            : "bg-slate-900 border-slate-800 hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <FlagBadge flag={n.setup.flag} />
                          <div>
                            <div className="font-bold text-sm">{n.setup.name}</div>
                            <div className="text-xs text-slate-400">
                              Thủ đô: {n.setup.capital} • GDP {n.macro.gdp} tỷ
                            </div>
                          </div>
                        </div>
                        {isMine ? (
                          <span className="text-xs px-2 py-1 rounded bg-amber-500 text-slate-950 font-bold">
                            Của bạn
                          </span>
                        ) : seat ? (
                          <span className="text-xs px-2 py-1 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            {seat.displayName}
                          </span>
                        ) : (
                          <button
                            onClick={() => selectOnlineSeat(n.id)}
                            className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700"
                          >
                            Chọn nước này
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-2">{n.setup.startingTrait}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {myNation && (
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-lg font-bold text-amber-300">
                  Tùy Chỉnh Quốc Gia Của Bạn
                </h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Tên Quốc gia
                    </label>
                    <input
                      value={myNation.setup.name}
                      onChange={(e) =>
                        customizeOnlineNation({ name: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Thủ đô
                    </label>
                    <input
                      value={myNation.setup.capital}
                      onChange={(e) =>
                        customizeOnlineNation({ capital: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Chế độ Chính trị
                    </label>
                    <select
                      value={myNation.setup.regime}
                      onChange={(e) =>
                        customizeOnlineNation({
                          regime: e.target.value as RegimeType,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    >
                      <option value="presidential">Tổng thống chế (Bầu cử 4 năm)</option>
                      <option value="parliamentary">Đại nghị chế (Bầu cử 4 năm)</option>
                      <option value="oneParty">Đơn đảng Tập quyền</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Khát vọng Chiến thắng
                    </label>
                    <select
                      value={myNation.setup.victoryGoal}
                      onChange={(e) =>
                        customizeOnlineNation({
                          victoryGoal: e.target.value as VictoryGoalId,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    >
                      {Object.entries(VICTORY_GOAL_LABELS_VI).map(([gid, info]) => (
                        <option key={gid} value={gid}>
                          {info.title}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-slate-400 mt-1">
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
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Mô phỏng Chính trị • Xuất nhập khẩu • Liên minh 6–10 Quốc gia
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              ĐẠI CHIẾN LƯỢC:{" "}
              <span className="text-amber-400">QUỐC GIA TRANH BÁ</span>
            </h1>
          </div>
          <button
            onClick={() => setShowSaveModal(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-semibold text-sm flex items-center gap-2"
          >
            <FolderOpen className="w-4 h-4" />
            Nạp Lưu Trữ / File JSON
          </button>
        </header>

        {errorBannerVi && (
          <div className="p-3.5 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-sm">
            {errorBannerVi}
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => setMenuSection("single")}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition ${
              menuSection === "single"
                ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20"
                : "bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800"
            }`}
          >
            <Shield className="w-4 h-4" />
            Chơi Đơn (Offline + AI)
          </button>
          <button
            onClick={() => setMenuSection("online")}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition ${
              menuSection === "online"
                ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20"
                : "bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800"
            }`}
          >
            <Users className="w-4 h-4" />
            Phòng Online (6–10 Quốc Gia)
          </button>
        </div>

        {menuSection === "single" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-amber-300">
                  1. Chọn Quy Mô Thế Giới & Quốc Gia Khởi Đầu
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-400">Số nước:</span>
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
                          ? "bg-amber-500 text-slate-950"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {cnt} Nước
                    </button>
                  ))}
                  <span className="text-slate-400 ml-2">Thời lượng:</span>
                  {([16, 32] as const).map((turns) => (
                    <button
                      key={turns}
                      onClick={() => setMaxTurns(turns)}
                      className={`px-3 py-1.5 rounded-lg font-bold ${
                        maxTurns === turns
                          ? "bg-amber-500 text-slate-950"
                          : "bg-slate-800 text-slate-300"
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
                          ? "bg-amber-500/15 border-amber-400 shadow-md"
                          : "bg-slate-950/70 border-slate-800 hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <FlagBadge flag={item.flag} />
                        <div>
                          <div className="font-bold text-sm text-white">
                            {item.name}
                          </div>
                          <div className="text-xs text-amber-300/90">
                            {item.startingTrait}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                        {item.traitSummaryVi}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3.5 text-sm">
                <h2 className="text-lg font-bold text-amber-300">
                  2. Hiến Pháp & Cờ Quốc Gia
                </h2>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <FlagBadge
                    flag={{ ...tpl.flag, emblem: flagEmblem }}
                    size="lg"
                  />
                  <div>
                    <div className="font-bold">{customName}</div>
                    <div className="text-xs text-slate-400">
                      Thủ đô: {customCapital}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Tên Quốc gia
                  </label>
                  <input
                    aria-label="Tên Quốc gia"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Thủ đô
                    </label>
                    <input
                      aria-label="Thủ đô"
                      value={customCapital}
                      onChange={(e) => setCustomCapital(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Biểu tượng Cờ
                    </label>
                    <select
                      value={flagEmblem}
                      onChange={(e) =>
                        setFlagEmblem(e.target.value as FlagConfig["emblem"])
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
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
                    <label className="block text-xs text-slate-400 mb-1">
                      Chế độ
                    </label>
                    <select
                      value={customRegime}
                      onChange={(e) =>
                        setCustomRegime(e.target.value as RegimeType)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    >
                      <option value="oneParty">Đơn đảng</option>
                      <option value="presidential">Tổng thống</option>
                      <option value="parliamentary">Đại nghị</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Cấu trúc
                    </label>
                    <select
                      value={customStructure}
                      onChange={(e) =>
                        setCustomStructure(e.target.value as StateStructure)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    >
                      <option value="unitary">Đơn nhất</option>
                      <option value="federal">Liên bang</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Khát vọng Chiến thắng
                  </label>
                  <select
                    value={customGoal}
                    onChange={(e) =>
                      setCustomGoal(e.target.value as VictoryGoalId)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                  >
                    {Object.entries(VICTORY_GOAL_LABELS_VI).map(([gid, info]) => (
                      <option key={gid} value={gid}>
                        {info.title}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-400 mt-1">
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
                className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25"
              >
                <Play className="w-5 h-5" />
                Khởi Động Nhiệm Kỳ Mới
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-amber-300">
                Tạo Phòng Đa Quốc Gia Mới (Host)
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Danh xưng Nguyên thủ của bạn
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Số quốc gia
                    </label>
                    <select
                      value={nationCount}
                      onChange={(e) =>
                        setNationCount(Number(e.target.value) as 6 | 8 | 10)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    >
                      <option value={6}>6 Quốc gia</option>
                      <option value={8}>8 Quốc gia</option>
                      <option value={10}>10 Quốc gia</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Số lượt
                    </label>
                    <select
                      value={maxTurns}
                      onChange={(e) =>
                        setMaxTurns(Number(e.target.value) as 16 | 32)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                    >
                      <option value={16}>16 Quý (4 Năm)</option>
                      <option value={32}>32 Quý (8 Năm)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Đồng hồ lượt
                    </label>
                    <select
                      value={turnTimerSeconds}
                      onChange={(e) =>
                        setTurnTimerSeconds(Number(e.target.value))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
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
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold"
                >
                  Mở Phòng Online Mới
                </button>

                <div className="pt-3 border-t border-slate-800">
                  <label className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-semibold cursor-pointer">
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

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-amber-300">
                Tham Gia Phòng Bằng Mã 6 Ký Tự
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Danh xưng Nguyên thủ
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Mã Phòng (Ví dụ: DV8899)
                  </label>
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="NHẬP MÃ 6 KÝ TỰ"
                    maxLength={6}
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-lg tracking-widest uppercase text-amber-300"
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
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold"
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
                      className="w-full py-2.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 font-bold text-xs"
                    >
                      Kết nối lại Phòng vừa chơi ({savedSess.roomCode})
                    </button>
                  );
                })()}

                <div className="pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedServer(!showAdvancedServer)}
                    className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5"
                  >
                    <Server className="w-3.5 h-3.5" />
                    Địa chỉ Máy chủ Tùy chỉnh (Nâng cao)
                  </button>
                  {showAdvancedServer && (
                    <input
                      value={customServerUrl}
                      onChange={(e) => setCustomServerUrl(e.target.value)}
                      placeholder="Mặc định tự nhận diện (hoặc nhập wss://ten-mien.com)"
                      className="mt-2 w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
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
