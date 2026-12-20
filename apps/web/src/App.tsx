import React from "react";
import { BriefingAndOutcomeModal } from "./components/BriefingAndOutcomeModal.js";
import { DiplomacyChatDrawer } from "./components/DiplomacyChatDrawer.js";
import { GovernanceTabs } from "./components/GovernanceTabs.js";
import { GuideModal } from "./components/GuideModal.js";
import { HomeAndLobby } from "./components/HomeAndLobby.js";
import { IntroModal } from "./components/IntroModal.js";
import { SaveManagerModal } from "./components/SaveManagerModal.js";
import { TopCommandBar } from "./components/TopCommandBar.js";
import { WorldAndDomesticMap } from "./components/WorldAndDomesticMap.js";
import { useGameStore } from "./store/useGameStore.js";
import { syncMusicWithMute } from "./audio/music.js";

export default function App() {
  const mode = useGameStore((s) => s.mode);
  const toastMessageVi = useGameStore((s) => s.toastMessageVi);
  const errorBannerVi = useGameStore((s) => s.errorBannerVi);
  const clearBanners = useGameStore((s) => s.clearBanners);
  const audioMuted = useGameStore((s) => s.audioMuted);

  React.useEffect(() => {
    if (audioMuted) return;
    const start = () => {
      // Respect latest mute state (e.g. if this gesture hit the mute toggle).
      const mutedNow = useGameStore.getState().audioMuted;
      syncMusicWithMute(mutedNow);
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      window.removeEventListener("touchstart", start);
    };
    window.addEventListener("pointerdown", start);
    window.addEventListener("keydown", start);
    window.addEventListener("touchstart", start);
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      window.removeEventListener("touchstart", start);
    };
  }, [audioMuted]);

  if (mode === "menu" || mode === "online-lobby") {
    return (
      <div className="app-shell paper-theme">
        <HomeAndLobby />
        <SaveManagerModal />
        <GuideModal />
      </div>
    );
  }

  return (
    <div className="app-shell paper-theme min-h-screen flex flex-col">
      <TopCommandBar />

      {(toastMessageVi || errorBannerVi) && (
        <div className="px-4 pt-3 max-w-[1500px] w-full mx-auto relative z-10">
          <div
            onClick={clearBanners}
            className={`cursor-pointer px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between anim-rise backdrop-blur ${
              errorBannerVi
                ? "bg-[#3a1218]/90 border-[#f06a6a]/45 text-[#ffd6d6]"
                : "bg-[#e7b85a]/12 border-[#e7b85a]/45 text-[#f6d48a]"
            }`}
          >
            <span>{errorBannerVi ?? toastMessageVi}</span>
            <span className="text-[10px] opacity-75">Đóng ✕</span>
          </div>
        </div>
      )}

      <main className="relative z-10 flex-1 max-w-[1500px] w-full mx-auto p-3 md:p-5 grid grid-cols-1 2xl:grid-cols-12 gap-4 items-start">
        <div className="2xl:col-span-6 anim-rise">
          <WorldAndDomesticMap />
        </div>
        <div className="2xl:col-span-6 anim-rise delay-1">
          <GovernanceTabs />
        </div>
      </main>

      <IntroModal />
      <BriefingAndOutcomeModal />
      <SaveManagerModal />
      <DiplomacyChatDrawer />
      <GuideModal />
    </div>
  );
}
