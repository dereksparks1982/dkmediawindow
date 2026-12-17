# START HERE — DK Media Window continuation checkpoint

## 1.432.0 — Remove Summary view

Owner rejected the additional Summary view. Remove its button, card description rendering and styles only. Retain original Grid/List controls and facts, mapping any stored Summary selection to List without disturbing the other sections. Preserve 1.431.0 library shelves, scan toolbar, browsing and poster sizing. Focused checks; installed acceptance pending. Owner requested local update.

## 1.431.0 — Library discovery and management toolbar

Move Add Folder, Scan/Stop Scan, Full Scan and dedicated folder controls to upper browse toolbar. Keep Continue Watching and Up Next first, independent All Media/Movies/TV folds. Add collapsed, per-profile optional recommendations (recent admission/release/airdate, start, rediscover, rating, director, genre, saved collection) with hide/reorder. Exact admission timestamps only for newly indexed records, no inferred legacy dates; actual provider dates where available. Add poster sizing, summary view, folder/season/episode/version browser and filtered playlist drafts in current or shuffled order; no forced playback queue replacement or autoplay changes. Existing advanced filters and smart collections retained. Source checks: 25 section + 21 integrity + 20 discovery assertions; Chromium unavailable. Installed acceptance pending, owner requested local update. Continue VLC and metadata priorities.

## 1.430.0 — Collapsible Library sections

Owner clarified that All Media remains first, with independent collapsible Movies and TV Shows sections beneath on the same Library page. Reuse the existing edition-aware catalogue representatives, virtual grids, title search, separate card/list settings and show/season navigation. Folds persist independently; initially combined All Media collapsed and Movies/TV open to avoid a duplicated wall. Restore Continue Watching and Up Next in that order above All Media using existing history and recommendation paths, and fix Windows sidebar label colour to white. Keep existing category tabs, sidebar, Windows tiles, controls and favourites unchanged. Source and focused checks; installed visual acceptance pending. Owner requested local update. Continue VLC and metadata priorities.

## 1.429.0 — Library scan integrity

Owner reports Dexter vanished after switching to Live TV. Scan omissions alone no longer set missing; independently confirm absent files, revalidate current catalogue fingerprint in the write transaction, and restore previously false-missing/unavailable unchanged paths before scan using the existing host evidence route. Automatic scan launch rechecks Live TV/DVR route. Preserve exact title search, series identity, viewing history and layout. Isolated regression checks; owner installation and actual Dexter recovery pending. No local update. Continue VLC and metadata priorities after correction.

## 1.428.0 — Full TV descriptions

Remove the one-line clamp in flat-ui.css for series and season summaries; allow natural wrapping and preserve compact margins and empty-summary hiding. Existing movie/episode detail dialog text path unchanged. Cache version and development stamp updated. Installed visual acceptance pending. Owner requested local update.

## 1.427.0 — Live TV and Radio tile startup

Owner reports both tiles eventually appear but take too long. Radio has its own scheduling opportunity rather than waiting for three unrelated artwork requests; optional source and logo waits are bounded. TV local/antenna/catalogue queries run concurrently, hardware discovery is bounded, and failed or missing preview grants retry promptly. Keep saved layouts, enabled state, hover hold, normal rotation, and current fallback art. No local update. Real channel/installed startup timing pending.

## 1.426.0 — Legacy native audio admission

Existing native local audio preview now admits DSF, DSDIFF, Musepack SV7/SV8 and XM 1.04/IT/S3M/tagged MOD through bounded header checks and the existing no-follow regular descriptor boundary. No new decoder, default route, layout or dependencies. Header/dispatch fixtures are not decode qualification; actual private LibVLC plugin support and output pending. Continue VLC priority toward 31 December. No local update.

## 1.425.0 — Optical seek and repeat title guard

Continuous optical seek, jumps and A–B commands bind the displayed title, including slider pointer-down identity; native IPC validates payloads and worker rejects changed titles before execution. Direct file commands unchanged. No layout or dependency change. Isolated host/source checks; Python runtime and real DVD/Blu-ray acceptance pending. No local update. Continue VLC priority toward 31 December.

## 1.424.0 — VLC priority and native repeat identity

Owner targets VLC parity by the end of 2026; prioritize remaining VLC work, maintain existing metadata workstream and release gates. Native gapless A–B commands now require exact source/epoch; transitions retire stale seek, skip, chapter, stream and repeat controls without layout changes. Keep current controls and dependencies. Isolated regression checks; installed native audio/physical output and remaining parity qualification pending. No local update.

## 1.423.0 — Missing episode names and native audio skip identity

Extend explicit canonical episode repair to genuinely blank unlocked names, retaining populated titles, manual locks and current playback state. Validate parent provider ID namespace and preserve explicit order in shadow snapshots. Native gapless queue relative skips now carry exact track identity and transition epoch; refuse stale requests. No layout, dependencies or default metadata routing changes; no local update. Isolated checks; installed/live acceptance pending. Continue VLC and metadata priorities.

## 1.422.0 — Episode detail repair and Teletext recovery

Existing canonical metadata bridge now supports explicit cache preview and opt-in missing episode description/runtime repair with guarded parent series and source snapshot. Never replace title, identity, artwork, history or locks; exclude manual-match and alternate-order episodes. Teletext validates all data-unit bounds before cache mutation, drops conflicting repeated continuity counters and retains exact retransmissions. No UI/default routing changes, no local update. Source and isolated fixture checks; real Electron IndexedDB, provider and broadcast qualification pending. Continue VLC and metadata priorities.

## 1.421.0 — Housekeeping and responsiveness

Owner reports sluggish buttons; no features or layout changes authorized. Index legacy resume history once per Discover/series pass; preserve durable/current and unambiguous legacy queue-match rules while removing allocations; retain queued Discover refreshes; serialize history refreshes; coalesce observer-driven sidebar layout passes and skip unchanged static tile text. Source syntax and isolated equivalence checks; real Electron responsiveness not measured. Keep approved 1.420.0 layout and 12px sliders, no local update. Continue maintenance only on explicit direction.

