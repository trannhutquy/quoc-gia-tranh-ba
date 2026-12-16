# Đại Chiến Lược: Quốc Gia Tranh Bá Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a playable 100% Vietnamese single-player and 6–10 nation online multiplayer turn-based grand strategy web/PWA game (`Đại Chiến Lược: Quốc Gia Tranh Bá`) featuring 6 domestic governance pillars, 5-commodity export/import trade, international alliance blocs, non-annexation border/blockade conflicts, and dual local (`IndexedDB`) + `.json` file save/restore.

**Architecture:** npm workspaces monorepo with a deterministic pure-TypeScript `@quoc-gia/shared` world simulation engine (`Zod`-validated JSON schema + seeded `mulberry32` PRNG + AI `BotController`), an authoritative Node.js HTTP + WebSocket (`ws`) server (`apps/server`) on port `4500` with automatic room disk snapshots, and a responsive React 19 + Vite + Tailwind + Zustand + PWA frontend (`apps/web`) supporting 100% offline browser execution and realtime online rooms.

**Tech Stack:** Node.js 24, TypeScript 5.7, npm workspaces, Zod, Vitest, `ws`, React 19, Vite 6, Tailwind CSS 4, Zustand 5, `fake-indexeddb` (tests), Lucide React, Web Audio API.

**Spec:** `d:\TONG_HOP\quoc-gia-tranh-ba\docs\superpowers\specs\2026-12-16-quoc-gia-tranh-ba-design.md`

## Global Constraints

