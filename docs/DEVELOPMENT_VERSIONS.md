# DK Media Window development version register

Current source development version: **1.432.0** (17 December 2026).
Last previously stamped version: 1.360.0 (5da439cd).
The following numbers are assigned retrospectively to actual source batches; they were not separately stamped or published at the time. 24 commits are grouped into 22 batches. The numbering reconciliation itself is not an additional feature build. Version must match the native window title and maintenance/release-gate.json. Installed and public package versions are separate and must be verified independently.

| Development version | Implementation commit | Same-batch correction | Work |
|---|---|---|---|
| 1.361.0 | `26ac8d23` | — | Retire AI music generator and its dedicated runtime; preserve unrelated fixes |
| 1.362.0 | `f3aea34e` | — | Restore live Today weather artwork and responsive calendar layout |
| 1.363.0 | `594d4903` | — | Give each Today tile size its own combined calendar and weather layout |
| 1.364.0 | `03d07556` | — | Fix Windows tile sizing independent of drag placement; restore owner approved board once |
| 1.365.0 | `08dcc19d` | — | Replace flat Today weather symbols with shaded classic weather artwork only |
| 1.366.0 | `6fe12672` | — | Fix independent TV matching and date-range-aware automatic metadata lookup |
| 1.367.0 | `11633f38` | — | Load and cache verified Wikidata cast portraits and independent photo fallback |
| 1.368.0 | `603d65a0` | — | Complete cast credit merging and enrich partial provider results |
| 1.369.0 | `411d2059` | — | Reveal exact film in virtualised Movies library before opening details |
| 1.370.0 | `0a9416f1` | — | Repair catalogue-wide metadata matching, alternate titles, provider fallback and retry scheduling |
| 1.371.0 | `64556a7f` | — | Repair missing-metadata journal and independent season, episode and background retrieval |
| 1.372.0 | `f69c835a` | — | Audit metadata worker dispatch, preserve complete cached fields and resolve editions from episode evidence |
| 1.373.0 | `eac72196` | — | Keep resolved show identity across episode and season lookups and retrieve independent TV cast portraits |
| 1.374.0 | `176f1abf` | — | Scaffold DK Metadata Engine and document multi-provider parity roadmap |
| 1.375.0 | `3ea1fb15` | — | Repair metadata provider transport and reject ambiguous film and artwork matches |
| 1.376.0 | `a8e5f876` | `4871c9c4` | Add metadata shadow adapters and harden native mpv queue IPC |
| 1.377.0 | `ac03699f` | — | Add bounded metadata scheduler and episode adapter; harden native queue readiness |
| 1.378.0 | `96612118` | — | Add cancellable metadata transport runner and harden native LibVLC worker responses |
| 1.379.0 | `03378b76` | — | Bind metadata runner to approved endpoints and close invalid optical sessions |
| 1.380.0 | `c5cf17fd` | `e6976dec` | Add read-only metadata shadow comparison and native queue transition guard |
| 1.381.0 | `9c2ccc5c` | — | Add unidentified-media discovery and native Annex B video admission |
| 1.382.0 | `5722c3b8` | — | Map library metadata snapshots and expand native TS and DTS admission |

| 1.383.0 | Versioned 1.383.0 implementation commit | — | Explicit live library benchmark wiring, privacy/cancellation, merge conflict protections, native AAC and audio aliases, stronger queue file identity |

| 1.384.0 | Versioned 1.384.0 implementation commit | — | Isolated verified metadata persistence, backup/recovery, native repeat readback and rollback, RPC cleanup |

| 1.385.0 | Versioned 1.385.0 implementation commit | — | Metadata-only: coverage by media kind, separate provider outcomes, strict episode evidence, Linux cache qualification |

| 1.386.0 | Versioned 1.386.0 implementation commit | — | Bidirectional explicit IMDb/TVmaze enrichment, narrow lookup redirect, RF64/Wave64 native admission; simulated metadata tests passed, native acceptance pending |