## 1.420.0 — Restore additional buttons beneath primary controls

Owner rejected the detached black popup introduced in 1.418.0. Restore in-flow second grid row within the shared transparent overlay, below the main buttons, hidden when More is closed. Single-row primary layout and owner-approved 1.419.0 12px tracks, thumbs and all playback actions unchanged. Source scope checked; installed visual acceptance pending. No local update. Continue VLC and metadata priorities.

## 1.419.0 — Subtle player track refinement

Owner requested only a little more thickness. Active seek and volume track/progress height 11px to 12px (+1px); Chromium desktop/touch thumb margins adjusted by 0.5px to preserve centering. No changes to thumb sizes, colours, bar lengths, buttons, playback or other layouts. Canonical stylesheet overlay and cache version; native title and gate stamped. Source scope checked; installed visual acceptance pending. No local update. Continue VLC and metadata priorities.

## 1.418.0 — Series removal, compact header, true floating player and single-row controls

Owner requested all pending fixes in one build. Stop/drain active scan before series removal with maintenance lock; preserve native confirmation, path validation and uncertain/disconnected records. Confirm missing indexed paths after complete scans. Compact TV episode header: existing actions in More, titles and season/watched controls visible. Native standalone Float reparents same WebContentsView to independent always-on-top BrowserWindow; titlebar moves/resizes, close docks, main minimize independent; navigation docks. Primary buttons remain on one row, advanced controls use a popup. Seek and volume tracks are 11px (previously 7px); keep original thumb sizes and center them on tracks. Keep approved white/gold controls and 1.417.0 profile image containment. Source checks only; Linux Wayland/Electron floating continuity and visual acceptance pending.

## 1.417.0 — Never crop profile artwork

Owner reports recurring profile image cropping at caption. Separate bounded artwork/caption grid tracks; contain complete image or SVG, no label overlap or gradient scrim. Short/list use side-by-side tracks. Keep both identifying labels, exact outer tile dimensions, all other tiles and player untouched. 18 isolated Chromium fixture cases passed across six aspect ratios and three art types; installed application acceptance pending.

## 1.416.0 — Flat three-pane Windows icon everywhere

Owner approved exact white three-pane icon: two square panes stacked left, tall pane right, straight edges, no play triangle or glass. Replace active Windows/sidebar/player navigation glyphs, application PNG/ICO and Windows fallback artwork; retain archived historical theme files. Include icon assets in runtime overlays and refresh only DK Media Window launcher on explicit Linux update, preserving application ID and existing dock order. No other UI or playback change. Source/raster checks; installed desktop appearance pending.

## 1.415.0 — Larger flat glyphs and animal icons

Owner asks to remove glass animals and enlarge the generic navigation glyphs. Cat/Fox/Elephant preset IDs remain identical but now return flat white vector icons on charcoal; custom JPEGs and other presets preserved. Existing Windows and sidebar glyphs scale to available content space without changing tile sizes or labels; live media and Today faces untouched. Generic Profiles cat uses the same silhouette. Preserve coloured server status. v1.413.0 compact player is owner-passed and protected; v1.414.0 flat workspace finish included. Source and isolated avatar checks; installed graphical acceptance pending.

## 1.414.0 — Application-wide flat finish

Owner passed v1.413.0 and requested flat styling across remaining workspaces. Shared prioritized finish removes decorative gloss and faceted borders from ordinary chrome, preserves selected Windows hue, replaces static sidebar glass faces with existing plain vector glyphs, keeps live media faces and server status. Includes Profiles, Today and Studio image compressor. No geometry, playback or state changes; accepted player overlay, sliders, app bars and queue remain protected. Source scope checks; installed graphical acceptance pending. Continue VLC and metadata priorities.

## 1.413.0 — Owner-approved compact player overlay

After reverting the earlier unapproved draft, owner explicitly approved the three-group playback layout: volume left, transport centered, repeat/fullscreen/open/More right; existing advanced controls expand on demand. One translucent charcoal overlay, existing seek/volume finish and white button outlines preserved. Compact 38px desktop buttons and 48px touch buttons; narrow overlay wraps without moving video. Existing player actions, auto-hide, queue, buffering, app bars, library and DK MIKRO unchanged. Structural and isolated interaction checks only; installed graphical acceptance pending. Continue VLC and metadata priorities.

## 1.412.0 — Scrollable series queue

Owner requests wheel browsing backward and forward through the complete available current series, spanning seasons. Reconcile catalogue-only cards into the existing queue display while leaving real queue and EOF policy intact. Exact active card and immediate queued successor retain their controls; other episodes open through existing library playback route, shared series art and independent favourites/navigation. Center active on episode change; retain manual scroll on redraw. Discover has its own scroll region. Ordering and JS syntax checks only; Electron scroll/selection, art and installed acceptance pending. Continue VLC and metadata priorities.

## 1.411.0 — Solid white slider knobs

Owner viewed the new playback controls and requests solid white, not transparent, seek and volume knobs. Only the two thumb background values change, covering regular and hover states in Chromium and Firefox. Keep transparent square buttons, white app-bar dividers, existing thumb dimensions, gold track fills and buffering behavior unchanged. Source scope checks passed; installed visual verification pending. Continue VLC and metadata priorities.

## 1.410.0 — Player app-bar separators

Owner requests a thin white divider between each visible top and bottom player app-bar button, without outer border. CSS-only scoped separators follow the actual visible button sibling order, preserve existing dark backgrounds, button sizes, spacing, icons and custom layouts. The v1.409.0 transport/knob rules are untouched. Owner reports the v1.408.0 delayed-resume percentage indicator now appears as intended; preserve it. Source scope checks passed; installed visual acceptance pending. Continue VLC and metadata priorities.

## 1.409.0 — Clear-outline player controls

Owner supersedes smoked-glass transport and knob appearance: transparent square white-outline playback buttons with centred original glyphs; circular white-outline transparent seek and volume knobs. Preserve gold progress, slider lengths, touch dimensions, semantic states, separate radio mini-player, menus, and playback logic. Scoped flat-priority stylesheet override; existing runtime overlay paths unchanged. Source scope assertions passed; installed visual acceptance pending. Next: verify in regular and fullscreen player and tablet density; continue VLC and metadata priorities.