- Project root: `d:\TONG_HOP\quoc-gia-tranh-ba` (100% greenfield; never modify projects inside `D:\TONG_HOP\BACKUP_HILL\`).
- UI copy & game content language: 100% Vietnamese (`Tiếng Việt`).
- Save format identifier: `format: "quoc-gia-tranh-ba-save"`, `saveVersion: 1`, human-readable 2-space indented JSON.
- World scale options: `6`, `8`, or `10` nations; match length options: `16` turns (4 years) or `32` turns (8 years), plus `endlessMode: true` unlockable upon completing a term.
- Simultaneous turn timer options in Online rooms: `90`, `120`, `180` seconds, or `0` (unlimited).
- Single shared simulation codebase: 100% of economy, trade, bloc, military, election, AI, and event resolution must live in `packages/shared` and never be duplicated between `apps/web` and `apps/server`.
- Border/Naval conflict constraint: fixed 5 domestic regions per nation — conflicts extract treasury reparations (`15–30` billion), 4-quarter resource/tariff concessions, sovereignty shifts, and stability/approval damage, never annexing or deleting map regions.
- Alliance polarity constraint: each nation may belong to at most 1 `tradeBloc` and 1 `defensePact` (or 1 `grandAlliance` covering both).
- Zero external paid/LLM API dependencies; zero heavy audio asset dependencies (use Web Audio API synthesizer).

## Review Focus

1. **Exporter domestic supply drops below active `TradeDeal` commitments mid-contract** (e.g., unrest or naval blockade cuts output): `resolveBlocsAndTrade` prorates delivered volume across active export contracts proportionally instead of producing negative supply or phantom goods (tested in Task 3).
2. **User imports a manually edited or malformed `.json` save file**: valid structure with hand-edited stats loads safely in Single-player with `isSandboxModified: true` and clamped percentages (preventing `NaN`), while broken structure or unknown cross-references (`focusNationId` not in `world.nations`) returns a clear Vietnamese error message without crashing (tested in Task 1 & Task 6).
3. **Contradictory same-turn multiplayer actions** (a nation tries to join two `tradeBloc`s in one turn, or accepts a `TradeDeal` with a partner that simultaneously declares an `Embargo`): engine enforces the max-1-bloc-per-category cap and freezes embargoed bilateral deals deterministically (tested in Task 3 & Task 5).
4. **AFK / disconnected player in a 6–10 nation online room when turn timer hits `00:00`**: unresolved dilemma cards auto-select option index `0` so turn resolution proceeds immediately without hanging the room; after 2 consecutive timed-out turns the seat switches to AI caretaker while preserving `reconnectToken` reclaim (tested in Task 5).
5. **Restoring a multiplayer room `.json` save when fewer human players return**: Host can start/resume the restored match with any subset of nations claimed by humans while unclaimed formerly-human nations seamlessly run via `BotController` AI (tested in Task 5).

---

## File Structure Map

```text
d:\TONG_HOP\quoc-gia-tranh-ba\
├── package.json                                  # npm workspaces: packages/*, apps/*
├── tsconfig.base.json                            # Strict TS config shared across workspaces
├── .gitignore
├── packages/shared/
│   ├── package.json                              # @quoc-gia/shared
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts                              # Public barrel export
│   │   ├── rng.ts                                # mulberry32 deterministic PRNG
│   │   ├── schema/
│   │   │   ├── types.ts                          # Zod schemas & inferred TS types for WorldState, Save, Orders, WS protocol
│   │   │   └── saveValidator.ts                  # serializeWorldSave, computeSaveIntegrityHash, parseAndValidateSaveFile
│   │   ├── data/
│   │   │   ├── nationsCatalog.ts                 # 10 regional nations, traits, 5 regions/nation, SVG map geometry & neighbors
│   │   │   ├── ministersAndLaws.ts               # 25 Vietnamese ministers & 24 policies/laws across 6 pillars
│   │   │   └── eventsCatalog.ts                  # 65+ Vietnamese events/dilemmas with trigger conditions & chained flags
│   │   ├── engine/
│   │   │   ├── createWorld.ts                    # createInitialWorld(options) for 6, 8, or 10 nations
│   │   │   ├── commoditiesAndEconomy.ts          # 5-commodity supply/demand, Laffer taxes, budget, inflation, unicorns
│   │   │   ├── politicsAndVictory.ts             # Cabinet, 5 factions, regional unrest, 16-turn elections, collapse, nationalScore
│   │   │   ├── conflictAndEspionage.ts           # Spy ops, borderCampaign & navalBlockade with defensePact support
│   │   │   ├── tradeAndBlocs.ts                  # Alliances, collective embargoes, bilateral deals, tariffs, spot market
│   │   │   ├── eventResolver.ts                  # Dilemma option effects & next-turn seeded event hand selection
│   │   │   └── resolveWorldTurn.ts               # Master 6-step simultaneous pipeline
│   │   └── ai/
│   │       └── botController.ts                  # 4 AI archetypes: turn orders + live trade/bloc proposal evaluation
│   └── tests/
│       ├── schemaAndWorld.test.ts
│       ├── domesticEngine.test.ts
│       ├── tradeBlocConflict.test.ts
│       └── botController.test.ts
├── apps/server/
│   ├── package.json                              # @quoc-gia/server
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts                              # CLI entry starting HTTP + WS on PORT (default 4500)
│   │   ├── server.ts                             # createGameServer({ port, snapshotDir, staticDir })
│   │   └── roomManager.ts                        # Room codes, timers, live deals/blocs/chat, AI caretaker, disk snapshots, JSON restore
│   └── tests/
│       └── multiplayerRoom.test.ts
└── apps/web/
    ├── package.json                              # @quoc-gia/web
    ├── tsconfig.json
    ├── vite.config.ts
    ├── index.html
    ├── public/
    │   ├── manifest.webmanifest
    │   └── sw.js
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx
    │   ├── styles.css
    │   ├── storage/
    │   │   └── saveRepository.ts                 # IndexedDB autosave + 10 slots + .json export/import helpers
    │   ├── audio/
    │   │   └── soundEffects.ts                   # Web Audio API synthesizer + mute persistence
    │   ├── network/
    │   │   └── wsClient.ts                       # Reconnecting WebSocket client + custom server URL support
    │   ├── store/
    │   │   └── useGameStore.ts                   # Unified Zustand store for Offline & Online modes
    │   └── components/
    │       ├── HomeAndLobby.tsx                  # Main menu, 6/8/10 world creator, flag/nation editor, Online Room Lobby
    │       ├── SaveManagerModal.tsx              # IndexedDB slots + Export/Import .json UI (single & host room save)
    │       ├── TopCommandBar.tsx                 # Hot KPIs, quarter clock, online countdown, ready button, audio/save triggers
    │       ├── WorldAndDomesticMap.tsx           # Dual interactive SVG maps (6–10 nations + animated trade arcs / 5 domestic regions)
    │       ├── BriefingAndOutcomeModal.tsx       # Quarterly newspaper, dilemma decision cards, victory/collapse scoreboard
    │       ├── GovernanceTabs.tsx                # 5 tabs: Overview, Economy, Trade & Blocs, Cabinet & Factions, Laws & Espionage
    │       └── DiplomacyChatDrawer.tsx           # Global, Bloc-secret, and Bilateral comms + live trade inbox notifications
    └── tests/
        ├── saveAndStore.test.ts
        └── mapAndUi.test.tsx
```

---

### Task 1: Monorepo Scaffold, Deterministic PRNG, Save Schema & Vietnamese Catalogs

**Files:**
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/rng.ts`
- Create: `packages/shared/src/schema/types.ts`
- Create: `packages/shared/src/schema/saveValidator.ts`
- Create: `packages/shared/src/data/nationsCatalog.ts`
- Create: `packages/shared/src/data/ministersAndLaws.ts`
- Create: `packages/shared/src/data/eventsCatalog.ts`
- Create: `packages/shared/src/engine/createWorld.ts`
- Create: `packages/shared/src/index.ts`
- Test: `packages/shared/tests/schemaAndWorld.test.ts`

**Interfaces:**
- Consumes: none (root foundation)
- Produces:
  - `mulberry32(seed: number): RngHandle` where `RngHandle = { next: () => number; nextInt: (min: number, max: number) => number; getState: () => number }`
  - `createInitialWorld(options: CreateWorldOptions): WorldState` where `CreateWorldOptions = { seed?: number; nationCount: 6 | 8 | 10; maxTurns: 16 | 32; turnTimerSeconds?: 0 | 90 | 120 | 180; customPlayerNation?: Partial<NationSetup> & { nationId: string } }`
  - `serializeWorldSave(params: { world: WorldState; mode: "single" | "multiplayer-room"; focusNationId: string; label?: string }): WorldSaveFile`
  - `parseAndValidateSaveFile(rawJson: string): { ok: true; save: WorldSaveFile; isSandboxModified: boolean } | { ok: false; errorVi: string }`
  - Catalog constants: `NATION_TEMPLATES` (10 nations), `MINISTER_POOL` (25 ministers), `POLICY_CATALOG` (24 laws), `EVENT_CATALOG` (65+ events), plus full Zod schemas & TS types (`WorldState`, `NationState`, `CommodityId`, `TradeDeal`, `AllianceBloc`, `ConcessionPact`, `NationTurnOrders`, `ClientMessage`, `ServerMessage`).

- [ ] **Step 1: Scaffold workspace config files & write failing schema/world tests**

 initialize git in `d:\TONG_HOP\quoc-gia-tranh-ba`, create root `package.json` (workspaces `packages/*`, `apps/*`, devDependencies `typescript`, `vitest`), `tsconfig.base.json`, `.gitignore`, `packages/shared/package.json` (`zod`), and write `packages/shared/tests/schemaAndWorld.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  createInitialWorld,
  EVENT_CATALOG,
  MINISTER_POOL,
  mulberry32,
  NATION_TEMPLATES,
  parseAndValidateSaveFile,
  POLICY_CATALOG,
  serializeWorldSave,
} from "../src/index.js";

describe("Task 1: PRNG, Catalogs, World Creation & Save Validation", () => {
  it("produces deterministic sequences from mulberry32 state", () => {
    const a = mulberry32(101162);
    const b = mulberry32(101162);
    expect([a.next(), a.next(), a.getState()]).toEqual([b.next(), b.next(), b.getState()]);
  });

  it("ships complete Vietnamese catalogs (10 nations, >=25 ministers, 24 policies, >=65 events)", () => {
    expect(NATION_TEMPLATES).toHaveLength(10);
    expect(MINISTER_POOL.length).toBeGreaterThanOrEqual(25);
    expect(POLICY_CATALOG).toHaveLength(24);
    expect(EVENT_CATALOG.length).toBeGreaterThanOrEqual(65);
  });

  it("creates valid 6, 8, and 10 nation worlds with 5 regions and 5 ministers per nation", () => {
    for (const count of [6, 8, 10] as const) {
      const world = createInitialWorld({ seed: 42, nationCount: count, maxTurns: 32 });
      const ids = Object.keys(world.nations);
      expect(ids).toHaveLength(count);
      for (const id of ids) {
        expect(Object.keys(world.nations[id].regions)).toHaveLength(5);
        expect(Object.keys(world.nations[id].cabinet.ministers)).toHaveLength(5);
      }
    }
  });

  it("round-trips JSON save, flags hand-edited stats as sandbox, and rejects invalid references in Vietnamese", () => {
    const world = createInitialWorld({ seed: 101162, nationCount: 8, maxTurns: 16 });
    const firstId = Object.keys(world.nations)[0];
    const save = serializeWorldSave({ world, mode: "single", focusNationId: firstId });
    const clean = parseAndValidateSaveFile(JSON.stringify(save, null, 2));
    expect(clean.ok && clean.isSandboxModified).toBe(false);

    const edited = structuredClone(save);
    edited.world.nations[firstId].resources.treasury = 99999;
    edited.world.nations[firstId].macro.approval = 150; // out-of-range percentage
    const sandboxRes = parseAndValidateSaveFile(JSON.stringify(edited));
    expect(sandboxRes.ok).toBe(true);
    if (sandboxRes.ok) {
      expect(sandboxRes.isSandboxModified).toBe(true);
      expect(sandboxRes.save.world.nations[firstId].macro.approval).toBe(100);
    }

    const broken = structuredClone(save);
    broken.focusNationId = "khong_ton_tai";
    const brokenRes = parseAndValidateSaveFile(JSON.stringify(broken));
    expect(brokenRes.ok).toBe(false);
    if (!brokenRes.ok) {
      expect(brokenRes.errorVi).toContain("Quốc gia");
    }
  });
});
```

- [ ] **Step 2: Install dependencies & run test to verify it fails**

Run: `npm install` (in `d:\TONG_HOP\quoc-gia-tranh-ba`), then `npx vitest run packages/shared/tests/schemaAndWorld.test.ts`
Expected: FAIL (missing `../src/index.js` exports).

- [ ] **Step 3: Implement `rng.ts`, Zod schemas (`types.ts`, `saveValidator.ts`), Vietnamese catalogs, and `createInitialWorld`**

Key specifications to encode cleanly:
- `NationState` holds: `id`, `isBot`, `botArchetype` (`"merchant" | "hawk" | "reformer" | "opportunist"`), `collapsed` (`false` or `{ turn: number; reason: "coup" | "revolution" | "default" | "electionLoss" }`), `setup` (`name`, `capital`, `flag`, `stateStructure`, `regime`, `victoryGoal`, `startingTrait`), `resources` (`politicalCapital`, `treasury`, `intelAccuracy`), `core` (`population`, `territory`, `ruleOfLaw`, `diplomacy`), `macro` (`stability`, `approval`, `gdp`, `gdpGrowth`, `inflation`, `corruption`, `publicDebt`, `creditRating`, `trueUnrest`, `nationalScore`, `deficitStreak`, `bankruptStreak`, `lowApprovalStreak`), `commodities` (`Record<CommodityId, { supply: number; demand: number; imported: number; exported: number; shortage: number }>`), `regions` (5 fixed regions per nation, each specialized in one `CommodityId` with `control`, `discontent`, `development`), `economy` (`taxes`: corporate/income/vat/property; `budget`: finance/interior/defense/justice/foreign 50–150%; `interestRate`; `programs`: rd/green/welfare), `industrial` (`fdiStock`, `coreTech`, `unicorns`, `unicornNames`), `cabinet` (5 ministries), `factions` (5 factions: `military`, `bureaucracy`, `oligarchs`, `labor`, `middleClass`), `policies` (`enacted: string[]`), `media` (`censorship`, `trust`, `headlines`), `security` (`combatPower`, `militaryLoyalty`, `coupRisk`, `counterIntel`, `emergencyActive`), `events` (`hand`, `resolvedLog`, `cooldowns`, `flags`), `history`, and `log`.
- `WorldState` holds: `seed`, `rngState`, `calendar` (`turn`, `year`, `quarter`, `maxTurns`, `endlessMode`, `isFinished`), `settings` (`nationCount`, `turnTimerSeconds`), `worldMarket` (`basePrices`: `{ food: 1.2, energy: 2.0, materials: 1.5, tech: 3.5, arms: 2.8 }`), `nations`, `relations` (`Record<string, BilateralRelation>` keyed `"a::b"` sorted alphabetically with `relation`, `tension`, `tariffs: Record<string, number>`, `embargoedBy: string[]`), `tradeDeals`, `concessionPacts`, `blocs`, `pendingProposals`, and `globalLog`.
- `computeSaveIntegrityHash(world)` hashes canonical JSON of `world` with FNV-1a/SHA-256; `parseAndValidateSaveFile` clamps 0–100 percentages so user-edited Sandbox saves never inject `NaN`/overflow, sets `isSandboxModified = computedHash !== save.integrityHash`, and checks referential integrity (`focusNationId` exists in `world.nations`, all `tradeDeals` and `blocs` reference existing nation IDs).
- `NATION_TEMPLATES` defines 10 distinct nations (*Cộng hòa Đại Việt, Liên bang Vạn Xuân, Hải Đông Đô Hộ, Bắc Sơn Quốc, Kim Thành Thương Quốc, Cộng hòa Nam Hải, Thiên Trường Quốc, Cao Nguyên Liên Bang, Đông Hải Liên Minh, Quần Đảo Ngọc Châu*) with imbalanced commodity endowments (so every nation naturally has 1–2 surpluses and 1–2 deficits to drive trade!) plus clean non-overlapping regional SVG coordinates (`x, y, polygonPoints, neighbors`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/shared/tests/schemaAndWorld.test.ts`
Expected: PASS (4 passing tests).

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat(shared): add save schema, deterministic rng, catalogs, and world creator"
```

---

### Task 2: Domestic Governance, 5-Commodity Balance, Elections & Victory/Collapse Engine

**Files:**
- Create: `packages/shared/src/engine/commoditiesAndEconomy.ts`
- Create: `packages/shared/src/engine/politicsAndVictory.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/tests/domesticEngine.test.ts`

**Interfaces:**
- Consumes: `WorldState`, `NationState`, `NationTurnOrders`, `CommodityId`, `RngHandle`, `POLICY_CATALOG`, `MINISTER_POOL` from Task 1.
- Produces:
  - `applyDomesticOrders(nation: NationState, orders: NationTurnOrders, rng: RngHandle): NationState` (applies tax/budget/program sliders, law enactment/repeal spending `politicalCapital`, minister reward/replace/purge, regional investments, emergency toggle).
  - `computeCommodityBalance(nation: NationState): Record<CommodityId, { supply: number; demand: number; net: number }>`
  - `resolveDomesticEconomy(nation: NationState, tradeSummary: NationTradeSummary, rng: RngHandle): NationState` where `NationTradeSummary = { exportRevenue: number; importCost: number; tariffRevenue: number; spotEmergencyCost: number; shortages: Record<CommodityId, number>; blocFdiBonus: number; reparationDelta: number }`
  - `resolvePoliticsAndScoring(world: WorldState, rng: RngHandle): WorldState` (updates cabinet loyalty, faction power/approval, regional unrest, runs 16-turn elections for `presidential`/`parliamentary`, evaluates collapse conditions `coup` | `revolution` | `default` | `electionLoss`, computes `nationalScore` 0–1000 & `victoryGoal` status).

- [ ] **Step 1: Write failing domestic simulation tests in `packages/shared/tests/domesticEngine.test.ts`**

```typescript
import { describe, expect, it } from "vitest";
import {
  computeCommodityBalance,
  createInitialWorld,
  mulberry32,
  resolveDomesticEconomy,
  resolvePoliticsAndScoring,
} from "../src/index.js";

describe("Task 2: Domestic Economy, Commodities, Elections & Collapse", () => {
  it("penalizes GDP growth on energy shortage and raises inflation on food shortage", () => {
    const world = createInitialWorld({ seed: 7, nationCount: 6, maxTurns: 16 });
    const nation = world.nations[Object.keys(world.nations)[0]];
    const noShortage = resolveDomesticEconomy(
      structuredClone(nation),
      { exportRevenue: 10, importCost: 8, tariffRevenue: 1, spotEmergencyCost: 0, shortages: { food: 0, energy: 0, materials: 0, tech: 0, arms: 0 }, blocFdiBonus: 0, reparationDelta: 0 },
      mulberry32(1)
    );
    const severeShortage = resolveDomesticEconomy(
      structuredClone(nation),
      { exportRevenue: 0, importCost: 8, tariffRevenue: 0, spotEmergencyCost: 12, shortages: { food: 18, energy: 20, materials: 5, tech: 0, arms: 0 }, blocFdiBonus: 0, reparationDelta: 0 },
      mulberry32(1)
    );
    expect(severeShortage.macro.gdpGrowth).toBeLessThan(noShortage.macro.gdpGrowth);
    expect(severeShortage.macro.inflation).toBeGreaterThan(noShortage.macro.inflation);
  });

  it("triggers electionLoss on turn 16 for presidential regime with approval < 38% and no emergency", () => {
    const world = createInitialWorld({ seed: 9, nationCount: 6, maxTurns: 32 });
    const id = Object.keys(world.nations)[0];
    world.calendar.turn = 16;
    world.nations[id].setup.regime = "presidential";
    world.nations[id].macro.approval = 31;
    world.nations[id].security.emergencyActive = false;

    const next = resolvePoliticsAndScoring(world, mulberry32(9));
    expect(next.nations[id].collapsed).toEqual({ turn: 16, reason: "electionLoss" });
    expect(next.nations[id].isBot).toBe(true);
  });

  it("triggers debt default collapse after 3 consecutive quarters of treasury < 0 and debt > 180% GDP", () => {
    const world = createInitialWorld({ seed: 11, nationCount: 6, maxTurns: 16 });
    const id = Object.keys(world.nations)[0];
    const n = world.nations[id];
    n.resources.treasury = -25;
    n.macro.gdp = 500;
    n.macro.publicDebt = 950; // 190% GDP
    n.macro.bankruptStreak = 2; // this quarter becomes 3rd consecutive

    const next = resolvePoliticsAndScoring(world, mulberry32(11));
    expect(next.nations[id].collapsed).toEqual({ turn: world.calendar.turn, reason: "default" });
  });

  it("computes nationalScore in [0, 1000] and awards +150 bonus when greatReformer goal is met", () => {
    const world = createInitialWorld({ seed: 15, nationCount: 6, maxTurns: 16 });
    const id = Object.keys(world.nations)[0];
    const n = world.nations[id];
    n.setup.victoryGoal = "greatReformer";
    n.core.ruleOfLaw = 80;
    n.macro.approval = 72;
    n.macro.gdp = n.history[0].gdp * 1.7;
    n.macro.corruption = 14;
    n.security.emergencyActive = false;

    const next = resolvePoliticsAndScoring(world, mulberry32(15));
    expect(next.nations[id].macro.nationalScore).toBeGreaterThan(600);
    expect(next.nations[id].macro.nationalScore).toBeLessThanOrEqual(1000);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/shared/tests/domesticEngine.test.ts`
Expected: FAIL (functions not exported).

- [ ] **Step 3: Implement `commoditiesAndEconomy.ts` and `politicsAndVictory.ts`**

Encode exact spec rules:
- `computeCommodityBalance`: sums regional output weighted by region `control` & `development`, plus `coreTech` bonus for `tech` and defense budget for `arms`, minus domestic `demand` scaled by `gdp`, `population`, and military size.
- `resolveDomesticEconomy`: applies Laffer tax efficiency (excessive corporate/income taxes > 35% erode growth & increase tax evasion), subtracts corruption leak (`corruption * 0.25`), integrates `NationTradeSummary`, applies commodity shortage effects (`food` -> `+inflation`, `-approval`; `energy` -> `-gdpGrowth`, `-fdiStock`; `materials` -> higher infra cost; `tech` -> slower `coreTech`; `arms` -> `-combatPower`), spawns new Unicorn companies when `coreTech >= 55` & `rd` program high, updates sovereign `creditRating` (`AAA` down to `CCC`).
- `resolvePoliticsAndScoring`: updates minister loyalty, faction satisfaction, `coupRisk` (triggers `coup` collapse if `stability < 25` and `factions.military.approval < 30`), `revolution` collapse (`approval < 15` & `trueUnrest > 85` for 2 consecutive quarters), `default` collapse (`treasury < 0` & `publicDebt > 1.8 * gdp` for 3 consecutive quarters), 16-turn election check for `presidential`/`parliamentary` (`approval < 38%` without `emergencyActive` -> `electionLoss`; winning restores `+25 politicalCapital`), converts collapsed nations to provisional AI (`isBot = true`), and evaluates all 4 `victoryGoal` predicates + `nationalScore` (0–1000).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/shared/tests/domesticEngine.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/shared
git commit -m "feat(shared): implement 5-commodity economy, domestic politics, elections, and scoring"
```

---

### Task 3: Alliances, Bilateral Trade/Embargo Market, Border/Blockade Conflicts & Master Turn Pipeline

**Files:**
- Create: `packages/shared/src/engine/conflictAndEspionage.ts`
- Create: `packages/shared/src/engine/tradeAndBlocs.ts`
- Create: `packages/shared/src/engine/eventResolver.ts`
- Create: `packages/shared/src/engine/resolveWorldTurn.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/tests/tradeBlocConflict.test.ts`

**Interfaces:**
- Consumes: Task 1 schemas/catalogs + Task 2 `applyDomesticOrders`, `computeCommodityBalance`, `resolveDomesticEconomy`, `resolvePoliticsAndScoring`.
- Produces:
  - `resolveEspionage(world: WorldState, ordersByNation: Record<string, NationTurnOrders>, rng: RngHandle): WorldState`
  - `resolveMilitaryCampaigns(world: WorldState, ordersByNation: Record<string, NationTurnOrders>, rng: RngHandle): { world: WorldState; blockadedNations: Set<string>; reparationDeltas: Record<string, number> }`
  - `resolveBlocsAndTrade(world: WorldState, ordersByNation: Record<string, NationTurnOrders>, blockadedNations: Set<string>, reparationDeltas: Record<string, number>): { world: WorldState; tradeSummaries: Record<string, NationTradeSummary> }`
  - `resolveWorldTurn(world: WorldState, ordersByNation: Record<string, NationTurnOrders>): WorldState`

- [ ] **Step 1: Write failing multi-nation interaction & review-focus edge-case tests in `packages/shared/tests/tradeBlocConflict.test.ts`**

```typescript
import { describe, expect, it } from "vitest";
import { createInitialWorld, NationTurnOrders, resolveWorldTurn } from "../src/index.js";

describe("Task 3: Blocs, Bilateral Trade, Embargoes, Conflicts & Simultaneous Pipeline", () => {
  it("is 100% order-independent when player turn orders arrive in different key orders", () => {
    const base = createInitialWorld({ seed: 2026, nationCount: 6, maxTurns: 16 });
    const [a, b, c] = Object.keys(base.nations);
    const ordersA: Record<string, NationTurnOrders> = {
      [a]: { nationId: a, taxes: { corporate: 0.25 }, embargoTargets: [c] },
      [b]: { nationId: b, taxes: { vat: 0.12 } },
    };
    const ordersB: Record<string, NationTurnOrders> = {
      [b]: ordersA[b],
      [a]: ordersA[a],
    };
    expect(resolveWorldTurn(structuredClone(base), ordersA)).toEqual(
      resolveWorldTurn(structuredClone(base), ordersB)
    );
  });

  it("grants 0% tariff + 15% value bonus in tradeBloc, prorates when exporter supply drops, and enforces max 1 tradeBloc per nation", () => {
    const world = createInitialWorld({ seed: 88, nationCount: 6, maxTurns: 16 });
    const [sellerId, buyerId, thirdId] = Object.keys(world.nations);
    world.blocs.push(
      { id: "bloc_1", name: "Khối Đông Hải", type: "tradeBloc", founderId: sellerId, memberIds: [sellerId, buyerId], treasury: 0, embargoTargets: [] },
      { id: "bloc_2", name: "Khối Bắc Lục", type: "tradeBloc", founderId: thirdId, memberIds: [thirdId], treasury: 0, embargoTargets: [] }
    );
    // Seller commits 100 energy, far exceeding its real surplus -> must prorate without negative supply
    world.tradeDeals.push({
      id: "deal_1",
      exporterId: sellerId,
      importerId: buyerId,
      commodity: "energy",
      quantityPerTurn: 100,
      unitPrice: 2.0,
      turnsRemaining: 4,
      frozenByEmbargo: false,
    });

    const next = resolveWorldTurn(world, {
      [buyerId]: { nationId: buyerId, joinBlocId: "bloc_2" }, // conflicting 2nd tradeBloc join must be rejected
    });
    expect(next.blocs.find((bl) => bl.id === "bloc_2")?.memberIds).not.toContain(buyerId);
    expect(next.nations[sellerId].commodities.energy.exported).toBeLessThanOrEqual(
      next.nations[sellerId].commodities.energy.supply
    );
    expect(next.nations[sellerId].commodities.energy.exported).toBeGreaterThanOrEqual(0);
  });

  it("applies +80% spot emergency markup when >=3 nations embargo a target, and freezes bilateral deals", () => {
    const world = createInitialWorld({ seed: 99, nationCount: 6, maxTurns: 16 });
    const [target, n1, n2, n3] = Object.keys(world.nations);
    world.tradeDeals.push({
      id: "deal_freeze",
      exporterId: n1,
      importerId: target,
      commodity: "food",
      quantityPerTurn: 10,
      unitPrice: 1.0,
      turnsRemaining: 4,
      frozenByEmbargo: false,
    });
    const next = resolveWorldTurn(world, {
      [n1]: { nationId: n1, embargoTargets: [target] },
      [n2]: { nationId: n2, embargoTargets: [target] },
      [n3]: { nationId: n3, embargoTargets: [target] },
    });
    expect(next.tradeDeals[0].frozenByEmbargo).toBe(true);
  });

  it("resolves borderCampaign with defensePact ally support and extracts reparations/concessions without changing region count", () => {
    const world = createInitialWorld({ seed: 55, nationCount: 6, maxTurns: 16 });
    const [attacker, defender, ally] = Object.keys(world.nations);
    const relKey = [attacker, defender].sort().join("::");
    world.relations[relKey].tension = 70;
    world.nations[attacker].security.combatPower = 95;
    world.nations[defender].security.combatPower = 35;
    world.nations[ally].security.combatPower = 30;
    world.blocs.push({
      id: "def_1",
      name: "Hiệp Ước Lá Chắn",
      type: "defensePact",
      founderId: defender,
      memberIds: [defender, ally],
      treasury: 10,
      embargoTargets: [],
    });

    const defTreasuryBefore = world.nations[defender].resources.treasury;
    const next = resolveWorldTurn(world, {
      [attacker]: { nationId: attacker, militaryCampaign: { targetNationId: defender, type: "borderCampaign" } },
    });

    expect(Object.keys(next.nations[attacker].regions)).toHaveLength(5);
    expect(Object.keys(next.nations[defender].regions)).toHaveLength(5);
    expect(next.concessionPacts.length).toBe(1);
    expect(next.nations[defender].resources.treasury).toBeLessThan(defTreasuryBefore);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/shared/tests/tradeBlocConflict.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `conflictAndEspionage.ts`, `tradeAndBlocs.ts`, `eventResolver.ts`, and `resolveWorldTurn.ts`**

Ensure strict determinism by sorting all nation IDs alphabetically before every step:
1. Resolve unresolved dilemma choices (defaulting missing choices to option index `0` so timed-out rooms never crash) + apply domestic orders (`applyDomesticOrders`).
2. `resolveEspionage`: `probeIntel`, `agitateBorder`, `stealTech` (`defensePact`/`grandAlliance` members share counter-intel bonus `+15`).
3. `resolveMilitaryCampaigns`: validates `tension >= 45` & `politicalCapital >= 12`; computes attacker effective power (`combatPower * armsLogistics * loyaltyFactor`) vs defender (`combatPower * 1.1 + defensePactAlliesContribution`). On `borderCampaign` win: transfers `15–30` billion reparation, creates 4-quarter `ConcessionPact` (`20%` export resource tribute at `0` cost + `0%` one-way tariff), `+6` attacker `territory`, `-15` defender `stability`, `-12` defender `approval`, zero region transfer. On attacker failure: `-12` `diplomacy`, `-10` `approval`, `+15` `coupRisk`. On `navalBlockade` win: adds target to `blockadedNations` (halves non-bloc trade deliveries & triggers `+80%` spot market emergency penalty).
4. `resolveBlocsAndTrade`: processes bloc creation/join/collective embargo votes enforcing max 1 `tradeBloc` + 1 `defensePact` (or 1 `grandAlliance`), freezes deals under bilateral or collective embargo, delivers `ConcessionPact` tributes first, prorates active `TradeDeal` exports when exporter net supply is insufficient, applies `0%` tariff & `+15%` trade value bonus inside `tradeBloc` / `grandAlliance`, and fills remaining shortages from the Global Spot Market (`+35%` normal markup, `+80%` if embargoed by `>= 3` nations or in `blockadedNations`, leaving residual unmet `shortage` when severely isolated/bankrupt).
5. `resolveDomesticEconomy` & `resolvePoliticsAndScoring`.
6. Advance `calendar` (`turn + 1`, quarter/year rollover, check `turn > maxTurns && !endlessMode` -> `isFinished = true`) and draw 1–2 seeded dilemma cards per nation from `EVENT_CATALOG` respecting `cooldowns` and trigger predicates.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/shared/tests/tradeBlocConflict.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/shared
git commit -m "feat(shared): implement blocs, bilateral trade market, border conflicts, and simultaneous turn pipeline"
```

---

### Task 4: AI `BotController` for Non-Human & Caretaker Nations

**Files:**
- Create: `packages/shared/src/ai/botController.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/tests/botController.test.ts`

**Interfaces:**
- Consumes: `WorldState`, `NationTurnOrders`, `DiplomaticProposal`, `computeCommodityBalance`, `resolveWorldTurn` from Tasks 1–3.
- Produces:
  - `generateBotTurnOrders(world: WorldState, nationId: string): NationTurnOrders`
  - `generateBotDiplomaticProposals(world: WorldState, nationId: string): DiplomaticProposal[]` (proactive bilateral trade offers & counter-bloc invites)
  - `evaluateProposalForBot(world: WorldState, botNationId: string, proposal: DiplomaticProposal): { accepted: boolean; reasonVi: string }`

- [ ] **Step 1: Write failing AI simulation tests in `packages/shared/tests/botController.test.ts`**

```typescript
import { describe, expect, it } from "vitest";
import {
  createInitialWorld,
  evaluateProposalForBot,
  generateBotDiplomaticProposals,
  generateBotTurnOrders,
  resolveWorldTurn,
} from "../src/index.js";

describe("Task 4: BotController AI Archetypes & Full Match Stability", () => {
  it("runs a full 16-turn 8-nation match with bots proposing trades and zero NaN values", () => {
    let world = createInitialWorld({ seed: 777, nationCount: 8, maxTurns: 16 });
    let totalProposals = 0;
    for (let t = 0; t < 16; t++) {
      const orders: Record<string, ReturnType<typeof generateBotTurnOrders>> = {};
      for (const id of Object.keys(world.nations)) {
        totalProposals += generateBotDiplomaticProposals(world, id).length;
        orders[id] = generateBotTurnOrders(world, id);
      }
      world = resolveWorldTurn(world, orders);
    }
    expect(world.calendar.isFinished).toBe(true);
    expect(totalProposals).toBeGreaterThan(0);
    for (const n of Object.values(world.nations)) {
      expect(Number.isNaN(n.macro.gdp)).toBe(false);
      expect(Number.isNaN(n.resources.treasury)).toBe(false);
      expect(Number.isNaN(n.macro.nationalScore)).toBe(false);
    }
  });

  it("accepts mutually beneficial trade proposals for deficit commodities and rejects underpriced exports", () => {
    const world = createInitialWorld({ seed: 333, nationCount: 6, maxTurns: 16 });
    const [botId, playerId] = Object.keys(world.nations);
    world.nations[botId].commodities.energy.supply = 40;
    world.nations[botId].commodities.energy.demand = 15;

    const fair = evaluateProposalForBot(world, botId, {
      id: "prop_1",
      type: "tradeDeal",
      fromNationId: playerId,
      toNationId: botId,
      deal: { exporterId: botId, importerId: playerId, commodity: "energy", quantityPerTurn: 10, unitPrice: 2.0, durationTurns: 4 },
    });
    const ripoff = evaluateProposalForBot(world, botId, {
      id: "prop_2",
      type: "tradeDeal",
      fromNationId: playerId,
      toNationId: botId,
      deal: { exporterId: botId, importerId: playerId, commodity: "energy", quantityPerTurn: 10, unitPrice: 0.3, durationTurns: 4 },
    });
    expect(fair.accepted).toBe(true);
    expect(ripoff.accepted).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/shared/tests/botController.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `botController.ts`**

Implement the 4 distinct AI archetypes (`merchant`, `hawk`, `reformer`, `opportunist`) without resource cheats:
- Resolves dilemma cards according to archetype preference weights, rebalances taxes/budgets when `deficitStreak >= 2` or `approval < 42`, invests in low-control regions, matches its top surplus commodity with foreign nations suffering a deficit in that commodity to emit `DiplomaticProposal`s, evaluates incoming player trade/bloc proposals against `worldMarket.basePrices` and bilateral `relation`/`tension`, and proposes or joins a counter-bloc when a rival bloc controls `>= 40%` of world nations.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run packages/shared/tests/botController.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/shared
git commit -m "feat(shared): add 4-archetype BotController for AI and provisional nations"
```

---

### Task 5: Authoritative Multiplayer Server (`apps/server`) with Room Codes, Timers, Reconnect & JSON Snapshots

**Files:**
- Create: `apps/server/package.json`
- Create: `apps/server/tsconfig.json`
- Create: `apps/server/src/roomManager.ts`
- Create: `apps/server/src/server.ts`
- Create: `apps/server/src/index.ts`
- Test: `apps/server/tests/multiplayerRoom.test.ts`

**Interfaces:**
- Consumes: `@quoc-gia/shared` (`createInitialWorld`, `resolveWorldTurn`, `generateBotTurnOrders`, `generateBotDiplomaticProposals`, `evaluateProposalForBot`, `serializeWorldSave`, `parseAndValidateSaveFile`, `ClientMessage`, `ServerMessage`).
- Produces:
  - `createGameServer(options: { port: number; snapshotDir: string; staticDir?: string; tickIntervalMs?: number }): Promise<{ port: number; close: () => Promise<void>; roomManager: RoomManager }>`
  - HTTP routes: `GET /api/health`, static SPA serving from `staticDir` when present.
  - WebSocket endpoint `/ws` handling `ClientMessage` discriminated union:
    - `create_room` (`displayName`, `nationCount: 6|8|10`, `maxTurns: 16|32`, `turnTimerSeconds`)
    - `restore_room_from_save` (`displayName`, `rawSaveJson`)
    - `join_room` (`roomCode`, `displayName`, `reconnectToken?`, `preferredNationId?`)
    - `customize_nation` (`nationId`, `setupPatch`)
    - `start_match` (Host only; unclaimed nations stay `isBot: true`)
    - `submit_orders` (`orders: NationTurnOrders`, `ready: boolean`)
    - `send_proposal` / `respond_proposal` (live mid-turn bilateral trade deals & bloc invites; AI responds automatically, human target gets instant notification)
    - `send_chat` (`channel: "global" | "bloc" | "direct"`, `targetId?`, `text`)
    - `export_room_save` (Host receives `room_save_exported` with valid `WorldSaveFile` JSON string)

- [ ] **Step 1: Scaffold `apps/server` and write failing WebSocket integration tests in `apps/server/tests/multiplayerRoom.test.ts`**

Include tests covering:
1. Creating an 8-nation room (6-char uppercase code), 2 humans joining & customizing nations, starting match (remaining 6 run as AI), live mid-turn `TradeDeal` proposal & acceptance between Player 1 and Player 2, both marking ready -> turn resolves to Turn 2.
2. Reconnect via `reconnectToken` after socket disconnect without losing nation seat or submitted orders.
3. Turn countdown timer expiring while Player 2 is AFK with an unresolved dilemma -> server auto-resolves turn without hanging, increments `missedTurnsStreak`, and hands seat to AI caretaker after 2 consecutive timeouts until Player 2 reconnects.
4. Host exports room `.json`, server shuts down, a fresh server instance starts and Host sends `restore_room_from_save` with **only 1 human** returning (fewer players than original) -> match resumes cleanly at Turn 2 with formerly-Player-2's nation smoothly controlled by AI, plus disk snapshot auto-recovery from `snapshotDir`.

- [ ] **Step 2: Install `ws` & `@types/ws`, run test to verify it fails**

Run: `npm install` then `npx vitest run apps/server/tests/multiplayerRoom.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `roomManager.ts`, `server.ts`, and `index.ts`**

Ensure security & anti-cheat invariants:
- Redact secret fields of rival nations (e.g., exact `coupRisk`, rival covert spy orders, and rival private bloc chat) when projecting `ServerMessage` `room_state` to each connected player unless probed by espionage!
- Write atomic disk snapshots (`<roomCode>.tmp` -> `<roomCode>.json` inside `snapshotDir`, defaulting to `data/rooms`) after every room start and turn resolution, and reload existing room snapshots on server boot.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run apps/server/tests/multiplayerRoom.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json apps/server
git commit -m "feat(server): add authoritative 6-10 nation WebSocket server with timers, reconnect, and JSON room restore"
```

---

### Task 6: Frontend Foundation, Dual-Save (`IndexedDB` + `.json`), Web Audio & Unified Offline/Online Store (`apps/web`)

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/index.html`
- Create: `apps/web/public/manifest.webmanifest`
- Create: `apps/web/public/sw.js`
- Create: `apps/web/src/styles.css`
- Create: `apps/web/src/storage/saveRepository.ts`
- Create: `apps/web/src/audio/soundEffects.ts`
- Create: `apps/web/src/network/wsClient.ts`
- Create: `apps/web/src/store/useGameStore.ts`
- Create: `apps/web/src/components/HomeAndLobby.tsx`
- Create: `apps/web/src/components/SaveManagerModal.tsx`
- Test: `apps/web/tests/saveAndStore.test.ts`

**Interfaces:**
- Consumes: `@quoc-gia/shared` engine & schema functions, Task 5 WebSocket message protocol.
- Produces:
  - `saveRepository`: `saveToSlot(slotId: string, save: WorldSaveFile): Promise<SaveSlotMeta>`, `listSaveSlots(): Promise<SaveSlotMeta[]>`, `loadFromSlot(slotId: string): Promise<WorldSaveFile | null>`, `deleteSaveSlot(slotId: string): Promise<void>`, `exportSaveToJsonString(save: WorldSaveFile): string`, `importSaveFromJsonString(raw: string): ReturnType<typeof parseAndValidateSaveFile>`
  - `soundEffects`: `playSfx(kind: "stamp" | "paper" | "trade" | "crisis" | "turn"): void`, `setAudioMuted(muted: boolean): void`, `isAudioMuted(): boolean`
  - `useGameStore`: unified Zustand store managing `mode` (`"menu" | "offline" | "online-lobby" | "online-playing"`), `world`, `myNationId`, `isSandboxModified`, `draftOrders`, `selectedForeignNationId`, `mapMode` (`"world" | "domestic"`), `activeTab`, `chatMessages`, `onlineRoomMeta`, plus actions `startOfflineMatch`, `endOfflineTurn` (runs bots + `resolveWorldTurn` + `IndexedDB` `autosave`), `saveManualSlot`, `loadSaveObject`, `connectOnlineRoom`, `restoreOnlineRoomFromJson`, `submitOnlineTurn`, `sendProposal`, `respondProposal`, `sendChat`.
  - `<HomeAndLobby />` & `<SaveManagerModal />` components (including collapsible *"Địa chỉ Máy chủ Tùy chỉnh (Nâng cao)"* field in Online Lobby).

- [ ] **Step 1: Scaffold `apps/web` and write failing Dual-Save & Store tests in `apps/web/tests/saveAndStore.test.ts`**

Use `fake-indexeddb/auto` in Vitest to test:
1. `saveRepository` saving `autosave` + up to 10 manual slots in `IndexedDB`, listing sorted metadata, loading back identical `WorldState`, and deleting slots.
2. Exporting `.json` string, hand-editing `treasury` in the JSON, importing via `importSaveFromJsonString` into `useGameStore.getState().loadSaveObject(...)` -> store enters `"offline"` mode with `isSandboxModified === true`, and importing corrupt JSON sets `errorBannerVi` without throwing.
3. Starting an Offline 8-nation match in `useGameStore`, queuing tax/policy/trade orders, calling `endOfflineTurn()` -> advances to Turn 2, runs AI proposals/orders, and writes `autosave` into `IndexedDB`.

- [ ] **Step 2: Install frontend dependencies & run test to verify it fails**

Run: `npm install` then `npx vitest run apps/web/tests/saveAndStore.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `saveRepository.ts`, `soundEffects.ts`, `wsClient.ts`, `useGameStore.ts`, `HomeAndLobby.tsx`, `SaveManagerModal.tsx`, and PWA files**

Ensure `wsClient.ts` computes default WS URL from `window.location` (`ws:`/`wss:` + current host + `/ws`, falling back to `ws://localhost:4500/ws` during Vite dev on port `5173`), persists `reconnectToken` + `lastRoomCode` in `localStorage` for seamless F5 recovery, and downloads `.json` files named `<slug-ten-quoc-gia>-nam-<Y>-quy-<Q>.json`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run apps/web/tests/saveAndStore.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json apps/web
git commit -m "feat(web): add IndexedDB + JSON dual-save repository, Web Audio synth, unified store, and lobby UI"
```

---

### Task 7: Dual Interactive SVG Maps (6–10 Nation World Map & 5-Region Domestic Map) & Quarterly Briefing Modal

**Files:**
- Create: `apps/web/src/components/TopCommandBar.tsx`
- Create: `apps/web/src/components/WorldAndDomesticMap.tsx`
- Create: `apps/web/src/components/BriefingAndOutcomeModal.tsx`
- Test: `apps/web/tests/mapAndUi.test.tsx`

**Interfaces:**
- Consumes: `useGameStore`, `soundEffects`, `@quoc-gia/shared` types.
- Produces:
  - `<TopCommandBar />`: Nation flag SVG, Nation name, Year & Quarter badge, Online countdown clock (`MM:SS`), Treasury, GDP & growth delta, Political Capital, Stability, Approval, Sandbox badge (if modified JSON), Save Manager trigger, Audio toggle, and *"Kết thúc Quý"* / *"Đã Sẵn Sàng (X/Y)"* button.
  - `<WorldAndDomesticMap />`:
    - Toggle between **Bản đồ Khu vực (6–10 Quốc gia)** and **Bản đồ Nội địa (5 Vùng miền)** + color lens selector (*Liên minh / Phe phái*, *Kinh tế GDP*, *Độ Ổn định*).
    - Regional World SVG renders all 6/8/10 nation territories, capital stars, animated dashed SVG curves for active `TradeDeal` cargo flows, pulsing red border markers for active `borderCampaign` / `navalBlockade`, and selects foreign nation on click.
    - Domestic SVG renders the player's 5 regions colored by `control` / `discontent` with specialty commodity icons and 1-click regional investment / pacify actions.
  - `<BriefingAndOutcomeModal />`:
    - Start-of-quarter *Nhật báo Quốc gia* headlines, last-quarter fiscal & trade summary, and interactive **Dilemma Event Cards** requiring player choice before ending the quarter.
    - Victory / Early Collapse / Final Turn 6–10 Nation Ranking Scoreboard with *"Xuất File Lưu Kỷ Niệm (.json)"* and *"Tiếp tục Chế độ Vô tận (Endless)"* action.

- [ ] **Step 1: Write failing component render & interaction tests in `apps/web/tests/mapAndUi.test.tsx`**

Test with `@testing-library/react` + `jsdom`:
1. `<WorldAndDomesticMap />` renders exact polygon count for 6, 8, and 10 nation worlds, toggles cleanly to the 5-region domestic view, and clicking a foreign nation selects `selectedForeignNationId` in `useGameStore`.
2. `<BriefingAndOutcomeModal />` renders active dilemma cards in `nation.events.hand` and clicking an option records the decision in `draftOrders.eventChoices`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run apps/web/tests/mapAndUi.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `TopCommandBar.tsx`, `WorldAndDomesticMap.tsx`, and `BriefingAndOutcomeModal.tsx`**

Style with the *Command Room Dark Slate (`#0f172a` / `#1e293b`) + Gold (`#f59e0b`) & Crimson (`#dc2626`)* government command aesthetic, high-contrast Vietnamese typography, and touch-friendly tap targets for mobile viewports.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run apps/web/tests/mapAndUi.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web
git commit -m "feat(web): build dual interactive SVG maps, top command bar, and quarterly briefing modal"
```

---

### Task 8: 6-Pillar Governance Tabs, Trade & Alliance Exchange, Diplomacy Chat & Full-Stack Build Verification

**Files:**
- Create: `apps/web/src/components/GovernanceTabs.tsx`
- Create: `apps/web/src/components/DiplomacyChatDrawer.tsx`
- Create: `apps/web/src/App.tsx`
- Create: `apps/web/src/main.tsx`
- Modify: `package.json` (add root `build`, `start`, `dev`, and `test` scripts)
- Modify: `apps/web/tests/mapAndUi.test.tsx` (add GovernanceTabs & Trade Deal proposal flow tests)

**Interfaces:**
- Consumes: `useGameStore`, `TopCommandBar`, `WorldAndDomesticMap`, `BriefingAndOutcomeModal`, `HomeAndLobby`, `SaveManagerModal`.
- Produces:
  - `<GovernanceTabs />` with 5 responsive tabs (sidebar/drawer on Desktop, bottom nav bar on Mobile):
    1. **Tổng quan & Báo chí:** National Score rank (`#1`–`#10`), `victoryGoal` checklist with live progress bars, macro history SVG sparklines (GDP, Approval, Treasury, Inflation), recent headlines & chronicle log.
    2. **Kinh tế & Ngân sách:** 4 tax sliders, 5 ministry budget sliders, interest rate & 3 program sliders (R&D, Chuyển dịch xanh, Phúc lợi), live projected net budget preview, Unicorn showcase, and 5-commodity domestic supply/demand/shortage bars.
    3. **Thương mại & Liên minh:** 6–10 nation commodity surplus/deficit comparison matrix, **Ký Hợp Đồng Xuất Nhập Khẩu** form (commodity, partner, quantity, unit price, duration), Incoming Proposals inbox (Accept/Reject live), Tariff slider & Embargo toggle, **Liên minh & Phe phái** panel (Found Bloc, Invite/Join, Contribute to Bloc Treasury, Collective Embargo Vote), and **Chiến dịch Biên giới / Phong tỏa Hàng hải** action panel (enabled when `tension >= 45`).
    4. **Nội các & Phe phái:** 5 Minister dossier cards (competence, loyalty, ambition, corruption + Khen thưởng / Thay thế / Thanh trừng) and 5 Faction power/approval meters + Coup Risk gauge.
    5. **Chính sách & Điệp vụ:** 24 Laws grouped by category with `politicalCapital` cost & active badges, Emergency Decree toggle, Counter-Intelligence slider, and Foreign Spy Mission launcher (`probeIntel`, `agitateBorder`, `stealTech`).
  - `<DiplomacyChatDrawer />`: Global channel, Bloc-only encrypted channel, Direct Nation-to-Nation channel, and real-time trade/conflict toast feed.
  - Root scripts: `npm test` (runs all shared, server, and web tests), `npm run build` (builds `packages/shared`, `apps/web`, and `apps/server`), `npm start` (starts `apps/server` on port `4500` serving both the built PWA and `/ws`).

- [ ] **Step 1: Add failing UI integration test for GovernanceTabs & Trade Deal proposal in `apps/web/tests/mapAndUi.test.tsx`**

Test mounting `<App />`, starting a Single-player 6-nation game from `<HomeAndLobby />`, switching through all 5 governance tabs, proposing a bilateral `TradeDeal` to an AI neighbor (verifying immediate AI evaluation response), opening `<SaveManagerModal />` to export `.json`, and advancing from Quarter 1 to Quarter 2.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run apps/web/tests/mapAndUi.test.tsx`
Expected: FAIL (`App.tsx` / `GovernanceTabs.tsx` not yet implemented).

- [ ] **Step 3: Implement `GovernanceTabs.tsx`, `DiplomacyChatDrawer.tsx`, `App.tsx`, `main.tsx`, and root `package.json` scripts**

Wire all 5 tabs, responsive mobile bottom-bar + desktop split-screen layout, keyboard/modal accessibility, and root build/start scripts so `apps/server` serves `apps/web/dist` automatically on port `4500`.

- [ ] **Step 4: Run full test suite, production build, and live server HTTP + WebSocket smoke check**

Run:
1. `npm test` -> Expected: PASS across all suites (`packages/shared`, `apps/server`, `apps/web`).
2. `npm run build` -> Expected: exit code `0` with compiled `packages/shared/dist`, `apps/web/dist`, and `apps/server/dist`.
3. Single-command server probe: start built `apps/server/dist/index.js` on ephemeral/test port, fetch `/` (`index.html`), `/manifest.webmanifest`, and `/api/health` (`200 OK`), then stop server cleanly.

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat(web): complete 6-pillar governance UI, trade & bloc exchange, diplomacy chat, and full-stack build"
```
