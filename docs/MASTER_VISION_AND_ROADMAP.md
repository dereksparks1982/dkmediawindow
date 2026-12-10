# DK Media Window — permanent master vision and delivery roadmap

Owner direction recorded 2026-12-08. Internal development document, not public advertising. Product: DK Media Window. Tagline: Every era. Every Format. One Player. DK Softworks (Russian identity) and Culture House Softworks (Western identity) remain one development organisation; no technical rename of repository, executable, paths or updater. Use British English, with maintained Russian localisation. This is a desktop programme, not merely a phone app.

## Non-negotiable milestones

- Version 1.0 is the owner's functional milestone: dependable video playback and the normal controls an ordinary user needs. The owner considers the programme already at/after 1.0; do not imply that VLC parity is needed to reach 1.0. Keep existing development version numbering; this is not a version bump or a claim of universal runtime verification.
- Complete VLC parity target: **1 January 2027**. A target, not a guarantee. No artificial closure or denominator changes to meet a date.
- **Do not advertise publicly until complete VLC parity AND a considerable, usable Studio tool suite exist.** New Year's Day is a VLC milestone, not a public launch date. Owner alone authorises launch; no automatic release, advertising or public README expansion.
- Ordinary playback stability comes first; fix regressions immediately without redesigning approved layouts. A feature that exists only as an icon, plan, candidate codec or unsupported menu is not complete.

## Scope of the product

One integrated, offline-capable media and production workstation, from old home films and obscure formats to cinema, scientific and industrial media. Preserve source files, settings, local profiles and creative ownership. Existing home-network viewer policy: no mandatory sign-in, pairing, accounts or TLS; clearly separate trusted LAN use from exposing an unauthenticated service to the public Internet. Prefer permissively licensed MIT/BSD/Apache components, avoid new GPL/LGPL or paid dependencies without owner approval; inventory obligations for all existing bundled or system dependencies, verify redistribution rights and maintain notices. Free unified workspaces are the current product strategy; no paid feature fragmentation during this phase.

| Workstream | End state / reference |
|---|---|
| Player | Common and historical format playback; reliable seek, frame step, playlists, chapters, subtitles, all audio/video track controls, optical media, picture/audio effects, hardware acceleration, casting, network protocols, stream output and conversion; match VLC and eventually surpass it. |
| Library and discovery | Local film/TV/music catalogue, precise metadata/identity/manual matches, collection/edition grouping, independent show and episode favourites, profile-specific history, fast incremental scanning and safe removable storage. |
| Windows workspace | Approved purple/black glass Metro live tiles, editable colours, layout locks, saved arrangements, consistent gold/purple banners, live art before icons, exact click targets. Preserve geometry. |
| Broadcast and radio | TV antenna/IPTV, worldwide radio, GTA/Mafia-style local stations, My TV themed continuous schedules, programme guide, recording, pause/rewind, DVR and reliable streaming. |
| DVR and downloader | One integrated centre; lawful media downloads, torrent client parity, queue controls, recording conflict handling, recovery, bandwidth scheduling, watch while downloading. |
| Server and profiles | Simple local viewer, profile switching with separate progress and favourites, shared libraries, safe shutdown, one updater, optional separately designed remote security. |
| Studio | Unified video/audio editing, dailies, grading, compositing, camera RAW, image sequences, scopes, disc/cover tools, restoration, production monitoring and professional exports. Extend to DAW, motion graphics, 3D, mocap, CGI, animation, simulation, virtual production, game and feature-film production. See PROFESSIONAL_STUDIO_ROADMAP.md and studio/PRODUCTION_ACCEPTANCE.md. |
| Universal format strategy | All known and newly discovered containers/codecs, including legacy and specialist formats. Recognition, decode, encode, remux and metadata support are separate capabilities; conversion any-to-any is an engineering aspiration, not a claim. |
| Platform and usability | Ubuntu first; Surface tablet posture, touch, keyboard, rotation, HiDPI, accessibility, low-resource playback, desktop launch/file associations, portable packages; classify other OS equivalents rather than silently discard. |

## December delivery plan

| Date | Priority | Exit evidence |
|---|---|---|
| 8–14 Dec | Remaining codecs/demuxers/packetizers, ordinary playback gaps, runtime inventory and baseline comparison | Each remaining module classified with required functional counterpart and concrete work package; source implementations use real capability gates. |
| 15–21 Dec | Streaming, input/output, casting, disc, playlist and playback paths | Receiver/player interoperability, network failures, real media/device matrix and lifecycle acceptance. |
| 22–27 Dec | Advanced controls, audio/video processing, legacy formats; standard usability bugs | Functional acceptance, settings persistence, UI consistency, recovery and known format limits. |
| 28–31 Dec | Remaining gaps and integration, package verification, regression and performance | Reconcile reference modules with feature tests; document any blockers honestly. |
| 1 Jan 2027 | VLC parity target checkpoint | Owner reviews evidence and outstanding gaps; do not claim parity without it. |
| After VLC | Considerable Studio suite, then deeper creative expansion | Complete real projects through ingest, edit, sound, grade, export and reopen; publish verified capabilities only after authorisation. |