## 1.399.0 — Dedicated Discover

Windows tile and sidebar, clickable queue heading and suggestion context menu open shared Discover page. Reuses native Player view, one local low-resolution hover preview, explicit audio audition mutes main WebContents without pausing and restores audio. Existing library pool and cache. Source syntax and route checks only; native rendering, audio handoff, preview lifetime and installed acceptance pending. Local update on hold.

## 1.398.0 — Queue highlight, auto-hide and shared artwork

Candy-red glass only on the current queue card; white text and Now Playing indicator. Paused video hides after 3 seconds, playing defaults to 6; hidden fullscreen queue/menu flags no longer block the timer. Player Discover and real queue can request the existing Library artwork pipeline with bounded, deduplicated requests and shared cached blobs. Windows Discover also uses the same Library fallback. Local poster/verified provider lookup stays under existing rules; no new dependency. Automatic next-episode resolution retries on real playback events. Source checks only; installed timing, card styling, artwork and next-episode acceptance pending.

## 1.397.0 — Unified Discover and player queue

Shared local pool with profile-aware TV episode resolution and seeded rotation. Owner rejected the first compact cards. Same-version correction uses existing white queue classes, actual next-episode queue insertion without interrupting current playback, stable keyed Discover cards, portrait cache/Primary fallback, and no body-class-triggered artwork redraw. Existing EOF countdown/confirmation remains authoritative. Original 10 pure engine checks passed; correction source checks only; Electron layout, real artwork and installed verification pending. Continue VLC and metadata priorities.

## 1.396.0 — Optical chapter guard and gapless diagnostics

Guard continuous optical chapter requests against title changes in renderer, host and LibVLC worker. Clear stale authored descriptions. Gapless maintainer harness now reports individual encoded track lengths and boundaries, rejects compensated length errors, and includes AAC/M4A. No new runtime dependency. Physical audio, installed optical playback and packaged verification remain open.

## 1.395.0 — Library search field styling

Scoped CSS to the existing #dkCinemaSearch input; square corners, flat white fill, regular text and placeholder, neutral border, text cursor and visible keyboard focus. Existing dimensions, search behaviour, filter buttons and layout unchanged. Source checks only; installed visual acceptance pending. Continue the previous VLC and metadata priorities.

## 1.394.0 — Subtitle import, mixed-track conversion and VLC module triage

External USF text now opens from the picker or alongside a video. Only the first group with supported text is imported. Styling, referenced images, effects and embedded USF remain open. MKV conversion copies compatible tracks and converts other supported text tracks individually to SubRip. Plain-text conversion can lose formatting. Explicit stream copy stays unchanged.

The 496-ID inventory now has 227 partial, 202 research and 67 platform-specific entries, with zero verified in the ledger. Reviewed the final 190 against VideoLAN 3.0.24 modules/MODULES_LIST (same blob as the pinned baseline). Of these, 174 are research tasks grouped by subsystem, 14 are platform or processor specific and two have partial implementation. Research evidence points to review targets, not demonstrated functionality. The capability audit remains open.

Node mapping checks covered 19 text codecs. System FFmpeg preserved both captions and their timing in a generated mixed MOV text/SubRip MKV. USF fixture passed under Node with a Python XML DOM adapter. Browser, installed payload and real media qualification remain pending. Next prioritize continuous disc navigation and gapless output verification.

## 1.393.0 — Explicit movie repair route and track-bound seek
Native evidence bridge connects verified cache/refresh to guarded movie database transactions via explicit maintainer command; default cache-only dry run, separate refresh/apply opt-ins, bounded and cancellable. No automatic migration or layout change. Native absolute audio seeks carry original track source and transition epoch; reject stale identity and beyond-duration positions. 8 bridge and 9 seek checks passed in isolated mocks. Real provider, Electron/IndexedDB and installed playback qualification pending. Next: qualify explicit movie route and extend episode/artwork adapters.

## 1.392.0 — Guarded movie catalogue transaction and queue startup identity
Added first write-side movie metadata transaction boundary, scoped local expiring token, current row/art/source revalidation, missing-field-only detail updates and preservation of playback/profile state. Native plans expire; no native-to-renderer bridge or automatic caller yet. Artwork and episode transactions remain gated. Native queue startup checks exact inherited descriptor order, current source and transition epoch before unpausing. 14 mock transaction and 9 startup identity checks passed; real IndexedDB, live provider, native playback and installed acceptance pending. Next: connect explicit native evidence to the guarded transaction and qualify on Ubuntu.

## 1.391.0 — Repair plans and shuffle acknowledgement recovery
Native-only exact cache repair planning and snapshot revalidation, canonical patch generation with provenance and manual locks. No catalogue mutation, layout change or default migration. Native shuffle state marked uncertain if acknowledgement/readback fails; explicit retry required, existing checkbox indicates indeterminate state. 17 repair and 19 queue assertions passed in isolated JavaScript. Actual filesystem, live providers, Node/Electron and installed playback still pending. Next: qualify real fixtures and implement guarded catalogue transaction adapter.

## 1.390.0 — Verified cache bridge and native queue identity
Explicit native-only warm/preview bridge between shadow engine and canonical store; exact identity, deduplication, cancellation and conflict/outage safeguards, no library mutation or default routing. Native queue selection and displayed track identity now require a verified playlist descriptor order even when shuffle is off; unavailable order disables the existing selector. 15 cache and 13 queue checks passed in isolated JS mocks; live, filesystem and installed qualification pending. Weather changes preserved. Next: qualify public fixtures and cache on Ubuntu, then controlled repair planning.

