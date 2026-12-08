# Current checkpoint (2026-12-08)

Read [NEXT_THREAD.md](NEXT_THREAD.md) first. This compact checkpoint is the canonical continuation breadcrumb; older material below is historical.

# Current checkpoint (2026-12-08)

Owner vision: ordinary player already 1.0; VLC parity target 2027-01-01; no public advertising until VLC parity and considerable usable Studio suite. Canonical [master roadmap](MASTER_VISION_AND_ROADMAP.md); actionable [project audit](PROJECT_AUDIT_2026-12-08.md). Source baseline c8527ba: Radio/logo and shared fallback fixes, pinned artwork retry; earlier commits 42f89e9 AV1/IVF and MJPEG, bf75c22 HLS. VLC 306/496 assessed (225 partial, 28 research, 53 platform-specific, 190 unassessed, 0 ledger verified). Next normal-use fix UI-01: X wholly within purple/gold banners throughout programme. Then larger VLC implementation batches. No public README changes. Installed runtime acceptance and codec payload remain open. Older handoff follows for historical context; do not repeatedly load it.

# Current continuation priority (1.359.0, 2026-12-07)

Owner-approved build: official neon three-pane Windows icon, derived from the exact approved wave image (128px palette-optimised raster source interpolated into icon sizes); shared Windows tile registry uses same PNG as program branding. Sidebar title text only. Existing Home layout has no standalone Windows navigation tile (old Home IDs migrate to Library); artwork registry updated without adding/rearranging tiles. Existing calendar schedule retained. Explicit metadata refresh and journal attempts now show per-title top bar with stage-based progress, no playback bar changes. Verified IMDb identity fallback retries same-ID Cinemeta details and MetaHub poster without changing a manual match or overwriting manually chosen artwork. 3 Day Weekend (2019), tt7631816, is regression target; local provider responses still need verification. Movie/TV unified and Discover detail headers aligned, X inside; no unrelated dialogue redesign. Other dialogue headers still need installed audit. No launcher process changes. Installed testing pending.

Owner-approved sidebar fallback artwork fix: one continuous dark image surface for every tile shape (Windows, Library, Radio, DVR Centre, Server and all other art-backed sidebar tiles). Preserve the exact existing images, use their natural aspect ratios with responsive contain sizing and subtle edge blending, white labels, live media priority and Server status lamp. Layout, live tile engine, launcher and playback unchanged. Owner reports the program now opens correctly; do not change launcher unless the issue returns. Installed visual verification pending.

Owner-approved shared live-tile consolidation: both Windows and Library/sidebar now use live-tile-engine.js for the artwork registry, global/individual enable policy, media fetch validity, rotation intervals/eligibility, history and exclusive serialized TV preview ownership. Existing layout and DOM rendering adapters remain separate; do not duplicate policy in those adapters. Sidebar has persisted global live switch, static approved DK Neon art (including new Windows icon), and stops previews when disabled. Discover has Previous/Next history (50 entries, local/external suggestions, skips missing local files). Installed visual and playback verification pending. No VLC changes.

NEXT THREAD / PERFORMANCE INVESTIGATION: owner reports clicking Ubuntu dock icon after switching away briefly shows loading indicator although DK Media Window is already open, then feels sluggish. Cause NOT confirmed. Check desktop ID/StartupWMClass against running Electron window, single-instance lock and second-instance focus handler, transient launch processes, CPU/RSS and whether preview/library jobs restart; compare before/after dock click. Expected focus/restore existing instance only; do not modify launcher until evidence. Also verify shared live tile behaviour and continue extracting duplicated rendering/scheduling glue only where safe.

Owner-approved shiny purple MW monogram with metallic gold centre line: updated standard branding PNG/ICO assets, browser cache keys and Linux launcher/calendar standard icon. Raster derived from approved artwork with a reduced 192px colour palette master and interpolated icon sizes; holiday palette schedule preserved. No menu, layout or playback changes. Installed verification pending.

Owner-approved menu organisation only: Windows and sidebar right-click menus, Library media context menu, player picture context seeking/A–B sections, and primary/secondary button personalisation menus consolidated. Existing command nodes and handlers retained; Resize closed on opening. Short radio menu and existing More toolbar categories unchanged (More action custom ordering remains intact). Installed visual testing pending. No icon, tile geometry, playback, or VLC changes.

Owner-approved section heading fix only: exclude .dk-cinema-shelf-toggle from both generic purple button selectors and apply transparent white-text heading styling in the highest-priority semantic CSS layer, retaining keyboard focus indication. Covers Discover, Continue Watching, Up Next and all shared shelf toggles. No geometry, button behaviour, icon, menu or VLC changes. Installed visual verification pending.

VLC effects extension: 24 new fixed presets (12 audio, 12 picture) through existing native paths; all 24 system FFmpeg synthetic smoke tests passed. Native queue audio only; installed mpv/FFmpeg and real-time performance pending. Inventory unchanged at 306/496 assessed. No Windows screen changes.

VLC archival audio batch: 11 additional conversion profiles, system FFmpeg encode/probe/strict-decode smoke tests passed; output whitelist repair for G.723.1, LOAS, KVAG and S/PDIF. 306/496 baseline modules assessed (222 partial, 31 research, 53 platform-specific); none certified. See VLC_COMPLETION_REGISTER.md. Local acceptance pending. No Windows layout changes.

Owner-approved final artwork polish: replace Library books and Discover compass with brighter purple/cyan neon assets, preserving 352×160 and 360×336 canvases respectively. Cache-busted both assets. No other tile artwork, layout, or behaviour changed. Local visual verification pending.

Owner approved final TV Shows vintage TV and Collections media folder artwork. Both added as 192×176 WebP with matching visual scale; all 15 default Windows tiles now have DK Neon art. Live media remains preferred when enabled. No layout or playback changes. Local installed visual verification pending; future selectable icon packs remain roadmap work.

Owner-approved Movies film-reel fallback installed in repository (240×220 WebP, generous margins). Live media artwork takes priority. TV Shows and Collections remain pending separate approval. No layout or playback changes; installed verification pending.

Owner request: temporarily remove new Windows tile pin/add-card commands. Existing tiles, saved layouts, move/resize, unpin, sections and reset remain unchanged. Do not install the final Movies, TV Shows and Collections artwork until the owner approves each separate image. Installed verification pending.

Windows: global Turn Off/On Live Tiles at top of every right-click menu, persisted per saved layout without overwriting individual flags. Off stops tile previews/rotation; on restores individual choices. Purple Palms now has a higher-specificity Metro wallpaper rule and selected checkmark. Approved purple cat replaces the original Cat avatar preset everywhere (existing preset:cat and implicit cat); Profiles uses the purple cat as static fallback and shows chosen custom/other avatar only while live. Profile name and server status retained. Collections/Movies/TV Shows still await custom fallback art. Installed testing pending.

Unified movie/episode information: local Discover and Windows media information clicks open the existing full metadata view directly, with poster, synopsis, rating, credits and Where to Watch. Movie/Episode Details opens technical file info only. Management is collapsed under Movie/Episode Options; compact wrapping buttons, purple title, collection navigation only on the Collections origin. External suggestions retain their separate lightweight information card. No Windows tile layout or playback changes. Installed UI verification pending.

Owner-approved Favourites fallback: purple faceted star, fitted to standard tile aspect (240×220 WebP). Actual media artwork takes priority. No layout, navigation or favourite-state changes. Installed visual verification pending.

Owner-approved Windows icon-pack direction: live tiles ON use media artwork/previews with matching custom fallbacks; OFF must display static custom artwork. Continue individual artwork approvals with consistent compact scale and restrained glow; future selectable local icon packs under Appearance. See PERSONALISATION_ROADMAP.md for acceptance, registry and safe import/export plan. Selector not implemented yet; installed live-off verification pending.

Owner-approved Discover fallback: exact purple compass and magnifying glass artwork, fitted with dark margins to match the compact Continue Watching icon (360×336 WebP). Actual media artwork takes priority. No layout or navigation changes. Installed visual verification pending.

Owner-approved Up Next fallback artwork: soft purple double-arrow media frame and filmstrip, fitted to the standard tile aspect with margins (240×220 WebP). Existing live artwork takes priority. No layout, playback or queue changes. Installed visual verification pending.