## What a considerable Studio suite should mean (proposed acceptance threshold, owner to confirm)

Not just five workspace links or a list of converter presets. A usable first public suite should cover: project creation/save/reopen and autosave/recovery; nondestructive multi-clip editing with trim/split, basic multi-track timeline, transitions and undo; audio waveform, gain, fades, track mixing and sync; grading controls with scopes and LUT import; titles, captions, crop/scale, speed and keying/compositing basics; proxy media/relink; reliable batch export with progress, cancel, exact output validation; source preservation. Demonstrate one complete original short project from ingest to reopened master. Extend to professional hardware, EDL/AAF/XML/OTIO, RAW/HDR, VFX review, animation, mocap, simulation, physically based rendering, DAW/MIDI, virtual production and full film/game workflow in the existing detailed Studio plan. These are proposed practical thresholds, not newly authorised UI changes or proof of existing implementations.

## Verification and development accounting

- Pin VLC 3.0.21 inventory (496 module IDs) as historical baseline; evaluate current VLC release separately before declaring modern parity. Keep assessed/partial/research/platform-specific/verified distinct. At 2026-12-08: 306 assessed, 225 partial, 28 research, 53 platform-specific, 190 unassessed; 0 verified in this ledger. 61.7% is **assessment** progress, not functional parity. Track capability-level results, installed engine inventories and user acceptance separately.
- Map alternative FFmpeg/mpv/system VLC implementations to outcomes; do not copy dependencies indiscriminately or call a decoder an equivalent packetizer. Platform-only modules need justified applicability decisions; do not count research as functionality. No duplicate credit.
- Build on explicit owner direction; larger functional batches, targeted reads/diffs, short checkpoint, one main branch, sparse CI use. Do not repeatedly retrieve the entire repository or old roadmap. Prioritise concrete changes; report exact commit, source/build/install/test status and progress.
- Source commits are not installation, tests are not automatic owner approval, and owner approval is not proof of verified runtime parity. Distinguish local update, codec payload release and public marketing. Keep release gates accurate, no fabricated checks.
- Permanent UI/profile/scan rules live in AGENTS.md. Latest actionable audit: PROJECT_AUDIT_2026-12-08.md. Existing detailed roadmaps remain cumulative; this document sets direction and precedence for milestones, not a replacement for their detailed requirements.


## Canonical local update and maintenance
See [LOCAL_UPDATE.md](LOCAL_UPDATE.md). Use only maintenance/update_existing_linux.sh on main; preserve backup/rollback, existing technical identities and user data. Never rebuild retired assets. Keep approved chime and Black Glass icon. Owner confirmed the shared sidebar editor is substantially better; retain it as the standard. Both live station surfaces use the same unbiased sampler, hover hold plus ten-second grace and hardware availability checks.


## Visual identity update (2026-12-08)
Owner directs retirement of purple control finish in favour of the approved Black Smoked Glass tile material. First implementation targets the video player, reusing the archived button and toggle artwork. Keep existing geometry, white searches and queues, gold favourites and semantic red state indicators. Library and other surfaces follow the same visual direction when implemented; no automatic layout redesign.


Black Smoked Glass default extends across the programme: no default purple button fill or selection edges; yellow progress, full-bleed poster artwork, white search and gold watched/favourite indicators. Advanced filter controls share the library browse row. Retain established layout and touch support.


## Mandatory self-contained repository distribution (owner requirement, 2026-12-08)
The owner rejects any distribution that depends on a pre-existing installation. A fresh complete repository download must run the current programme on supported Linux, using the repository's own launcher, runtime, native codecs, assets and required helpers; a previous local copy must not supply missing components. No manual rebuild or developer-specific directory may be required for normal launch. A checkout preparation path exists as an interim measure; it is not final acceptance. Publish current checksum-verified packed runtime on main, verify source parity, then prove direct launch and ordinary playback in a clean user environment with no old installation, caches, companion repositories or developer-specific paths. Explicit OS requirements and online-service connectivity are separate from previous-installation dependence. Release gate remains false until this is proven and owner accepts. Fix packaging before further expansion.

## 2026-12-09 profile onboarding and upstream VLC direction
See [Profile onboarding and avatar roadmap](PROFILE_ONBOARDING_ROADMAP.md) for individual black glass animal artwork, streaming-service-style optional favourite film/TV onboarding and offline profile-isolated recommendations. Preserve the approved Windows screen and existing profiles. Reuse mature upstream VLC engines where reviewed and redistributable; track stable releases and consider their changes, retain DK features that exceed upstream. Private runtime integration is incomplete, not a parity claim. See [NEXT_THREAD.md](NEXT_THREAD.md) for current blockers and commits.

## AI music production and release-quality target (2026-12-10)
See [AI Music Studio roadmap](AI_MUSIC_STUDIO_ROADMAP.md). Complete ACE-Step offline inference and bundle the entire enabled engine/model/dependency closure into DK Media Window, then qualify complementary engines, original performers, song editing, stems, mixing, mastering and album releases. One application and one Home screen (Windows live tiles); no separate Studio Home or music application. All production presets remain free. No claim of commercial clearance, platform acceptance or completed generation. Existing playback release gates remain in force.
