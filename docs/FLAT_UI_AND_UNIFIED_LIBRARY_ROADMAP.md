# Flat UI and unified Library
Owner direction, 13 December 2026. Supersedes smoked-glass styling as the default UI direction.

## Design reference
The approved conversational Library concept: dark charcoal panels, restrained thin neutral borders, square white search field, compact rectangular tabs, clear typography, grid/list controls and uniform portrait artwork. No chrome/glass decoration. Functional colour stays meaningful: yellow watched/favourite accents, red active/stop states, green server readiness. The app icon, live artwork, saved tile geometry and personal avatars are separate from control styling.

## Roadmap
| Stage | Scope | Status |
|---|---|---|
| 1 | Common flat CSS foundation, Library-local All Media/Movies/TV Shows/Collections/Favourites tabs, Watchlist action; remove standalone Movies/TV sidebar entries; keep their Windows shortcuts | Implemented in source v1.400.0; visual/runtime verification pending |
| 2 | Replace legacy All Media shelves with a single mixed, virtualised title grid; one movie per identity, one card per series, shared search and facets; preserve full season and episode hierarchy | Pending |
| 3 | Consolidate scanning, management, history, metadata, playlists and remembered view state; preserve exact legacy Go to Film/Show/Season/Episode routes | Pending |
| 4 | Apply final component system to Player, queue, Discover, Windows, Live TV, Radio, Studio, DVR, Settings, Profiles, menus and dialogs. Retire redundant glass CSS only after visual parity | Foundation applied; individual page migration and visual review pending |
| 5 | Desktop/TV/tablet keyboard, mouse and touch acceptance; check library performance, accessibility, playback, scanning and exact resume | Pending |
| 6 | Full standalone qualification, verified local install and owner acceptance | Pending |

## Non-regression requirements
Never clear or rescan the catalogue for a style change. Keep existing movie and TV records, artwork cache, favourites, watch history, exact resume, Up Next continuity, profile separation, and saved Windows arrangement. Movies/TV Windows tiles and legacy deep links remain shortcuts to Library filters. Existing destructive actions remain explicit. Do not remove media engines or codec support. No accounts or first-run downloads. Keep existing app identity and single main branch.

## Stage 1 implementation notes
The existing home shelves act as the All Media view temporarily; the actual merged grid requires stage 2. Collections and Favourites sidebar shortcuts remain compatible with saved layouts. The existing separate movie/TV rendering functions are reused behind Library tabs to avoid database migration. The common stylesheet is loaded last in Library, Player and Profiles; it does not yet guarantee pixel-identical rendering across every legacy page. Source-only anchor checks were performed; no Electron runtime/installed visual testing was available. Do not mark release ready until owner verifies.

## v1.401.0 consolidated batch
- Stage 2 source implementation: All Media renders the existing virtual grid with mixed, sorted film and series representatives. It uses the canonical identity and preferred-version APIs, retains the underlying type routes, and provides a shared grid/list choice. Continue Watching and Up Next remain available as existing separate destinations rather than extra shelves in the main Library view. Six pure grouping assertions passed in the development tool environment; matching Node fixture included, not run with Node here.
- Stage 3 source implementation: Add Folder offers a type choice from All Media; Scan Library and Full Scan cover both types; destructive scope actions remain available only within a type view. History, watchlist, cast, metadata and playlists accessible from the common toolbar. Type-specific advanced filters remain in their relevant tab. Existing navigation persistence reused; integrated regression verification pending.
- Stage 4 source implementation: priority flat component rules for legacy player controls, sliders, headers, menus, Discover, DVR tables, Studio header, Radio, Profiles and dialogs. Existing media/artwork, queue accents and native controls remain. This is a shared stylesheet migration, not a guarantee of pixel parity; individual screen acceptance and remaining legacy control overrides require runtime review.
- Stages 5–6 pending: no access to installed Ubuntu/Electron GUI or full standalone qualification in this session. No local sync requested until owner chooses to install the batch. No release-ready claim.

## v1.402.0 workspace and navigation batch
- Live TV and Radio guide controls, programme grid, DVR toolbars and tables, Studio panels and Settings controls receive flat charcoal source rules. Preserve the satellite guide geometry and gold focused programme state, status colours, media artwork, timeline and custom tile colours.
- Library tab keyboard navigation uses roving focus, arrow keys and Home/End. Watchlist stays a dialog action; remove its duplicate toolbar control. Restore Alt+1/Alt+2 and custom Movies/TV shortcuts even when the tabs are hidden. All Media empty-state folder action uses the same explicit media-kind choice as the toolbar.
- Rename the existing appearance label to Flat Charcoal without changing its stored compatibility identifier. No owner layout or catalogue migration is added.
- Ten pure tab traversal assertions passed; matching Node fixture appended. Browser layout, keyboard integration, exact navigation, media playback and full standalone validation still require execution. Do not claim pixel-identical screen acceptance before those checks. Local update remains on hold.

## v1.403.0 playback interaction
Added picture hold transport and flat directional indicator; see [Player hold transport](PLAYER_HOLD_TRANSPORT.md). Source implementation only; desktop/tablet and codec runtime acceptance pending. No local update.