Owner-approved matte purple stacked-books Library fallback replaces its generic glyph using the existing utility artwork layer. Exact approved art fitted to the wide tile with generous margins (352×160 WebP); actual media artwork supersedes it. No layout or other tile changes. Installed visual verification pending.

Owner-approved Continue Watching fallback replaces the generic play glyph with the exact smaller neon play/progress artwork (480px WebP). It uses the existing utility artwork layer, contained to preserve its compact scale; actual media art supersedes it. No tile layout, arrow, playback, profile, or Continue Watching ordering changes. Installed visual verification pending.

Owner-approved Studio clapperboard and Purple Palms wallpaper from the first combined artwork, separated without regenerating. Studio uses a wide fitted WebP (only surrounding background cropped/extended) to keep the glyph approximately 130px high on the reference 195px-high double-width tile. Purple Palms is a selectable Windows background via empty-space right-click; existing choices and defaults remain unchanged, and selection persists through the existing layout theme property. No layout or other artwork changes. Installed visual test pending.

Approved utility artwork replacement: Studio uses the approved neon clapperboard, DVR Centre the approved cassette, Settings and Server use the SECOND approved matching 3D wrench and server tower designs. All four are compressed 800px WebP derivatives of the exact approved images, installed at their existing default paths. Player, Live TV and Radio art, tile positions and behaviour are unchanged. Installed visual verification pending.

Owner-approved replacement artwork: Studio clapperboard, DVR Centre cassette, Settings wrench and Server tower now use the exact approved simple neon magenta/cyan designs, resized to 800px WebP without redesign. Use the first approved server and wrench set, not the later unrequested variants. Existing paths, layout and behaviour unchanged. Player, Live TV and Radio art unchanged.

Fixed episode favourite turquoise box: `#dkEpisodeFavourite` was missing from the highest-priority semantic star selectors and Metro selected-button exclusions. All shared star rules now include it, with transparent surface and glyph-only focus. No geometry, playback or favourites data changes. Source regression checks passed; installed visual test pending.

Owner-approved idle art: Player, Live TV and Radio use the three exact approved generated neon retro designs (800px WebP derivatives, no redesign). Live TV video, player frames and genuine station artwork override the fallback. Radio generic note placeholder remains available to the sidebar but not the Windows tile. No layout or navigation changes. Required archive resources include all seven artworks. Installed display testing pending.

Live caption commands now remain visible for media even when the native bridge is outdated; selecting them reports missing bridge/runtime instead of silently hiding the feature. Added explicit Linux local-only pinned Whisper.cpp/model installer reusing existing build/staging scripts. No automatic downloads or redistribution approval. Installed verification pending.

Owner-confirmed Discover regression fix: Discover joins the same mandatory information-card click routing and regression tests as Movies, TV Shows and the other media tiles. No automatic playback on Discover clicks; explicit Play only. Continue Watching and other existing behaviour unchanged. Installed UI verification pending.

Full-player Previous/Next now use the shared All Channels guide order for Live TV (IPTV, antenna, tuners, My TV), wrap and skip known unavailable channels, with up to three tune attempts, preserving player view and replacing prior live queue entry. Existing radio and file/episode controls retained. Reuses current tuner, no new dependency; installed testing pending. Engine reuse policy remains authoritative.

Owner supplied exact four approved retro artwork files. Windows utility tiles now load optional local assets from docs/assets/local-utility-art/{studio,dvr,settings,server}.webp; fallback glyphs remain when assets absent. Preserve geometry, custom colours, server status, profile and media behaviour. All four exact image files are now committed on main under those paths; the normal updater copies them and the runtime archive verification requires them. No separate installer needed. Redistribution permissions remain unverified; review before commercial release. Installed visual verification pending.

Added opt-in generated live subtitles and live English speech translation in existing player subtitle menu. Uses bounded playback PCM and the existing offline Whisper.cpp runtime; no microphone, no network transcription, no layout change. Existing broadcast handling preserved. Runtime installation, live testing, expanded broadcast captions and other languages remain pending.

Added Play Last Channel (Radio and Live TV), Play Last Movie and Play Last TV Episode to Windows and sidebar context menus. Uses active profile viewing/recents; direct tuning updates recents. No geometry or Continue Watching changes. Installed playback tests pending.

Favourites live-tile information cards now offer Go to Favourites as well as Go to Library, reusing the existing filtered watch route. Profiles avatar now fills its existing Windows tile with a readable name overlay. No layout changes. At that earlier checkpoint the utility artwork was unavailable; superseded by the four-image bundle above. Installed UI verification pending.

Fixed Profiles blocked by ordinary scan/metadata work: native chooser asks renderer to quiesce cancellation and resumable journals, waits for completion and acknowledged status, then flushes playback and changes view. Short automatic scan delay, no permanent disable; destructive operations and timeout still protected. Removed duplicate Settings header profile button. Source and mocked switching checks passed; local running scan/switch testing pending.

Owner-approved profile selector and Settings consolidation: one active-profile picture tile, six original premade avatars plus local photo upload, add/edit/default/delete non-owner, return to active profile. Existing flush and profile isolation retained; active scan/maintenance may block switching, owner protected, deleted history retained orphaned. Add-ons/Skins moved to Settings. Balanced default v2 utility row reflow with previous layout backup. User measured 26s until all tiles live (other tiles about 10s, TV last); startup performance follow-up not changed in this build. Source and mocked checks only; installed profile switch and avatar upload pending.

Owner-approved balanced factory Windows layout: 12-column composition, large Continue Watching/Discover, wide Library/Studio/DVR, medium primary media controls, compact utility tiles. One-time activation backs up previous working arrangement as Previous Windows Layout and preserves named layouts. Default version persisted; no repeated reset. Existing sidebar, media routing, colours and favourites unchanged. Source/packing/migration tests passed; installed visual test pending.

Owner-approved Windows grid update: duplicate favoritesAll removed from catalogue/normalization, original Favourites tile and all saved media retained, categorised TV/radio shelves retained. Three default headings hidden. Paired title/star spans keep stars visible on short/narrow tiles. Shared pure resize plan and snapped preview for Windows and sidebar, preserve locked/unaffected neighbours, stable viewport fit during edits. No other media routing changes. Source and simulated checks only; local mouse/touch verification pending.

Owner-approved new Favorites aggregate live tile: rotates category counts and opens the existing Favourites page, expanded with separate saved Live TV and Radio shelves and explicit station play. Existing media shelves, star stores, old rotating Favourites tile and playback routes retained. One-time append without moving existing tile coordinates, no new layout section. Unresolved radio IDs remain visible as unavailable; no new favourites storage. Source and mocked tests passed; installed visual and stream testing pending.

Owner-approved scope extension: the existing information card is now shared by Discover, Library, Up Next, Movies, TV Shows, Favourites/Watch and Collections live tiles on Windows and left sidebar. Shared routing covers body and show-name clicks. Collections retains named collection and All Collections buttons plus Go to Library. Continue Watching immediate resume and Live TV/Radio/Player unchanged. No layout or colour changes. Source and isolated regression checks; installed verification pending.

Owner-authorised correction: Library and Up Next open the existing information card, with explicit Play Movie/Episode, details, Go to Show/Season where applicable, and Go to Library. Continue Watching still resumes immediately, arrows unchanged. Shared navigation helper puts Go to Film or Go to Show/Season/Episode first in every existing Windows/sidebar media live-tile right-click menu. Exact film/episode details, no automatic playback. Other commands retained including Remove from Up Next. No CSS/layout changes. Source and isolated route/card/menu tests; installed verification pending.

Library live tile click correction: existing menuAt now has navigation-only mode, with Go to Show, Go to Season and Go to Library before any navigation. Body, show name, overlay and keyboard route into it. Displayed live sidebar Library uses its existing menu similarly. Explicit View and all right-click commands remain; no geometry or other tiles changed. Source checks and mocked menu actions passed; installed UI pending.

External soundtrack source expansion: Amiga IFF 8SVX (.8svx, .svx, .iff), plus capability-gated Sierra SOL, Maxis XA and Ensoniq PARIS (.sol, .xa, .epaf) candidates. System FFmpeg 7.1.5: the same synthetic 22.05 kHz mono signed PCM 8SVX content under all three extensions automatically probed as IFF and passed strict stereo 48 kHz Opus conversion and decode. SOL/XA/EPAF need real fixtures; Westwood AUD is deliberately not added because a generated ADPCM sample probed but strict demux failed at EOF. Existing local-file protocols, duration limits, inventory gating, UI layout and controls unchanged. No new module certification or installed verification.

