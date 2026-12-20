import { create } from "zustand";
import {
  applyAcceptedProposal,
  canApplyProposal,
  ChatMessage,
  createInitialWorld,
  DiplomaticProposal,
  evaluateProposalForBot,
  generateBotDiplomaticProposals,
  generateBotTurnOrders,
  NationSetup,
  NationTurnOrders,
  NewDiplomaticProposal,
  PublicRoomMeta,
  resolveWorldTurn,
  serializeWorldSave,
  ServerMessage,
  unlockEndlessWorld,
  WorldState,
} from "@quoc-gia/shared";
import { isAudioMuted, playSfx, setAudioMuted } from "../audio/soundEffects.js";
import { syncMusicWithMute } from "../audio/music.js";
import {
  HttpRoomClient,
  resolveHttpRoomEndpoint,
} from "../network/httpRoomClient.js";
import { GameWsClient, resolveDefaultWsUrl } from "../network/wsClient.js";
import {
  exportSaveToJsonString,
  importSaveFromJsonString,
  loadFromSlot,
  saveToSlot,
  triggerJsonDownload,
} from "../storage/saveRepository.js";

export type AppMode = "menu" | "offline" | "online-lobby" | "online-playing";
export type GovernanceTabId = "overview" | "economy" | "trade" | "cabinet" | "laws" | "society";

const RECONNECT_STORAGE_KEY = "qgtb_online_session";

interface OnlineTransportClient {
  connect: () => void;
  send: (msg: import("@quoc-gia/shared").ClientMessage) => void;
  close: () => void;
}

let activeWs: OnlineTransportClient | null = null;

