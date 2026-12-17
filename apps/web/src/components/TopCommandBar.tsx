import React, { useEffect, useState } from "react";
import {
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
    <header className="bg-slate-900/95 border-b border-slate-800 px-3 md:px-5 py-2.5 sticky top-0 z-30 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Identity & Calendar */}
        <div className="flex items-center gap-3">
          <FlagBadge flag={me.setup.flag} />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm md:text-base text-white">
                {me.setup.name}
              </span>
              {isSandboxModified && (
                <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-300 text-[10px] font-bold">
                  Sandbox
                </span>
              )}
              {onlineRoomMeta && (
                <span className="px-2 py-0.5 rounded bg-blue-500/20 border border-blue-400/40 text-blue-300 text-xs font-mono">
                  Phòng {onlineRoomMeta.roomCode}
                </span>
              )}
            </div>
            <div className="text-xs text-amber-300 font-semibold">
              Năm {world.calendar.year} • Quý {world.calendar.quarter}{" "}
              <span className="text-slate-400">
                (Lượt {world.calendar.turn}/
                {world.calendar.endlessMode ? "∞" : world.calendar.maxTurns})
              </span>
            </div>
          </div>
        </div>

        {/* Hot Macro KPIs */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="text-slate-400">Ngân khố: </span>
            <span
              className={`font-bold ${
                me.resources.treasury < 0 ? "text-red-400" : "text-emerald-400"
              }`}
            >
              {me.resources.treasury.toFixed(1)} tỷ
            </span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="text-slate-400">GDP: </span>
            <span className="font-bold text-white">{me.macro.gdp.toFixed(0)}</span>{" "}
            <span
              className={
                me.macro.gdpGrowth >= 0 ? "text-emerald-400" : "text-red-400"
              }
            >
              ({me.macro.gdpGrowth >= 0 ? "+" : ""}
              {me.macro.gdpGrowth}%)
            </span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="text-slate-400">Vốn CT: </span>
            <span className="font-bold text-amber-300">
              {me.resources.politicalCapital.toFixed(1)}
            </span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="text-slate-400">Ổn định: </span>
            <span className="font-bold text-sky-300">
              {me.macro.stability.toFixed(0)}
            </span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="text-slate-400">Ủng hộ: </span>
            <span
              className={`font-bold ${
                me.macro.approval < 38 ? "text-red-400" : "text-amber-300"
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
                  ? "bg-red-950/80 border-red-500 text-red-300 animate-pulse"
                  : "bg-slate-950 border-slate-700 text-amber-300"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatTimer(secondsLeft)}
            </div>
          )}

          <button
            onClick={() => setShowBriefingModal(true)}
            className="relative px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
            title="Nhật báo & Hồ sơ Quý"
          >
            <Newspaper className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Bản tin</span>
            {unresolvedEvents > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] font-extrabold">
                {unresolvedEvents}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowChatDrawer(!showChatDrawer)}
            className="relative px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
            title="Điện đàm Ngoại giao & Đề nghị Giao thương"
          >
            <MessageSquare className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline">Điện đàm</span>
            {myProposalsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                {myProposalsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowSaveModal(true)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300"
            title="Lưu Trữ & Xuất/Nhập File JSON"
          >
            <Save className="w-4 h-4" />
          </button>

          <button
            onClick={toggleAudioMute}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            title={audioMuted ? "Bật âm thanh" : "Tắt âm thanh"}
          >
            {audioMuted ? (
              <VolumeX className="w-4 h-4 text-slate-500" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>

          {mode === "online-playing" ? (
            <button
              onClick={() => submitOnlineTurn(!isReadySubmitted)}
              className={`px-4 py-2 rounded-xl font-extrabold text-xs md:text-sm flex items-center gap-1.5 transition ${
                isReadySubmitted
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20"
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
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs md:text-sm flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
            >
              <FastForward className="w-4 h-4" />
              Kết Thúc Quý
            </button>
          )}

          <button
            onClick={resetToMenu}
            className="p-2 rounded-lg bg-slate-800 hover:bg-red-900/60 text-slate-400 hover:text-red-300"
            title="Về Menu Chính"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
