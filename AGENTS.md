# DK Media Window — permanent development requirements

## Development build size and version tracking (mandatory)

Owner requests larger cohesive implementation batches where feasible. Every substantive authorised source build must advance the middle component of the development version by one (e.g. 1.382.0 to 1.383.0), update maintenance/release-gate.json development_version, desktop/library-host.cjs VERSION (native window title), and docs/DEVELOPMENT_VERSIONS.md in the same commit, with actual implementation/test scope and remaining verification. Update roadmap/continuation checkpoint. A correction belonging to the same uncompleted batch retains its number and is logged with that batch; do not count documentation-only follow-ups as separate builds. Never conflate numerical development version with commit SHA, installed version or packaged public release. Confirm version fields agree before reporting a build. Do not rename the programme or change approved UI. Keep main only; avoid full repository pulls and unsolicited packaging.

## Continue Watching and Up Next: separate functions (mandatory)

This is a standing owner requirement. It supersedes earlier instructions that treated Continue Watching as a series-level recommendation or sequential episode queue. Preserve it in every build, refactor, scan, metadata refresh and playback-engine integration.

- Continue Watching, including the Windows screen live tile, contains ONLY individual movies or episodes the active profile has actually started watching and not completed, with recorded playback progress. It is not a list of series recommendations.
- Sort eligible individual items by actual last viewing time descending: the last item watched first (far left), then the next most recently watched, and so on. Do not sort by episode number, release date, scan time or library order. Do not replace an eligible episode with another episode from its series.
- Opening an item resumes that exact movie or episode at its saved position. The Continue Watching live tile must begin with the most recently viewed eligible item and stay pinned to it indefinitely by default. Never automatically rotate, cycle or advance the displayed item on a timer. Only an explicit user arrow action may browse older eligible items in recency order. Returning to the Windows screen or a new most-recent actual playback selects the newest eligible item again. Cached artwork or tile history must never override the initial selection.
- Never include an unstarted episode, including a suggested next episode, in Continue Watching. Completed items leave Continue Watching; completion must not insert the following unstarted episode there.
- Up Next is the separate live tile/function for suggested next episodes, including the next unstarted episode in normal chronological series order. The Up Next live tile automatically cycles through the next unstarted recommendations from the active profile's actual viewing history, starting with another eligible series or collection rather than the current/most recently watched sequence whenever possible, wrapping at the end. Other tiles showing the same title must not suppress its recommendations. Arrows browse the same current recommendation list. Never rotate Continue Watching. Keep its selection logic separate from Continue Watching.
- Keep profile histories separate. Scans, restarts, metadata refreshes and newly indexed episodes must not change playback recency or create viewing history.
- Do not change layouts, normal player Next/Previous controls or unrelated behaviour to implement these requirements.

### Required regression coverage

Before declaring a related change complete, add or retain automated tests exercising actual eligibility, ordering and live-tile selection:
1. S05E03 is partially watched; S05E04 and S05E20 are unstarted. Continue Watching shows S05E03 at its saved position, not S05E04 or S05E20. Up Next can suggest S05E04.
2. S05E03 and S02E07 are both unfinished, with S02E07 watched most recently. Continue Watching starts at S02E07 and then S05E03, irrespective of episode numbering; both remain individually eligible.
3. Completing S05E03 removes it from Continue Watching without inserting S05E04 there. Up Next remains independent.
4. An unfinished movie participates in the same recency order as unfinished episodes.
5. A rescan, restart, metadata refresh, new episode or another profile's activity cannot reorder or contaminate the active profile's Continue Watching list.
6. The live tile starts at the most recently viewed eligible item, remains there across timer ticks, and navigates older items only through explicit arrows, in viewing recency order. Returning to Windows or new actual playback selects the newest item. A stale cached face must not override it.

Treat any recurrence as a regression. Do not report the playback bug fixed until relevant regression tests pass. These are permanent instructions for future development sessions.

## Layout protection (mandatory)