function slugifyVi(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface GameStoreState {
  mode: AppMode;
  world: WorldState | null;
  myNationId: string;
  isSandboxModified: boolean;
  draftOrders: NationTurnOrders;
  isReadySubmitted: boolean;

  // Online room state
  onlineRoomMeta: PublicRoomMeta | null;
  isOnlineHost: boolean;
  customServerUrl: string;
  chatMessages: ChatMessage[];

  // UI Navigation
  mapMode: "world" | "domestic";
  mapLens: "bloc" | "gdp" | "stability";
  activeTab: GovernanceTabId;
  selectedForeignNationId: string | null;
  showBriefingModal: boolean;
  showIntroModal: boolean;
  showAppIntroModal: boolean;
  showSaveModal: boolean;
  showChatDrawer: boolean;
  showGuideModal: boolean;
  audioMuted: boolean;
  toastMessageVi: string | null;
  errorBannerVi: string | null;

  // Actions
  resetToMenu: () => void;
  setCustomServerUrl: (url: string) => void;
  setMapMode: (mode: "world" | "domestic") => void;
  setMapLens: (lens: "bloc" | "gdp" | "stability") => void;
  setActiveTab: (tab: GovernanceTabId) => void;
  selectForeignNation: (nationId: string | null) => void;
  setShowBriefingModal: (open: boolean) => void;
  setShowIntroModal: (open: boolean) => void;
  dismissIntro: () => void;
  dismissAppIntro: () => void;
  setShowSaveModal: (open: boolean) => void;
  setShowChatDrawer: (open: boolean) => void;
  setShowGuideModal: (open: boolean) => void;
  toggleAudioMute: () => void;
  clearBanners: () => void;

  // Offline Match & Save Actions
  startOfflineMatch: (opts: {
    seed?: number;
    nationCount: 6 | 8 | 10;
    maxTurns: 16 | 32;
    playerNationId: string;
    customSetup?: Partial<NationSetup>;
  }) => void;
  updateDraftOrders: (patch: Partial<NationTurnOrders>) => void;
  chooseDilemmaOption: (eventId: string, optionId: string) => void;
  toggleJoinInternationalOrg: (orgId: string) => void;
  toggleLeaveInternationalOrg: (orgId: string) => void;
  setSocialPolicy: (patch: { ethnicPolicy?: "balanced"|"support_kinh_do"|"support_mien_nui"|"support_hai_dao"; religionPolicy?: "balanced"|"support_thuan_nhien"|"support_tin_nguong_dan_gian"|"support_khai_sang"; familySupport?: boolean; educationBoost?: boolean; greenTransition?: boolean; }) => void;
  endOfflineTurn: () => Promise<void>;
  sendDiplomaticProposal: (proposal: NewDiplomaticProposal) => void;
  respondToProposal: (proposalId: string, accepted: boolean) => void;
  enableEndlessMode: () => void;
  getSavedOnlineSession: () => { roomCode: string; reconnectToken: string } | null;

  // Dual-Save Actions
  saveManualSlot: (slotId: string, customLabel?: string) => Promise<void>;
  loadIndexedDbSlot: (slotId: string) => Promise<boolean>;
  exportCurrentSaveJson: () => string | null;
  downloadCurrentSaveJson: () => void;
  importJsonSaveToOffline: (rawJson: string) => boolean;

  // Online Multiplayer Actions
  createOnlineRoom: (opts: {
    displayName: string;
    nationCount: 6 | 8 | 10;
    maxTurns: 16 | 32;
    turnTimerSeconds: number;
  }) => void;
  restoreOnlineRoomFromJson: (opts: {
    displayName: string;
    rawSaveJson: string;
    turnTimerSeconds?: number;
  }) => void;
  joinOnlineRoom: (opts: {
    roomCode: string;
    displayName: string;
    reconnectToken?: string;
  }) => void;
  selectOnlineSeat: (nationId: string) => void;
  customizeOnlineNation: (patch: Partial<NationSetup>) => void;
  startOnlineMatch: () => void;
  submitOnlineTurn: (ready: boolean) => void;
  sendChat: (channel: "global" | "bloc" | "direct", text: string, targetId?: string) => void;
}

export const useGameStore = create<GameStoreState>((set, get) => {
  const attachWs = (): OnlineTransportClient => {
    if (activeWs) {
      activeWs.close();
    }
    const rawCustom = get().customServerUrl.trim();
    const useExplicitWebSocket =
      rawCustom.startsWith("ws://") || rawCustom.startsWith("wss://");

    const onServerMsg = (msg: ServerMessage) => {
        if (msg.type === "joined_room") {
          try {
            localStorage.setItem(
              RECONNECT_STORAGE_KEY,
              JSON.stringify({
                roomCode: msg.roomCode,
                reconnectToken: msg.reconnectToken,
              })
            );
          } catch {
            // ignore
          }
          set({
            myNationId: msg.assignedNationId,
            isOnlineHost: msg.isHost,
            draftOrders: { nationId: msg.assignedNationId },
            errorBannerVi: null,
          });
        } else if (msg.type === "room_state") {
          const prevTurn = get().world?.calendar.turn ?? 0;
          const newTurn = msg.world.calendar.turn;
          const myId = get().myNationId;
          const mySeat = msg.meta.seats.find((s) => s.nationId === myId);
          const nextMode: AppMode =
            msg.meta.status === "lobby" ? "online-lobby" : "online-playing";
          const justEnteredPlaying =
            get().mode !== "online-playing" && nextMode === "online-playing";
          const turnAdvanced =
            (newTurn !== prevTurn && nextMode === "online-playing") ||
            justEnteredPlaying;
          const showIntro = justEnteredPlaying && get().world?.calendar.turn === 1;
          if (turnAdvanced) {
            playSfx("turn");
          }

          const foreignIds = Object.keys(msg.world.nations).filter((id) => id !== myId);
          set((st) => ({
            mode: nextMode,
            onlineRoomMeta: msg.meta,
            world: msg.world,
            chatMessages: msg.chatLog,
            isReadySubmitted: Boolean(mySeat?.isReady),
            draftOrders: turnAdvanced ? { nationId: myId } : st.draftOrders,
            showBriefingModal:
              showIntro
                ? false
                : (turnAdvanced && (msg.world.nations[myId]?.events.hand.length ?? 0) > 0)
                  ? true
                  : st.showBriefingModal,
            showIntroModal: showIntro ? true : st.showIntroModal,
            selectedForeignNationId:
              st.selectedForeignNationId && msg.world.nations[st.selectedForeignNationId]
                ? st.selectedForeignNationId
                : foreignIds[0] ?? null,
          }));
        } else if (msg.type === "proposal_notification") {
          playSfx("trade");
          set({
            toastMessageVi: "Có đề nghị Ngoại giao / Xuất nhập khẩu mới vừa gửi tới!",
          });
        } else if (msg.type === "proposal_resolved") {
          playSfx(msg.accepted ? "stamp" : "paper");
          set({ toastMessageVi: msg.messageVi });
        } else if (msg.type === "chat_message") {
          set((st) => ({
            chatMessages: [...st.chatMessages, msg.message].slice(-120),
          }));
        } else if (msg.type === "room_save_exported") {
          triggerJsonDownload(msg.filename, msg.json);
          set({ toastMessageVi: `Đã tải tệp lưu phòng: ${msg.filename}` });
        } else if (msg.type === "error") {
          playSfx("crisis");
          set({ errorBannerVi: msg.messageVi });
        }
      };

    const onDisconnect = () => {
      if (get().mode === "online-lobby" || get().mode === "online-playing") {
        set({
          errorBannerVi:
            "Mất kết nối tới máy chủ Phòng Online. Bạn có thể bấm Kết nối lại bằng Mã phòng.",
        });
      }
    };

    const client: OnlineTransportClient = useExplicitWebSocket
      ? new GameWsClient(
          resolveDefaultWsUrl(rawCustom),
          onServerMsg,
          onDisconnect,
          () => {
            const saved = get().getSavedOnlineSession();
            if (saved && activeWs) {
              activeWs.send({
                type: "join_room",
                roomCode: saved.roomCode,
                displayName: "Nguyên Thủ",
                reconnectToken: saved.reconnectToken,
              });
            }
          }
        )
      : new HttpRoomClient(
          resolveHttpRoomEndpoint(rawCustom),
          onServerMsg,
          onDisconnect
        );

    client.connect();
    activeWs = client;
    return client;
  };

  return {
    mode: "menu",
    world: null,
    myNationId: "dai_viet",
    isSandboxModified: false,
    draftOrders: { nationId: "dai_viet" },
    isReadySubmitted: false,
    onlineRoomMeta: null,
    isOnlineHost: false,
    customServerUrl: "",
    chatMessages: [],
    mapMode: "world",
    mapLens: "bloc",
    activeTab: "overview",
    selectedForeignNationId: null,
    showBriefingModal: false,
    showIntroModal: false,
    showAppIntroModal:
      typeof window !== "undefined" &&
      !window.sessionStorage.getItem("qgtb_seen_app_intro_v1") &&
      !(import.meta as any).env?.TEST,
    showSaveModal: false,
    showChatDrawer: false,
    showGuideModal: false,
    audioMuted: isAudioMuted(),
    toastMessageVi: null,
    errorBannerVi: null,

    resetToMenu: () => {
      if (activeWs) {
        activeWs.close();
        activeWs = null;
      }
      set({
        mode: "menu",
        world: null,
        onlineRoomMeta: null,
        isSandboxModified: false,
        isReadySubmitted: false,
        chatMessages: [],
        errorBannerVi: null,
        toastMessageVi: null,
        showBriefingModal: false,
        showIntroModal: false,
        showSaveModal: false,
        showGuideModal: false,
      });
    },

    setCustomServerUrl: (url) => set({ customServerUrl: url }),
    setMapMode: (mapMode) => set({ mapMode }),
    setMapLens: (mapLens) => set({ mapLens }),
    setActiveTab: (activeTab) => set({ activeTab }),
    selectForeignNation: (nationId) => set({ selectedForeignNationId: nationId }),
    setShowBriefingModal: (open) => set({ showBriefingModal: open }),
    setShowIntroModal: (open) => set({ showIntroModal: open }),
    dismissIntro: () => {
      const w = get().world;
      const me = w?.nations[get().myNationId];
      const hasHand = (me?.events.hand.length ?? 0) > 0;
      set({ showIntroModal: false, showBriefingModal: hasHand });
      if (!hasHand) playSfx("paper");
    },
    dismissAppIntro: () => {
      try { window.sessionStorage.setItem("qgtb_seen_app_intro_v1", "1"); } catch {}
      set({ showAppIntroModal: false });
    },
    setShowSaveModal: (open) => set({ showSaveModal: open }),
    setShowChatDrawer: (open) => set({ showChatDrawer: open }),
    setShowGuideModal: (open) => set({ showGuideModal: open }),
    toggleAudioMute: () => {
      const next = !get().audioMuted;
      setAudioMuted(next);
      set({ audioMuted: next });
      syncMusicWithMute(next);
    },
    clearBanners: () => set({ toastMessageVi: null, errorBannerVi: null }),

    startOfflineMatch: (opts) => {
      let world = createInitialWorld({
        seed: opts.seed ?? Math.floor(10000 + Math.random() * 900000),
        nationCount: opts.nationCount,
        maxTurns: opts.maxTurns,
        humanNationIds: [opts.playerNationId],
        customPlayerNation: {
          nationId: opts.playerNationId,
          ...opts.customSetup,
        },
      });

      // Let AI nations generate Turn 1 incoming trade proposals for lively start
      for (const nid of Object.keys(world.nations)) {
        if (nid === opts.playerNationId) continue;
        const props = generateBotDiplomaticProposals(world, nid);
        for (const p of props) {
          if (p.toNationId === opts.playerNationId) {
            world.pendingProposals.push(p);
          } else {
            const dec = evaluateProposalForBot(world, p.toNationId, p);
            if (dec.accepted) {
              world = applyAcceptedProposal(world, p);
            }
          }
        }
      }

      const foreignIds = Object.keys(world.nations).filter(
        (id) => id !== opts.playerNationId
      );
      playSfx("paper");
      set({
        mode: "offline",
        world,
        myNationId: opts.playerNationId,
        isSandboxModified: false,
        draftOrders: { nationId: opts.playerNationId },
        selectedForeignNationId: foreignIds[0] ?? null,
        showBriefingModal: false,
        showIntroModal: true,
        activeTab: "overview",
        errorBannerVi: null,
        toastMessageVi: null,
      });
    },

    updateDraftOrders: (patch) => {
      const curr = get().draftOrders;
      set({
        draftOrders: {
          ...curr,
          ...patch,
          taxes: patch.taxes ? { ...curr.taxes, ...patch.taxes } : curr.taxes,
          budget: patch.budget ? { ...curr.budget, ...patch.budget } : curr.budget,
          programs: patch.programs
            ? { ...curr.programs, ...patch.programs }
            : curr.programs,
          eventChoices: patch.eventChoices
            ? { ...curr.eventChoices, ...patch.eventChoices }
            : curr.eventChoices,
          tariffUpdates: patch.tariffUpdates
            ? { ...curr.tariffUpdates, ...patch.tariffUpdates }
            : curr.tariffUpdates,
        },
      });
    },

    chooseDilemmaOption: (eventId, optionId) => {
      playSfx("stamp");
      const curr = get().draftOrders;
      set({
        draftOrders: {
          ...curr,
          eventChoices: {
            ...(curr.eventChoices ?? {}),
            [eventId]: optionId,
          },
        },
      });
    },

    toggleJoinInternationalOrg: (orgId) => {
      set((s) => {
        const world = s.world; if (!world) return {};
        const me = world.nations[s.myNationId] as any; if (!me) return {};
        const memberships = new Set(((me.international?.memberships) ?? []).map((m: any) => m.orgId));
        const join = new Set((s.draftOrders.joinInternationalOrgIds ?? []) as string[]);
        const leave = new Set((s.draftOrders.leaveInternationalOrgIds ?? []) as string[]);
        if (memberships.has(orgId)) return {};
        if (join.has(orgId)) join.delete(orgId); else { join.add(orgId); leave.delete(orgId); }
        return { draftOrders: { ...s.draftOrders, joinInternationalOrgIds: Array.from(join) as any, leaveInternationalOrgIds: Array.from(leave) as any } };
      });
    },
    toggleLeaveInternationalOrg: (orgId) => {
      set((s) => {
        const world = s.world; if (!world) return {};
        const me = world.nations[s.myNationId] as any; if (!me) return {};
        const memberships = new Set(((me.international?.memberships) ?? []).map((m: any) => m.orgId));
        const join = new Set((s.draftOrders.joinInternationalOrgIds ?? []) as string[]);
        const leave = new Set((s.draftOrders.leaveInternationalOrgIds ?? []) as string[]);
        if (!memberships.has(orgId)) return {};
        if (leave.has(orgId)) leave.delete(orgId); else { leave.add(orgId); join.delete(orgId); }
        return { draftOrders: { ...s.draftOrders, joinInternationalOrgIds: Array.from(join) as any, leaveInternationalOrgIds: Array.from(leave) as any } };
      });
    },
    setSocialPolicy: (patch) => {
      set((s) => {
        const socialPrograms = { ...(s.draftOrders.socialPrograms ?? {}) } as any;
        if (patch.familySupport !== undefined) socialPrograms.familySupport = patch.familySupport;
        if (patch.educationBoost !== undefined) socialPrograms.educationBoost = patch.educationBoost;
        if (patch.greenTransition !== undefined) socialPrograms.greenTransition = patch.greenTransition;
        return {
          draftOrders: {
            ...s.draftOrders,
            socialPrograms,
            ...(patch.ethnicPolicy ? { ethnicPolicy: patch.ethnicPolicy } : {}),
            ...(patch.religionPolicy ? { religionPolicy: patch.religionPolicy } : {}),
          } as any,
        };
      });
    },

    endOfflineTurn: async () => {
      const { world, myNationId, draftOrders } = get();
      if (!world) return;

      const allOrders: Record<string, NationTurnOrders> = {
        [myNationId]: { ...draftOrders, nationId: myNationId },
      };
      for (const nid of Object.keys(world.nations)) {
        if (nid === myNationId) continue;
        allOrders[nid] = generateBotTurnOrders(world, nid);
      }

      let nextWorld = resolveWorldTurn(world, allOrders);

      // Generate fresh bot trade/bloc proposals for the new quarter
      if (!nextWorld.calendar.isFinished) {
        for (const nid of Object.keys(nextWorld.nations)) {
          if (nid === myNationId) continue;
          const props = generateBotDiplomaticProposals(nextWorld, nid);
          for (const p of props) {
            if (p.toNationId === myNationId) {
              nextWorld.pendingProposals.push(p);
            } else {
              const dec = evaluateProposalForBot(nextWorld, p.toNationId, p);
              if (dec.accepted) {
                nextWorld = applyAcceptedProposal(nextWorld, p);
              }
            }
          }
        }
      }

      playSfx("turn");
      set({
        world: nextWorld,
        draftOrders: { nationId: myNationId },
        showBriefingModal: true,
      });

      try {
        const autosave = serializeWorldSave({
          world: nextWorld,
          mode: "single",
          focusNationId: myNationId,
        });
        await saveToSlot("autosave", autosave);
      } catch {
        // Non-fatal if IndexedDB unavailable
      }
    },

    sendDiplomaticProposal: (rawProp) => {
      const { mode, world, myNationId } = get();
      if (!world) return;

      if (mode === "online-playing" && activeWs) {
        activeWs.send({ type: "send_proposal", proposal: rawProp });
        return;
      }

      const fullProp = {
        ...rawProp,
        id: `prop_local_${Date.now()}`,
        fromNationId: myNationId,
      } as DiplomaticProposal;

      const decision = evaluateProposalForBot(world, fullProp.toNationId, fullProp);
      if (decision.accepted) {
        playSfx("trade");
        const nextWorld = applyAcceptedProposal(world, fullProp);
        set({ world: nextWorld, toastMessageVi: decision.reasonVi });
      } else {
        playSfx("paper");
        set({ toastMessageVi: decision.reasonVi });
      }
    },

    respondToProposal: (proposalId, accepted) => {
      const { mode, world } = get();
      if (!world) return;

      if (mode === "online-playing" && activeWs) {
        activeWs.send({ type: "respond_proposal", proposalId, accepted });
        return;
      }

      const prop = world.pendingProposals.find((p) => p.id === proposalId);
      if (!prop) return;
      playSfx(accepted ? "stamp" : "paper");

      if (accepted) {
        const check = canApplyProposal(world, prop);
        if (check.ok) {
          set({
            world: applyAcceptedProposal(world, prop),
            toastMessageVi: "Đã ký kết thỏa thuận ngoại giao thành công!",
          });
        } else {
          set({
            world: {
              ...world,
              pendingProposals: world.pendingProposals.filter((p) => p.id !== proposalId),
            },
            errorBannerVi: check.reasonVi ?? "Không đủ điều kiện để ký kết thỏa thuận.",
          });
        }
      } else {
        set({
          world: {
            ...world,
            pendingProposals: world.pendingProposals.filter((p) => p.id !== proposalId),
          },
          toastMessageVi: "Đã từ chối đề nghị ngoại giao.",
        });
      }
    },

    enableEndlessMode: () => {
      const { mode, world } = get();
      if (!world) return;
      if (mode === "online-playing" && activeWs) {
        activeWs.send({ type: "enable_endless" });
        return;
      }
      set({
        world: unlockEndlessWorld(world),
        showBriefingModal: false,
        toastMessageVi: "Đã mở khóa Chế độ Vô tận (Endless Mode)!",
      });
    },

    getSavedOnlineSession: () => {
      try {
        const raw = localStorage.getItem(RECONNECT_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { roomCode?: string; reconnectToken?: string };
        if (parsed.roomCode && parsed.reconnectToken) {
          return { roomCode: parsed.roomCode, reconnectToken: parsed.reconnectToken };
        }
      } catch {
        // ignore
      }
      return null;
    },

    saveManualSlot: async (slotId, customLabel) => {
      const { world, myNationId, mode } = get();
      if (!world) return;
      const save = serializeWorldSave({
        world,
        mode: mode.startsWith("online") ? "multiplayer-room" : "single",
        focusNationId: myNationId,
        label: customLabel,
      });
      await saveToSlot(slotId, save);
      playSfx("stamp");
      set({ toastMessageVi: `Đã lưu thành công vào ${slotId === "autosave" ? "Lưu tự động" : slotId}!` });
    },

    loadIndexedDbSlot: async (slotId) => {
      const loaded = await loadFromSlot(slotId);
      if (!loaded) {
        set({ errorBannerVi: "Không tìm thấy dữ liệu trong ô lưu này." });
        return false;
      }
      const foreignIds = Object.keys(loaded.world.nations).filter(
        (id) => id !== loaded.focusNationId
      );
      playSfx("paper");
      set({
        mode: "offline",
        world: loaded.world,
        myNationId: loaded.focusNationId,
        isSandboxModified: false,
        draftOrders: { nationId: loaded.focusNationId },
        selectedForeignNationId: foreignIds[0] ?? null,
        showSaveModal: false,
        showBriefingModal: false,
        toastMessageVi: `Đã nạp bản lưu: ${loaded.label}`,
      });
      return true;
    },

    exportCurrentSaveJson: () => {
      const { world, myNationId, mode } = get();
      if (!world) return null;
      const save = serializeWorldSave({
        world,
        mode: mode.startsWith("online") ? "multiplayer-room" : "single",
        focusNationId: myNationId,
      });
      return exportSaveToJsonString(save);
    },

    downloadCurrentSaveJson: () => {
      const { mode, world, myNationId } = get();
      if (!world) return;
      if (mode.startsWith("online") && activeWs) {
        activeWs.send({ type: "export_room_save" });
        return;
      }
      const save = serializeWorldSave({
        world,
        mode: "single",
        focusNationId: myNationId,
      });
      const json = exportSaveToJsonString(save);
      const nationSlug = slugifyVi(world.nations[myNationId]?.setup.name ?? myNationId);
      const filename = `${nationSlug}-nam-${world.calendar.year}-quy-${world.calendar.quarter}.json`;
      triggerJsonDownload(filename, json);
      playSfx("stamp");
      set({ toastMessageVi: `Đã xuất tệp JSON: ${filename}` });
    },

    importJsonSaveToOffline: (rawJson) => {
      const res = importSaveFromJsonString(rawJson);
      if (!res.ok) {
        playSfx("crisis");
        set({ errorBannerVi: res.errorVi });
        return false;
      }

      const world = structuredClone(res.save.world);
      for (const id of Object.keys(world.nations)) {
        world.nations[id].isBot = id !== res.save.focusNationId;
      }
      const foreignIds = Object.keys(world.nations).filter(
        (id) => id !== res.save.focusNationId
      );
      playSfx("paper");
      set({
        mode: "offline",
        world,
        myNationId: res.save.focusNationId,
        isSandboxModified: res.isSandboxModified,
        draftOrders: { nationId: res.save.focusNationId },
        selectedForeignNationId: foreignIds[0] ?? null,
        showSaveModal: false,
        showBriefingModal: false,
        errorBannerVi: null,
        toastMessageVi: res.isSandboxModified
          ? "Đã nạp tệp JSON (Phát hiện chỉnh sửa thông số — Chế độ Sandbox)."
          : `Đã nạp tệp JSON: ${res.save.label}`,
      });
      return true;
    },

    createOnlineRoom: (opts) => {
      const ws = attachWs();
      ws.send({
        type: "create_room",
        displayName: opts.displayName,
        nationCount: opts.nationCount,
        maxTurns: opts.maxTurns,
        turnTimerSeconds: opts.turnTimerSeconds,
      });
    },

    restoreOnlineRoomFromJson: (opts) => {
      const ws = attachWs();
      ws.send({
        type: "restore_room_from_save",
        displayName: opts.displayName,
        rawSaveJson: opts.rawSaveJson,
        turnTimerSeconds: opts.turnTimerSeconds,
      });
    },

    joinOnlineRoom: (opts) => {
      let savedToken = opts.reconnectToken;
      if (!savedToken) {
        try {
          const raw = localStorage.getItem(RECONNECT_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as { roomCode: string; reconnectToken: string };
            if (parsed.roomCode === opts.roomCode.trim().toUpperCase()) {
              savedToken = parsed.reconnectToken;
            }
          }
        } catch {
          // ignore
        }
      }
      const ws = attachWs();
      ws.send({
        type: "join_room",
        roomCode: opts.roomCode.trim().toUpperCase(),
        displayName: opts.displayName,
        reconnectToken: savedToken,
      });
    },

    selectOnlineSeat: (nationId) => {
      activeWs?.send({ type: "select_seat", nationId });
    },

    customizeOnlineNation: (patch) => {
      const { myNationId } = get();
      activeWs?.send({
        type: "customize_nation",
        nationId: myNationId,
        setupPatch: patch,
      });
    },

    startOnlineMatch: () => {
      activeWs?.send({ type: "start_match" });
    },

    submitOnlineTurn: (ready) => {
      const { draftOrders, myNationId } = get();
      playSfx("stamp");
      set({ isReadySubmitted: ready });
      activeWs?.send({
        type: "submit_orders",
        orders: { ...draftOrders, nationId: myNationId },
        ready,
      });
    },

    sendChat: (channel, text, targetId) => {
      activeWs?.send({ type: "send_chat", channel, targetId, text });
    },
  };
});
