import React from "react";
import { BriefingAndOutcomeModal } from "./components/BriefingAndOutcomeModal.js";
import { DiplomacyChatDrawer } from "./components/DiplomacyChatDrawer.js";
import { GovernanceTabs } from "./components/GovernanceTabs.js";
import { HomeAndLobby } from "./components/HomeAndLobby.js";
import { SaveManagerModal } from "./components/SaveManagerModal.js";
import { TopCommandBar } from "./components/TopCommandBar.js";
import { WorldAndDomesticMap } from "./components/WorldAndDomesticMap.js";
import { useGameStore } from "./store/useGameStore.js";

export default function App() {
  const mode = useGameStore((s) => s.mode);
  const toastMessageVi = useGameStore((s) => s.toastMessageVi);
  const errorBannerVi = useGameStore((s) => s.errorBannerVi);
  const clearBanners = useGameStore((s) => s.clearBanners);

  if (mode === "menu" || mode === "online-lobby") {
    return (
      <>
        <HomeAndLobby />
        <SaveManagerModal />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <TopCommandBar />

      {(toastMessageVi || errorBannerVi) && (
        <div className="px-4 pt-2 max-w-[1440px] w-full mx-auto">
          <div
            onClick={clearBanners}
            className={`cursor-pointer px-4 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between ${
              errorBannerVi
                ? "bg-red-950/90 border-red-500/50 text-red-200"
                : "bg-amber-500/15 border-amber-400/50 text-amber-200"
            }`}
          >
            <span>{errorBannerVi ?? toastMessageVi}</span>
            <span className="text-[10px] opacity-75">Đóng ✕</span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-3 md:p-5 grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-6">
          <WorldAndDomesticMap />
        </div>
        <div className="xl:col-span-6">
          <GovernanceTabs />
        </div>
      </main>

      <BriefingAndOutcomeModal />
      <SaveManagerModal />
      <DiplomacyChatDrawer />
    </div>
  );
}