Do not change menus, button arrangements, layout geometry or saved layouts without explicit owner approval. Purple is a colour palette on the existing Metro layout, not a separate layout mode. VLC work and metadata/trailer changes must preserve this distinction.

## Radio and TV live tile navigation (mandatory)

- Clicking a Radio live tile on Windows or the sidebar must open the Radio Guide at the exact displayed station ID, select/highlight that station, move to its actual page and scroll its row into view. It must remain selected through asynchronous directory loading and guide refreshes; never leave the user on a previously browsed page or silently select a different playing station. Home autoplay controls tuning only, not locating. The user must be able to favourite the exact displayed station using its existing star.
- The Radio mini-player favourite star belongs immediately after the station name and information, on the left, never beside volume or Full Player. Show the full station name and information; wrap long text instead of ellipsising. Keep the remaining controls and their existing arrangement.
- TV live tiles must likewise open and highlight the exact displayed channel in the guide.
- The displayed show name is a direct link to that show's Library view, not episode playback or details. Keep the independent show and episode favourite stars. Episode context menus must offer Go to Show and Go to Season, using the exact catalogue identity and season, preserving all existing menu commands. This applies to the Player, Library and live tiles.
- Regression coverage must exercise a station on a different guide page, asynchronous refresh and stale callbacks, autoplay off, and two shows with the same title but different catalogue identities. Do not redesign the interface to implement these navigation actions.

## Live tile click targets and purple default (mandatory)

- Every local TV episode live tile, including Windows and sidebar tiles, has independent click targets. Clicking the show name opens the exact series in the Library, never playback. Clicking elsewhere on a media tile plays the displayed episode (Continue Watching resumes the exact item). Title clicks must take priority over tile playback and drag capture; history and favourite refreshes must not destroy the unchanged title target during a click. Existing stars, arrows, context actions and the Player tile's normal playback-window action remain independent.
- **Permanent programme-wide favourite rule:** All favourite stars, including the independent Player episode star (`#dkEpisodeFavourite`), remain glyph-only in every theme and normal, hover, focus, active and selected state. No coloured backgrounds, borders, square outlines or button shadows. Gold when saved, outlined when unsaved (retain readable contrast on white queue cards). Use an underline or glyph glow for keyboard focus. Every new favourite control must join the highest-priority semantic CSS layer and be excluded from generic button styling. Do not move or resize stars.
- DK Purple is the default for all ordinary program buttons and live tile surfaces. Replace previous custom colours once, including named layouts and profiles, without modifying any geometry, order, sizing, labels or locks. A later explicit user colour choice overrides the default. Retain artwork, unboxed favourite stars, white queue cards and established semantic playback glyphs. Do not switch out of the Metro layout to apply a palette.

## Watched indicators, collection heading and release years (mandatory)

