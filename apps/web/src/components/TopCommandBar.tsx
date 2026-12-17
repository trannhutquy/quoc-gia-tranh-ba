import React, { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FastForward,
  LogOut,
  MessageSquare,
  Newspaper,
  Save,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useGameStore } from "../store/useGameStore.js";
import { FlagBadge } from "./HomeAndLobby.js";
import { MetricHelp } from "./MetricHelp.js";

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

  const readySeats = onlineRoomMeta?.seats.filter((s) => s.isReady).length ?? 0;
  const totalHumanSeats = onlineRoomMeta?.seats.length ?? 1;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <header className="bg-[#0b1c2e]/92 border-b border-[rgba(148,180,204,0.16)] px-3 md:px-5 py-2.5 sticky top-0 z-30 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Identity & Calendar */}
        <div className="flex items-center gap-3">
          <FlagBadge flag={me.setup.flag} />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm md:text-base text-[#f4f8fc]">
                {me.setup.name}
              </span>
              {isSandboxModified && (
                <span className="px-1.5 py-0.5 rounded bg-[#8b7cf6]/18 border border-[#b6a8ff]/35 text-[#d2caff] text-[10px] font-bold">
                  Sandbox
                </span>
              )}
              {onlineRoomMeta && (
                <span className="px-2 py-0.5 rounded bg-[#4ea1ff]/15 border border-blue-400/40 text-[#9bc8ff] text-xs font-mono">
                  Phòng {onlineRoomMeta.roomCode}
                </span>
              )}
            </div>
            <div className="text-xs text-[#f3d489] font-semibold">
              Năm {world.calendar.year} • Quý {world.calendar.quarter}{" "}
              <span className="text-[#93a8bc]">
                (Lượt {world.calendar.turn}/
                {world.calendar.endlessMode ? "∞" : world.calendar.maxTurns})
              </span>
            </div>
          </div>
        </div>

        {/* Hot Macro KPIs */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
            <span className="inline-flex items-center gap-1 text-[#93a8bc]">
              Ngân khố <MetricHelp metric="treasury" />
            </span>
            <span
              className={`font-bold ${
                me.resources.treasury < 0 ? "text-[#ff8a8a]" : "text-[#7ee2a8]"
              }`}
            >
              {me.resources.treasury.toFixed(1)} tỷ
            </span>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
            <span className="inline-flex items-center gap-1 text-[#93a8bc]">
              GDP <MetricHelp metric="gdp" />
            </span>
            <span className="font-bold text-[#f4f8fc]">{me.macro.gdp.toFixed(0)}</span>
            <span
              className={
                me.macro.gdpGrowth >= 0 ? "text-[#7ee2a8]" : "text-[#ff8a8a]"
              }
            >
              ({me.macro.gdpGrowth >= 0 ? "+" : ""}
              {me.macro.gdpGrowth}%)
            </span>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
            <span className="inline-flex items-center gap-1 text-[#93a8bc]">
              Vốn chính trị <MetricHelp metric="politicalCapital" />
            </span>
            <span className="font-bold text-[#f3d489]">
              {me.resources.politicalCapital.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
            <span className="inline-flex items-center gap-1 text-[#93a8bc]">
              Ổn định <MetricHelp metric="stability" />
            </span>
            <span className="font-bold text-[#9be1ff]">
              {me.macro.stability.toFixed(0)}
            </span>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#08131f] border border-[rgba(148,180,204,0.16)]">
            <span className="inline-flex items-center gap-1 text-[#93a8bc]">
              Ủng hộ <MetricHelp metric="approval" />
            </span>
            <span
              className={`font-bold ${
                me.macro.approval < 38 ? "text-[#ff8a8a]" : "text-[#f3d489]"
              }`}
            >
              {me.macro.approval.toFixed(0)}%
            </span>
          </div>
        </div>

        {/* Controls & Turn End */}
        <div className="flex items-center gap-2">
          {secondsLeft !== null && (
            <div
              className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold flex items-center gap-1 ${
                secondsLeft <= 20
                  ? "bg-[#3a1218]/82 border-red-500 text-[#ffb0b0] animate-pulse"
                  : "bg-[#08131f] border-[rgba(148,180,204,0.24)] text-[#f3d489]"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatTimer(secondsLeft)}
            </div>
          )}

          <button
            onClick={() => setShowBriefingModal(true)}
            className="relative px-2.5 py-1.5 rounded-lg bg-[#13273d] hover:bg-slate-700 text-[#dbe8f5] text-xs font-semibold flex items-center gap-1.5"
            title="Nhật báo & Hồ sơ Quý"
          >
            <Newspaper className="w-4 h-4 text-[#f0c86a]" />
            <span className="hidden sm:inline">Bản tin</span>
            {unresolvedEvents > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-[#f4f8fc] text-[10px] font-extrabold">
                {unresolvedEvents}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowChatDrawer(!showChatDrawer)}
            className="relative px-2.5 py-1.5 rounded-lg bg-[#13273d] hover:bg-slate-700 text-[#dbe8f5] text-xs font-semibold flex items-center gap-1.5"
            title="Điện đàm Ngoại giao & Đề nghị Giao thương"
          >
            <MessageSquare className="w-4 h-4 text-[#7fd3ff]" />
            <span className="hidden sm:inline">Điện đàm</span>
            {myProposalsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#e7b85a] text-[#1a1407] text-[10px] font-extrabold">
                {myProposalsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowGuideModal(true)}
            className="p-2 rounded-lg bg-[#13273d] hover:bg-[#1a3552] text-[#dbe8f5]"
            title="Hướng dẫn chơi"
          >
            <BookOpen className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowSaveModal(true)}
            className="p-2 rounded-lg bg-[#13273d] hover:bg-[#1a3552] text-[#f3d489]"
            title="Lưu Trữ & Xuất/Nhập File JSON"
          >
            <Save className="w-4 h-4" />
          </button>

          <button
            onClick={toggleAudioMute}
            className="p-2 rounded-lg bg-[#13273d] hover:bg-slate-700 text-[#c7d8e8]"
            title={audioMuted ? "Bật âm thanh" : "Tắt âm thanh"}
          >
            {audioMuted ? (
              <VolumeX className="w-4 h-4 text-[#7f95aa]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#7ee2a8]" />
            )}
          </button>

          {mode === "online-playing" ? (
            <button
              onClick={() => submitOnlineTurn(!isReadySubmitted)}
              className={`px-4 py-2 rounded-xl font-extrabold text-xs md:text-sm flex items-center gap-1.5 transition ${
                isReadySubmitted
                  ? "bg-[#2f8f62] hover:bg-[#39a774] text-[#f4f8fc]"
                  : "btn-primary shadow-lg shadow-[0_10px_30px_rgba(231,184,90,0.2)]"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isReadySubmitted
                ? `Đã Chốt (${readySeats}/${totalHumanSeats})`
                : "Chốt Quý"}
            </button>
          ) : (
            <button
              onClick={() => void endOfflineTurn()}
              className="px-4 py-2 rounded-xl btn-primary font-extrabold text-xs md:text-sm flex items-center gap-1.5 shadow-lg shadow-[0_10px_30px_rgba(231,184,90,0.2)]"
            >
              <FastForward className="w-4 h-4" />
              Kết Thúc Quý
            </button>
          )}

          <button
            onClick={resetToMenu}
            className="p-2 rounded-lg bg-[#13273d] hover:bg-red-900/60 text-[#93a8bc] hover:text-[#ffb0b0]"
            title="Về Menu Chính"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