Expanded owner-approved gold accents in the purple palette: TV/radio settings and channel-management/scanner title banners, selected non-playing guide/radio items and DVR selection outlines. Reinstated existing transparent white shelf-heading requirement inside the purple cascade layer. Existing purple controls/progress, semantic colours and layouts retained. Cache tags updated; source-only validation, local appearance pending.

Owner-approved gold title banner: the shared Discover/media-details dialog header is now #d4af37 instead of blue, with dark text for contrast and outlined favourite glyphs preserving their existing states. Only that banner is changed; no other dialogue, shelf heading, tile, button or layout is restyled. Stylesheet cache tag updated. Source checks passed; local appearance pending.

Correction: removed the separately implemented Library choice popup; the overlay and L shortcut now use the existing tile context menu, with Go to Library and Go to Show first. Up Next's existing right-click menu now shares the shelf dismissal action and refreshes the tile. Dismissal suppresses the current recommendation reason, not the media file or future recommendations after new viewing. No layout changes. Source syntax and targeted dismissal checks passed; installed interaction verification pending.

Restored the Windows Library live tile overlay's navigation choice: Go to Library or Go to Show (Go to Movie for films). L shortcut opens the same menu. Existing View, show-name links and tile playback unchanged. Permanent owner requirement in AGENTS.md; source syntax and targeted menu wiring checked, installed UI verification pending.

TV series details action bar: align Back to TV Shows with the title; group existing series/season actions and artwork controls; place existing library removal and confirmed disk deletion on their own separated row. Delete keeps its existing exact-series identity, native confirmation and scan/maintenance protections. No duplicate delete action, no other page layout change. Source checks passed; installed appearance pending.

Radio Player tile artwork: both sidebar and Windows Player tile use current playback artwork first, then exact station-ID lookup via the existing radio artwork and World Radio logo routes. Accept JPEG, GIF and AVIF as well as existing image formats; recheck playback identity after async lookup to avoid painting an old station after tuning. Existing tile layout, click behaviour and separate rotating Radio tile unchanged. Source regression added; installed visual verification pending. No new VLC assessment.

Added five capability-gated audio conversion output profiles through the existing selector: aptX, aptX HD (.aptxhd), G.722, KVAG and IEC 61937 S/PDIF-wrapped AC-3. Local FFmpeg 7.1.5 synthetic encode, automatic probe (codec, sample rate and channels), and strict decode checks passed for all five. Raw aptX HD uses .aptxhd because .aptx_hd was not reliably autodetected for a short fixture. Existing output verification and decoder/encoder/demuxer/muxer inventory gating retained. No hardware passthrough, licensed third-party component, new VLC module completion or installed-runtime verification claimed.

Expanded the existing external soundtrack route by 35 candidate extensions and 34 demuxers, including legacy console/game containers, speech and digital audio transport. System FFmpeg 7.1.5 generated KVAG (SSI ADPCM), S/PDIF-wrapped AC-3, aptX, aptX HD and G.722 samples; all five passed automatic probe with the expanded whitelist and strict conversion to stereo 48 kHz Opus. Other candidates require real source fixtures; both bundled decoder inventories gate availability. No hardware S/PDIF passthrough, DRM support, primary-player format certification or new dependency claimed. No menu or layout changes. Installed runtime verification pending.

Expanded external soundtrack decoding to 36 additional candidate extensions and 15 demuxers, with actual bundled FFmpeg/ffprobe inventory gating, existing duration limits and local-file protocol restrictions. Eleven legacy generated samples (ADX, ALP, APM, Argonaut ASF, RSO, SoX, Wave64, IRCAM, AST, SBC, FLV Nellymoser) plus synthetic ProTracker MOD and Sega VGM passed system FFmpeg 7.1.5 probe and stereo Opus conversion. Optional tracker, console music and Musepack support depends on installed demuxers; individual untested formats remain candidates. No new third-party dependency added, no bundled-runtime verification. Twelve newly assessed VLC inventory modules (9 partial, 3 research). No theme/layout changes.

Default DK Purple program-wide palette replaces stored custom button/tile colours once, including saved layouts and profile preferences; geometry, labels, fonts, lock states, layout names and ordering remain intact. Subsequent custom colours persist. Right-click tile colour picker is available even when positions are locked. Independent show and episode favourite stars appear inline in Player, queue, Library cards/details, Windows tiles and sidebar; episode metadata bold, existing text sizes retained, film single-star. 22 native playback effect presets (13 audio, 9 video) added through existing FFmpeg/mpv routes; all 22 synthetic system FFmpeg 7.1.5 filter expressions passed, independent favourites and one-time migration regression checks passed. Installed program visual/layout and runtime checks pending. No new dependencies.

**Owner UI standard:** Desktop program, not app. Do not change layouts. Show name, show star, bold episode code and title, episode star inline; independent favourites.

Eight native video presets: four selectable video-wall quadrant crops, thresholded motion-difference mask, luminance waveform, colour vectorscope and video histogram. All eight synthetic FFmpeg filter-to-MPEG4 smoke checks passed on the development system. Wall modes use one output only, motion mask is not object tracking, and scopes replace the picture. Existing functional routes mapped to the pinned VLC inventory: 14 new module assessments (12 partial, 2 research), with explicit gaps. Installed UI/runtime tests remain pending. No new dependency.

Twelve native legacy and professional audio export profiles: WMA 1 and 2, RealAudio 1.0 14.4K, LEGO Mindstorms RSO, SoX 32-bit PCM, Sony Wave64 24-bit PCM, Berkeley IRCAM 32-bit float, Nintendo AST, CAF 64-bit float, AIFF signed 8-bit, Sun AU 32-bit PCM, and elementary Bluetooth SBC. All twelve one-second synthetic system FFmpeg 7.1.5 encode, strict decode and whitelisted ffprobe checks passed. Fixed rate/channel count and reported layout where available are validated. Installed codec inventory controls availability; packaged runtime and UI remain unverified. No Bluetooth transmission or WMA fixed-point equivalence claimed. PCM module evidence upgraded from research to partial; no new module IDs assessed.

Eight native legacy audio export profiles: SEGA CRI ADX, LEGO Racers ALP, Ubisoft Rayman 2 APM, Argonaut Games ASF, Flash ADPCM and Nellymoser audio, Creative Voice VOC and Yamaha SMAF. Fixed sample rates and channel counts are validated along with codec and reported channel layout where supported by the container; all eight passed one-second synthetic system FFmpeg encode, strict decode and whitelisted ffprobe checks. Availability is conditional on the packaged encoder, decoder, muxer and demuxer; installed UI/runtime acceptance remains pending. These presets can remix or resample source audio. No new VLC module IDs assessed; ADPCM source evidence upgraded from research to partial.

Eight native eight-channel audio export profiles: FLAC 24-bit 7.1 at 48/96/192 kHz, WAV 24-bit PCM 7.1 at 48 kHz, WAV 32-bit float PCM 7.1 at 96 kHz, WavPack 32-bit 7.1 at 96 kHz, Ogg Opus 7.1 at 48 kHz, and ALAC 24-bit 7.1(wide) at 96 kHz. Added output bit-depth validation where applicable and FLAC to the output inspection whitelist. All eight synthetic eight-channel tone exports passed system FFmpeg encoding, strict decoding and ffprobe layout/rate/codec checks; integer bit depths checked where reported. These fixed-layout presets may remix input; ALAC wide layout differs from standard 7.1. The tested FFmpeg MLP/TrueHD encoders support at most six channels, so no eight-channel MLP/TrueHD preset was enabled. Installed runtime tests remain pending; no new VLC module assessment.

Seven surround export profiles: DTS 5.1, MLP 5.1 at 48/96 kHz, TrueHD 5.1 at 48/96 kHz, AC-3 5.1 and E-AC-3 5.1. MLP uses rear channels; other profiles use side channels. Fixed output channel layouts may remix the source and do not create discrete surround information from stereo. Added exact rate/layout/stream verification; repaired the conversion probe whitelist for raw MJPEG, DTS, MLP, TrueHD, aptX and aptX HD from the preceding builds. All seven system FFmpeg synthetic six-channel tone exports passed strict decoding and whitelisted ffprobe codec/rate/layout checks. Packaged runtime and UI tests remain pending. DTS/MLP/TrueHD encoders remain upstream experimental. No new VLC module classification.