| 1.387.0 | Versioned 1.387.0 implementation commit | — | Bounded parent-response LRU, atomic canonical batch persistence, native audio queue command serialization; 68 simulated checks passed |

| 1.388.0 | Versioned 1.388.0 implementation commit | — | Explicit public metadata fixture benchmark CLI, separate failure/inconclusive results, native audio chapter and stream epoch guards; 23 isolated checks passed |

| 1.389.0 | Versioned 1.389.0 implementation commit | — | Repair Today weather allowlist mismatch, concise weather failure text and date-aware cache expiry; 19 isolated regression checks passed |

| 1.390.0 | Versioned 1.390.0 implementation commit | — | Explicit verified provider-cache bridge and offline exact-identity coverage preview; fail-closed native audio queue selection; 28 isolated checks passed |

| 1.391.0 | Versioned 1.391.0 implementation commit | — | Snapshot-guarded canonical repair plans and native shuffle acknowledgement recovery; 36 isolated checks passed |

| 1.392.0 | Versioned 1.392.0 implementation commit | — | Guarded movie catalogue transaction boundary, expiring repair plans, native queue startup source verification; 23 isolated checks passed |

| 1.393.0 | Versioned 1.393.0 implementation commit | — | Explicit native movie repair evidence and guarded local apply workflow, track-bound native audio seeks; 17 isolated checks passed |

| 1.394.0 | Versioned 1.394.0 implementation commit | — | USF sidecars, per-track MKV conversion, VLC inventory triage. Node, XML adapter and FFmpeg fixtures passed. Installed verification pending. |

| 1.395.0 | Versioned 1.395.0 implementation commit | — | Square, flat Library search field with regular-weight text and visible keyboard focus; source checks only, installed visual acceptance pending. |

| 1.396.0 | Versioned 1.396.0 implementation commit | — | Optical chapter title guard and expanded gapless sample-boundary diagnostics; source verification only. |

## Future builds

Increment the middle component once per substantive cohesive build, include version fields and this register in the same commit, document test evidence and blockers, then verify GitHub main. Use larger related batches where practical; never equate a source change with installed runtime acceptance.
| 1.397.0 | `f54a6c8d` | White queue card correction | Shared profile-aware local Discover, actual same-show next episode in queue, stable portrait cards and artwork; original 10 engine checks, correction source checks; installed integration pending. |
| 1.398.0 | Versioned 1.398.0 implementation commit | — | Candy-red current queue card; paused 3-second and fullscreen auto-hide correction; shared bounded Library artwork bridge and cache; next-episode identity retry. Installed qualification pending. |
| 1.399.0 | Versioned implementation | — | Dedicated Discover with existing mini-player, hover preview and audio audition, Windows/sidebar/queue routes. Installed verification pending. |

| 1.400.0 | Versioned implementation | — | Flat charcoal design foundation; Movies and TV Shows moved from sidebar into Library tabs; Windows layout and underlying catalogue routes retained. Source review only; runtime visual acceptance pending. |

| 1.401.0 | Versioned implementation | — | Mixed virtualised movie/series grid, shared scanning and management controls, flat priority component layer for Player, Discover, Radio, DVR, Studio and Profiles. Six isolated grouping checks; Electron acceptance pending. |

| 1.402.0 | Versioned implementation | — | Flat guide, DVR, Studio, Settings and tile surfaces; accessible tab keyboard controls, legacy hotkeys, empty-library folder chooser, preserve custom tile colours. Ten isolated traversal assertions passed; installed acceptance pending. |

| 1.403.0 | Versioned implementation | — | Left/right picture hold transport, 350 ms threshold, 1.5×/2×/3× settings, bounded reverse seeking, source/click guards and cue; 16 isolated helper assertions passed. Electron and codec integration pending. |

| 1.404.0 | Versioned implementation | — | Approved transparent picture-only circular buffering overlay; real buffer target progress, unknown rotation, resume and decoder lifecycle. 21 isolated helper checks passed; Electron acceptance pending. |