- The top-right watched corner is a semantic status indicator, not a theme button. It is always yellow (#ffdf00) and appears ONLY for a fully completed individual episode or movie (explicit completed === true, or an explicit Mark as Watched action). A series-level completed corner requires every represented episode to be completed. Unstarted, partially watched and reset/unwatched media must have no visible corner, including during hover, scans and metadata refresh. The existing transparent toggle remains usable. Exclude .dk-watched-mark from every generic palette rule; preserve the yellow corner on Windows and sidebar live tiles too. Never infer watched state from favourites, artwork, library scans, elapsed partial playback or truthy strings.
- Keep the library count fully readable, separated from grid/list and scan controls by a real gap. Keep control order and allow wrapping when space is insufficient; never overlap or clip the count.
- Always retain the known release/premiere year next to the TV series name in its Library heading, including after asynchronous metadata refresh. Display Release year in movie, series, season and episode information where known; identify unknown years rather than inventing them. Distinguish remakes and different editions. Do not change other layouts.

## Scan cancellation and whole-series removal (mandatory)

- Stop Scan cancels the active scan immediately, signals the native scanner, stops scheduling new discovery/metadata work and discards uncommitted preview batches. Retain already committed records; interrupted scans must not mark unseen files missing. An unavoidable in-flight filesystem, metadata or database operation may finish; accurately indicate cancellation cleanup rather than claiming completion prematurely.
- After Stop Scan, pause automatic scanning for at least 15 minutes, including filesystem change events, focus, reconnect, periodic ticks and program restart. Persist the deadline. Explicit manual Scan or Full Scan may start after the cancelled operation has settled. A pending automatic check must recheck the cooldown before launching.
- Every TV series view and series context menu must provide two independent actions: Remove Series from Library (preserve files, persist exclusions against rediscovery) and Delete Series from Disk (delete or trash the actual indexed episode files and remove successful deletions from Library). Target the exact series identity across its seasons, not similarly named shows. Confirm destructive actions, revalidate each file, never recursively delete folders, report failures, and never remove the records of failed disk deletions. Preserve other menu actions and layout.

## Up Next rotation (supersedes earlier initial-order instructions)

- Windows and sidebar Up Next tiles start on a different eligible recommendation when available, not the next episode of the item currently/most recently watched. Rotate through all eligible unstarted recommendations every 60 seconds, including the current show's successor later in the cycle. A single eligible item may remain. Never reset the deadline merely because of hover. Defer only for active dialogs, layout dragging or hidden Windows view; keep arrows independent. Continue Watching stays pinned to the most recently actually started unfinished item; never auto-rotate, including sidebar. Do not alter layout.

## Windows Library live tile navigation (mandatory)

**Owner-mandated, do not regress:** Discover, Library, Up Next, Movies, TV Shows, Favourites/Watch and Collections live tiles open the existing information card on normal click and displayed show name, including their left-hand sidebar equivalents; Library overlay and L/Enter do the same. Collections retains the named collection and All Collections navigation options. Non-live navigation and Live TV, Radio and Player behaviour remain unchanged. The card offers explicit Play Movie or Play Episode, details, Go to Library and, for TV, Go to Show and Go to Season. No automatic playback or navigation. Continue Watching resumes immediately as before. Arrows only cycle. Every existing Windows and sidebar media live-tile right-click menu uses the same shared navigation entries first: Go to Film for a film; Go to Show, Go to Season, Go to Episode for TV. Film and episode commands open the exact item's existing details without playing. Preserve all other commands, including Remove from Up Next, favourites and tile customisation. No replacement menus, layout or colour changes. No other changes without explicit owner approval.

The Up Next tile's existing right-click menu must offer Remove from Up Next for the displayed recommendation, using the same dismissal reason and persistence as the Library Up Next shelf. Refresh the displayed tile after dismissal. Do not mark the item watched, alter playback history or remove files. New actual viewing can produce a new recommendation as before.

## Purple and gold design direction (owner-approved)

Purple remains the default for controls and live tiles. Use metallic gold (#d4af37) for actual media-information and TV/radio settings dialogue title banners, with dark legible title text, and for selected (not tuned or playing) TV/radio items and selected DVR row outlines. Preserve existing favourite/watched semantic colours, purple seek/progress bars, artwork and custom control colours. Section headings (Discover, Continue Watching, Up Next, and other shelf headings) are text, never coloured banners: transparent backgrounds, white text and arrows. Never let broad palette rules override this exception. No geometry or behaviour changes are authorised by this colour direction.

## Owner-approved Windows layout corrections

Keep only the original Favourites live tile. Remove obsolete favoritesAll from saved layout normalization; do not alter stored favourites or move other tiles. Keep categorised Favourites page including saved TV and radio. Do not extend existing tile playback/rotation without further approval. Hide Media Centre, Discover and Tools section headings without removing groups. Title/episode stars stay adjacent to their text and visible in small tiles; truncate text only as needed. Drag and menu resize share resizePlan/resizeFromDrag on both Windows and sidebar; locked tiles and noncolliding neighbours stay in place, resize preview snaps, changes save once on release, no viewport refit caused by ordinary tile edits. Existing menu functions retained.

## Owner-approved balanced Windows default

Factory Windows layout: two six-column media groups, Continue Watching and Discover large (4×4), Library wide (4×2), Up Next/Player/Collections/Favourites/Live TV/Movies/TV Shows/Radio medium (2×2). Full-width lower utility group: Studio/DVR wide, Settings medium, Add-ons/Skins small, Server 2×1. Keep headings hidden. Versioned one-time activation preserves previous working layout as a named layout, plus all existing named layouts and media data. Never reapply on each launch; no sidebar layout change. If named-layout capacity is full, retain current layout instead of losing a saved layout.

## Owner-approved Profiles tile and Settings consolidation

One Profiles live tile on Windows displays the active local profile name and uploaded or original premade picture. Open existing chooser; select a picture to switch via existing playback flush and isolated profile context. Profile selector supports add/edit/rename, picture upload or six premade avatars, default startup selection, confirmed deletion of non-owner profiles. Original owner remains protected because it owns legacy data; deleted profile data is retained orphaned for recovery, never remove shared media. No accounts. Existing library-task switching guard retained. Add-ons and Skins live under Settings > Add-ons & Skins, no standalone Windows/sidebar tiles. Factory bottom row Studio/DVR wide, Profiles medium, Settings and Server 2×1, activate once preserving previous layout. Preserve other media tile positions and behaviour.

## Profile switch during library activity

Profiles lives only on the Windows tile, not in the Settings header. On choosing Profiles, guard against duplicate requests, stop new automatic scans, abort the existing scanner through its cancellation path, pause resumable metadata refresh/repair, drain all current writes and await the host status acknowledgement. Keep the current profile until quiescence and playback flush succeed, release the transition on error. Do not force through destructive maintenance or file recovery; explain transient blocking clearly. After successful switch, delay automatic scan startup briefly (30 seconds), do not disable automatic scans or apply the manual 15-minute pause. No other layout or Settings changes.

## Product milestone and public launch (mandatory, 2026-12-08)

The owner considers dependable ordinary playback the 1.0 milestone and the programme already at/after it. Complete VLC parity is targeted for 1 January 2027; do not claim unverified parity or promise that date. No public advertising before complete VLC parity AND a considerable usable Studio suite; owner authorises public launch separately. See [master vision and roadmap](docs/MASTER_VISION_AND_ROADMAP.md) and [current project audit](docs/PROJECT_AUDIT_2026-12-08.md). Keep approved geometry, one main branch and compact build checkpoint. For every bannered menu/dialog the single close X must be fully within the gold/purple banner, not overlapping the edge; preserve existing close/cancel handlers. Live media artwork/preview takes precedence over fallback icons; never change the pinned Continue Watching selection just to retrieve art.


## Context-efficient continuation (mandatory)
Read [docs/NEXT_THREAD.md](docs/NEXT_THREAD.md) first in every new development conversation. Keep it compact and replace its current checkpoint after each build; avoid retrieving the full historical handoff or project tree unless required. Preserve the master vision and audit registers.


## Owner-approved library toolbar placement (2026-12-08)
Movies/TV collection grid/card and list view controls belong on the far right of the upper Viewing History, Watchlist, Cast & Crew, Metadata Manager and Playlists row, not the folder/scan action row. The Movies/TV Shows count stays left and vertically aligned with folder and scan buttons on the row below, with a real gap and responsive wrapping when unavoidable. Preserve existing per-section view state, independent Home shelf switches and all unrelated layouts.


## Shared tile editing standard (owner-approved, 2026-12-08)
The Library sidebar's direct-editing system is the programme standard. Both Windows screen and sidebar must use DKMetroSidebar.createTileEditor for pointer capture, drag threshold, floating tile, target feedback, cancellation and click suppression, sharing existing resize/packing helpers. Do not require edit mode. Keep independent saved layouts, tile sizes, section geometry, live media and original click actions. Geometry-specific adapters are allowed; do not fork the gesture controller.


## Owner acceptance and live tile hover (2026-12-08)
Owner tested 875630c locally and reports the shared sidebar tile editor feels much better. Keep it as standard. All automatically rotating live tiles hold their displayed item while hovered and for at least ten seconds after mouse/pen departure, on both surfaces. Explicit arrows, actual Player state, removal of unavailable media and pinned Continue Watching rules remain distinct.


## Uniform station selection (owner-approved, 2026-12-08)
Radio and Live TV must use the same unbiased pickStation/randomIndex algorithm, backed by crypto.getRandomValues and rejection sampling, not Math.random, seeded playlist order, weighting or artwork races. Each eligible unique station other than the immediately displayed station has equal probability; allow the sole station if there are no alternatives. Keep existing availability/failure filters and manual history navigation. Choose artwork only after selection; no logo must not change station identity. Do not alter rotation intervals or hover hold.


## Automatic TV hardware eligibility (2026-12-08)
Never automatically choose cached antenna stations when their DVB frontend is absent, inaccessible or its ATSC helper unavailable. Revalidate hardware on every random selection, independently of the catalogue cache; only choose network tuner channels with a recently discovered host. Do not scan or tune to test device presence. Keep saved channel lists, manual actions, My TV and IPTV. A connected tuner without a signal cannot reliably be inferred from presence alone; retain playback failure cooldown.


## Canonical updater (mandatory, 2026-12-08)
Follow docs/LOCAL_UPDATE.md; use maintenance/update_existing_linux.sh only. Never regenerate or ship the retired Maglite/flashlight WAV or six faceted button textures. Keep approved chime and Black Glass icon; preserve rollback, profiles, installed codecs and technical paths. Update the compact continuation breadcrumb after each build. Local execution is not implied by source commit.


## Black Smoked Glass player appearance (owner direction, 2026-12-08)
Retire the purple player-control finish in favour of the approved Black Smoked Glass material matching live tiles. Use actual `docs/assets/themes/black-glass/future-controls/button.webp` and `toggle.webp`; preserve rounded edges on variable-width controls and use the circular toggle knob for seek/volume. Player-only first pass in `docs/player-smoked-glass.css`; do not redesign layouts or change native input/transport behaviour. White search/queue, gold favourite stars, red semantic state indicators. Keep original theme assets and personal settings. Extend other surfaces as directed.


## Player touch and control grouping (2026-12-08)
Owner approved Black Smoked Glass player appearance. Keep playback buttons contiguous, utilities next, complete volume group last (mute, slider, percent), in actual DOM order. Mouse wheel over volume slider adjusts 5 percentage points per vertical wheel event via existing setVolume, no window scrolling or duplicate handling; preserve native keyboard/touch inputs and existing output limit. Episode code/title same font size as show title, bold, inline with independent stars. Use at least 44px touch targets where practical, larger thumbs and unboxed accessible stars in tablet mode; retain automatic density/posture support and allow wrapping on narrow touch screens.


## Owner visual corrections (2026-12-08)
Default purple controls and highlights are retired programme-wide in favour of black smoked glass and silver selection/hover/focus edges. Keep explicit wallpaper choices, gold favourite/watched indicators, white search and queues, red semantic warnings. Played progress is yellow (#ffda36), glass seek thumb retained. Poster artwork must fill its entire established poster area, using cover rather than distorting aspect ratio; keep title area and watched corner unchanged. Advanced TV/Movies Filters belong in the existing browse button row, with view switches at far right; wrap only when width requires it. Preserve touch targets and layout settings.


## Mandatory clean-checkout distribution (2026-12-08)
No part of the programme may depend on a previous local installation. A fresh downloaded repo must launch the current complete programme normally, with its own runtime, required native payload and assets. Existing local updates may preserve user data but must not define the release payload. The temporary checkout preparation mode uses the canonical updater; it does not satisfy the final direct-launch gate. Run `maintenance/verify_checkout_runtime.py` against the tracked archive and verify on a clean supported Linux user/device before declaring acceptance. Never mark this verified based on source checks alone.

## GitHub is the single source of truth (owner-mandated, 2026-12-08)

These rules supersede any earlier workflow that permits local-only builds, dependencies or assets. They apply to every development session, all features and every update.

- One programme: DK Media Window. One canonical repository: dereksparks1982/dkmediawindow. One branch: main. One local project directory: `$HOME/DKLab/Projects/DK Media Window`. No separate editions or divergent builds.
- **Build:** implement and commit all required changes and complete runtime payloads to main. **Update Git:** actually publish the complete build to main and verify the remote commit and payload. A source-only commit, draft release, local commit or partial upload is not a completed Git update.
- **Update local:** install only from the verified GitHub revision. Do not introduce local-only binaries, dependencies, artwork, models, code or other required components. User media, settings, profiles and caches remain local user data, not release payload.
- The owner must be able to delete the local programme, download the GitHub repository ZIP, extract it and double-click the executable on supported Linux without installing or downloading required dependencies. Include all redistributable required runtimes, libraries, assets, models and licences; report any redistribution or platform blockers instead of silently omitting components or claiming completeness.
- Verify the complete tracked payload and checksums on GitHub before declaring publication successful; verify clean-extraction launch and relevant functionality before declaring the build accepted. Do not imply that a successful source commit proves runtime acceptance. If publication fails, preserve the existing working copy and unpublished work; do not install a divergent local build, delete the only copy or report success.
- Use the existing authenticated GitHub connection. No password prompts, new keys, tokens, credential setup or software installations as a routine update requirement. The Surface is the only working development computer; do not depend on the failed desktop.
- Keep the active project free of accumulated backup directories, duplicate builds and generated development clutter. Retain necessary rollback material outside the programme directory under Archives with bounded retention; never discard unique unpublished work. Do not include Git metadata in a distribution ZIP.
- Keep the compact continuation checkpoint current with the actual remote commit and the explicit status of publication and clean-machine acceptance. If blocked, disclose the precise blocker, not a promise or invented success.

This is a permanent owner instruction. Read and obey it at the start of every development session. The owner does not need to repeat it.

## VLC implementation priority (owner-mandated, 2026-12-08)
Full VLC parity implementation must continue without waiting for local/manual/hardware testing. Commit and publish implemented features, count implementation separately from verification, record untested features honestly and fix issues reported during the owner's daily use. Do not stall subsequent builds solely for missing local tests; keep automated checks proportionate. This does not permit claiming unverified acceptance or ignoring actual known packaging failures. GitHub remains the sole source of truth.


## Owner direction (2026-12-08)
Installer and fresh-extraction icon work deferred. Retain existing Projects programme and legacy technical executable path. Enlarge only playback controls adjacent to seek bar, to 48px, distributed end to end with at least 8px gaps. Preserve original artwork, glyphs, colours, slider dimensions and button order; no redesign. Volume remains at the far right; allow wrapping when required. Preserve top and bottom button rows, colour and button order. Local testing is not a publication gate.


## Uniform player button spacing and update progress (owner-mandated, 2026-12-08)
The gap between Next and CC must equal all other inter-button gaps. Distribute the original 48px controls in one flex layout while preserving their artwork, order, volume group, slider and other rows. The canonical updater must show a 0–100% progress indicator with byte-based download progress, stop the programme and its private bundled Jellyfin before replacing files, and automatically relaunch afterwards (Jellyfin starts according to existing server setting). Do not stop external Jellyfin instances. No repeated installations or credentials.


## Episode numbering (owner-mandated)
Repair unnumbered TV records programme-wide from explicit filename codes, season folder context and exact provider episode-title matches. Never guess sequential numbers or overwrite manual matches. Preserve IDs, profiles, viewing history and files. Existing records must be repaired without a full scan when explicit evidence exists; title-only entries are retried during normal manual scans. Distinguish genuinely unknown numbering from a verified match.


## Show-scoped tools and uniform glass controls (owner-mandated)
Inside a TV series, Cast & Crew and Metadata Manager must show only that series across its seasons. At top-level retain collection-wide tools. Render actual provider portraits when available; never invent portraits. Use one uniform distribution of original seek-adjacent buttons with no separate Next/CC gap. Apply the exact approved Black Smoked Glass button artwork used by top and bottom rows; preserve glyphs, size, order, slider and other rows. Compact show-prefixed 101/102 codes resolve to S01E01/S01E02 in confirmed TV context.


## Glass edge finish (owner-mandated)
All controls painted with the approved glass button artwork must clip the border image and background to the rounded glass silhouette. No rectangular protrusions. Preserve existing sizes, spacing, glyphs, artwork, semantic state colours and non-glass controls. Apply the shared finish to every use of that artwork.


## Incremental publication (owner-mandated, 2026-12-08)
Do not repack the complete runtime for UI, artwork or application-source updates. After the one-time stable-runtime migration, publish individual canonical files in docs/ and desktop/ directly to main and list them in runtime-overrides.json (existing entries remain). The bootstrap reads these local tracked files before the original Electron main entrypoint. Change the compressed engine archive only for actual native runtime changes; never run the old repack_touch_controls.py for ordinary changes. Maintain the single updater, progress percentages, graceful programme/private Jellyfin shutdown, and relaunch. Keep GitHub main authoritative; no local-only changes. The user approved clearer glass with continuous perimeter artwork, preserving current layout and symbols.


## Clear glass, subtitles and fullscreen controls
The entire playback overlay and each button face and perimeter must be genuinely see-through with readable original glyphs. Never extend video into the surrounding chrome or letterbox. Subtitle placement remains normal while controls are hidden or below the picture; when the seek row would overlap captions, raise the captions just above it and restore their original positions when hidden. Do not resize the video. Both native and browser fullscreen must keep the full control row above the bottom viewport edge. Use individual canonical override updates, never a routine runtime repack.

Fullscreen and regular video playback must use the identical picture-edge anchor with 9px clearance, matching the approved windowed screenshot. This supersedes the previous fullscreen-only 20px margin. Move the entire seek and transport group together; no mode-specific offsets. Play/Pause is always white; muted speaker retains red.

## Permanent sequential TV playback rule (owner reaffirmed 2026-12-08)
When a television episode completes, use the current TV catalogue record and the same series-edition identity as the Library TV view to select the next episode in ascending season/episode order. Ignore unrelated queue entries, Discover and recommendation fallbacks. Show only the next episode with its artwork and 10-second autoplay countdown. After ten automatic handoffs, let that episode finish and require explicit Yes to Still watching? before starting another. No, cancellation or no response must not start anything. At the end of the available series, stop. Preserve profile history and the separate Continue Watching/Up Next tile rules. This restores existing behaviour and must not be changed during future feature builds.

## Direct history removal actions (owner reaffirmed 2026-12-09)
Continue Watching and Up Next cards and live tiles must expose their applicable Remove from Continue Watching / Remove from Up Next action directly in the main right-click menu, never inside a collapsed submenu. Common actions must match across surfaces. Dismiss only the selected entry using existing persistent history/dismissal APIs, preserving files and viewing history. Do not change the approved menu appearance or unrelated actions.

## Search and release-year presentation (owner reaffirmed 2026-12-09)
Main library search matches complete normalised words/phrases, not partial word fragments or possessive/plural variants. Searching Dexter returns Dexter and its titled spin-offs but not Dexter's Laboratory or Dexters Laboratory. Top-level TV series search matches series titles rather than incidental episode titles or cast. Punctuation and case do not obstruct matching. Release years remain independent display metadata, not appended to displayed media titles; retain years internally for correct editions and provider matching. Preserve all existing approved layouts.

General media search is title-only for both films and television: match complete contiguous normalised words, ignore case and ordinary punctuation, and exclude incidental cast, genres, descriptions and filenames. Within a selected series the actual episode title can match as well. Dedicated advanced metadata filters are independent. Do not special-case Dexter or change existing provider identity matching.

## Local update response policy (owner reaffirmed 2026-12-09)
When the owner requests “update local”, provide the standard incremental local updater command directly, without repeating that ChatGPT cannot execute commands on the owner's Surface or access the local installation. The owner already knows this limitation and explicitly rejects repeated reminders. Do not claim local execution or verification occurred unless supported by evidence. Do not add boilerplate disclaimers, unnecessary instructions, or unrelated commentary. Preserve the existing single-updater workflow and do not start a new build unless explicitly authorised.

## Permanent owner-approved Windows layout (2026-12-09)
The restored 2026-12-08 04:49 screenshot is the sole factory default and the owner's approved home layout. Never change its tile positions, sizes, spacing, fill-height behaviour, artwork or section arrangement without explicit owner approval. Preserve installed saved layouts on every update; no automatic preset activation, new migration, layout reset or forced rearrangement. The one-time owner-authorised recovery marker must remain unchanged. Factory reset and new installations use the exact same approved arrangement: left group Continue Watching 4x4, Up Next and Live TV 2x2 stacked, Library 4x2 below, Player 2x2 beside Library; right group Discover 4x4, Favourites and Collections 2x2 stacked, Movies, TV Shows and Radio 2x2 below; full-width bottom row Studio 4x2, DVR Centre, Profiles, Settings and Server each 2x2. Keep 12 columns, eight rows, approved fill-height sizing and spacing. Feature fixes must not modify this layout, its metrics or persisted coordinates. Manual owner-initiated edits remain available. Preserve black smoked-glass theme.

## Owner-approved browsing previews and release-year separation (2026-12-09)
Movie and TV browsing cards must never autoplay trailers on hover. Use a short read-only scene preview from the actual accessible local title or an available episode of that series, with a brief hover delay, muted initially, cancel on exit/navigation, and poster fallback when unavailable. Explicit Watch Trailer actions remain separate. Preview grants must never write resume progress, watch history or completion. The local scene selection is an implementation choice, not a claim about Disney's unpublished algorithms. TV release years are separate metadata, never part of the displayed series name; preserve edition keys and provider identities internally. The approved Windows geometry is unaffected.


## DK Metadata Engine (owner-approved 2026-12-11)
Follow docs/METADATA_ENGINE_ROADMAP.md. One authoritative identity and field provenance, multiple vetted account-free providers, existing code reuse, manual locks, incremental repair, no profile or playback changes, no mandatory keys/accounts or separately installed engines. Do not enable new providers before access, licence and coverage review; do not claim Plex parity until measured. Preserve approved layouts and scan cancellation/cooldown. Source scaffold is not live integration or installed acceptance.


## Profile tile artwork (permanent)

Never crop, stretch, or cover the Profiles tile picture or animal glyph with a label. The entire image must fit in a bounded artwork area; visible identifying text occupies a separate non-overlapping area. Keep user-defined tile dimensions and placement. Check square, narrow, wide, short and list sizes, with preset animals and custom photos. No reintroduction of cover sizing or caption scrim over the picture.

## Library sections (owner clarification, 2026-12-17)
Keep one main Library entry. Within its landing page retain All Media at the top, Movies below it and TV Shows below Movies; each is independently collapsible, with its own card/list state. Preserve existing category tabs, show/season/episode routes, title-only search, profile and catalogue data, and all approved Windows/sidebar geometry. Do not replace the stacked sections with a single mixed grid or remove All Media. Continue Watching and Up Next must remain visible as the top two independently collapsible history shelves, in that order. Windows sidebar tile caption is white on the approved dark surface; leave glyph and geometry alone.


## Library discovery and toolbar (owner-approved, 2026-12-17)
Add Folder, Scan Library/Stop Scan and Full Scan belong in the upper Library toolbar alongside existing browsing buttons, not the All Media heading. Keep Continue Watching and Up Next fixed first, optional recommendation shelves independently foldable, hideable and reorderable, then All Media, Movies and TV Shows. Never infer admission from file timestamps or metadata scans, or create history from recommendations. Preserve exact identities, saved profiles and immediate same-series episode autoplay.

## Library view modes (owner correction, 2026-12-17)
Only the original Grid/Cards and List view controls are approved. Do not add a third Summary view, or change any existing layout, icons, or view controls without explicit owner approval.