Six elementary audio conversion profiles: DTS, MLP, TrueHD, native MP2, aptX and aptX HD, fixed stereo 48 kHz. DTS/MLP/TrueHD use explicitly experimental FFmpeg encoders. Encoder, decoder, muxer and demuxer availability checks and full output decoding, codec, sample rate and channel checks are required before publication. Six synthetic one-second stereo 48 kHz exports with system FFmpeg passed automatic input detection, strict decoding and ffprobe codec/rate/channel checks. Packaged application tests and multi-channel output remain pending.

Five video-only elementary export profiles (raw MJPEG, MPEG-1, MPEG-2, H.264 and HEVC), with encoder/decoder/muxer/demuxer capability checks, no audio or subtitle streams, and full decode/codec/pixel verification before publication. Synthetic encode/decode/probe checks for these formats passed with development system FFmpeg; packaged converter tests and installed verification remain pending. Multipart MJPEG was investigated but not enabled: FFmpeg mpjpeg output ends with a boundary that triggers strict demux EOF failure, including after a closing-boundary experiment.

Four native video presets: blue- and green-screen greyscale key matte previews, two-view horizontal duplication and four-view duplication. Synthetic FFmpeg filter smoke checks passed on the development environment. The bluescreen and clone modules receive partial assessments only: full compositing, separate output windows, exact VLC equivalence and installed runtime tests remain open.

Native queue fast basic 48 kHz resampling, bandlimited 44.1/96 kHz resampling, stereo widening and native video motion-vector visualization. System FFmpeg synthetic input smoke checks succeeded; packaged mpv/FFmpeg and installed playback remain unverified. Fast basic resampling is a functional alternative to VLC ugly_resampler, not a source port. Motion vectors are not VLC motion-detection rectangles.

Discover and other non-Collections live-tile previews retain Library navigation without collection shortcuts. The Collections tile and full Movie Details retain named collection links and All Collections. No change to playback or trailer actions.

Four native video presets: deterministic block scrambling, animated ripple distortion, and dimension-bounded top-left/top-right logo removal. Existing FFmpeg filter discovery controls availability. Three additional VLC modules receive partial assessments (puzzle, ripple, erase); interactive puzzle controls, arbitrary mask editing, exact VLC equivalence and installed playback remain open.

Collection navigation hotfix: shared movie details and live-tile preview routes; local acceptance pending.

**Read first:** [Owner-approved engine reuse and commercial licensing policy](ENGINE_REUSE_POLICY.md). This supersedes earlier blanket GPL/LGPL rejection. LGPL is approved with compliance; GPL case by case; permissive preferred; paid last resort. Reuse mature upstream engines whole wherever feasible. All formats remain targets. Do not remove restored LibVLC simply for being LGPL.

**Next:** Finish VLC parity on main. 1.314.0 restored system LibVLC 3.x/X11 continuous disc route and unmodified Python binding; 1.316.0 adds native disc audio/subtitle selection and mute; 1.317.0 adds isolated LibVLC core preflight before disc launch; 1.318.0 adds separate system libbluray BD-J capability diagnostics; 1.319.0 adds validated direct title/chapter selection through the same continuous engine; 1.320.0 adds native queue selected-track startup and encoded gapless boundary fixtures; 1.321.0 adds limited X/26 Latin character overlays and error correction; 1.322.0 adds native optical audio/subtitle delay controls and expanded module evidence; 1.323.0 adds native optical rate and forward frame stepping; 1.324.0 adds native queue ReplayGain and pitch preservation; 1.325.0 adds native optical picture presets; 1.326.0 aligns legacy external soundtrack picker and native decoder input routes; 1.327.0 checks both runtime demuxer inventories and source audio metadata before native soundtrack conversion; 1.328.0 adds SRT caller output and shared sender capability checks; 1.329.0 adds RIST unicast MPEG-TS sender via existing FFmpeg/librist, saved profiles and platform module classification; 1.330.0 adds optical audio channel modes using existing LibVLC; 1.331.0 adds optical audio output device enumeration, selection and reported/requested state; 1.332.0 adds optical equalizer presets and independent movie Fix Match; 1.333.0 adds native optical custom graphic equalizer gain controls; 1.334.0 expands local VA-API hardware playback, local statistics and movie version/file information navigation; 1.335.0 adds native optical authored title/chapter descriptions and native media statistics; 1.336.0 adds optical video track selection; 1.337.0 adds native optical seek jumps and approximate A–B repeat; 1.338.0 adds native gapless queue shuffle/unshuffle and seek jumps; 1.339.0 adds native queue audio output layout and diagnostics; 1.340.0 adds broadcast Fastext editorial links; 1.341.0 adds fourteen native FFmpeg effect presets and ten partial module assessments; 1.342.0 adds seven native audio effects and two video presets with eight new partial module assessments; 1.343.0 adds 22 native converter presets, software AV1 selection and 16 new partial module assessments; 1.344.0 adds 36 native converter profiles, seven picture presets and two new partial assessments. 1.345.0 adds 11 legacy converter profiles and 14 picture presets including native postprocessing. Installed optical playback, BD-J, Wayland, gapless physical continuity, enhanced teletext, full module audit and actual distribution compliance remain open. Read [VLC completion register](VLC_COMPLETION_REGISTER.md) for the authoritative remaining work. Existing source commits are not local installations or tagged releases. This header supersedes stale version references below; historical UI details remain retained.


**Permanent build reporting requirement (owner, 2026-12-06):** Show the VLC module assessment progress meter in every build response, including unrelated builds while VLC parity is open. Read the current repository assessment and baseline (or run `python3 maintenance/audit_vlc_modules.py --summary`), show assessed / total, remaining assessments, and verified count separately. Never equate audit coverage with playback parity. Current checkpoint: 306/496 assessed (222 partial, 31 research, 53 platform-specific); 190 unassessed; 0 verified. Platform-only classifications are not implemented features.


**Movie Fix Match (1.332.0):** Movie Fix Match now searches Cinemeta directly by title/year or IMDb ID, even before Jellyfin indexes the file. Explicit Search Jellyfin remains available. The chosen match is saved in the local catalog with IMDb identity, available details and poster, preserving existing manually selected artwork and field locks. Automatic metadata refresh cannot overwrite a direct match; provider busy, unavailable and empty results are distinguished. No full rescan required. Automatic writeback to Jellyfin is not implemented; source fixture added, installed acceptance pending.


**Surface playback performance (1.334.0):** Owner observed stutter during a 1080p 10-bit HEVC MKV resume, with FFmpeg software libx264 re-encoding and substantial swap writes. Local playback performance: remove the network-only VA-API restriction for regular local files, allow 10-bit 4:2:0 HEVC/VP9 decode surfaces, and prefer runtime-listed h264_vaapi/scale_vaapi for clean local MP4 compatibility streams. If hardware encoding is unavailable, VA-API decode may feed software encoding; hardware startup failure keeps existing software fallback. Bound local software MP4 encoder and filter threads on low-memory hosts. Local Media Information statistics now request decoder mode, output encoder and video-copy state using the existing session-token route. This is still compatibility transcoding, not full native zero-copy HEVC presentation. Full direct playback, background-preview and scan throttling, hardware initialization on the Surface, memory improvement and frame continuity remain open. No new dependency.

Windows screen right-click actions for the displayed local item now include View Movie/Episode Details, Media Information and Show in Folder without starting playback. Movie version selection is an expandable, wrapping list with independent play and file-probe actions. Existing editions/preferred-copy controls are retained; per-file probe now includes pixel format, codec profile and available bit depth/bitrate. Source fixture added; installed verification pending.

---

## Library top-gap removal + richer Movies/TV list bars (2026-12-01)

