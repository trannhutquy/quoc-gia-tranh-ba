import React, { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FastForward,
  LogOut,
  MessageSquare,
  Music,
  Newspaper,
  Save,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";
import { getCurrentTrack, getMusicTracks, setMusicTrack, type TrackKind } from "../audio/music.js";
import { FlagBadge } from "./HomeAndLobby.js";
import { MetricHelp } from "./MetricHelp.js";
import { metricToneClass, previousMetricValue } from "../utils/metricTone.js";

export function TopCommandBar() {
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const myNationId = useGameStore((s) => s.myNationId);
  const isSandboxModified = useGameStore((s) => s.isSandboxModified);
  const draftOrders = useGameStore((s) => s.draftOrders);
  const isReadySubmitted = useGameStore((s) => s.isReadySubmitted);
  const onlineRoomMeta = useGameStore((s) => s.onlineRoomMeta);
  const audioMuted = useGameStore((s) => s.audioMuted);
  const setShowBriefingModal = useGameStore((s) => s.setShowBriefingModal);
  const setShowSaveModal = useGameStore((s) => s.setShowSaveModal);
  const setShowChatDrawer = useGameStore((s) => s.setShowChatDrawer);
  const showChatDrawer = useGameStore((s) => s.showChatDrawer);
  const setShowGuideModal = useGameStore((s) => s.setShowGuideModal);
  const toggleAudioMute = useGameStore((s) => s.toggleAudioMute);
  const endOfflineTurn = useGameStore((s) => s.endOfflineTurn);
  const submitOnlineTurn = useGameStore((s) => s.submitOnlineTurn);
  const resetToMenu = useGameStore((s) => s.resetToMenu);

  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [musicMenuOpen, setMusicMenuOpen] = useState(false);
  const [currentTrackId, setCurrentTrackId] = useState<TrackKind>(() => getCurrentTrack().id);

  const musicTracks = getMusicTracks();
  const currentTrack = musicTracks.find((t) => t.id === currentTrackId) ?? musicTracks[0];

  const handleSelectTrack = (id: TrackKind) => {
    setCurrentTrackId(id);
    setMusicMenuOpen(false);
    void setMusicTrack(id);
  };

  useEffect(() => {
    const deadline = onlineRoomMeta?.turnDeadlineEpochMs ?? null;
    if (!deadline) {
      setSecondsLeft(null);
      return;
    }
    const tick = () => {
      setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [onlineRoomMeta?.turnDeadlineEpochMs]);

  if (!world) return null;
  const me = world.nations[myNationId];
  if (!me) return null;

  const unresolvedEvents = me.events.hand.filter(
    (c) => !draftOrders.eventChoices?.[c.eventId]
  ).length;
  const myProposalsCount = world.pendingProposals.filter(
    (p) => p.toNationId === myNationId
  ).length;

  const prevTreasury = previousMetricValue(me, "treasury");
  const prevGdp = previousMetricValue(me, "gdp");
  const prevGrowth = previousMetricValue(me, "gdpGrowth");
  const prevStability = previousMetricValue(me, "stability");
  const prevApproval = previousMetricValue(me, "approval");

  const readySeats = onlineRoomMeta?.seats.filter((s) => s.isReady).length ?? 0;
  const totalHumanSeats = onlineRoomMeta?.seats.length ?? 1;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <header className="bg-[#0b1c2e]/94 border-b border-[rgba(148,180,204,0.16)] px-3 md:px-5 py-2.5 sticky top-0 z-30 backdrop-blur">
      <div className="flex flex-col gap-2.5">
        {/* Row 1: identity + primary action */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FlagBadge flag={me.setup.flag} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-extrabold text-sm md:text-base text-[#f4f8fc] truncate max-w-[180px] sm:max-w-none">
                  {me.setup.name}
                </span>
                {isSandboxModified && (
                  <span className="px-1.5 py-0.5 rounded bg-[#8b7cf6]/18 border border-[#b6a8ff]/35 text-[#d2caff] text-[10px] font-bold shrink-0">
                    Sandbox
                  </span>
                )}
                {onlineRoomMeta && (
                  <span className="px-2 py-0.5 rounded bg-[#4ea1ff]/15 border border-blue-400/40 text-[#9bc8ff] text-[11px] font-mono shrink-0">
                    Phòng {onlineRoomMeta.roomCode}
                  </span>
                )}
              </div>
              <div className="text-[11px] sm:text-xs text-[#f3d489] font-semibold">
                Năm {world.calendar.year} • Quý {world.calendar.quarter}{" "}
                <span className="text-[#93a8bc]">
                  (Lượt {world.calendar.turn}/
                  {world.calendar.endlessMode ? "∞" : world.calendar.maxTurns})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {secondsLeft !== null && (
              <div
                className={`px-2 py-1.5 rounded-lg border font-mono text-[11px] sm:text-xs font-bold flex items-center gap-1 ${
                  secondsLeft <= 20
                    ? "bg-[#3a1218]/82 border-red-500 text-[#ffb0b0] animate-pulse"
                    : "bg-[#08131f] border-[rgba(148,180,204,0.24)] text-[#f3d489]"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {formatTimer(secondsLeft)}
              </div>
            )}

            {mode === "online-playing" ? (
              <button
                onClick={() => submitOnlineTurn(!isReadySubmitted)}
                className={`px-3 sm:px-4 py-2 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition whitespace-nowrap ${
                  isReadySubmitted
                    ? "bg-[#2f8f62] hover:bg-[#39a774] text-[#f4f8fc]"
                    : "btn-primary shadow-lg shadow-[0_10px_30px_rgba(231,184,90,0.2)]"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">
                  {isReadySubmitted
                    ? `Đã Chốt (${readySeats}/${totalHumanSeats})`
                    : "Chốt Quý"}
                </span>
                <span className="sm:hidden">
                  {isReadySubmitted ? `Chốt ${readySeats}/${totalHumanSeats}` : "Chốt quý"}
                </span>
              </button>
            ) : (
              <button
                onClick={() => void endOfflineTurn()}
                className="px-3 sm:px-4 py-2 rounded-xl btn-primary font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shadow-lg shadow-[0_10px_30px_rgba(231,184,90,0.2)] whitespace-nowrap"
              >
                <FastForward className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Kết Thúc Quý</span>
                <span className="sm:hidden">Kết quý</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: KPIs (horizontal scroll on small screens) */}
        <div className="-mx-1 px-1 overflow-x-auto">
          <div className="flex items-center gap-2 text-xs min-w-max pr-1">
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
              <span className="inline-flex items-center gap-1 text-[#93a8bc] whitespace-nowrap">
                Ngân khố <MetricHelp metric="treasury" />
              </span>
              <span
                className={`font-bold whitespace-nowrap ${metricToneClass(
                  "treasury",
                  me.resources.treasury,
                  prevTreasury
                )}`}
              >
                {me.resources.treasury.toFixed(1)} tỷ
              </span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
              <span className="inline-flex items-center gap-1 text-[#93a8bc] whitespace-nowrap">
                GDP <MetricHelp metric="gdp" />
              </span>
              <span
                className={`font-bold whitespace-nowrap ${metricToneClass(
                  "gdp",
                  me.macro.gdp,
                  prevGdp
                )}`}
              >
                {me.macro.gdp.toFixed(0)}
              </span>
              <span
                className={`whitespace-nowrap ${metricToneClass(
                  "gdpGrowth",
                  me.macro.gdpGrowth,
                  prevGrowth
                )}`}
              >
                ({me.macro.gdpGrowth >= 0 ? "+" : ""}
                {me.macro.gdpGrowth}%)
              </span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
              <span className="inline-flex items-center gap-1 text-[#93a8bc] whitespace-nowrap">
                Vốn chính trị <MetricHelp metric="politicalCapital" />
              </span>
              <span
                className={`font-bold whitespace-nowrap ${metricToneClass(
                  "politicalCapital",
                  me.resources.politicalCapital
                )}`}
              >
                {me.resources.politicalCapital.toFixed(1)}
              </span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
              <span className="inline-flex items-center gap-1 text-[#93a8bc] whitespace-nowrap">
                Ổn định <MetricHelp metric="stability" />
              </span>
              <span
                className={`font-bold whitespace-nowrap ${metricToneClass(
                  "stability",
                  me.macro.stability,
                  prevStability
                )}`}
              >
                {me.macro.stability.toFixed(0)}
              </span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
              <span className="inline-flex items-center gap-1 text-[#93a8bc] whitespace-nowrap">
                Ủng hộ <MetricHelp metric="approval" />
              </span>
              <span
                className={`font-bold whitespace-nowrap ${metricToneClass(
                  "approval",
                  me.macro.approval,
                  prevApproval
                )}`}
              >
                {me.macro.approval.toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        {/* Row 3: utility actions */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 -mx-1 px-1">
          <button
            onClick={() => setShowBriefingModal(true)}
            className="relative px-2.5 py-1.5 rounded-lg bg-[#13273d] hover:bg-slate-700 text-[#dbe8f5] text-xs font-semibold flex items-center gap-1.5 shrink-0"
            title="Nhật báo & Hồ sơ Quý"
          >
            <Newspaper className="w-4 h-4 text-[#f0c86a]" />
            <span>Bản tin</span>
            {unresolvedEvents > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-[#f4f8fc] text-[10px] font-extrabold inline-flex items-center justify-center">
                {unresolvedEvents}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowChatDrawer(!showChatDrawer)}
            className="relative px-2.5 py-1.5 rounded-lg bg-[#13273d] hover:bg-slate-700 text-[#dbe8f5] text-xs font-semibold flex items-center gap-1.5 shrink-0"
            title="Điện đàm Ngoại giao & Đề nghị Giao thương"
          >
            <MessageSquare className="w-4 h-4 text-[#7fd3ff]" />
            <span>Điện đàm</span>
            {myProposalsCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#e7b85a] text-[#1a1407] text-[10px] font-extrabold inline-flex items-center justify-center">
                {myProposalsCount}
              </span>
            )}
          </button>

          <div className="ml-auto flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setShowGuideModal(true)}
              className="p-2 rounded-lg bg-[#13273d] hover:bg-[#1a3552] text-[#dbe8f5]"
              title="Hướng dẫn chơi"
              aria-label="Hướng dẫn chơi"
            >
              <BookOpen className="w-4 h-4" />
            </button>

            <button
              onClick={() => setShowSaveModal(true)}
              className="p-2 rounded-lg bg-[#13273d] hover:bg-[#1a3552] text-[#f3d489]"
              title="Lưu Trữ & Xuất/Nhập File JSON"
              aria-label="Lưu trữ"
            >
              <Save className="w-4 h-4" />
            </button>

            <div className="relative flex items-center gap-1">
              <button
                onClick={toggleAudioMute}
                className="p-2 rounded-lg bg-[#13273d] hover:bg-slate-700 text-[#c7d8e8]"
                title={audioMuted ? "Bật nhạc & âm thanh" : "Tắt nhạc & âm thanh"}
                aria-label={audioMuted ? "Bật nhạc & âm thanh" : "Tắt nhạc & âm thanh"}
              >
                {audioMuted ? (
                  <VolumeX className="w-4 h-4 text-[#7f95aa]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#7ee2a8]" />
                )}
              </button>

              <button
                onClick={() => setMusicMenuOpen((v) => !v)}
                className="p-2 rounded-lg bg-[#13273d] hover:bg-slate-700 text-[#c7d8e8]"
                title={`Chọn nhạc nền (hiện tại: ${currentTrack.nameVi})`}
                aria-label="Chọn nhạc nền"
                aria-expanded={musicMenuOpen}
                data-testid="music-track-button"
              >
                <Music className="w-4 h-4" />
              </button>

              {musicMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-2 z-50 w-56 rounded-xl border border-[#d8c9a8] bg-[#f7f0df] shadow-xl py-1"
                  role="menu"
                  aria-label="Danh sách nhạc nền"
                >
                  <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8a5a16]">
                    Nhạc nền
                  </p>
                  {musicTracks.map((track) => (
                    <button
                      key={track.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={track.id === currentTrackId}
                      onClick={() => handleSelectTrack(track.id)}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[#efe3c7] ${
                        track.id === currentTrackId
                          ? "font-bold text-[#3b2f1d]"
                          : "text-[#5f513f]"
                      }`}
                      data-testid={`music-track-${track.id}`}
                    >
                      <span>{track.nameVi}</span>
                      {track.id === currentTrackId && <span aria-hidden>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={resetToMenu}
              className="p-2 rounded-lg bg-[#13273d] hover:bg-red-900/60 text-[#93a8bc] hover:text-[#ffb0b0]"
              title="Về Menu Chính"
              aria-label="Về menu chính"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
