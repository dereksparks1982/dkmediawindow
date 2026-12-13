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