- The previously hidden 8px topbar has been removed from the layout rather than leaving an empty grid track. All standalone Library routes use one content grid row; Home, Movies, TV, Live TV, DVR and Studio start at that top edge. DVR/Studio also remove the remaining internal outer insets while preserving the sidebar, OS title bar and fixed application footer.
- Card sizes from the preceding builds are unchanged. List view now adds a facts row to Movies and TV Shows titles only, including real release year, up to two known genres, verified rating, duration and file extension, or TV season and episode totals from the indexed library. Unavailable/progress labels reflect stored history. Missing fields stay blank, no synthetic years/ratings/runtime.
- This is a renderer/style change only. No scanner, DVR/recording engine, source files, codec or indexed metadata were modified.

---

## DVR Centre opening and page-fit repair (2026-12-01)

- Root cause: `open()` called `resetWindowSize()` although that function was defined only inside `init()`, causing a `ReferenceError` before DVR could open. The original reset handler, workspace and size state now share the enclosing DVR module scope and are reused on Open, Reopen and Reset.
- DVR Centre alone now removes the invisible 8-pixel title/header grid row. Its existing workspace fills the page to the right of the navigation sidebar, beneath the native window title bar and above the app footer. Studio and other pages are unaffected.
- No P2P, yt-dlp, DVR recording, video playback or user media data were modified. Manual resizing remains session-only.
- Source regression tests cover the opening path, reopening after close, preserved mixed-job controls, and route-scoped layout. Physical Ubuntu window acceptance is still pending.

---

## Collection-only Rescan Movies and Rescan TV (2026-12-01)

- **Movies page:** The **Rescan Movies** button sits immediately next to **Add Folder** in the collection's existing action row.
- **TV Shows page:** The **Rescan TV** button occupies the same position, with no redundant top-bar button. Neither button appears on Home, Watchlist, Collections, Live TV, Studio or DVR.
- Both reuse the existing manual, cancellable library scanner. The standalone IPC bridge accepts an optional movie/TV source kind and searches only corresponding assigned roots, keeping the shared source registry unchanged. The IndexedDB ingest restricts missing-file reconciliation to those roots; it never marks the other collection unavailable merely because that collection wasn't scanned. Disconnected sources and cancelled scans keep their previous safeguards. Browser fallback scans the matching saved folder category.
- Buttons disable while a scan or maintenance operation is active. Existing metadata verification for the scanned roots and viewing-history preservation are retained. The top-level Scan Library action still scans all assigned folders.
- JavaScript syntax, source checks and an isolated ingestion fixture confirm that TV-only rescan cannot mark movies missing (and vice versa), that a scan with zero roots changes nothing, and that incomplete scans do not mark items missing. Native Ubuntu UI/drive runtime verification remains outstanding.

---
## Approved compact Home navigation and vintage Discover (2026-12-01)

- **Top:** Remove duplicate page-name headings such as Home, Movies, TV, DVR Centre, and Studio. Keep navigation in the existing sidebar, and reclaim the heading height to raise Discover and expose more of Up Next. No changes to artwork/card dimensions or the existing section collapse controls.
- **Sidebar:** Persisted Cards/List controls are now a compact **icon-only pair** (`▦`/`☷`) above Settings. Accessible labels and hover titles still identify the actions. The Server shortcut is restored **directly under Settings** in the sidebar, preserving its server-status light and Settings → Server behavior.
- **Discover:** Fix the unintentional modern-movie fallback when the selected vintage era has no catalog matches. The default remains 1980–1994, weighted toward the 1980s; if that era runs out, prefer other pre-2000 classics, not recent releases. Search unfiltered film catalogs when a genre-limited search is overly modern, and allow previously shown vintage suggestions to repeat before using a modern film. If no suitable vintage film exists, show the existing unavailable/retry message rather than falsely claiming a modern title matched. Explicit 2000s/2010s/recent tastes still honor those user choices.
- **Later build: local profiles:** After the current UI/DVR/Studio work is settled, plan a household profile switcher with a shared media library and **separate watch history, resume progress, watchlist, Up Next and Discover taste preferences**. Migrate existing data into the default profile without losing it. Keep profiles local and optional, **no account, sign-in, pairing, cloud sync or mandatory passwords**; no server/engine replacement. Profile UI, persistence migration, and acceptance tests are **roadmap only, not implemented yet**.

Version **1.35.0** remains the current development version. Native Ubuntu appearance and mixed-library acceptance still require installed testing.

---

# CURRENT BUILD HANDOFF (replace in place, not permanent)

Updated 2026-12-01. This file replaces older, superseded handoff instructions. Delete when its contents are fully absorbed into the authoritative plans. No dated handoff pile.


## Integrated DVR and Studio page-fit layout (2026-12-01)

**User-approved page geometry:** DVR Centre and Studio fill only the available main content column to the right of the existing navigation sidebar, under the application top bar and above the fixed footer. Neither is a new fullscreen, standalone window or modal takeover. The navigation stays usable, and the original DVR controls, Player, recording/P2P/yt-dlp engines, and Studio's current three-pane editor features are unchanged.

**DVR Centre:** Its existing panel flexes with the Library main grid and the transfers table/inspector consume the remaining height. Opening it always resets obsolete smaller saved dimensions. Manual Resize still works for that visit and Reset restores the page-fit default. DVR changes were confined to the page class, layout CSS, and sizing state: no downloaded files or user settings other than the legacy panel dimensions are modified.

**Studio:** The existing `#dkStudio` renderer remains the same editor UI, but now opens as a non-modal inline Library page instead of a centered dialog. Close, main-sidebar navigation and live/DVR navigation remove the page and release session-only media previews normally. Existing Audio, Disc, Cover and Restoration Studio modes retain their current controls, and the original editing pipeline and project storage are untouched. The approved editor's Media Pool, preview, timeline, Inspector and page tabs are preserved without pretending that advanced editing/rendering functionality is already implemented.

**Verification boundary:** Source syntax and regression source contracts are available, but physical Ubuntu layout acceptance remains unverified. Version **1.35.0** is unchanged because this is a layout correction rather than a new feature release.

---

## DK Studio: non-destructive Split at Playhead (2026-12-01)

**Built in source on main**, inside the existing DK Studio In/Out inspector: a selected local source clip can be split at the preview playhead into two adjacent timeline references. Split validates a finite source duration, current In/Out boundaries and minimum clearance from both ends; it preserves the original file and copies only reference metadata. Each side gets its own ID and session object URL from the same selected File, so subsequent relinking can be independent. The updated references save through the existing project store. The original Player, video decoder and media-export tools are unchanged.

This is **not** frame-accurate multitrack export, audio mixing or full DaVinci parity. Script syntax and source regressions can be checked without hardware, but playback, pointer interaction and source relink on installed Ubuntu remain unverified. Development stays at 1.35.0 as these are sequential single-feature changes. Next Studio milestones include undo/redo and real timeline composition/export.

---

## µTorrent tracker-management build (1.35.0, 2026-12-01)

Committed additively on `main`: Add, Refresh, and Remove controls live together in the **existing DVR Centre Trackers inspector**, not in another manager. The ported DK Media Plus libtorrent backend uses `torrent_handle::add_tracker` and `replace_trackers`. Removal targets one exact URL and preserves all remaining trackers and tiers; adding duplicates is rejected. URL input is restricted to bounded HTTP(S)/UDP tracker destinations without embedded credentials, fragments or control characters and has a second native check. A torrent supports up to 128 tracker entries. Existing fastresume persistence is used, with no media deletion, player or engine replacement.

Development remains **1.35.0**: source-syntax checks are not a compiled native libtorrent binary or installed Linux acceptance. This is not a tagged release; no local install or GitHub Actions. Next µTorrent items are connection/port/proxy settings and native runtime validation, followed by remaining VLC and Studio parity.

---

## 1.35.0 µTorrent parity slice: RSS subscriptions + weekly bandwidth schedule (2026-12-01)

**DVR Centre now has an RSS Feeds inspector tab, not a separate manager.** Subscription inputs: a public HTTP(S) RSS/Atom URL, an optional case-insensitive title substring filter, and explicit opt-in to auto-add *new* magnet entries. First successful refresh is baseline only, never an automatic backfill of older entries. Each subscription is persistent with a bounded seen-identity ring; feeds refresh about every 30 minutes while the application is running or on demand. Manual `+ Queue magnet` remains possible. Duplicate subscriptions are rejected; up to 20 feeds are supported; auto-add is limited to three new valid magnets per feed refresh. Removing a feed never deletes previously queued transfers.