| 1.405.0 | Versioned implementation | — | Shared live tile hover hit testing excludes navigation arrows and action controls; rechecks after arrow reveal and media replacement. Six isolated hit checks passed. Runtime acceptance pending. |

| 1.406.0 | Versioned implementation | — | Internet radio reconnect identity, recovery states, direct retry then native fallback, radio-specific buffering and retry exhaustion UI. 16 isolated helper assertions passed; Electron and actual station acceptance pending. |

| 1.407.0 | Versioned implementation | — | Restore sidebar artwork and fallback, keep Radio Favourites scoped through automatic locate and favourite entry, restrict recents, distinguish probe and live status, avoid redundant tunes. Eight isolated assertions passed. |

| 1.408.0 | Versioned implementation | — | Sidebar stack insertion, borderless transport, restored approved knob style, gold volume fill, buffer ring clears on clock advancement. Five isolated stack checks; runtime pending. |

| 1.409.0 | Versioned implementation | — | Clear white square outlines around picture-overlay transport controls and circular white-outline seek/volume knobs, transparent faces, existing gold tracks and geometry. Source scope assertions passed; graphical acceptance pending. |

| 1.410.0 | Versioned implementation | — | White one-pixel internal separators on both Metro player app bars; hidden actions excluded; no outer border or layout change. Source scope checks passed; visual acceptance pending. |

| 1.411.0 | Versioned implementation | — | Solid white circular seek and volume knob fills only; existing outlines, dimensions, gold tracks, transparent square buttons and app-bar separators unchanged. Source scope checks passed; visual acceptance pending. |

| 1.412.0 | Versioned implementation | — | Up Next browses the exact current TV series in episode order with shared artwork, direct playback, existing favourites and automatic centering on a new active item; catalogue-only cards never enter the actual playback queue. Independent Discover scrolling; existing EOF and next-episode logic retained. Isolated ordering and syntax checks; installed acceptance pending. |

| 1.413.0 | Owner-authorized implementation | — | Compact player overlay: volume left, transport center, repeat/fullscreen/open/More right, advanced controls on demand. Original controls, colors and sliders retained; structural/interaction checks, graphical acceptance pending. |

| 1.414.0 | Owner-authorized implementation | — | Shared flat finish across non-player workspaces; remove decorative gloss, use existing plain static sidebar glyphs, preserve live art, profile pictures and geometry. Owner passed v1.413.0 compact layout. Source checks; new visual acceptance pending. |

| 1.415.0 | Owner-authorized implementation | — | Enlarge plain navigation glyphs within existing tile footprints; replace Cat, Fox and Elephant glass preset artwork with flat white vectors, preserve preset IDs and personal photos. Maintain live art, weather, server status and approved player layout. Source and isolated avatar checks; visual acceptance pending. |

| 1.416.0 | Owner-authorized implementation | — | Exact flat three-pane Windows emblem (two stacked left, tall right) in all navigation and active application assets, including explicit Linux launcher refresh; no desktop identity, layout or playback changes. Source/raster checks; installed acceptance pending. |

| 1.417.0 | Profile tile correction | — | Separate image and caption tracks; contain complete artwork and glyphs at all tile sizes, including short/list. Existing external tile geometry preserved. 18 Chromium fixture layout checks passed; installed acceptance pending. |

| 1.418.0 | Owner-authorized implementation | — | Series deletion during scan via cancellation/drain, verified missing-file cleanup, compact TV header, independent always-on-top native floating player using the same view, single-row playback controls and thicker 11px seek/volume tracks with original knob sizes. Profile tile containment from 1.417.0 retained. Source checks; installed acceptance pending. |

| 1.419.0 | Owner-authorized implementation | — | Seek and volume tracks 11px to 12px only; recenter existing desktop/touch thumbs without resizing or recolouring; stylesheet cache version updated. Source scope checks; installed visual acceptance pending. |