## 1.389.0 — Today weather repair
Fixed the exact Open-Meteo renderer/native allowlist mismatch for current and hourly is_day; legacy exact requests remain accepted. No broad provider permissions. Weather tile no longer shows raw IPC exceptions, expired current/hourly temperatures, yesterday's highs or stale alerts; cached forecasts expire after 24 hours and are filtered in the forecast location's timezone. 19 isolated regression checks passed with simulated URL parsing and real Intl timezone calculations; native Node URL test pending. Existing tile geometry, icons, saved city and calendar untouched. Both changed source files already listed in runtime-overrides.json. Installed Ubuntu and live provider verification pending. Continue metadata engine and VLC parity from 1.388.0 checkpoint after weather acceptance.

## 1.388.0 — Public metadata fixtures and stale native chapter protection
Explicit maintainer benchmark: `node maintenance/metadata_fixture_benchmark.cjs` (no library mutation); distinguishes failure and inconclusive provider results. Chapter controls require the selected track epoch, clear stale chapter and stream selections even if the same queue item is revisited, and reject changed tracks. 8 mocked benchmark checks and 15 isolated chapter assertions passed. Live provider, real Node and installed playback acceptance remain pending. No UI layout or default metadata routing change. Next: execute public fixture benchmark on authorised Ubuntu, then actual library sampling and verified migration.

## 1.387.0 — Batch efficiency and audio queue transactions
Bounded parent/leaf LRU, cache hit/eviction counters, canonical atomic batch reads/writes, serialised native queue controls with coalesced polling and immediate stop. 68 isolated JavaScript checks passed (14 batch, 9 queue, existing shadow and store); no real Node/filesystem batch, provider, installed or package acceptance. No live migration or UI change. Next: explicit fixture/live provider benchmark and installed playback verification.

## 1.386.0 — Explicit cross-ID enrichment and large-wave admission
IMDb/TVmaze bidirectional metadata shadow lookups, strict identity and single HTTPS show redirect; no catalogue writes. RF64/Wave64 extension and signature admission on native audio preview; actual LibVLC decoding unverified. 64 simulated metadata checks passed; native Node URL and Buffer checks added but not run here. No installation or public package. Next: run native suites, bounded public fixture/provider benchmark, then verified integration and native decode acceptance.

## 1.385.0 — Measurable metadata coverage
Comparison excludes fields belonging to a different media kind and separates provider 404s, outages and cancellations from successful responses. Strict episode evidence and real Linux cache IO verified; 13 metadata test files passed. Only metadata behaviour and version bookkeeping changed. No installation, packaged release or measured Plex parity. Next: bounded public fixture runs and an authorised same-title Plex comparison.

## 1.384.0 — Metadata persistence foundation and native repeat
Native window title and release gate stamped. Isolated canonical provider cache (16 mock checks, filesystem test pending), native repeat transactions and IPC cleanup (12 checks). No automatic cache writes, catalogue migration, installed/runtime or package verification. Next 1.385.0. AI Music remains retired from core. Owner reports retaining its ZIP and is considering a separate optional plugin; proposal only, no restoration or implementation authorised.

## 1.383.0 — Explicit library benchmark and native audio batch
Version stamped in native window title and release gate. Readonly actual entry/hierarchy/art projection, explicit native benchmark IPC with bounded batch and cancellation, privacy and merge conflict guards (10 synthetic checks). Native AAC ADTS/LOAS and audio aliases, queue ctime verification (11 synthetic checks). No automatic scan, layout change, actual live benchmark, installed test or public package. Next: actual owner-authorised benchmark, persistent canonical store, substantive VLC decoding/optical integration. Next version 1.384.0.

## Current development version: 1.382.0 (11 December 2026)

Version reconciliation: 22 substantive development batches since 1.360.0, two follow-up corrections grouped with their originating batches. Native window title and maintenance/release-gate.json synchronised; see DEVELOPMENT_VERSIONS.md. Next substantive batch must increment the version and record its contents in the same atomic commit. Owner requests larger cohesive builds, not repeated tiny commits or artificial completion claims. Actual local installation version remains unknown. Next: bounded real library sampling/benchmark entry point, metadata persistence and substantial VLC qualification/integration.

## 2026-12-11 — Actual library record mapping and broadcast/DTS native input
Metadata: native entry/hierarchy/art snapshot adapter and internal bounded comparison entry point (19 checks); manual locks, identities and history preserved. Native VLC preview adds 204-byte TS and DTS headers (16 checks). No live IndexedDB sampling, decoding, version/package or local update. Next: explicit read-only library benchmark and real runtime qualification.

## 2026-12-11 — Unidentified-media discovery and native elementary video admission
Typed title search, exact year candidate matching, ambiguity protection and read-only shadow candidate counts (16 synthetic checks). Native H.264/HEVC Annex B admission (10 checks). No auto-matching, actual network/decoder verification or package/version/local update. Next: actual library record mapping and measured shadow evaluation; native decoder qualification.

## 2026-12-11 — Shadow comparison and native track-transition guard
Internal read-only metadata benchmark (13 synthetic checks), max 32 canonical known-ID records, no automatic scan or writes. Native mpv snapshot consistency guard and renderer transition-marker handling (8 checks). Next: map actual library records to benchmark, explicit live evaluation and discovery for missing IDs; VLC installed transition testing and optical work. No version/package/local update.

## 2026-12-11 — Approved metadata endpoint binding and optical source-loss handling
Central runner now has a native host factory restricted to typed Cinemeta/TVmaze endpoints, existing request boundary and cancellation signals (17 endpoint checks). No automatic scan or new IPC. Native optical control tears down invalid source sessions (4 checks). Existing UI/data unchanged; live provider/optical runtime, installed acceptance and packaging pending. Next: controlled shadow benchmark, Stop Scan wiring and native optical testing.

## 2026-12-11 — Metadata transport runner and native LibVLC response reliability
Added injectable cancellable metadata runner (16 mock asynchronous checks) and native optical/file worker reply validation and failure teardown (12 envelope checks). No live metadata transport or installed LibVLC testing; no version or package change. Next: approved endpoint binding and shadow diagnostics; native optical integration including Wayland. Existing UI and user data unchanged.