**Trust/packaging boundary:** New `desktop/dvr-rss.cjs` reads up to 1 MiB of RSS/Atom XML, rejects DTD/external entities, accepts only standard-port public hostnames, pins a public IPv4 DNS resolution per request, caps redirects and times out network requests. The existing DVR coordinator calls its parser; it never accepts local file URLs, private-host fetches, or arbitrary executables. UI uses textContent for feed data. `maintenance/library_bundle.py` and `sync_original_runtime.py` explicitly include the new module in the Electron archive and verify its bytes, which is necessary to avoid breaking the installed standalone runtime.

**Limitations:** Automatic downloads support valid `magnet:` links only. Feed HTTP(S) .torrent enclosures aren't imported as remote torrent metadata yet; an XML document is not a verified torrent source. RSS is opt-in, does not run with Kinehall closed, and no RSS runtime/network acceptance has been claimed. The existing native torrent engine and Player remain untouched.

**Weekly schedule extension (1.35.0 build):** Select any subset of Monday–Sunday inside the existing P2P bandwidth section. A time range crossing midnight continues into the following day based on the selected start day. A matching start/end means all day on the chosen days. Outside selected days/hours Kinehall restores the torrent's saved manual speed caps. No additional schedule window or new torrent engine.

---

## 1.34.0 source build: temporary P2P streaming, bandwidth schedule/graphs, VLC sleep timer, Studio cut points (2026-12-01)

**Committed to one `main` branch. No replacement of the Player, libtorrent or native editor tools. Local Ubuntu acceptance is still pending.**

### µTorrent parity progress
- DVR's opt-in **Stream only (temporary)** checkbox applies to magnet and .torrent sources. Each temporary transfer downloads into `app.userData/dvr-center-v1/stream-cache/<generated-id>`, never the user's Movies/DVR permanent folder. The job is not persisted to `queue.json`. The cache is erased after its unique Player stream is released, when the user navigates away from Player, or when the transient helper stops; a startup sweep removes stale app-owned 24-hex-id cache directories after crashes. No arbitrary path deletion. The auto-watch request launches the existing Player when metadata exposes a video file.
- `Watch in Player` now chooses the previously selected video or a suitable video candidate automatically, preferring browser-native MP4/WebM. The same original libtorrent HTTP range server provides seeking. A different unsupported codec can still require future native decoder work.
- Global **daily bandwidth schedule** in existing P2P inspector: 24-hour local Start/End times, down/up KiB/s caps, on/off toggle. Wraps midnight, matching start/end means full day; 0 means unlimited. Per-job saved limits are restored outside scheduled hours. The native helper's existing `limits` command applies the effective caps; no extra P2P engine is introduced.
- **Activity transfer graph**: 120 in-memory samples (roughly five minutes) for up to 32 recent P2P jobs, showing real upload/download speeds in blue/red. No synthetic history or persistent telemetry.
- **Caveats:** Temporary mode still uses *disk* for libtorrent's download pieces; it is auto-deleting cache, not a zero-disk streaming engine. No strict disk cap or native zero-priority piece-only policy is claimed. Complete µTorrent parity still needs per-day scheduling/RSS automation, advanced trackers/proxy/port controls, optional remote dashboard, meaningful speed/runtime tests and more.

### VLC parity progress
- Session-only 15/30/45/60/90/120-minute **Sleep Timer** inside original Player Settings. Uses the Player's own Stop behavior, retains resume/watched position and has an Off control. It does not replace the ten-episode "Still watching?" logic. Existing VLC-style EQ presets, playback info, speed, A-B, subtitles and crop stay unchanged.
- Native interactive DVD/Blu-ray navigation, complete output/HDR coverage and full packaged codec acceptance remain open. No full VLC parity claim.

### Studio progress
- Studio Inspector includes **Relink local media** for the current session, non-destructive **In/Out seconds** saved with project metadata, **Mark In/Out at playhead**, **Preview range** and **Clear range**. Preview is browser-native via session object URLs (revoked when Studio closes); the saved project contains metadata only, not source bytes. Clip blocks display chosen in/out times.
- Timeline is still a planning/edit-decision surface. Rendering a multitrack edited video file, true audio mixing and a color-node compositor are future work. Do not present it as DaVinci parity.
- Bundled feature source touches `desktop/dvr-center.cjs`, `desktop/library-host.cjs`, `docs/dvr-center.js/css`, `docs/player.js/css`, `docs/library-home.js/css`, `docs/index.html`, `docs/library.html` and README. Development version **1.34.0**; release gate remains false.

**Acceptance order:** Update local once from main; verify transient magnet/.torrent playback through Player and cleanup, ordinary permanent torrent untouched; test overnight scheduled caps and restoration; Activity speed chart; Player sleep timer and Studio session relinking/trims. Full hardware/runtime acceptance deferred to owner.

---

## PREVIOUS BUILD: 1.33.0 baseline for 1.34.0 (2026-12-01)

The prior 1.32.0 Home layout directive below is **superseded** where it says hide Home Movies/TV. The user explicitly reported that change broke Home and requires scrolling to Movies and TV again. Source repairs now restore both Home shelves and their cards. The latest approved Home appearance: larger borderless art-forward Discover, plain collapsible heading (same as the other shelves, no highlighted tab), left click watch options, right click taste preferences, independently collapsible Continue Watching and Up Next, silver-blue understated dividers, larger List View rows and legible text. See `docs/library-home.js`, `docs/library-home.css`, `docs/library.html`.

Owner explicitly requested **consecutive builds**, prioritizing µTorrent parity, then VLC, then a Resolve-inspired Studio layout. Committed in development **1.33.0**:
- DVR Centre: native torrent's local byte-range streamer opened in the existing Player using `dk-dvr:play` via private loopback-only bridge; preserved ongoing transfer. Classic persistent torrent labels, inspector edits, dynamic label filters and sort column. **Normal torrent destination is still used**. True temporary stream-only and full classic µTorrent parity NOT complete.
- VLC: inline named 10-band EQ save/recall/delete in original Audio Enhancements, no added playback engine or separate menu.
- DK Studio: original three-pane full-window layout with real session-only video/audio file preview, sequence-reference timeline and editable track assignment/reordering, Inspector, workflow tabs. All actual editing/conversion commands still use existing tools; no frame-accurate multitrack rendering yet.
- Development version/source title: **1.33.0**, `release_ready=false`, README brief; asset cache revisions updated, no version tag claimed. **Physical Linux installation was not performed by this development session.**

Next: confirm updater completes and report any failures; then continue libtorrent temporary stream-only lifecycle/RSS scheduler, VLC authored discs/HDR/output integration and a real non-destructive Studio timeline implementation. Build additively on the single `main` branch. Never replace existing Player/libtorrent engine or import GPL/proprietary source without review.

---


## CURRENT BUILD: Discover + yellow watched corners + section dividers (1.32.0, 2026-12-01)

**Source committed to `main`, local visual acceptance pending.** Home shows Discover, Continue Watching, and Up Next, separated by subtle full-width silver-blue lines. The standalone Movie/TV collection and Watchlist shelf sections use the same dividers. Your Movies/Your TV Shows do not reappear on Home.

Discover has a separate heading and collapse chevron matching other Home sections. The card shows cinematic artwork, title/year/genres and a short description without the former on-card Minimize, Tune Suggestions, or source-link panels. Left-click/Enter opens the movable watch/search dialog; right-click/Context Menu opens decade, genre and movie/TV preferences. The small Next arrow is separate. All existing watched buttons retain their original toggle handling and accessibility state but render as bright yellow folded corners without a circle or checkmark.

Changed: `docs/library-home.js`, `docs/library-home.css`, `docs/library.html`, `README.md`, `desktop/library-host.cjs`, `maintenance/release-gate.json`, `docs/ROADMAP.md`. **Development version 1.32.0**, `release_ready=false`; player/codec pipeline unchanged. The earlier update preflight false positive for Live TV's intentional list layout was fixed in `maintenance/library_bundle.py` (`b015996`). Local installer and on-screen acceptance remain unverified until updater output is received. VLC and classic µTorrent parity remain unfinished and separate work.

---

## UI SIZE CONTROLS (2026-12-01, committed source)