| 1.420.0 | Owner-authorized correction | — | Restore additional playback controls below main buttons in the same transparent overlay, remove detached dark popup; retain single-row primary controls, 12px tracks, all existing actions and thumb dimensions. Source scope checks; installed visual acceptance pending. |

| 1.421.0 | Owner-authorized housekeeping | — | Index legacy resume history once per catalogue pass; remove temporary queue-match arrays without changing identity precedence; retain refresh requests during Discover loads; serialize history refreshes; coalesce passive sidebar redraw and skip unchanged tile text. No layout or playback-control changes. Source syntax and isolated equivalence checks; installed responsiveness pending. |

| 1.422.0 | Owner-authorized VLC and metadata implementation | — | Explicit bounded missing episode description/runtime repair, guarded parent/episode snapshot and current history; reject malformed Teletext PES before committing units, distinguish exact retransmissions from conflicting duplicates. No interface changes. Source and isolated fixture checks; installed qualification pending. |

| 1.423.0 | Owner-authorized VLC and metadata implementation | — | Fill genuinely blank unlocked episode names via existing explicit guarded repair; reject generic names and invalid parent IDs, preserve order in snapshots. Bind native audio relative skip to exact track and epoch; disable skip while no valid identity. Source and isolated regression checks; installed acceptance pending. |

| 1.424.0 | Owner-authorized VLC priority | — | Bind A–B repeat commands to source identity and epoch; retire stale seek, skip, chapter, stream and repeat controls on transitions; retain existing layout. Source syntax and isolated regression checks; installed audio continuity pending. |

| 1.425.0 | Owner-authorized VLC priority | — | Guard optical seek, relative jump and A–B markers against authored title changes in renderer, IPC and LibVLC worker; preserve direct file playback, current layouts and all existing controls. Isolated host checks; installed discs pending. |

| 1.426.0 | Owner-authorized VLC priority | — | Extend opt-in native local audio preview to DSF/DSDIFF, Musepack SV7/SV8, XM 1.04, IT, S3M and tagged MOD; bounded signatures and existing descriptor security. Isolated header and dispatch checks; installed decode qualification pending. |

| 1.427.0 | Owner-authorized correction | — | Reduce Live TV/Radio tile startup delays on Windows and Library: bounded optional discovery and artwork waits, independent Radio scheduling, prompt retry of missing TV preview grants. Existing rotation, layout, toggles and artwork unchanged. Installed station timing pending. |
| 1.428.0 | Owner-authorized correction | — | Remove single-line clamp from TV series and season summaries; preserve compact controls and empty-summary hiding. Installed visual acceptance pending. |
| 1.429.0 | Owner-authorized correction | — | Require independently confirmed missing paths for scan omission reconciliation; restore unchanged false-missing cached entries; preserve title search, viewing history and layouts. Guard automatic scan launch after entering Live TV/DVR. Automated isolated checks; installed recovery pending. |
| 1.430.0 | Owner-authorized Library correction | — | Restore Continue Watching and Up Next at the top and independently collapsible All Media, Movies, TV Shows underneath on one Library page; Windows sidebar label white, using shared title filtering and independent card/list settings; preserve category tabs, series navigation and Windows/sidebar layouts. Focused checks; installed acceptance pending. |
| 1.431.0 | Owner-authorized library discovery and upper scan toolbar | — | Configurable collapsible discovery shelves; true first catalogue admission dates for new files, exact existing-provider release dates, optional director/genre/collection rows, summary view, poster sizing, folder/season/episode/version browser, filtered ordered/shuffled playlist drafts. Existing smart filters/collections, history and autoplay rules preserved. Focused checks; installed acceptance pending. |
| 1.432.0 | Owner-authorized Summary view removal | — | Restore original Grid/List buttons exclusively, retain independent settings; any saved Summary setting resolves to List. No other Library, player or layout changes. Focused checks; installed acceptance pending. |