## 2026-12-11 — Dual source batch: scheduling and playback readiness
Metadata: bounded cancellable dispatch state machine (20 checks), Cinemeta episode adapter and TVmaze reconciliation (8 checks). Still shadow-only; actual transport cancellation and live migration pending. VLC: native queue bounded concurrent readiness requests, cancellation checkpoints and stronger probe cache identity (6 checks). No installed or full runtime verification; no new dependency, UI, package/version or local update. Next: bind scheduling to actual transport with abort propagation and benchmark; continue native playback/optical integration.


## 2026-12-11 — Dual workstream source continuation
Metadata: new shadow Cinemeta/TVmaze adapters with 22 synthetic checks; explicit IDs, Unicode title/year matching, cross-ID ambiguity and episode safeguards. No live routing or new providers. VLC-C03: native mpv queue IPC frame handling, pending-command bounds and startup guards; 11 synthetic checks. Existing runtime overlay already includes codec-host.cjs. Real Node suites, live provider and mpv integration, installed acceptance and packaging pending. Next: metadata scheduling/cancellation, shadow comparison, VLC real engine integration evidence. Preserve existing programme version/layouts; no local update.


## 2026-12-11 — Metadata M1.1 transport and matching source update
TVmaze episode-by-number allowlist repaired; Retry-After handling, paced Cinemeta movie requests and strict year/ambiguity checks in metadata and artwork recovery. Existing routes remain active; candidate providers disabled. Targeted synthetic logic and syntax checks passed; real Node suite, live provider, installed/runtime acceptance and measured baseline pending. See METADATA_ENGINE_ROADMAP.md. Next: per-provider scheduling/cancellation and identity adapters, then shadow comparison. No layout changes or profile/history migration.



## 2026-12-11 — DK Metadata Engine (owner-authorised scaffold)
New independent account-free metadata aggregation workstream, [METADATA_ENGINE_ROADMAP.md](METADATA_ENGINE_ROADMAP.md). Source foundation at desktop/metadata/engine.cjs and synthetic tests at desktop/tests/metadata-engine.test.cjs; no live application migration, new dependencies or runtime packaging. Existing providers remain active. Next: transport allowlist and failure audit (TVmaze episodebynumber omission), benchmark current identity and artwork recovery, then adapters and shadow evaluation. Preserve all manual matches, profile history, layouts and Stop Scan rules. New candidate providers disabled pending access/rights/coverage checks. Continue existing VLC milestone; do not assert metadata parity or local installation.


Read this file first in any new development thread. Do not reload the full repository, long conversation history or historical handoff. Project: dereksparks1982/dkmediawindow, main only. Use targeted source ranges and compact tool outputs; build larger related batches. Owner requests British English, no redesign of approved layouts, one updater, no release notes in public README. Programme already at functional 1.0. Complete VLC parity target 2027-01-01; no advertising before VLC parity AND considerable usable Studio suite. Canonical vision: docs/MASTER_VISION_AND_ROADMAP.md. Current audit: docs/PROJECT_AUDIT_2026-12-08.md. Permanent rules: AGENTS.md. 

## Latest continuation checkpoint — 2026-12-09 09:37
- Owner approved open-eye fox and elephant (8108790c); individual assets and preset registration committed, local visual verification pending. Slider correction f036c29 restores black glass knobs and extends volume track 3px; exact local alignment pending. New profile film/TV preference onboarding is still outstanding (interrupted before commit). Resume from PROFILE_ONBOARDING_ROADMAP.md; do not claim onboarding implemented. Added existing whole-show favourite star beside TV series title in initial hierarchy render and asynchronous metadata repaint; no layout or navigation changes, source syntax and simulated render checks passed. Installed verification pending.

**Read this section before older checkpoints.** Current source baseline before documentation-only update: `25bb609eeab48c4e195506d584233352b0df3831`. Owner wants large VLC implementation batches, upstream reuse, and finished parity urgently, not cosmetic detours or invented completion. No build or local update authorised by the latest profile artwork/research request. 
- New profile work: [PROFILE_ONBOARDING_ROADMAP.md](PROFILE_ONBOARDING_ROADMAP.md) is the implementation/asset queue. Elephant generated individually; next donkey, snake, cow, fish, bear, then further individual choices. Open-eye fox is latest candidate; retain original cat. Do not commit rejected icons or generate collages. Avatar assets not yet published; onboarding not implemented.
- Regression protection: local full updater previously restored obsolete home/library UI; owner explicitly forbids home-screen changes. Do not run full updater or repack indiscriminately. Preserve approved Black Smoked Glass, all tile art, menu and navigation behaviour. Existing installed screenshot showed version 1.292.0. Do not assume local install equals main.
- Metadata: commit `0c8f6ecfd977745720f559fdca985cd7ddf344e7` added independent Wikidata credits fallback adapted from MIT StreamX API, preserves known cast and adds Go to Film. Provider coverage, portraits, exact local navigation and missing-art fixes remain unverified. Repo Man (1984), 24 and Dexter are regression cases; no blank cards; separate year from title; case/punctuation-insensitive exact-title search, not Dexter's Laboratory. Previously supplied targeted metadata patch; actual installation unknown.
- Player: `7c89ada65a8fa14a503d11accd290e3de28e8722` adds grey actual buffered ranges beneath yellow played progress, handles gaps/native clock offsets. `f6daf7c39114d75e312c0b3867d9552861bbbb63` makes seek/volume knobs clear and aligns right endpoints; `acffeafccecde3d61629372fca7b8d1bd1b9376e` adds last waiting/stalled-event diagnostics to Media Information without background polling. Local UI acceptance pending. Targeted updater at `25bb609eeab48c4e195506d584233352b0df3831/maintenance/update_player_controls_20261209.py` updates only player.js and player-smoked-glass.css with preflight and backup. Never assert it ran remotely.
- Stuttering: two USB-powered-data connections to externally AC-powered WD 12 TB disks share one hub. EXT2 (movies) showed earlier USB disconnects; Dexter played on EXT1 (TV), no recorded disconnect. Do not infer cause from unrelated timestamps. Same exact MKV internal NVMe vs external vs VLC test pending; lsusb -t / vmstat / kernel logs and new interruption diagnostics can distinguish starvation and decoder/render issues. No confirmed fix.
- VLC: upstream 3.0.24 comparison, identical 496-module list to 3.0.21; 225 partial, 28 research, 53 platform-specific, 190 unassessed, zero ledger verified. This is module evidence, not feature completion percent. Private LibVLC runtime staging/manifest/licence and actual decode acceptance gates in maintenance/vlc_runtime.py, with existing Python binding and native optical transport. `6cf68477907d6fda1a34b75e81c1a733af5acffb` adds isolated direct MKV/WebM descriptor transport. No private binaries actually packaged, no normal-player native route enabled, no installed acceptance, no full parity. Next substantial batch: acquire and review redistributable native runtime/dependency closure, package it and connect existing normal playback lifecycle/controls to direct upstream engine with fallback. Expand supported formats safely. Do not count scaffold as implementation; maintain upstream read-only release review. Earlier attempt to extend formats interrupted by avatar request, no committed extension.
- Source-only docs now; exact image candidates remain in chat, not repo. Continue from actual main head; compact targeted diffs, no entire repo pulls, no unrelated alterations, British English. Full self-contained zip/unzip/run requirement and no first-run dependencies remain mandatory.

