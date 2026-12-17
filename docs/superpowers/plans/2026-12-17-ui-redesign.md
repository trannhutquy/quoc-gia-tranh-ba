# UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refresh the full web UI with a cohesive Tailwind-based command-center design and richer animation without changing game logic.

**Architecture:** Keep existing Zustand store, engine, and component responsibilities. Introduce a small visual system in `styles.css` (fonts, CSS variables, keyframes, utility classes) and apply it across components. Preserve existing selectors/data-testid attributes used by tests.

**Tech Stack:** React 19, Tailwind CSS v4 (`@tailwindcss/vite`), Vite, lucide-react, Zustand.

---

### Task 1: Visual foundation

**Files:**
- Modify: `apps/web/index.html`
- Modify: `apps/web/src/styles.css`
- Modify: `apps/web/src/App.tsx`

- [ ] Add font imports (Be Vietnam Pro, Chakra Petch) and update theme color.
- [ ] Define design tokens, background atmosphere, panel/button/input styles, and keyframe animations (reveal, float, pulse, shimmer, route flow).
- [ ] Update app shell/banner styling and entrance animation.

### Task 2: Menu and lobby redesign

**Files:**
- Modify: `apps/web/src/components/HomeAndLobby.tsx`

- [ ] Rebuild hero/setup/lobby layout with new panels, typography, and CTA hierarchy.
- [ ] Restyle form controls/buttons/cards with consistent classes.
- [ ] Add subtle stagger/reveal animations and improved mobile layout.

### Task 3: In-game command UI

**Files:**
- Modify: `apps/web/src/components/TopCommandBar.tsx`
- Modify: `apps/web/src/components/WorldAndDomesticMap.tsx`
- Modify: `apps/web/src/components/GovernanceTabs.tsx`

- [ ] Restyle top bar KPIs, timer, and action buttons; keep behavior unchanged.
- [ ] Refresh map frame/lenses/inspect strip and domestic action panel; keep test ids.
- [ ] Refresh governance tabs/cards/forms with clearer hierarchy and animated active states.

### Task 4: Modals and drawer

**Files:**
- Modify: `apps/web/src/components/BriefingAndOutcomeModal.tsx`
- Modify: `apps/web/src/components/SaveManagerModal.tsx`
- Modify: `apps/web/src/components/DiplomacyChatDrawer.tsx`

- [ ] Apply consistent modal/drawer surfaces, headers, list rows, and action styles.
- [ ] Add entrance animations and improved spacing/scroll areas.

### Task 5: Verify and ship

**Files:**
- Modify: (as needed from fixes)

- [ ] Run: `npm run build --workspace=@quoc-gia/web`
- [ ] Run: `npm test`
- [ ] Run: `git status --short`
- [ ] Commit with clear message.
- [ ] Push: `git push origin main` (report auth/network issues if any).