DVR Centre now has a Player-style bottom-right white Resize arrow and red Reset button. Pointer or keyboard arrows resize the workspace; viewport-clamped width and workspace height persist locally, Reset restores the default. Bigger standalone modal dialogs (such as Studio and Library) now receive equivalent Resize/Reset controls through existing `docs/ui-dismiss.js`, while compact confirmations are left unchanged. Dialog dimensions are clamped to the viewport and their content remains scrollable rather than clipped. Sources: `docs/dvr-center.js`, `docs/dvr-center.css`, `docs/ui-dismiss.js`, `docs/player.css`, `docs/index.html`, `docs/library.html`. This is source-only; installed-UI acceptance remains open. No new build branch, release tag or engine replacement.

---

## LATEST: VLC parity resumed, digital passthrough safety (development 1.31.0, 2026-12-01)

The user's newest direction was **"build whatever is next for vlcparity"**. This supersedes the older handoff's "VLC parity shelved" priority. The active owner-approved VLC queue at `docs/ROADMAP.md` identifies **compressed HDMI/IEC958 digital audio passthrough** as the current feature. Existing Kinehall native mpv/FFmpeg and decoded PCM paths are preserved; **do not begin queued HDR/DVD/Blu-ray items until digital audio reaches an accepted state or the owner changes priority**.

**Committed source:** `desktop/digital-audio-route.cjs` supplies bounded, pure HDMI receiver ELD codec policy. `desktop/codec-host.cjs` matches the selected ALSA card to a uniquely connected receiver, checks format advertisement (AC-3/E-AC-3/DTS/DTS-HD/TrueHD), rejects known unsupported/disconnected routes, and periodically detects active receiver loss. The existing Player then returns to decoded PCM. `desktop/codec-preload.cjs` adds guarded read-only compatibility IPC. `docs/player.js` shows selected output capability and real error reason in the existing Audio settings. SPDIF and ambiguous HDMI routes stay explicitly **unverified**, with native mpv negotiation still mandatory.

**Continuation fix:** When HDMI reports monitor present but ELD is invalid or still refreshing, the receiver policy now reports capability **unverified**, not **disconnected**. Native negotiation remains the deciding check; actual unplugged receivers still report disconnected. Regression fixtures cover both states. No original playback pipeline is replaced.

**Original-install packaging:** `maintenance/codec_bundle.py` includes the policy module in both source and installed-native-codec paths. `maintenance/sync_original_runtime.py` checks actual bundled bytes. Test: `desktop/tests/vlc-digital-receiver.cjs`. Player cache revision updated. Source verification only; neither a physical HDMI receiver nor a private redistributable LGPL mpv SDK was present to complete acceptance.

**Version:** corrected to **1.31.0 development** because prior commits included several substantial Library/Live TV/DVR/Discover features, not merely bug fixes. Updated `desktop/library-host.cjs`, `maintenance/release-gate.json`, roadmap, README, release notes. `release_ready` remains **false**, and physical receiver acceptance remains unverified. **Git tag v1.31.0 still needs publication/verification** (the existing local updater has version-tag publishing; no tag claim until confirmed). No local update requested in this turn, no extra branch or GitHub Actions.

---

## Active owner directions
- Repository: https://github.com/dereksparks1982/dkkinehall ; **single main branch**, no GitHub Actions, no experimental release branch. User says **build** to authorize changes. Do not supply local-update commands unless requested. No gratuitous version bump.
- **Current priority:** accept 1.32.0 Discover/corners/dividers on the installed Home screen, then resume missing VLC and classic µTorrent parity via additive, vetted components. Preserve the reliable Player, indexer, tuner and existing P2P/yt-dlp DVR.
- **Virtual television networks**: always advancing clock-based movies/episodes; central Live TV EPG. Normal channels get *modern/current* commercials so user can stay informed. Only retro-specific channels get era-matched commercials. Commercial insertion/source discovery must be automatic, not manual. Current code has scheduling foundation but NO automatic ad content feed.
- Sidebar all navigation buttons: **selected white, unselected blue**, including **Home**; Player red unchanged. The existing `dkNavRecordings` destination is visibly named **DVR Centre**, with the same route/icon/selection behavior; do not rename the stable code ID. Discover stays compact (210–265px, or 56px minimized), including right-side details and the fixed Next suggestion control; preserve Cards/List browsing.
- Keep README concise, developer detail here/in dedicated docs. User wants a well-polished release before public promotion.

## NEWEST SOURCE BUILD: compact Discover, List View, random item #28 (2026-12-01)

User requested to fix the Discover size that covered half of Up Next, provide List View for all Library areas, right-click preferences to see mostly **1980s / early 1990s movies** and favorite genres, then choose and implement one random expansion-backlog item. User said **build** explicitly; `main` has source commits.

- `docs/discover-taste.js`: original local recommendation preference normalizer / chooser. Defaults: 1980–1994, with the 1980s preferred about 75% when both 80s and early-90s candidates exist, and mostly movies. Uses Cinemeta metadata and bounded paginated catalog queries; source can still be unavailable or lack matching years, so avoid claiming perfect suggestions.
- `docs/library-home.js` / `docs/library-home.css`: consistent **210–265px Discover**, left info/right quick links (external stream sources or local Play/Details/reference links), an explicit **Minimize/Expand** that persists as a 56px strip and stops wasteful background rotation while minimized. Right-click/Shift+F10 opens Tune Discover (era, multiple genres, movie/TV mix). Saved via localStorage. No new account or library file mutation.
- Cards/List control in Library top bar and compatible list rows for **Home, Movies, TV, individual episodes/seasons, Watchlist, Collections, Continue Watching and Up Next**. Preserve collapse states, click/right-click and watched markers. Live TV adds **Channel List** beside Cards and grid EPG; DVR Centre retains its integrated classic job table. `docs/library.html` cache revisions updated.
- **Random pick from the 28-item expansion backlog: #28, read-only second-screen companion.** First working-source slice: existing home-viewer endpoint `/companion` and read-only API `/api/companion`, reading only sanitized title/play state/rounded progress from a private native snapshot. Existing Player event channel writes snapshot, no new service or playback controls, no future spoilers. Sources: `docs/player.js`, `desktop/library-host.cjs`, `desktop/library-indexer.cjs`. `docs/index.html` Player revision updated. **Remaining** actor/filmography context, time-aware maps, polished e-ink mode and installed acceptance: backlog item #28 is *not fully complete*.
- Regression `desktop/tests/discover-list-companion.cjs` and updated `desktop/tests/library-sidebar-selected-color.cjs`. README/roadmap/backlog synchronized.
- **No local update requested** in this step. No new release, branch or GitHub Actions. Source-level checks are not proof of real installed UI.

**Next thread:** Check `docs/ROADMAP.md` top section and current main HEAD, then test 900px-tall Home (Up Next in view), actual right-click preference persistence, list rows and Card toggle, Live TV channel list, optional viewer `http://<existing-viewer-host>:8097/companion` on an authorized device, and idle/paused/playing current-title behavior. Complete any bugs without altering reliable local playback. After owner prioritizes again, resume DVR Centre and Live TV reliability (not VLC parity).

---

## 28-item companion expansion backlog, 2026-12-01

User provided three rounds of media-center companion ideas in an attached pasted search conversation and asked that **all of them be added to the roadmap**. This is a documentation-only request, not authorization to start building 28 new systems. Completed documentation:
- `docs/ROADMAP.md`: an explicit **28-item future checklist** grouped as practical companion integrations (10), extended media-center features (9) and experimental/hardware ideas (9).
- `docs/MEDIA_CENTER_EXPANSION_BACKLOG.md`: **all 28 proposals**, including original named reference tools (Sonarr/Radarr/Lidarr, Bazarr, Jellyseerr/Ombi, TinyMediaManager, RetroArch/EmulationStation/Playnite, Sunshine/Moonlight, HDHomeRun, Symfonium/Feishin, Hyperion, ErsatzTV/dizqueTV, Threadfin, ARM, NFC/TapTo, Syncthing/IPFS/WebTorrent, Syncplay, Home Assistant, Anime4K/FSR/NNEDI3, TubeArchivist, weather ambience, intermissions, ESP32 physical effects, RF CRT coax, DeOldify/Real-ESRGAN/RIFE, Whisper/semantic scene search, offline portal, USB sneakernet, second screen). Includes distinctions between foundations and unbuilt functions, permissions/privacy and implementation ordering.
- Existing DVR/Live TV priorities remain at the very top. Do NOT mistake ideas in the pasted material for owner-selected development work or verified product capabilities. **Modern commercials remain default; retro ads only on classic networks**, per current owner policy.