## Historical checkpoint (2026-12-08/09)
- TV catalogue identity correction: undated episodes join the sole compatible dated edition; separate known remakes/spin-offs remain separate. Shared resolver used by library, favourites and end-of-episode selection. Whole-show refresh checks all episodes; title/number audit and exact provider lookup independent of artwork, manual overrides retained. Synthetic 96-episode Dexter merge and season transition passed; actual local library and provider metadata remain unverified.
- Desktop file-manager Open repair (2026-12-09): load selected sources before validating, grant exact explicitly selected files outside library scope, retain pending selection across startup/profile choice, deliver after view load, and Play Now for the first selected file rather than queue-only. Normal launch remains Windows home. Source syntax parsed, installed Ubuntu file-manager/codec playback not yet verified. Commits 83c62dd and 6c18da0.
- TV autoplay regression correction: canonical library series-edition identity and episode metadata, ordered next episode independent of unrelated queue, no other-show fallback, 10-second countdown and explicit confirmation before further playback after ten automatic handoffs. Source commits 4f0ca9b and 9103a3d; installed South Park playback verification pending. Preserve AGENTS.md rule.
- Shared picture anchor: fullscreen and regular use identical 9px clearance, matching approved windowed screenshot; removed extra 24px fullscreen inset. No button size/spacing/artwork or subtitle rule changes. Incremental only.
- Fullscreen controls: measured picture-bottom anchor instead of window-bottom-only correction; 24px safe inset retained, Play/Pause white in both states. Individual canonical source files only. Local visual verification pending.
- Incremental clear-glass/subtitle/fullscreen correction: transparent overlay and unfilled translucent full-perimeter rim; dynamic native text and bitmap subtitle clearance; 24px fullscreen safe inset + viewport overflow correction. No engine repack. Local visual verification pending.
- One-time stable-runtime migration queued: original engine launcher moved to .dk-runtime-launcher; native entry point passes programme root; embedded bootstrap reads canonical files in runtime-overrides.json. Subsequent UI/desktop changes commit only changed files + manifest, no runtime repack. Clear transparent-centre glass rim uses original artwork. Local update only after migration publication.
- Glass edge finish: clip all approved nine-slice glass button surfaces to matching rounded cap geometry (19px horizontal, 47% vertical). Preserve dimensions and artwork; no layout changes. Packed publication pending.
- Owner requested uniform seek-row gaps and the same approved glass button artwork used by top/bottom rows. Single flex distribution, original 48px glyphs. Cast & Crew and Metadata Manager scope to current show; Jellyfin/TVmaze portraits; compact show-prefixed episode codes repaired. Packed publication pending.
- Episode numbering: expanded explicit code and season-folder recognition; existing unnumbered TV catalogue records repaired in place, independent title-only TVmaze matching and retry of unresolved rows during manual scans. Preserve manual matches and history. Packed publication queued.
- Uniform seek-row gaps including Next/CC; original 48px controls retained. Canonical updater now shows percentages, recognises bundled private Jellyfin runtime and relaunches automatically after installation. Runtime publication queued; local GUI validation not a gate.
- Owner deferred installer and fresh-extraction icon issue; retain existing Projects programme. Owner correction: original button artwork and symbols unchanged; 48px buttons distributed end to end; no slider or header/footer changes. Packed publication via GitHub Actions. Canonical updater compares GitHub file hashes and preserves existing local icon metadata; no local test approval gate.
- Owner-uploaded v12920 ZIP imported into main with matching 15-part runtime and launcher SHA-256. Local clean-machine validation and redistribution review remain outstanding; do not stall VLC implementation solely for local testing.

