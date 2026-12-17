# UI Redesign - Quoc Gia Tranh Ba

Date: 2026-12-17

## Goal
Redesign the web UI into a modern "strategic command" visual system with Tailwind CSS, richer animation, and better hierarchy while preserving existing game logic and store behavior.

## Direction
- Visual tone: geopolitical command room / war-room atlas. Dark navy-teal base, brass-gold primary accent, signal colors for risk/opportunity.
- Typography: Be Vietnam Pro (UI/body), Chakra Petch (display/numeric headings) loaded from Google Fonts.
- Surfaces: layered panels with subtle borders, gradient depth, soft glow, and grid/noise texture.
- Motion: staggered page reveal, panel hover lift, pulsing alerts/timer, route flow, animated bars and modal entrance. Respect `prefers-reduced-motion`.
- Layout: clearer command bar, stronger map frame, tabbed governance console with improved cards and action controls; responsive down to mobile.

## Scope
- `apps/web/index.html`: fonts/meta/theme color.
- `apps/web/src/styles.css`: theme tokens, background, keyframes, reusable utility classes.
- `apps/web/src/App.tsx`: app shell/banner layout.
- `apps/web/src/components/*`: full visual refresh (Home/Lobby, TopCommandBar, Map, GovernanceTabs, Briefing modal, Save modal, Diplomacy drawer). Keep data-testid hooks and store wiring intact.

## Non-goals
- No gameplay rule changes.
- No store/network/schema changes except harmless UI state usage already present.
- No new runtime dependencies.

## Verification
- `npm run build --workspace=@quoc-gia/web`
- `npm test`