**Next thread:** read the new backlog if owner asks for any of these companions or unusual features. Otherwise stay focused on physical DVR Centre, Live TV and EPG acceptance.

---

## Unified Classic DVR Centre build, 2026-12-01 (latest)

User approved one interface for yt-dlp downloads, torrents/magnets, and current Live TV recordings/schedules, modeled on traditional µTorrent Classic. Keep Kinehall's established player and engines, no duplicate managers. Sidebar DVR Centre must stay on one line, and every sidebar navigation button has identical size.

**Committed source:**
- `docs/dvr-center.js` replaced the previous tall card list with one compact sortable 10-column job table, category pane, selection, shared job toolbar, responsive status footer, and keyboard/draggable lower inspector with General/Files/Peers/Trackers/Recording/Activity. P2P file priorities, reannounce/recheck, speed/seed controls, preview command remain in proper context. TV row cancellation and series rules use original Live TV DVR bridge. yt-dlp / P2P statuses still use the real native DVR Centre bridge. Source strings use textContent, not innerHTML. Background refresh preserves selection, scroll positions and active edit inputs.
- `docs/dvr-center.css`: compact desktop style integrated with current dark Kinehall colors, not a standalone separate app.
- `docs/library-home.css`: expanded navigation width and exact same button heights. Labels including DVR Centre are nowrap with desktop sizing; selected-white/unselected-blue and red Player remain unchanged.
- `docs/library.html`: revisioned DVR JS/CSS and sidebar CSS for installed-cache updates.
- `desktop/tests/dvr-unified-workspace.cjs`: deterministic mixed-job display and TV cancel routing check; `desktop/tests/library-sidebar-selected-color.cjs`: nav geometry check.
- `README.md`, `docs/ROADMAP.md`, `docs/DVR_INTEGRATION_PLAN.md`: concise public description and detailed technical roadmap.

**Scope truth:** Single UI now combines existing downloadable yt-dlp/P2P jobs with existing IPTV TV-DVR scheduled/recording jobs. It does not add unsupported native commands to the TV recorder. Recording from virtual channels, direct antenna programme scheduling, and screen capture feeding the DVR job database are still separate backend integration tasks. Real Ubuntu acceptance of installed UI, torrent libtorrent runtime and TV recordings remains outstanding. No additional developer branch, GitHub Actions, cloud sign-in or destructive changes to media files.

**Next:** complete source checks, use original `maintenance/update_existing_linux.sh` to update the installed app when user requests, verify UI/torrent downloader/TV scheduler, then add truly supported antenna, virtual channel and screen-capture job adapters rather than pretending those were integrated.

---
 
## Live TV reliability repair, 2026-12-01

Owner supplied screenshots showing: failed public channels (BBC Food/Buzzr), failed newly created local virtual network even while its guide showed The Americans/Dr No, absent World TV / antenna guide content, a large upper-left network error toast overlapping live replay buttons.

Committed on main:
- docs/player.css: smaller upper-left notice, live replay controls moved to upper RIGHT of video, separated from notice. docs/index.html cache bust.
- desktop/virtual-tv.cjs: FFmpeg and FFprobe now receive bundled Linux library path, start of stream returns 200 only when video bytes exist; encoder failures signal 503. Media duration probes now asynchronous with max two workers, not main-thread synchronous.
- desktop/codec-host.cjs, docs/player.js and desktop/library-host.cjs: dedicated virtual transport with explicit MPEG-TS demux and native decoding; existing player and other transports remain intact. No support promised for recording virtual channels yet.
- desktop/library-host.cjs: bounded public live source preflight before opening Player; try source alternates if the first stream is denied/dead and carry a reason back to the Live TV screen. Does not bypass geo-blocking/DRM or make third-party offline streams work.
- docs/live-tv.js: public provider M3U EPG URLs captured; EPG source chosen using actual country from US/Free/World directories; bounded, streamed XMLTV extraction for matching channels; Wichita/KS locally scoped fallback when actual scanned call-sign lineup matches; improved ATSC channel aliases and user-visible unavailable-source reason.
- desktop/tests/live-tv-stream-repair.cjs and live-tv-reliability.cjs cover source wiring. docs/index.html and docs/library.html cache versions updated.

**Honest status:** source commits only. Existing Ubuntu installation, Hauppauge HVR-955Q tuning, upstream BBC Food/Buzzr authorization/reachability, channel-to-EPG association and actual codec playback have NOT been verified by this chat. Do not claim full TV guide coverage or all third-party IPTV channels are playable. Plex's own EPG provider can differ from public XMLTV sources; its guide working is not proof an unconnected free EPG provider serves the same schedule. On-device verification is the next real acceptance gate. No forced user login or third-party Plex dependency.

## Current committed source
- DVR Centre separate from Live TV. docs/dvr-center.js + desktop/dvr-center.cjs implement yt-dlp saved jobs and optional real native DK Media Plus libtorrent P2P helper. Original TV DVR remains independent. See docs/DVR_INTEGRATION_PLAN.md for precise acceptance gaps.
- Virtual TV: desktop/virtual-tv.cjs is a new isolated local source clock/EPG/MPEG-TS service. desktop/library-host.cjs and desktop/library-preload.cjs wire guarded virtual channel IDs through current Player without opening arbitrary localhost streams. docs/live-tv.js and docs/live-tv.css add a Virtual TV channel manager and existing-guide integration. docs/library.html revisioned.
- Packaging: maintenance/library_bundle.py and maintenance/sync_original_runtime.py include the virtual engine in the original embedded Linux runtime. No separate executable/app.
- Home selected white / inactive blue CSS override: docs/library-home.css; Discover fixed-size content wrapper: docs/library-home.js, docs/library-home.css; docs/library.html revisions updated.
- Durable integration blueprint: docs/VIRTUAL_TV_INTEGRATION_PLAN.md. Read that for **what remains missing** (auto commercials, metadata presets, stable schedule snapshots, virtual DVR, Threadfin-style source aggregation, installed verification).
- **Status:** source committed to main, not a proven installed Ubuntu 24/7 broadcaster. Do not claim commercial auto-insertion, successful virtual DVR recordings, or actual film playback acceptance from source commits alone.

## Source-preserving follow-up order
1. Inspect current main; do not overwrite prior changes. Confirm native packaging and syntax/source regression checks.
2. Stabilize actual virtual TV stream playback, EPG timing, source duration cache and slow/missing USB disk recovery; maintain Player and other Live TV sources.
3. Smart genre/cast/era-matched virtual networks, then real IPTV aggregation/export, legitimate automatic current commercial source, virtual TV programme DVR.
4. Confirm on existing Ubuntu standalone app only when user explicitly asks to update locally; preserve backups and single updater policy.

## Navigation
- docs/VIRTUAL_TV_INTEGRATION_PLAN.md
- docs/DVR_INTEGRATION_PLAN.md
- docs/ROADMAP.md (large historical roadmap, top section takes precedence)
- docs/library-home.js + .css (Discover/Home)
- docs/live-tv.js + .css, desktop/virtual-tv.cjs (virtual TV)
- desktop/library-host.cjs, desktop/library-preload.cjs (IPC)
- maintenance/library_bundle.py and sync_original_runtime.py (runtime packaging)

No forced account/TLS/pairing for home viewing; no viewing-history ad trackers; user owns source media; preserve third-party licenses. If documentation conflicts, current owner's most recent request wins.


**Optical descriptions and statistics (1.335.0):** Native system LibVLC optical title and chapter descriptions now load on demand with real authored names, durations and chapter start offsets. Copy a bounded first 64 records per list and release the original native allocation using its full count; retain numeric navigation for unlisted entries. Clear stale chapter descriptions when titles change. Native media counters now expose input/demux bytes, corruption/discontinuities, decoded video/audio, displayed/lost pictures and played/lost audio buffers, with unavailable counters labelled and native bitrate converted to Mbps. The query is manual, not part of the 350 ms status loop. Existing X11-only optical route and software fallback remain unchanged; installed DVD/Blu-ray tests and full BD-J behavior remain open. No new dependency.