- CRITICAL OWNER REQUIREMENT 2026-12-08: no dependency on prior local installation. Current distribution rejected until a full downloaded repo starts independently and contains current runtime/features. Added checkout preparation entry point through canonical updater, archive/source parity audit and explicit false clean-launch release gates. Raw launcher/archive not rebuilt or clean-machine tested; native payload completeness remains open. Packaging is next priority. Fix Match investigation interrupted; TV independent lookup still needs implementation.
- 2026-12-08: owner requested programme-wide smoked glass controls/highlights, white search, yellow playback/card progress, full-bleed poster art (cover, preserve aspect), Advanced TV/Movies Filters inline on browse toolbar. Legacy palette key retained for compatibility; no layout changes beyond requested toolbar. Source checks only; installed visual verification pending.
- 2026-12-08: owner viewed and approved Black Smoked Glass player. Volume moved after utility buttons (far right), episode text matches show title size and remains bold; 5% slider wheel adjustment, existing tablet/large touch sizing strengthened. Source checks only; installed testing pending.
- 2026-12-08: player Black Smoked Glass finish replaces purple using the actual archived approved button/toggle assets, nine-slice wide controls, native glass seek/volume thumbs. Player-only stylesheet; no geometry or playback changes. Retain gold stars, red semantic indicators, white queues/search. Installed visual verification pending; extend to Library separately only as directed.
- Canonical updater: docs/LOCAL_UPDATE.md; run `bash -c 'set -o pipefail; curl -fsSL https://raw.githubusercontent.com/dereksparks1982/dkmediawindow/main/maintenance/update_existing_linux.sh | bash'` in owner Ubuntu terminal. Removed retired Maglite WAV and six faceted textures from active staging and packed runtime; retained chime, Black Glass, rollback and legacy technical paths. Old updater delegates to canonical. Installed verification pending.
- 2026-12-08: automatic Live TV selection now excludes cached channels from absent/inaccessible DVB tuners and undiscovered network tuners. Saved channels retained; local installed verification pending. Connected antenna signal cannot be inferred from device presence.
- 2026-12-08: TV and Radio both use uniform OS-backed Web Crypto selection, deduplicated by existing channel identity, excluding only immediately previous station if alternatives exist. Radio no longer weights source/favourites/history or races artwork. TV retains failure cooldown; selected radio station retains identity if logo unavailable. Source tests passed; installed verification pending.
- 2026-12-08: owner installed 875630c and approved shared sidebar editor (much better). Both live tile surfaces share automatic rotation hover freeze + 10s grace. Local verification pending for this build.
- 2026-12-08: extracted actual sidebar direct-drag/resize pointer controller into DKMetroSidebar.createTileEditor; Home uses same controller with independent section geometry and saved layouts. Existing target stays stationary before drop; Home retains cross-section support. Source checks only; installed touch/drag/resize tests pending.
- 2026-12-08: owner-approved Movies/TV browse toolbar: grid/list at far right of Viewing History/Watchlist/Cast & Crew/Metadata Manager/Playlists row; title count aligned with folder/scan buttons below. Shared dialog banner-close fix (7a74b53) retained. Source only; installed visual acceptance outstanding. See latest main commit.
- VLC module triage complete at 1.394.0. See VLC_COMPLETION_REGISTER.md for remaining implementation and qualification.
- Latest radio/logo and shared fallback fixes c8527ba; owner reported improvement. Keep exact Continue Watching item pinned; do not auto-rotate, and keep Up Next separate. Preserve profile-specific histories, artwork before fallback icons.
- Next: continue larger VLC batches with real capability gates; tackle audit TILE-02 profile cache and normal-use bugs alongside. Aim 80% VLC/20% reliability work until January 1 (proposed allocation). Keep release gate truthful.
- Update this short checkpoint after each build; do not append long logs. Report exact main commit, implementation vs verification, local update status and VLC count. No claimed local installation unless actually executed on owner machine.

For an explicit "build", continue from current main, not a stale SHA. For "update local", use the standard existing Ubuntu updater; do not pretend remote source commits are installed.

### 2026-12-09 latest VLC continuation

### Expanded native local transport and multi-format runtime acceptance (2026-12-09)

Expanded the isolated selected-file descriptor route from EBML only to ISO BMFF/QuickTime, AVI, Ogg, FLV, ASF, MPEG programme/transport streams (188/192-byte packet layouts), and MXF. Bounded signature checks reject mismatched files, playlists and non-regular descriptors. Staging now verifies a sibling candidate before swapping the private runtime and restores the previous runtime on installation failure. The standalone acceptance gate now requires nine actual audio/video decode fixtures through LibVLC media_new_fd, with private plugin provenance and no silently skipped formats. MXF/3GP and additional extension aliases are admitted by signature only; they have no individual decode evidence yet. Existing X11 restriction remains, and the owner's Wayland session cannot use the native video surface. No packaged binaries, Wayland renderer, normal-player switch or full VLC parity claimed. Source JavaScript syntax checked; fixture and Python/runtime execution remain pending. No home or player layout changes.

Next: acquire a reviewed redistributable LibVLC payload and implement/test a Wayland-compatible in-player surface, then connect existing controls/history/autoplay. Do not enable an incompatible X11-only transport on the owner's Wayland session. Profile onboarding remains outstanding.


### Native memory-frame transport (2026-12-09)

Implemented an isolated LibVLC 3 vmem local-file route that does not require an X11 drawable. It uses the existing verified file descriptor and private core, upstream video callbacks, aligned BGRX pixels, a bounded unlinked 0600 mailbox, display-time publication, sequence consistency checks and owner/token-validated frame pulls at at most ~33 fps. Existing continuous transport commands remain available. Fixed dimensions are explicitly limited to 1280×720; caller must choose an aspect-preserving size. Reference: https://videolan.videolan.me/vlc-3.0/group__libvlc__media__player.html and upstream 3.0.24 modules/video_output/vmem.c. Memory callbacks are a CPU-copy path, not zero-copy GPU rendering, and may be slower than native output. Renderer presentation, actual playback acceptance and packaged native runtime remain outstanding; no automatic selection or default playback changes. JavaScript parsed, worker and actual LibVLC callbacks not executed in authoring environment. Existing Windows/Library/Player layouts unchanged.

Next: connect bounded frame transport to a canvas/WebGL renderer with aspect/clock handling and an opt-in player lifecycle, verify audio and video callback delivery on Wayland before enabling it. Do not claim a stutter fix or full parity.


### Native memory preview presentation (2026-12-09)

Added a bounded 960×540 canvas presenter using single-flight frame pulls, sequence validation, BGRX to RGBA conversion, aspect-aware sizing and cancellation on session close. Existing native transport dialog is reused by explicit local-file preview; private core preflight is user-initiated, disc-only navigation hidden, no automatic renderer selection. Preview begins at zero and does not advance normal playback history or trigger automatic next episodes. Runtime acceptance additionally requires three distinct nonblank display-time memory frames from the MKV fixture while actual audio/video decode counters advance. The existing normal player route, approved controls and Windows screen remain unchanged. JavaScript syntax and extracted sizing/pixel checks passed; Python and real runtime/Wayland acceptance remain unexecuted. CPU-copy rendering is experimental, not a stutter fix, zero-copy path or full VLC parity.

Remaining: supply reviewed private binary closure, exercise renderer on Wayland, then integrate normal controls/history/autoplay using tested native transport. Do not enable by default before acceptance.


### Offline reviewed package importer and native dependency closure (2026-12-09)

Added a maintainer-only offline Debian-package importer for checksum-pinned, explicitly selected regular members and retained source/licence materials. It does not install packages or execute package scripts. Schema-2 manifests require exact architecture and review references; all native entries link to retained review materials. Standalone acceptance now checks ELF machine type and rejects system VLC/plugin resolution and unreviewed host-linked libraries, recording reviewed host ABI exceptions. Existing shared app libraries remain allowed; dynamically loaded dependencies need separate review. See PRIVATE_VLC_PACKAGE_IMPORT.md. No actual payload imported or published: authoring host lacks VLC and cannot resolve the package repository. No change to playback UI, default engine or installed application. Importer and dependency checks require execution with actual reviewed inputs before claiming runtime acceptance.

Next: acquire signed target-compatible packages and source materials; complete reviewed import lock; run real standalone acceptance on target-compatible Linux. Prior schema-1 manifests require reimport/review. No local update requested.


### Signed archive authentication for offline VLC import (2026-12-09)

The importer now requires a schema-2 review lock, an independently trusted distribution archive keyring, a detached signed Release record, and authenticated binary Packages and source Sources indices. It verifies SHA-256 and sizes through the signed metadata chain, exact distribution identity and package versions, corresponding source identity and all retained source artifacts; each native component must reference its authenticated source. Import records repository provenance in the manifest. Single Release snapshot only, no expired Valid-Until metadata, no new end-user dependencies. Existing schema-1 locks require migration. No real package bytes or corresponding source acquired: authoring environment cannot resolve archive.ubuntu.com and has no LibVLC installed. No runtime publication, local update, GUI changes, normal-player engine switch or verified VLC parity gain. Signed-input execution is unverified. Implementation: 5b6633a6; documentation: c7e03399. Next: obtain one compatible signed package/source snapshot and independently reviewed dependency closure, then import and exercise actual native decode on the target host. Preserve existing working installation and approved UI.


### Official VideoLAN source compilation route (2026-12-09)

Owner explicitly rejected third-party VLC repackaging and Ubuntu VLC binary acquisition. Official videolan/vlc first, pinned 3.0.24 tag to 6de05adcbaf2e8b85fe86aad4169393098628119 (tag unsigned; commit identity verified). GitHub workflow .github/workflows/build-official-vlc.yml compiles official source in a dedicated Ubuntu 24.04 runner using build-host development headers, without cloning the large DK repo or installing VLC packages. Requires actual MKV audio/video decode via upstream C API and linked-library inventory; preserves candidate, matching VLC source and build records as review artifact only. No standalone distribution or engine switch. Uses host FFmpeg development libs for this initial candidate, not a full pinned upstream contrib closure; deliberately omits desktop UI, XCB/Wayland output, VAAPI/VDPAU and live555 in this first compile. Workflow active, execution outcome unverified at authoring time. Latest workflow commit 70ddb470. Next: inspect actual Actions run and artifact, resolve build errors, review licensing and dependency closure; package and verify before enabling. No local update.


### Native VLC GPU preview presentation (2026-12-09)

Commit ea96463c replaces the per-frame CPU colour conversion in the experimental native preview with a WebGL texture upload and BGRX-to-RGBA shader when available, retains Canvas2D fallback (including shader failure/context loss), validates sequence before conversion, releases GL resources on stop, and retains the single-flight 30 ms polling cap and existing preview dimensions. No changes to approved UI, normal playback, history, or autoplay. Not zero-copy, not a verified stutter fix; actual GPU/Wayland acceptance pending. Official source candidate Actions run 48361751202 had successfully downloaded the pinned VideoLAN source and was preparing build-host dependencies at this checkpoint; no restart triggered by this renderer-only commit. Continue from the actual run outcome, then complete private closure and normal engine integration. No local update.

Official VLC run 48361751202 subsequently completed dependency installation but configure failed with `Could not find the LUA byte compiler`. Commit c052687e adds lua5.2 and passes the explicit luac5.2 path to configure. Retry submitted on main; no compiled artifact confirmed yet. Inspect the new run before any further workflow changes.


### Native frame transfer performance (2026-12-09)

Commits 299493ac and 48458fa2 replace synchronous Electron mailbox reads with single-flight asynchronous reads, monotonic throttling, cancellation-safe deferred descriptor closure, stale-session suppression and full sequence validation; the LibVLC worker now writes directly from a bounded ctypes pixel memoryview rather than allocating an extra Python bytes copy each frame. JavaScript source syntax and seven mocked mailbox checks passed (valid frame, rate cap, duplicate and torn frame rejection, single-flight, deferred close and idempotent cancellation). Python/real native runtime and Wayland acceptance still pending. This reduces CPU work and avoids synchronous frame transfer on Electron's main thread; it is not zero-copy or a confirmed fix for existing normal-player stutter. No layout/history/autoplay changes or local installation. Official upstream compilation run 48362189087 has passed source acquisition and dependency setup; inspect the run's actual result before retrying or packaging. No new workflow submission in this batch.


### Official VLC build success and private qualification (2026-12-09)

Actions run 48362189087 completed successfully: compiled official VideoLAN 3.0.24 commit 6de05adc, passed actual upstream C API MKV audio/video decode, passed linked dependency inventory, produced artifact 16313911166 (56,350,191 bytes). Commit 9f2927c adds private candidate assembly from that exact artifact: checksum verification, flatten private core SONAME aliases, copy compiled plugins and transitive non-glibc linked libraries, match package versions to original build runner, retain dependency copyright notices and source identity, recheck linkage. No accepted MANIFEST.json fabricated. Commit d32d623 submits targeted qualification using nine actual DK Python-worker FD decode fixtures and MKV display-time memory output; no recompilation of official VLC or full DK checkout. Candidate artifact is review-only; corresponding dependency source bytes, redistribution review, dynamic dependency/data closure, target Wayland/audio acceptance and normal-player integration remain outstanding. Check actual qualification workflow result before claiming success. No local update or normal UI/default engine changes.
