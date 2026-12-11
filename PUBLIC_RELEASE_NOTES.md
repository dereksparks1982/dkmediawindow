## 1.360.0: Integrated AI Music and project-contained runtime

Consolidated development version for the builds since 1.359.0. Includes offline ACE-Step instrumental generation, simplified AI Music workspace, actual generation progress and elapsed time, recording storage, and migration of the verified AI runtime into the DK Media Window project. Owner completed a 30-second instrumental in 7m 51s before relocation and verified the relocated engine. Musical quality, vocal generation, generation after relocation, complete GitHub binary mirror and public standalone distribution remain unfinished. This is a development version, not a public release.

## 1.359.0: Native legacy game and tracker soundtracks

Expanded external soundtrack decoding to 36 additional candidate extensions and 15 demuxers, with bundled FFmpeg/ffprobe inventory gating, existing duration limits and local-file protocol restrictions. Eleven legacy generated samples (ADX, ALP, APM, Argonaut ASF, RSO, SoX, Wave64, IRCAM, AST, SBC, FLV Nellymoser) plus synthetic ProTracker MOD and Sega VGM passed system FFmpeg 7.1.5 probe and stereo Opus conversion. Optional tracker, console music and Musepack support depends on installed demuxers; individual untested formats remain candidates. No new third-party dependency added, no bundled-runtime verification. Twelve newly assessed VLC inventory modules (9 partial, 3 research). No theme/layout changes.

## 1.358.0: Purple default, independent favourites and native effects

Default DK Purple program-wide palette replaces stored custom button/tile colours once, including saved layouts and profile preferences; geometry, labels, fonts, lock states, layout names and ordering remain intact. Subsequent custom colours persist. Right-click tile colour picker is available even when positions are locked. Independent show and episode favourite stars appear inline in Player, queue, Library cards/details, Windows tiles and sidebar; episode metadata bold, existing text sizes retained, film single-star. 22 native playback effect presets (13 audio, 9 video) added through existing FFmpeg/mpv routes; all 22 synthetic system FFmpeg 7.1.5 filter expressions passed, independent favourites and one-time migration regression checks passed. Installed program visual/layout and runtime checks pending. No new dependencies.

## 1.357.0: Native video wall, motion mask and scopes; expanded VLC assessment

Eight native video presets: four selectable video-wall quadrant crops, thresholded motion-difference mask, luminance waveform, colour vectorscope and video histogram. All eight synthetic FFmpeg filter-to-MPEG4 smoke checks passed on the development system. Wall modes use one output only, motion mask is not object tracking, and scopes replace the picture. Existing functional routes mapped to the pinned VLC inventory: 14 new module assessments (12 partial, 2 research), with explicit gaps. Installed UI/runtime tests remain pending. No new dependency.

## 1.356.0: Native legacy PCM and compressed audio exports

Twelve native legacy and professional audio export profiles: WMA 1 and 2, RealAudio 1.0 14.4K, LEGO Mindstorms RSO, SoX 32-bit PCM, Sony Wave64 24-bit PCM, Berkeley IRCAM 32-bit float, Nintendo AST, CAF 64-bit float, AIFF signed 8-bit, Sun AU 32-bit PCM, and elementary Bluetooth SBC. All twelve one-second synthetic system FFmpeg 7.1.5 encode, strict decode and whitelisted ffprobe checks passed. Fixed rate/channel count and reported layout where available are validated. Installed codec inventory controls availability; packaged runtime and UI remain unverified. No Bluetooth transmission or WMA fixed-point equivalence claimed. PCM module evidence upgraded from research to partial; no new module IDs assessed.

## 1.355.0: Native legacy game, Flash and mobile audio exports

Eight native legacy audio export profiles: SEGA CRI ADX, LEGO Racers ALP, Ubisoft Rayman 2 APM, Argonaut Games ASF, Flash ADPCM and Nellymoser audio, Creative Voice VOC and Yamaha SMAF. Fixed sample rates and channel counts are validated along with codec and reported channel layout where supported by the container; all eight passed one-second synthetic system FFmpeg encode, strict decode and whitelisted ffprobe checks. Availability is conditional on the packaged encoder, decoder, muxer and demuxer; installed UI/runtime acceptance remains pending. These presets can remix or resample source audio. No new VLC module IDs assessed; ADPCM source evidence upgraded from research to partial.

## 1.354.0: Native eight-channel audio exports

Eight native eight-channel audio export profiles: FLAC 24-bit 7.1 at 48/96/192 kHz, WAV 24-bit PCM 7.1 at 48 kHz, WAV 32-bit float PCM 7.1 at 96 kHz, WavPack 32-bit 7.1 at 96 kHz, Ogg Opus 7.1 at 48 kHz, and ALAC 24-bit 7.1(wide) at 96 kHz. Added output bit-depth validation where applicable and FLAC to the output inspection whitelist. All eight synthetic eight-channel tone exports passed system FFmpeg encoding, strict decoding and ffprobe layout/rate/codec checks; integer bit depths checked where reported. These fixed-layout presets may remix input; ALAC wide layout differs from standard 7.1. The tested FFmpeg MLP/TrueHD encoders support at most six channels, so no eight-channel MLP/TrueHD preset was enabled. Installed runtime tests remain pending; no new VLC module assessment.

## 1.353.0: Native 5.1 surround exports and probe repair

Seven surround export profiles: DTS 5.1, MLP 5.1 at 48/96 kHz, TrueHD 5.1 at 48/96 kHz, AC-3 5.1 and E-AC-3 5.1. MLP uses rear channels; other profiles use side channels. Fixed output channel layouts may remix the source and do not create discrete surround information from stereo. Added exact rate/layout/stream verification; repaired the conversion probe whitelist for raw MJPEG, DTS, MLP, TrueHD, aptX and aptX HD from the preceding builds. All seven system FFmpeg synthetic six-channel tone exports passed strict decoding and whitelisted ffprobe codec/rate/layout checks. Packaged runtime and UI tests remain pending. DTS/MLP/TrueHD encoders remain upstream experimental. No new VLC module classification.

## 1.352.0: Native elementary audio exports

Six elementary audio conversion profiles: DTS, MLP, TrueHD, native MP2, aptX and aptX HD, fixed stereo 48 kHz. DTS/MLP/TrueHD use explicitly experimental FFmpeg encoders. Encoder, decoder, muxer and demuxer availability checks and full output decoding, codec, sample rate and channel checks are required before publication. Six synthetic one-second stereo 48 kHz exports with system FFmpeg passed automatic input detection, strict decoding and ffprobe codec/rate/channel checks. Packaged application tests and multi-channel output remain pending.

## 1.351.0: Native elementary video exports

Five video-only elementary export profiles (raw MJPEG, MPEG-1, MPEG-2, H.264 and HEVC), with encoder/decoder/muxer/demuxer capability checks, no audio or subtitle streams, and full decode/codec/pixel verification before publication. Synthetic encode/decode/probe checks for these formats passed with development system FFmpeg; packaged converter tests and installed verification remain pending. Multipart MJPEG was investigated but not enabled: FFmpeg mpjpeg output ends with a boundary that triggers strict demux EOF failure, including after a closing-boundary experiment.

## 1.350.0: Native key matte and clone previews

Four native video presets: blue- and green-screen greyscale key matte previews, two-view horizontal duplication and four-view duplication. Synthetic FFmpeg filter smoke checks passed on the development environment. The bluescreen and clone modules receive partial assessments only: full compositing, separate output windows, exact VLC equivalence and installed runtime tests remain open.

## 1.349.0: Native resampling, stereo widening and motion vectors

Native queue fast basic 48 kHz resampling, bandlimited 44.1/96 kHz resampling, stereo widening and native video motion-vector visualization. System FFmpeg synthetic input smoke checks succeeded; packaged mpv/FFmpeg and installed playback remain unverified. Fast basic resampling is a functional alternative to VLC ugly_resampler, not a source port. Motion vectors are not VLC motion-detection rectangles.

## 1.348.0: Separate Discover and Collections navigation

Discover and other non-Collections live-tile previews retain Library navigation without collection shortcuts. The Collections tile and full Movie Details retain named collection links and All Collections. No change to playback or trailer actions.

## 1.347.0: Native puzzle, ripple and logo removal

Four native video presets: deterministic block scrambling, animated ripple distortion, and dimension-bounded top-left/top-right logo removal. Existing FFmpeg filter discovery controls availability. Three additional VLC modules receive partial assessments (puzzle, ripple, erase); interactive puzzle controls, arbitrary mask editing, exact VLC equivalence and installed playback remain open.

## 1.346.0: Collection navigation in live-tile previews

- Local movie previews now offer their named collections, All Collections and Library using the same routes as full Movie Details. Existing Play, Movie Details and trailer actions remain intact.

## 1.345.0: Native postprocessing and legacy conversion

11 native converter profiles (WMV7, Sorenson Video 1, Zlib, lossless JPEG, FFmpeg HuffYUV, TIFF, SGI, Hap, V308, V408 and V410) and 14 optional native picture presets, including three postprocessing modes, lens corrections, histogram equalization, tone/contrast and alignment grid. Existing FFmpeg runtime inventory and full-decode/codec/pixel checks retained. System FFmpeg 7.1.5 synthetic checks passed at 176×144 for the selected video profiles and 160×120 for the filters; installed integration remains unverified. No new dependencies. VLC assessment: 272/496 assessed (192 partial, 27 research, 53 platform-specific), 224 unassessed, 0 verified. Postproc added as partial, not full parity.

## 1.344.0: Expanded native formats and effects

36 new native converter profiles (18 video and 18 audio) and seven picture presets. Video: H.264 High 10, HEVC Main 10, lossless RGB H.264, VP8, VP9 10-bit, Theora/Vorbis, Xvid, MJPEG 4:4:4, three raw planar profiles, PNG and JPEG 2000 MOV, Snow, ASUS Video 1/2 and Microsoft MPEG-4 v2/v3. Audio: G.711 A-law/mu-law, IMA/MS/Yamaha ADPCM and QuickTime IMA, GSM and MS GSM, Speex, Vorbis, Opus, E-AC-3, G.722, CAF float, WAV 24-bit/float, ALAC and Codec2. Runtime demuxer checks and decoder aliases accompany the existing encoder/muxer and full-decode/codec readback gates; RGB H.264 explicitly distinguishes input BGR24 from decoded GBRP. Picture presets: motion difference, edges, negative, pixel blocks, light trails, vibrance and soft focus. System FFmpeg 7.1.5 synthetic encode/probe/decode and filter smoke checks passed; P010 and ADX candidates excluded after failed round trips. No new dependencies. 271/496 modules assessed (191 partial, 27 research, 53 platform-specific), 225 unassessed, 0 verified. Only two previously unassessed modules gained partial evidence; other profiles expand already assessed families. Installed integration, actual media, optical discs, physical gapless and full parity remain unverified.

## 1.343.0: Native format and AV1 compatibility batch

22 new native converter presets: 13 video (I420, NV12, planar 4:2:2, YUY2, UYVY, BGR24, BGRA32, 10-bit planar 4:2:0, grayscale, v210, r210, AV1/libaom and Motion JPEG 4:2:2) and nine audio (TwoLAME MP2, Shine MP3, AIFF 24-bit, AU 16-bit, CAF 24-bit, AC-3, WavPack, TTA and SMPTE 302M AES3). Runtime inventory gates optional encoders; all new outputs require full decoding and expected video codec/pixel format or audio codec readback before publication. Software AV1 playback prefers libdav1d, falls back to libaom or native AV1; preserve VA-API hardware path. Individual synthetic files on system FFmpeg 7.1.5 encoded, probed and decoded. Excluded P010/NUT due to incorrect reopen pixel format and multipart JPEG due to demux error. No new dependencies. 16 newly partially assessed modules: 269/496 assessed (189 partial, 27 research, 53 platform-specific), 227 unassessed, 0 verified. Installed runtime, UI and full real-media parity remain unverified.

## 1.342.0: Native audio DSP and video effect batch

Seven optional native audio effects in the private mpv queue (chorus, flanger, dynamic normalization, stereo karaoke cancellation, headphone crossfeed, optional SoX 48 kHz and bandlimited 48 kHz resampling). Fixed host-only lavfi graphs with explicit Off and attempted rollback on rejected changes; no arbitrary renderer-supplied filter expressions. Add two native FFmpeg picture effects: SAR-aware 16:9 black canvas padding and time-based psychedelic hue cycling. All seven audio graphs ran against synthetic local system FFmpeg audio; native padding preserved a non-square source SAR and produced 16:9 DAR, and hue graph passed a short video smoke check. Bundled mpv and installed playback unverified; audio effects can disturb gapless transitions, and SoX requires runtime support. Eight new partially implemented module assessments: 253/496 assessed (173 partial, 27 research, 53 platform-specific), 243 unassessed, zero verified. No new dependencies.

## 1.341.0: Native video restoration and effects batch

Add 14 native FFmpeg restoration/effect presets: deflicker, Gaussian blur, sharpening, weighted temporal blend, gradfun, monochrome, RGB plane extraction, selective red/green/blue colour, vintage film grain and analog VHS chroma/noise. Reuse the existing local compatibility pipeline, fixed host/preload/renderer allowlists and runtime filter inventory; no arbitrary filter strings or new dependencies. Original mode and existing settings remain. Local system FFmpeg accepted every individual effect expression in a synthetic short-video smoke check; installed DK runtime and combined playback paths remain unverified. Vintage-film and VHS looks are explicitly approximate, not full upstream algorithm ports. 10 newly assessed modules with partial source evidence: 245/496 assessed (165 partial, 27 research, 53 platform-specific), 251 unassessed, 0 verified. No canvas padding added.

## 1.340.0: Broadcast teletext Fastext navigation

Live broadcast teletext adds X/27 designation 0 editorial/Fastext page links. Decode Hamming-protected decimal page and relative magazine addresses, retain explicit subpage targets or the all-subpages wildcard, and show red/green/yellow/cyan/index shortcuts only from valid broadcast packets advertising the navigation row. Links are held with the displayed page, cleared on erase or navigation, and can request pages not yet received. No new dependency or upstream source import; original implementation checked against ZVBI packet and navigation behavior. TOP, X/28/M/29 enhancements and installed broadcast verification remain open. VLC audit: 235/496 assessed, 261 remaining, 0 verified.

## 1.339.0: Native audio output layout and diagnostics

Native gapless local audio queue now requests safe system-preferred, mono or stereo channel layouts using the pinned mpv audio-channels option, and provides on-demand decoder/audio API output format, sample rate, channel layout/count, selected codec, output driver and packet bitrate diagnostics. Validate layout values at the host; bound and sanitize native properties before returning them to the UI. Clear stale diagnostics on track changes. No new dependency. Requested layout and actual audio API format are distinct, not proof of physical speaker configuration. Runtime layout switching may interrupt output; installed playback and sample continuity remain unverified. VLC audit: 235/496 assessed, 261 remaining, 0 verified.

## 1.338.0: Native gapless queue shuffle and seek jumps

Native gapless local audio queue adds mpv playlist shuffle/unshuffle and exact relative ±10/60-second seek requests using the existing private v0.41.0 runtime. The host maps the native playlist to original queue identities by the unique inherited file descriptor paths, validates a complete permutation, and converts direct track selection back to native playlist positions. The displayed queue follows native order; no path is returned to the renderer. Duplicate songs retain distinct identities. Unshuffle attempts to restore the prior order; unavailable identity data disables shuffle or shuffled selection rather than silently selecting a wrong track. No new dependency. Existing engine audio clock remains in use; shuffled boundary continuity, runtime command behavior and installed acceptance remain unverified. Source mock fixture added but not executed. VLC audit: 235/496 assessed, 261 remaining, 0 verified.

## 1.337.0: Native optical seek jumps and A–B repeat

Continuous system LibVLC DVD/Blu-ray playback now supports native-clock ±10 and ±60 second seek jumps and A–B repeat through a collapsed transport panel. Markers are scoped to the current seekable title; B must be at least one second after A and before the title end. Explicit navigation and seeking clear markers; polling also clears repeat on title changes, unavailable seeking or a failed return. Repeat uses the existing 350 ms status loop and is approximate, not frame-accurate or sample-accurate. No new dependencies. Source regression fixture added but not executed; installed optical verification remains open. VLC audit: 235/496 assessed, 261 remaining, 0 verified.

## 1.336.0: Native optical video track selection

Native system LibVLC optical playback now exposes video-track enumeration, current track readback and validated switching between available video streams in the existing collapsed Picture controls. Revalidate the requested nonnegative track ID in the worker; disabling video is intentionally excluded to preserve authored menu visibility. Unsupported changes are nonfatal. This is alternate video stream selection, not DVD/Blu-ray angle selection. No new dependencies. Source fixture added but not executed; installed optical verification remains open. VLC audit: 235/496 assessed, 261 remaining, 0 verified.

## 1.335.0: Native optical descriptions and statistics

The existing system LibVLC optical engine now exposes authored title and chapter names, duration and chapter start timestamps, with bounded on-demand enumeration and explicit native allocation release. Numeric navigation remains available, and stale chapter lists clear on title changes. Native on-demand playback statistics include decoded and displayed/lost pictures, audio-buffer counts, input/demux bytes, corruption, discontinuities and bitrate. No new dependency or paid licensing. X11-only optical runtime and installed acceptance remain open; test fixture added but not executed. VLC assessment coverage unchanged: 235/496 assessed, 261 remaining, 0 verified.

## 1.334.0: Local hardware playback and movie file navigation

- Local regular-file VA-API decoding now supports 10-bit 4:2:0 HEVC/VP9 surfaces; clean local MP4 compatibility streams prefer runtime-listed h264_vaapi and scale_vaapi where available, with existing software fallback. Low-memory local software MP4 encoding and filters use bounded threads. Local playback statistics expose actual FFmpeg decoder mode, encoder and video-copy state. This still transcodes when required; direct native HEVC presentation and installed performance verification remain open.
- Windows screen right-click View Movie/Episode Details, Media Information and Show in Folder target the displayed local item without playing it. Available versions now wrap full filenames in an expandable panel with individual playback and technical file information. File probe includes codec profile, pixel format and available bit depth/bitrate; existing edition and preferred-copy controls retained.
- 235/496 assessed (155 partial, 27 research, 53 platform-specific); 261 unassessed; 0 verified.
- Source fixture added; tests and installed acceptance deferred. Background previews, scan throttling and memory-pressure tuning remain outstanding.

## 1.333.0: Native optical custom graphic equalizer

- Continuous optical playback extends the native LibVLC equalizer with actual runtime frequency bands, editable preamp and per-band gain (-20 to +20 dB), explicit Apply, preset gain readback, Custom indication and Off. Validate bounded gains and actual band count in the worker, release each native handle after use, avoid replacing an unsaved edit on routine identical status replies. No new dependency; fixed-frequency graphic equalization, not arbitrary parametric EQ. Source regression fixture added, not executed; audible effect and installed acceptance remain open.
- 234/496 assessed (154 partial, 27 research, 53 platform-specific); 262 unassessed; 0 verified. Existing equalizer evidence expanded.

## 1.332.0: Independent movie Fix Match and optical equalizer

- Movie Fix Match now searches Cinemeta directly by title/year or IMDb ID, even before Jellyfin indexes the file. Explicit Search Jellyfin remains available. The chosen match is saved in the local catalog with IMDb identity, available details and poster, preserving existing manually selected artwork and field locks. Automatic metadata refresh cannot overwrite a direct match; provider busy, unavailable and empty results are distinguished. No full rescan required. Automatic writeback to Jellyfin is not implemented; source fixture added, installed acceptance pending.
- Continuous optical playback adds native LibVLC equalizer preset enumeration, selection and Off, through the existing binding. Preset enumeration is on demand, handles are freed after applying, selection is validated at the native worker and IPC, and controls are collapsed. No new dependency. Audible effect and installed hardware acceptance remain open; source fixture added, not executed.
- 234/496 assessed (154 partial, 27 research, 53 platform-specific); 262 unassessed; 0 verified. Existing equalizer evidence updated.

## 1.331.0: Optical audio output device selection

- Continuous system LibVLC optical playback adds native audio output device enumeration, explicit refresh, selection restricted to a fresh enumerated device list, and reported-versus-requested device status. The upstream list is released after enumeration; the current device getter uses the pinned binding's free-on-return wrapper and is throttled to two seconds after enumeration. Collapsed controls avoid clutter. No new dependencies. Device switching is a request, not proof of output; hardware support and installed disc acceptance remain open. Regression fixture added, not executed.
- 234/496 assessed (154 partial, 27 research, 53 platform-specific); 262 unassessed; 0 verified. Two partial assessments for PulseAudio routing/listing.

## 1.330.0: Optical audio channel modes and module assessment

- Continuous system LibVLC optical playback adds audio channel mode selection (stereo, reverse stereo, left, right and Dolby Surround mode) through the pinned Python binding, with native readback, bounded IPC values, unavailable-state handling and nonfatal errors. Existing disc routes remain. Dolby mode selection does not establish matrix surround decoding or multichannel output. No new dependency. Regression fixture added, not executed; installed disc audio acceptance remains open.
- 232/496 assessed (152 partial, 27 research, 53 platform-specific); 264 unassessed; 0 verified. Twenty additional non-Linux platform classifications, one existing X11 route assessment and one Dolby decoding research assessment.

## 1.329.0: RIST broadcast output and platform module assessment

- Add unencrypted unicast IPv4 RIST MPEG-TS broadcast output through the existing FFmpeg/librist route, for direct local-file streams and scheduled/continuous playlists. Main-profile runtime defaults, compatible listener address, saved profiles and shared output-side preflight; no new dependency. The receiver must be started separately. FFmpeg protocol reference: https://ffmpeg.org/ffmpeg-protocols.html#rist. Source regression fixture added, not executed. Installed interoperability, packet-loss recovery and encrypted output remain open.
- 210/496 assessed (151 partial, 26 research, 33 platform-specific); 286 unassessed; 0 verified. 33 platform-only classifications are not implemented features.

## 1.328.0: SRT broadcast output and sender capability detection

- Add SRT caller-mode MPEG-TS stream output using the existing FFmpeg runtime, for direct local-file streaming and scheduled/continuous playlist channels. Validate unicast IPv4 and port, use a fixed 200 ms requested latency and bounded connection/I/O timeouts, display the receiver-side listener URL and retain saved profiles. This initial route is unencrypted; use a trusted network. Add shared output-side muxer/protocol capability checks to single-file and continuous broadcast routes, instead of accepting an input-only protocol. FFmpeg SRT options documented at https://ffmpeg.org/ffmpeg-protocols.html#srt. No new dependency or installed package. Source regression fixture added but not executed; actual SRT receiver interoperability, encrypted SRT, RIST output and installed acceptance remain open.

## 1.327.0: Native soundtrack preflight and module review

- External soundtrack fallback now intersects the configured single-file demuxer allowlist with actual FFmpeg and FFprobe runtime demuxer inventories, then probes the selected source for an audio stream, recognized container and six-hour duration ceiling before conversion. Preserve file/pipe-only protocol policy, cancellation checks, original soundtrack fallback, and existing output limits. Report a small allowlisted set of useful errors to the renderer. Runtime preflight detects demuxer availability but is not a successful decode test; headerless codec parameters and actual installed compatibility remain open. No new dependencies. Source regression fixtures added/updated but not executed.

## 1.326.0: Legacy external soundtrack compatibility

- Align external soundtrack file picker and native FFmpeg adapter with 60 extensions and 43 allowed demuxer names, including legacy mobile, voice, MiniDisc/ATRAC containers, Shorten, DSD, RealAudio, Speex and ADPCM routes. Reuse the existing bounded local decoder, stereo Opus output and synchronization path. File/pipe protocol policy, duration and output limits retained. This adds candidate input routes, not guaranteed playback of every extension or codec; raw headerless formats may need explicit parameters in a future implementation. No new dependencies. Source regression fixture added but not executed.

## 1.325.0: Native optical picture controls and module review

- Extend the existing system LibVLC continuous optical route with bounded native aspect ratio and crop presets, automatic fit or 50/100/200-percent source scaling, and off/blend/bob/yadif/yadif2x deinterlacing. Group controls under collapsed Picture options, reset on session launch, validate at host and worker boundaries, and preserve nonfatal command handling. The binding exposes void setters, so the UI labels the values as requested settings rather than claiming verified video output. Native output and menu behavior vary. No new dependency; source fixtures added, installed verification deferred.

## 1.324.0: Native gapless audio processing and expanded module review

- Native gapless audio queue now exposes track/album ReplayGain with explicit clipping prevention, and pitch preservation during speed changes. Use the existing private mpv runtime and bounded property IPC with readback; unavailable properties disable their controls, and rejected changes are nonfatal. Defaults remain ReplayGain off and pitch preservation on. The mpv reference manual documents these options (https://mpv.io/manual/stable/). The pinned v0.41.0 runtime has not been executed in this source commit. Audio filter changes may interrupt playback and do not establish gapless continuity. No new dependencies.

## 1.323.0: Continuous optical transport controls

- Extend continuous optical playback using the existing system LibVLC binding: playback rate presets 0.25x–2x, capability-aware pause/resume, paused forward frame stepping, native rate readback and bounded commands. Unsupported rate/step requests do not automatically close the session. Frame output and actual playback speed depend on the underlying disc and runtime. No new dependencies; installed verification deferred. Review additional existing source routes for the VLC module audit.

## 1.322.0: Optical synchronization and expanded VLC assessment

- Extend continuous system LibVLC optical playback with signed audio and subtitle delays in milliseconds (±60 seconds), converted to native microseconds, engine readback and bounded IPC validation. Rejected adjustments are nonfatal. Expand persistent module evidence using existing codec, orientation, audio, statistics, tuner and conversion fixtures. Every build report must include the current assessed/total meter, remaining count and explicit distinction from verified playback parity. No new dependencies; installed tests deferred.

## 1.321.0: Enhanced teletext character overlays

- Add bounded X/26 Latin character enhancements to the live broadcast teletext page cache: Hamming 24/18 single-bit correction and double-bit rejection, designation-ordered triplets, explicit row positioning and common accented-character overlays in both plain text and graphical display. Preserve the base-level row cache, held pages and erase-page behavior. Unsupported object and character-set commands stop enhancement interpretation rather than guessing. Original adapter based on ETSI EN 300 706 clauses 8.3 and 12.3; no new upstream code or dependency. Full G2/G3, X/28, M/29, advanced attributes and installed broadcast acceptance remain outstanding.

## 1.320.0: Native gapless queue startup and encoded boundary fixtures

- Native gapless audio starts at the selected queue item, retaining the original queue order and validating the start index through renderer, preload and native engine. Check the actual mpv playlist position before unpausing, close conflicting optical playback and recover from rejected nonfatal controls without automatically ending the queue. Expand the offline PCM boundary fixture with optional FFmpeg-generated FLAC, MP3 and Opus cases and decoded sample-count comparison. No new dependency or runtime bundled; encoded tests and physical audio continuity remain unverified.

## 1.319.0: Direct optical title and chapter selection

- Add direct title and chapter selection to the continuous system LibVLC optical route. Use engine-reported zero-based indexes and current counts, validate commands at both IPC and native worker boundaries, refresh controls after navigation, report rejected volume changes and retain previous playback routes. No new dependencies; actual disc and BD-J verification pending.

## 1.318.0: System Blu-ray and BD-J capability diagnostics

- Distinguish system libbluray capabilities from the private preview engine, report HDMV and BD-J counts and JVM/JAR detection for the selected disc. Keep existing playback paths available, guard stale responses and provide Ubuntu package guidance when Java support is unavailable. No new dependency or bundled Java runtime; actual BD-J playback remains unverified.

## 1.317.0: Optical runtime preflight

- Check system LibVLC 3.x core initialization and X11 session eligibility before enabling continuous disc playback. Report detected version or fallback reason, guard asynchronous results and leave existing playback available. Reuse pinned binding and sanitized runtime environment. No new dependencies or system installation. Installed playback and BD-J remain unverified.

## 1.316.0: Native optical audio and subtitle controls

- Add LibVLC audio track selection, subtitle track selection including disabled when offered by the engine, and mute. Track options are engine-enumerated and validated. Update the current handoff to retain the owner-approved upstream-first and LGPL policy. No new dependencies; installed optical verification pending.

## 1.315.0: Permanent owner-approved engine reuse policy

- Record the commercial licensing decision, LGPL approval, upstream-first engineering approach and VLC continuation priority in one authoritative document. Link from README, current handoff, Studio and VLC research/roadmaps. Preserve prior features and licensing obligations.

## 1.314.0: Restore upstream LibVLC continuous optical engine

- Restore the unmodified LGPL Python LibVLC bindings and original DK native X11 playback adapter. Use the installed system LibVLC 3.x and its optical plugins, not a bundled VLC application. Route continuous DVD/Blu-ray navigation, native menu controls, chapters, seek, pause and volume through the engine; serialize user commands, cancel on navigation or window teardown, and keep previous preview/title playback. No runtime binaries are imported. Installed optical playback, BD-J, Wayland and commercial distribution review remain outstanding.

## 1.313.0: Optical menu handoff and session cancellation

- Add optional HDMV playlist playback when an authored menu closes after a supported activation or progression action; preserve chapter and angle, retain manual playback and native-position choices, and do not trigger on hover or cancelled motion. Cancel stale disc session opens after navigation/close, tighten DVD title validation and guard asynchronous Blu-ray selection. No new dependencies. Continuous VM playback, mixed/BD-J discs and installed verification remain outstanding.

## 1.312.0: Authored DVD title handoff

- Optional automatic title playback after authored first-play, activation, pointer selection, resume or still/motion progression. Preserve the selected title, chapter and angle; reject invalid selections and cancelled automatic motion. Manual title selection remains available, with retry on failed handoff. Option defaults off each disc dialog session. No new dependencies; installed DVD verification pending.

## 1.311.0: Native audio output and speed controls

- Extend the existing native audio queue with runtime-enumerated audio device selection, device refresh, mute and six speed presets (0.5×–2×). Validate devices against the runtime list, bound labels, and preserve the ordinary player route. Switching output can interrupt gapless playback; installed runtime and physical output verification pending. No new dependencies.

## 1.310.0: Persistent VLC module assessment

- Map 38 of 496 pinned VLC module identifiers to existing DK implementation evidence and specific remaining limitations. Retain 458 unassessed identifiers, add a default assessment and concise gap report, and reject unknown IDs or unsupported assessment claims. No playback or dependency changes; installed parity not certified.

## 1.309.0: Enhanced graphical teletext sizing

- Implement double-width and double-size spacing controls, covered-cell placement, lower-row background preservation, edge fallback and held-mosaic size/reset handling. Based on ETSI EN 300 706 table 26 and annex C.3; original implementation, no new dependency. X/26 overlays and installed broadcast verification remain pending.

## 1.308.0: Live teletext transport recovery

- Handle MPEG-TS adaptation-only discontinuities, invalid adaptation lengths, continuity gaps, duplicate payloads and interrupted PES boundaries without associating orphan rows with earlier pages. Preserve cached pages for browsing and recover on a valid page header. Add regression fixtures. No new third-party dependencies; installed broadcast verification pending.

## 1.307.0: Native audio queue controls

- Direct track selection and repeat-one/repeat-queue modes; serialize native queue commands so periodic status polls do not discard user transport commands. Existing ordinary playback unchanged. No new third-party code or runtime dependencies. Installed verification pending.

## 1.151.0: Programme information and on demand

- Separate synopsis and technical information, local live-to-on-demand switching including Pause, guide On demand button, translucent sliders, single-pass radio audio, canonical movie metadata retry with verified Minecraft IMDb identity, Player tile hover refinements. Native playback and metadata verification pending.

## 1.150.0: Interactive media tiles and TV viewing history

- Continue Watching tile playback with real progress, radio station hover audio, My TV 60-second opt-in prompt. Up Next unchanged. Native acceptance pending; Player tile frame mirroring and hover audio are included, but not full frame-rate video.

## 1.149.0: Shared My TV channel streams

- One fast WebM producer per active channel, bounded keyframe-aligned joins, idle handover grace, full Player tile navigation and targeted schedule lookup. Native verification pending; original-codec Direct Play and full prefetch remain pending.

## 1.148.0: Fill Window and faster local TV tuning

- Fill Window, proportional and manual scaling. Hover audio on both Live TV tiles. Single-pass local WebM fast playback and schedule reuse, with existing compatibility route. Native verification pending; exact warm handover and original codec direct copy not yet implemented.

## 1.147.0: Shared audio visualisers

- Six selectable real-audio modes, adaptive spectrum mapping, green/yellow/red defaults, peak indicators, settings, rotation and translucent Player tile overlays. Native audio/visual acceptance pending.

## 1.146.0: Proportional Windows dashboard fit

- Fit the existing tile arrangement to available width and height, center the workspace, retain minimum tile size and scroll fallback. Enable fit once on the active layout, retain all saved layout content and the manual off switch. Native visual acceptance pending.

## 1.145.0: Complete paused-player auto-hide

- Hide the entire seek and transport overlay together while paused; keep main Metro app bars visible. Restore on input, preserve existing delay preferences and playing-video behavior. Native visual acceptance pending.

## 1.132.0: DK Media Window and independent live tiles

- Public application name is now DK Media Window, formerly DK Kinehall; the approved gold icon, Windows workspace, existing installation/executable, repository, application IDs and data remain compatible. Each rotating tile owns an independent timer: most 24–48 seconds, Discover 35–60 seconds, Continue Watching 10 seconds in shelf order, live television 90 seconds of playback, Player snapshots 4 seconds. Small previous/next controls appear on hover or keyboard focus, with bounded history and no layout changes. Live TV can revisit recent channels; Player remains a live snapshot rather than a slideshow.
- Existing DK Kinehall updater and installation paths intentionally retained. Native visual/playback acceptance pending.

## 1.131.0: Library and Player live tiles, guide-first tuning

- Library live tile cycles through the complete eligible movie and TV episode catalogue; left-click opens Library and right-click opens the shown title. Player live tile uses the current decoded picture, station art or cached library artwork, updating every four seconds while Windows is visible; click returns to Player and its menu includes Stop playback. Radio TV and Live TV preview clicks tune in the existing player without leaving the guide, select the exact channel and scroll to it. Existing dashboard geometry and preferences remain unchanged.
- No second decoder for Player tile. Native visual/playback acceptance pending.

## 1.130.0: Windows live television and radio station wheel

- Windows Movies tiles rotate independently of Discover, ignore stale focus and fall back to title when artwork is unavailable. Live TV tile previews one muted low-resolution stream from indexed My TV, saved antenna channels and known tuner/IPTV sources, advances after 90 seconds of decoded playback, skips failures and closes on navigation. Left-click the radio face for a radial selector of available My Radio stations, with network tabs, station artwork, paging, keyboard and mouse selection, and Radio Off. Existing dashboard geometry and preferences retained.
- A busy antenna tuner is not retuned by the tile; unsupported or inaccessible streams are skipped. Native playback acceptance pending.

## 1.129.0: Purpose-coloured extended player controls

- Apply purpose-based Metro colours to extended player menu categories and dropdown actions. Media blue, playback teal, audio orange, video magenta, subtitles gold, Studio purple, View green, settings blue; red for stop, reset, mute, record and other destructive/stop actions. More is purple. Preserve dimensions, controls, availability and keyboard navigation.
- Includes Windows rename, gold navigation and Up Next colours from 1.128.0. Native visual acceptance pending.

## 1.128.0: Windows navigation and Up Next colours

- Rename Home to Windows in sidebar, player and appearance settings. Use approved gold #ffc400 and original white four-pane/play glyph. Reset only the Windows button colour once, keeping existing sizes, layouts and internal routes. Restore Metro role colours on Up Next controls, including active-state outlines, without changing queue logic. Includes 1.127.0 headerless dashboard spacing.
- Native visual acceptance pending.

## 1.127.0: Single-screen Home spacing

- Remove the mounted Home heading and Add section button; keep Add section in the blank-space context menu. Recover vertical space from the header, outer padding, section margins and row gaps without changing tile geometry, saved positions, horizontal spacing, artwork or section names. Keep vertical scrolling only when content exceeds the viewport.
- Native visual acceptance pending.

## 1.126.0: Optional Home row extension

- Preserve the 1.125.0 Home layout, styles, tile dimensions and section placement by default. Allow deliberate drag or resize beyond six units into unoccupied adjacent screen space, preserving existing track sizes. Save explicit section extensions; on smaller windows, temporarily constrain them without discarding saved widths. Occupied neighboring sections are not moved or overlapped.
- No change to Home CSS or default section geometry. Native visual acceptance pending.

## 1.125.0: Home layout rollback

- Restore the 1.123.0 Home screen layout and tile sizing exactly; retain editable sections, live Radio, yellow icon, mixed sidebar tiles and secondary workspace styling.
- No reset of saved media or layout preferences. Native visual acceptance pending.

## 1.124.0: Metro layout freedom and workspace consistency

- Mixed default Metro sidebar sizes and filled Home-style glyphs with bottom-left captions; migrated untouched legacy tile dimensions while preserving custom arrangements. Full-width expandable Home sections with horizontal and vertical scrolling; six medium tiles can occupy one row. Metro appearance expanded across DVR Centre, Studio, TV/radio guides, settings, add-ons and collection dialogs.
- Existing navigation, recording, download, guide and editing logic retained. Native visual acceptance pending.

## 1.123.0: Gold Metro and custom layouts

- Customisable Metro sidebar tiles with shared collision packing, saved sizes/positions/colours, width resizing, locks and reset; editable Home section headings, no Clock tile or header clock; live Radio station artwork and exact-station tuning; horizontal player labels and redundant Metro Record hidden; approved yellow application icon.
- Home and sidebar preferences remain independent; legacy skin controls are retained. Removed groups move their tiles to another section.
- Native Ubuntu visual and radio playback acceptance pending.

## 1.122.0: Metro finishing details

- Icon-only upper and lower player app bars, unchanged actions, colours and dimensions; tooltips and accessible labels retained.
- Server and Settings medium defaults, one-time migration of unmodified small dimensions, server status lamp.
- Continue Watching Home tile actions use the existing library history store; dismiss preserves playback history and files. Mark watched and restart explicitly change history.
- Record Metro design contract for a future skin pack. Native rendering and playback acceptance pending.

## 1.121.0: Quiet scanning and navigation

- Hide routine scan progress by default; diagnostic banner toggle and Stop Scan remain accessible. Errors retained.
- Compact Home heading and spacing; tile dimensions unchanged.
- Fix native history sanitization dropping the Start route; canonical route keys, saved scroll state, menu-first Back and unified mouse/window command handling.
- Correct native window title version. Source checks passed; Electron navigation acceptance pending.

## 1.120.0: Metro player colour and sound

- Colour-coded upper app bar with solid icons; Home respects its configured colour.
- Optional Up Next panel controls follow functional Metro colours, with existing toggle and queue operations unchanged.
- Volume notice at the top centre of the shared video/radio screen, above other in-screen notices.
- Third startup note (440 Hz, 95 ms) is the default click and keyboard feedback. Original flashlight click is selectable in settings; startup sequence unchanged.
- Source checks and generated WAV validation passed; installed appearance and audio acceptance pending.

## 1.119.0: Matching Metro player app bars

- Four equal-width top actions in a single horizontal row, using the same height and spacing as the bottom action tiles.
- Removed redundant in-page player branding; native window title retained. Compact viewport-fit layout unchanged.
- Source assertions passed; Electron rendering and actual installed dimensions pending local verification.

## 1.118.0 — Metro player ergonomics

- Fixed Picture and Audio tiles opening and immediately closing due to a hidden Settings anchor; actual tile anchors and visible fallbacks.
- Compact equal-width stacked header actions, overlay More, smaller action bar and docked video fitted to available window height.
- Geometry and source validation passed. Full Electron installation and visual acceptance pending.

## 1.117.0 — Installation and catalogue repair

- Fixed the exact Live TV CSS aspect-ratio violation that caused 1.116.0 to roll back; the portrait card invariant remains in force.
- Added packaging preflight before installed resources change.
- Scoped Metro colour/shape precedence over legacy blue controls.
- Repair existing Farouk Omar identities automatically, including unchanged indexed files, while preserving manual overrides and playback history.
- Source-level validation; local runtime installation and full visual acceptance pending.

## 1.116.0 — Metro visual refresh

- Library tile always navigates to Library; media tiles retain exact displayed-title actions.
- Named Home groups, larger tiles, solid pictograms, Metro colour identities and optional player controls.
- Compact Live TV and redesigned My TV marks. Existing playback and broadcast engines retained.
- Source-level validation only; Electron visual acceptance pending.

## 1.115.0 — Metro Home and radio continuity

- Full-window Home, persistent tile drag/resize, collision reflow and direct media details.
- Stable wall-clock radio schedule for an unchanged station rotation; graphite player accents.
- MySpace-inspired HTML/CSS customisation roadmap; no upstream Metro 11 source copied because no licence is declared.
- Source-level geometry and phase assertions passed; Electron installation and hardware playback not tested here.

# DK Kinehall 1.114.0 Home, Library and unified DVR Centre

Promote the tile workspace to default embedded Home; preserve previous Home shelves and storage as Library. Remove Experimental and standalone Studio sidebar entries. Migrate saved tile layout; arbitrary tile colours, independent sidebar Home colour/size. DVR Centre exposes downloads/recordings and five editing workspaces with existing engines/projects; switching workspaces releases session-only preview resources. Add Midnight Sapphire default and three optional palettes, theme-matched spectrum and original three-note startup chime (autoplay may defer until first input). Avoid unnecessary favorite render, preserve scroll when filtered views refresh. Targeted verified Farouk Omar filename and 1962 title-year handling; existing records require metadata refresh, manual locks preserved. Source syntax and pure fixtures checked, installed UI/audio not executed. No local update or tag through connector.

# DK Kinehall 1.113.0 Experimental Start workspace and Hi-Fi spectrum

Add a separate optional Experimental dialog launched from a sidebar button, using Windows 8.1-inspired four-size tiles (1x1, 2x2, 4x2, 4x4), independent local layout, named and reorderable groups, multi-selection, desktop drag/drop, keyboard-accessible edit commands, move between groups, pin/unpin, per-tile colour and live-data toggles, four backgrounds, normal/compact/overview scales, and reset scoped only to Experimental. Tiles invoke existing Kinehall navigation; clock and server state use live data, no external desktop applications or OS shell replacement. No existing Home layout or library mutation. Shared spectrum retains white/blue/red full width and adds segmented illumination and timed peak-hold markers; no change to audio routing. Source syntax and pure packing/move/color fixtures checked; installed interaction, touch drag, visual and audio performance remain unverified. No local update or tag performed through connector.

# DK Kinehall 1.112.0 Russian tricolor spectrum order

Owner-requested white, blue (#0039A6), red (#D52B1E) sequence from left to right in the shared music/radio spectrum. Retain the 1.111.0 full-width column geometry, quiet-band baseline and live resizing. No audio routing or waveform changes. Source syntax and color/geometry fixtures checked; installed visual acceptance and local update pending. Prior 1.111.0 changes are included in this cumulative update.

# DK Kinehall 1.111.0 Full-width audio spectrum

The shared radio and music spectrum allocates 48 integer-boundary columns across the complete canvas, with sixteen red, sixteen white and sixteen blue bands. Quiet frequency bands retain a dim three-CSS-pixel baseline rather than disappearing; active bar height continues to represent measured frequency amplitude. First and last columns reach the canvas edges, spacing scales with device pixel ratio, and existing live resizing, waveform, audio routing and visualisation height remain unchanged. Source syntax and geometry fixtures checked; installed visual/audio acceptance pending. No local installation or tag performed via connector.

# DK Kinehall 1.110.0 Subtitle resilience, compact volume notice and missing artwork

Top-centre volume feedback matches playback notice typography, padding and border. PGS decoder supports bounded incomplete segment reassembly and recognises additional segment types; damaged packets reset the pending display set and recover at the next composition, with a diagnostic count instead of silently declaring full success. Memory and event limits remain enforced. Exact 1989 Miss Marple identity and both reported movie poster fallbacks (Wikimedia Commons historical Carmen reissue poster; TheTVDB Miss Marple artwork) use narrowly allowlisted URLs, without distributing artwork or merging editions. Provider lookup continues after metadata-only results, image errors or invalid image bytes; normal missing-art scan retries remain active. No manual artwork or source files changed. Syntax and source fixtures checked; actual movie subtitle track and installed download/render behaviour require local verification.

# DK Kinehall 1.109.0 DVR workspace grip and Studio draft composition preview

DVR now resizes its entire border-box within the remaining content workspace (including visible scan banner), converting pointer movement to CSS pixels at the actual page zoom. Custom sizes persist; full-width/full-height intent follows changes in viewport, and Reset restores fill. Studio's embedded page remains exempt from the floating dialog grip; ordinary dialogs already account for zoom. Studio gains side-by-side source and timeline monitors, draft composition preview for browser-decodable session-linked files, upper video layering, black gaps, trim/placement, clip fades, Web Audio gain and mixing, play/pause, start and approximate frame stepping, and preview-only track hide/mute/solo. At most eight simultaneously active preview clips, 640x360 preview canvas; native render sources require separate browser relink for preview, and export remains unchanged. No subtitle compositing, waveform/thumbnails, track locking, proxy or frame-accurate guarantee yet. Source syntax and pure layout/preview fixtures checked; actual Ubuntu UI/audio/video and local install not executed via connector.

# DK Kinehall 1.108.0 Radio artwork installer compatibility

Correct the runtime synchronizer's portrait invariant to permit only the two exact radio-scoped 4:3 artwork selectors introduced in 1.107.0. Preserve normal movie, television, queue and non-radio channel portrait validation and existing Home exceptions. Validate all current aspect-ratio rules with a source-level equivalent check and negative fixtures. Full installed runtime remains pending; no local installation or tag performed through this connector.

# DK Kinehall 1.107.0 Compact Radio TV and scan checkpoint repair

Radio defaults to a compact station list with independently remembered view, preserving the satellite grid and cards. Radio Settings opens an on-demand dialog for station management and AM/FM receiver controls; network navigation, search, favorites and listening remain accessible. Compact grid selection strip, smaller consistent landscape station logos, readable rows and Listen Live terminology. Preserve original user artwork, support valid WebP logos directly in Chromium rather than relying on Electron nativeImage decoding, cache successful remote PNG/WebP/SVG with bounded SVG retry, and use the existing pinned source and wiki fallback. Original logos remain dependent on source availability; no claim every station logo was retrieved. Fix IndexedDB completion callbacks to resolve without DOM Events, including scan journal checkpoint, so worker replies are cloneable. Existing scan journals and cancellation remain intact. No local runtime or release tag performed via connector.

# DK Kinehall 1.106.0 Shared scan banner alignment

Anchor the existing red Stop Scan / Stop Repair control at the far right of the full-width shared library status banner, using a dedicated trailing grid column. Progress text occupies the flexible left column and can wrap; the yellow progress bar remains beneath both. Apply the same grid layout on Live TV, Radio and DVR rather than allowing the page-specific block rule to override it. Cancellation handlers and scan logic are unchanged. Installed Ubuntu visual acceptance is pending; no local installation or release tag performed through this connector.

# DK Kinehall 1.105.0 Disc Studio ISO tooling, radio and seek repair

Owner-directed build takes precedence over TiVo rotation. Disc Studio native file pickers authorize ISO9660 data-image creation (folder input, volume label, level 3, Joliet/Rock Ridge via libarchive defaults), directory listing, extraction to newly created folder, readable payload verification and SHA-256 generation/comparison. Separate BSD-licensed system libarchive-tools (https://www.libarchive.org/), optional noninteractive Ubuntu provisioning in standard updater; no upstream code copied. No shell execution, source-tree link/special-file rejection, output staging/no overwrite, structural validation, bounded listing, cancellable child processes. Not bootable image authoring, UDF-only support, mounting, physical disc burning, BIN/CUE or full classic utility parity. Red/white/blue spectrum across music/radio, bold centered shared volume overlay above radio/status layers. Remove old Mafia/Definitive Edition seeded station definitions and one-time migration archives retired preset records, leaves source audio untouched; GTA networks retained. Local file seek coalescing, accumulated rapid skip targets, preview-only scrubbing until release, one bounded automatic MP4 decoder fallback when seek stalls. Actual Ubuntu playback, ISO roundtrip, installed engine provisioning and device performance pending runtime acceptance; source syntax only unless stated otherwise. TiVo remains next. No tag or local execution claimed.

# DK Kinehall 1.104.0 VLC parity: advanced A–B repeat

Extend existing session-only A–B loop rather than adding a competing transport engine. Playback and context menus expose exact original-source start/end editing (seconds or hours:minutes:seconds with up to three fractional digits), capture current position, validated range (minimum 0.5 s), zero for infinite or 1–999 additional repeats, seek to A, remaining-repeat notices and clear/cancel. Increment repeat count only after acknowledged seek; preserve existing source-clock/epoch validation and native/browser seek paths. Normal playback continues when the finite loop finishes; whole-file repeat/shuffle unchanged. Quick A/B commands remain infinite. No network/live/disc expansion. Millisecond input precision does not guarantee decoder seek/frame accuracy. Source syntax and isolated loop behavior fixtures only; installed playback and native seek acceptance pending. Next rotation focus: TiVo / Live TV and DVR, since the µTorrent increment was brought forward. No tag or local install performed through this connector.

# DK Kinehall 1.103.0 Plex / TinyMediaManager parity increment

Group matching movie title/year identities including alternate encodes/cuts on one visible representative; retain all files, block conflicting known provider IDs and obvious multipart files, retain strict TV duplicate evidence. Prefer measured resolution or labelled filename estimate, then existing probe quality comparator. Preserve same-cut history inheritance and alias favorite/collection membership to version groups. Movie/episode cards expose version selection; single click opens details, double click plays, whole-series double click resumes or selects first unwatched. Expand offline franchise map with Fast & Furious, Rocky/Creed, Indiana Jones, Alien, Terminator and Back to the Future. Collections gains collapsible Favorites, Automatic Collections and My Collections sections. Player menu triggers blue unless expanded/Settings active. Maintenance gains cooperative metadata completeness audit (artwork, description, genres, cast, year and classification) and journaled missing-only repair. Existing artwork choice/gallery retained. Follow-up source checks: version-aware collection membership and old edition menu, repair cancellation in the shared status banner, and routine incremental completeness scheduling. NFO import/export, actor-photo completeness and backdrop auditing remain planned; no claim of all-provider coverage or installed acceptance. No local installation or tag. Owner-directed combined Plex/TinyMediaManager increment; VLC remains queued.

# DK Kinehall 1.102.0 Player/radio controls and historical metadata repair

Owner-directed correction takes precedence over the VLC rotation. Shared Player status moves inside the video screen at upper right; reserve left title space and move live tools below a visible notice. Keep standard transport controls visible above My Radio artwork; wheel volume works over radio surface, Stop clears radio media source and preserves the station reference for retuning. Radio always selects real decoded spectrum bars, with late programme sync and audio graph initialization; music preferences unchanged. Single-click movie/episode details remain with a short delay for double-click playback, keyboard activation immediate. Explicit 1915 Chaplin A Burlesque on Carmen alias/IMDb identity tt0005077 (IMDb and Chaplin official filmography), do not merge the expanded 1916 edition; manual refresh rechecks classification. Attempt person photos even when an image flag is absent, then request approved remote provider artwork for verified Jellyfin credit IDs only, with existing cache and validation. This is not universal actor coverage; no SAG-AFTRA scraping or new dependency. Actual installed visualizer/audio, layout, native metadata provider responses and playback unverified; JS syntax checks only. VLC remains next; no local installation performed remotely.

# DK Kinehall 1.101.0 unified page search and top notifications

Remove standalone Search navigation; Home remains selected and its search/filter row is always present below Discover. Place shared scan/maintenance notification first in the content area, preserve Stop Scan, hide idle status, and keep active notices accessible on Live TV and DVR pages. Movies, TV and Favorites use the existing page-scoped library filters; Collections supports collection/member title search, with nonapplicable facet controls hidden. Home history shelves follow the active library filters. Live TV and Radio use their existing channel query at the top; DVR gains independent transfer search by name, label, type, state or output. Search shortcuts target the visible page search. Existing library filtering values remain shared across Home/Movies/TV/Favorites/Collections. Source JavaScript syntax checked; installed layout and interactive runtime verification remain outstanding. Owner-directed UI correction overrides the rotation for this build; VLC remains next. No local installation performed remotely.

# DK Kinehall 1.100.0 µTorrent Classic transfer control and reliability

Correct the Linux magnet handler Icon entry to reference the installed approved artwork. Add an optional paused start for permanent torrents, pin the destination for new permanent torrent jobs, refuse unavailable pinned paths, resume restored handles explicitly and report native checking state, ETA estimate, all-time transfer totals, known peers/seeds, tracker count, incoming connection state and helper errors. Native file priorities 0–7 are returned to the Files tab; old helpers show Unknown instead of guessing. Seed-rule controls show acknowledged values and automatic seed pauses release the active slot. Status polls are serialized. Existing resume data can still determine the saved path; mount identity protection and corrupted resume recovery remain incomplete. No preflight file-selection dialog, per-job destination chooser, file moving, new engine dependency or full parity claim. Source JavaScript syntax parsed; native compilation, actual transfers, Linux icon display and installation unverified. Owner-directed rotation adjustment: µTorrent moves ahead of VLC for this build; VLC remains next (1.101.0). No local update.

# DK Kinehall 1.99.0 DK Studio fades and timeline placement

Add persisted per-clip video fade from/to black and audio fade in/out durations, with trim-aware limits, undo/redo and actual native FFmpeg fade/afade filters applied before timeline placement and audio mixing. Splitting removes fades at the new internal boundary; shortening a trim proportionally bounds overlapping fades at render time. Timeline ruler click positions a visible playhead, optional snapping to clip edges, numeric time entry and move-selected-clip command; placement uses existing project history. Playhead is session-local. No cross-dissolve, alpha fade, composited program preview, keyframes, subtitle export or waveform generation in this increment. Existing 16-clip/two-hour render bounds and session relinking remain. No new dependencies, source-file changes or local installation. Owner-authorized; installed UI and actual bundled FFmpeg rendering unverified.

# DK Kinehall 1.98.0 DK Studio multitrack export foundation

Timed V1/V2 and A1/A2 timeline with ruler, zoom, auto or explicit clip placement, trim/split, per-clip volume/mute/exclude, 50-level session clip undo/redo and persisted edit properties. Native picker grants session-scoped source tokens; relink on reopen, existing browser source preview remains separate. Render actual MP4 H.264/AAC using existing FFmpeg conversion engine: black background, upper video overlays lower, timed clip trims, audio mixing with silence fallback and limiter, 480p–2160p, 24–60fps, quality presets, progress and cancel. Render only enabled video/audio clips (max 16, two hours); no subtitle compositing, transitions, keyframes, program preview, frame-accurate verification or Dockview yet. Export is staged beside selected new output, source stat checked and output duration/video/audio streams inspected before exclusive publication; no source modification. Source syntax checked; actual FFmpeg execution and installed UI not verified. Owner-authorized; no local update.

# DK Kinehall 1.97.0 automatic quality-ranked duplicates

Inspect only candidate groups using existing native FFprobe, one at a time, cache results by path/size/mtime/file node/volume, check file identity before and after inspection, retain exact SHA-256 fallback. Prefer resolution tier, then known video bitrate, audio channels/bitrate and track counts, with history/metadata as tie-breakers. Different encodings may be grouped only for matching known production/episode identity, no explicit provider conflict, matching detected edition labels and running times within at most two seconds (or 0.1% with 0.25-second minimum); all members must pairwise match. This is a conservative heuristic, not content equivalence proof: unlabeled alternate edits with near-identical running times can still match, and unknown years, distinct edits with differing lengths or failed probes can remain visible. No original file or history record deletion. Copy latest timestamped history to preferred available copy using a guarded transaction, retain original history; disconnected copies cannot supply history until available. Duplicate Manager shows actual inspected dimensions and track counts. Runtime probe/database/installed checks not performed; owner-authorized. Local updater still required.

# DK Kinehall 1.96.0 automatic exact duplicates and series editions

Replace routine duplicate dialogs with automatic non-destructive visibility filtering of same-identity, same-size media after sampled and full SHA-256 verification. Candidate reads are sequential, use validated assigned mounted paths, no-follow opens and stat checks, persist evidence guarded by catalog fingerprint, and avoid repeated hashing on unchanged files. Prefer copies with manual metadata and viewing history; all original records remain and another verified available copy can become visible if the preferred one is disconnected. Optional Duplicate Manager lists verified groups and can open their folders. No automatic Trash or deletion. Distinct cuts/encodings remain visible. Series grouping, artwork keys, metadata year selection and Up Next use year-qualified identities from filenames, show folders or metadata; explicitly different years cannot be relocation candidates. Unknown or incorrect years without usable identifying evidence remain a limitation; no universal provider-ID resolution or full migration of historic unqualified series artwork. Verification may take time for large matching files, runs while the library is visible and stops starting new reads during maintenance. Installed filesystem/IndexedDB verification not performed; owner-authorized, no local update.

# DK Kinehall 1.95.0 readable Player context menu

Unify the original right-click menu section labels, standalone actions, nested options and group captions at 16px bold with high-contrast white on the existing blue palette. Action rows share a 44px minimum height, aligned padding and wrapping for long labels; submenu arrows remain right aligned, checked states use gold accents, disabled options stay distinguishable, and the close control is unchanged. Scope is the Player context menu only. No playback, navigation or decoder changes. Installed visual verification not performed; owner-authorized. Studio multitrack work remains queued.

# DK Kinehall 1.94.0 VLC parity: precision seeking and speed steps

Add persistent short (1–5 seconds), medium (15–60 seconds) and long (90–600 seconds) seek intervals in Playback settings, defaulting to 3/30/300 seconds. Both directions available in Playback and context menus; six optional assignable hotkeys are unassigned by default to preserve user shortcuts. Use existing source-clock seek and disable extra jumps on live channels/radio. Keep original 10-second buttons and arrows. Expand playback rate choices to 0.25×–3×, including near-normal and finer steps; use the existing rate handler and report rejected rates. Audio behavior at extremes depends on engine. No native decoder changes or complete VLC parity claim; interactive authored disc menus, network transport and HDR/output coverage remain open. Owner-authorized; installed runtime not verified; no local update.

# DK Kinehall 1.93.0 unified programme guide

All Channels loads saved accessible local antenna lineups (cached only, no scan), existing public IPTV directories and My TV schedules; source filter separates Antenna, IPTV and My TV without losing the combined view. Radio remains separate. Grid, cards and list use a shared sorted 60-channel page with navigation instead of the previous first-250 rendering cap; online guide lookups target the visible non-virtual page. Show actual current-listing coverage and highlight current programmes; selected IPTV programme can be recorded directly via the existing DVR. Preserve grid scroll on ordinary refresh. No new guide provider, recording support for antenna/My TV, or guaranteed listings; existing import/source limits remain. Installed tuner, playback and layout verification not performed. Owner-authorized, no local update.

# DK Kinehall 1.92.0 DVR scheduled downloads and playlist refresh

Permanent URL, magnet and local torrent jobs support persistent one-time local start times, rescheduling, pause and start-now. Due jobs enter the existing concurrency-limited queue while Kinehall is running; overdue jobs start on next launch. Temporary streams cannot be scheduled. YouTube playlist refresh reuses the same job, original folder and yt-dlp archive, and optionally converts a watch URL with a playlist ID into an explicit playlist request. Files inspector displays completed file names (latest 300) and current entry progress, not a full pre-enumerated playlist. yt-dlp retries fragments/downloads and the coordinator retries recognizable transient network failures up to twice with 30/60-second delays. No external scheduler, new dependency, or installed runtime verification. Owner-authorized; no local update.

# DK Kinehall 1.91.0 DVR connection settings

Add a global Connections inspector tab with persistent concurrent job counts, native libtorrent connection limits, listening port allocation, DHT/local discovery toggles and optional unauthenticated SOCKS5 host/port. Custom native settings must be acknowledged before starting or restoring the torrent; old helper rejection is visible. Disable DHT/LSD and port mapping when proxy configured; proxy is not an anonymity guarantee. Changes require paused torrents. Fingerprint native helper sources during the local updater to rebuild changed helpers when compiler and libtorrent dependencies exist; retain the previous binary on compilation failure. No new dependencies or installed runtime/compilation verification performed. Owner-authorized; no local update.

# DK Kinehall 1.90.0 multiple local subtitle discovery

Expand the existing native sidecar reader to return up to eight matching text subtitles from the video folder and conventional Subs/Subtitles child directories, within a bounded IPC payload. Prefer remembered label/language, retain automatic CC-off behavior, allow explicit local subtitle selection and on-demand rediscovery inside the existing subtitle settings. Reuse the existing text conversion and subtitle sync engine. No online provider downloads or bitmap-sidecar support added. Owner-authorized; installed testing left to owner, no local update.

# DK Kinehall 1.89.0 local metadata and artwork sidecars

Add explicit per-movie/episode NFO and artwork import/export through the existing context menu. Import uses bounded XML with DTD/entities rejected, protects imported fields, preserves other values and history; export writes new same-basename NFO or poster sidecars with native confirmation and exclusive creation. Reuse native assigned-folder checks and existing artwork cache. Series/season NFO, batch or automatic NFO import, and wider Kodi tags remain future work. Owner-authorized; no installed tests or local update performed.

# DK Kinehall 1.88.0 native media folder monitoring

Add an opt-out native worker watcher on assigned mounted roots, recursive when supported by Node/Linux with root-only fallback and periodic incremental checks retained. Coalesce file changes (12 seconds quiet, at most 60 seconds during continuous changes), refresh mounted roots every 15 seconds, and schedule incremental scans including while the Player view is active. Watchers stop on opt-out or exit. Existing scan/metadata/cancellation safeguards and source scope remain. No new dependencies, no media-file writes. Watch delivery depends on filesystem/runtime support; moved-file history uses existing reconciliation, not a new guaranteed move tracker. Runtime tests left to owner. Owner-authorized build; no local update.

# DK Kinehall 1.87.0 owner-controlled release acceptance

Owner approval controls application build acceptance, versioning, release and local update eligibility. Test results remain informational; unperformed tests are not marked as passed. Existing codec binaries are retained unless a separately approved, checksum-pinned replacement payload is available; archive integrity, installation preflight and rollback safeguards remain. The application release is authorized. No runtime tests or local update performed for this policy change.

# DK Kinehall 1.86.0 automatic incremental library detection

Enable automatic scans by default for assigned folders with a one-time v2 preference migration; explicit opt-outs made in this version persist. Schedule a startup check and checks every 15 minutes while the library is visible and idle; request a check on detected reconnection or adding a folder through management. A disconnected source no longer blocks discovery on connected sources; mount guards and conservative incomplete-scan reconciliation protect disconnected records. Check missing metadata even for unchanged media while skipping complete existing metadata in automatic mode. Keep manual paused metadata checkpoints separate from automatic file discovery. Clear catalogue can repopulate with automatic detection on. Source regression checks and syntax checks only; installed Electron, native filesystem suite, UI performance, release tagging and acceptance remain outstanding. Release gate stays closed.

# DK Kinehall 1.85.0 performance regression runner and scan fixes

Add repeatable maintenance/test-library-performance.cjs using Node built-ins, production helper source, a 100,000-record search fixture, virtual-window and lookahead checks, cache URL lifecycle, scheduler gates, incremental verification, preview deduplication and journal resume. A separate temporary-filesystem test exercises the real native indexer; it is runnable locally but has not been executed in this environment. Fix duplicate preview packets arriving while a write is in flight, interrupted metadata planning, and persist pending classification on new/changed native records so cancelled category work can be picked up next scan. 209 source regression assertions passed plus five syntax checks here. Direct repository checkout and isolated Chromium navigation are unavailable in the execution environment, so installed Electron, real filesystem suite, IndexedDB worker and actual playback/scrolling acceptance remain open. The development release gate is not marked ready. No local update performed.

# DK Kinehall 1.84.0 database contention reduction

Use one readonly batch transaction for preview ID lookups. Scope reconciliation reads without a catalogue-wide write lock, computes changes outside the transaction, then revalidates live records in short 80-record write batches; unchanged scopes perform no writes. Avoid repeated scope application at scan completion. Read the small journal cursor rather than the full manifest on every progress checkpoint; existence checks use keys only and resumed metadata jobs skip replanning. Cursor progress is monotonic for a matching job token. Existing storage schema, playback history and manual metadata safeguards retained. Source syntax and mock scope/cursor checks passed; real Electron/IndexedDB timing remains outstanding.

# DK Kinehall 1.83.0 optional automatic media detection

Settings → Maintenance adds a persistent opt-in automatic detection checkbox, disabled by default. While the library is visible and idle, run an incremental scan of assigned folders every 15 minutes (first check after a minute). Skip disconnected sources by postponing checks until all assigned sources are connected; never auto-resume manual checkpoints, launch duplicate dialogs, or initiate full scans. Auto metadata targets changed/new items and has its own resume journal. Turning off cancels an automatic scan without cancelling manual work. This is periodic discovery, not a filesystem watcher; no background service or system startup changes. Source checks and scheduler fixtures passed; device/runtime verification outstanding.

# DK Kinehall 1.82.0 persistent metadata progress

Persist metadata task manifests and cursor in the existing IndexedDB store (separate per Movies, TV, all, incremental refresh and full refresh). Resume with the same action; revalidate file fingerprints, pause on disconnected source or offline status, checkpoint after attempts, and retain saved metadata on failure. Restart Metadata Refresh clears checkpoints only. Filesystem traversal restarts incrementally; no exact traversal cursor. A crash may repeat the current task; new files not in a resumed manifest are picked up on a subsequent scan. No schema change. Mock checkpoint, resume and cancellation tests and syntax checks; installed IndexedDB/Electron acceptance outstanding.

# DK Kinehall 1.81.0 development live scan publishing

- Native discovery emits newly inspected video records in bounded progress packets (up to 128 records); the host assigns the same source/category identity used for final discovery. The renderer coalesces packets, serializes additive catalogue writes in batches of 256 and throttles library publication. Existing unchanged files are not streamed again.
- Preview ingestion reads just the relevant record IDs and cannot mark missing files or exclude unseen records. Final discovery remains authoritative for reconciliation, fallback after failed preview ingestion, and scan totals. Cancellation retains committed discoveries. No new media count restriction, database schema change or dependencies.
- Source syntax and mocked queue/coalescing, serialization, final flush and failure fallback checks performed. Installed Electron IPC, IndexedDB contention, real-world scan throughput and scroll continuity remain unverified. Preview writes may be delayed by busy storage; final ingestion still performs a complete reconciliation pass. No local update performed.

# DK Kinehall 1.80.0 incremental library scanning

Normal Scan Movies and Scan TV enumerate assigned roots but reuse matching persisted native file fingerprints (path, root, size, modification time, inode/device and volume). Skip unchanged catalogue classification and unnecessary reconciliation/duplicate review. Full Scan explicitly bypasses verification cache and probes all selected candidates. Adding a folder scans only its category. Offline/incomplete scans retain missing-file safeguards. Incremental category verification targets new/changed files; metadata enrichment targets new/changed, incomplete or due records, including series art. Artwork presence checked by key without loading blobs. Persist attempt timestamps with fingerprint guard; retry incomplete records after one day and previously attempted complete records after 30 days; older complete records without timestamps are retained. Explicit Full Metadata Refresh remains available in Settings → Maintenance. Existing verified metadata, manual artwork and viewing history retained. An initial scan can still inspect files lacking matching stored fingerprints or fill a backlog of missing metadata. Full Scan is not automatically a Full Metadata Refresh. Source syntax and fingerprint/due-policy fixtures checked; installed scanning, IPC payloads, metadata provider behavior and UI layout require acceptance. No media file changes, library size cap or database schema migration.

# DK Kinehall 1.79.0 development poster read continuity and recovery build

- Promote a mounted poster into an already-running disk prefetch instead of re-reading its artwork. Start nearby grid cache reads immediately after mounting cards rather than waiting for observer callbacks. Coalesce artwork-save notifications into a single frame scan of mounted posters, keeping cache invalidation immediate.
- Recover failed display images with one retry of original stored artwork without deleting or overwriting the saved image. Count image loads, failures and recovery attempts in library diagnostics. Respect artwork-store write rejection (including manual artwork) in local and online provider return paths.
- Source syntax and mocked prefetch promotion, mounting, coalesced notification, and decode retry fixtures checked. Installed Chromium image decoding, IndexedDB timing, visual continuity and performance still need acceptance. Invalid or missing stored artwork may still show a placeholder. No library limits, dependencies, schema change or local update.

# DK Kinehall 1.78.0 development compact poster cache build

- Create optional smaller in-memory display copies of large artwork in an isolated browser worker using OffscreenCanvas and WebP. Original saved artwork remains unchanged and first display never waits for conversion. Limit the longest display-copy edge to 1152 pixels, preserve aspect ratio subject to integer pixel rounding, keep a copy only when smaller than the original, and skip obsolete or evicted blobs. One active conversion and at most 12 queued entries; pause new conversions during scanning, maintenance and pending visible cache reads. Unsupported, failed or timed-out worker paths retain original art.
- Deduplicate queued and in-flight requests for the same card; skip network requests when its poster is already present. Invalidate queued conversions when original artwork changes. Report compact copy count and worker state in library diagnostics.
- Syntax, aspect-ratio sizing, mock canvas conversion, no-upscale and original-preservation checks passed at source level. Actual Electron worker launch, encoding cost, visual quality at high zoom and installed scrolling/memory performance remain unverified. Compact copies are session-only and may soften large posters at high zoom. No saved artwork modifications, schema changes, dependencies or local update.

# DK Kinehall 1.77.0 development directional poster lookahead build

- Prefetch stored artwork beyond mounted cards in the current scroll direction (up to eight further rows, three behind, maximum 48 IDs per nearby grid window). Read low-priority batches of eight only when mounted reads are not queued; no speculative network retrieval for unmounted cards.
- Remember recent disk-cache misses for 30 seconds in a bounded 2,048-key cache; invalidate on artwork changes. Fill mounted blank posters when metadata refresh writes their artwork without rebuilding the grid or clearing existing images.
- Syntax, directional window, cache-miss expiry/eviction and prefetch scheduling fixtures checked. No installed latency or Electron runtime acceptance. Cached posters may still require disk/decode time following a large scrollbar jump; unavailable artwork requires retrieval. No library limits, schema changes, dependencies or local update.

# DK Kinehall 1.76.0 development poster continuity build

- Reuse poster object URLs across cards while the original Blob is retained in the bounded LRU cache. Reference-count visible images independently so cache eviction never revokes a URL still displayed by a card. Release disconnected cards after replacement instead of invalidating every poster before asynchronous filtering completes.
- Reconcile virtual grid child nodes incrementally instead of detaching/reinserting all retained cards each scroll. Preserve overlapping cards and their images, guard empty/overscrolled row windows, and keep speculative detail enrichment behind pending cached poster reads.
- Syntax, shared URL lifecycle, cache eviction while visible, detached-card cleanup, incremental node reconciliation and row-window fixtures checked. Actual Chromium decoding reuse, fast scrolling and installed memory/latency remain unverified; uncached artwork still requires retrieval. No new dependency, library limit, schema change or local update.

# DK Kinehall 1.75.0 development predictive poster loading build

- Cached poster reads now have their own batched IndexedDB pipeline, independent of online metadata/artwork slots. Prioritize near-viewport reads, preload up to five mounted rows in either direction with an expanded observer margin, eagerly request image decoding, and attach recent cached images before card insertion.
- Use a 64 MiB/384-image LRU blob cache (not a catalogue limit); keep missing descriptive metadata in a separate bounded queue, suspend speculative detail enrichment during maintenance, and prioritize visible artwork misses. In-flight cache reads invalidated by artwork changes are retried. No deletion of saved posters, provider changes or schema migration.
- Source syntax, cache eviction, near-viewport window and batched read routing fixtures checked. Actual installed IndexedDB latency, image decoding, scrolling geometry, fast jumps and contention with real metadata refresh remain unverified. Uncached or unavailable artwork cannot be displayed before it is retrieved. No local update performed.

# DK Kinehall 1.74.0 development search and indexed browsing build

- Evaluate search filters in cooperative 512-record slices with cancellation when a newer navigation or search render supersedes the current one. Compile query and filter normalization once; skip metadata lookups when no filters are selected. Do not publish partial search results.
- Index movie/TV groups and selected-series episodes, avoid unnecessary collection filtering and duplicate sorting, resolve collection members by ID instead of scanning the entire library for each collection, reuse unchanged filter option elements, and use indexed lookup for card and feature actions. Preserve episode and collection ordering, all search fields, favorite semantics, and existing media.
- Source syntax, 100,000-record search equivalence and cancellation, index/collection membership and ordering fixtures checked. Cooperative filtering is not worker isolation and sorting remains synchronous. Installed geometry, actual response latency and simultaneous playback remain unverified; no new library limits, local update, dependencies or database migration.

# DK Kinehall 1.73.0 development navigation and performance diagnostics build

- Cache library counts and genre/year filter options in a single indexed catalogue pass, reusing the result until records or hierarchy metadata change. Use one reusable numeric title collator instead of creating locale options for every comparison.
- Extend Settings → Server → Diagnostic Centre reports with actual native scan, catalogue and online provider worker states, pending jobs, observed renderer long tasks, render wall times, mounted cards, artwork memory and current maintenance activity. A local fallback is explicitly identified; no diagnostic claims that untested playback or latency checks passed. Reports retain no new paths, titles, credentials or raw logs. Long-task metrics observe visible renderer tasks only; maintenance attribution is based on callback-time state, and render duration includes async reads.
- Syntax checks, 100,000-record/500-series facet equivalence, sorting and counter fixtures passed at source level. Installed Electron worker state, geometry, device timing and simultaneous playback still need acceptance; the owner is currently testing 1.72.0. No local update or interruption, no media changes, no new library cap.

# DK Kinehall 1.72.0 development metadata provider worker build

- Run public-provider JSON parsing, movie and episode matching, classification and artwork selection in a dedicated worker. Preserve the native metadata bridge, URL allowlist, response limits and provider rate controls; direct Jellyfin/native image requests continue through the established bridge. Fall back to local matching only when the worker cannot start or for later requests after a worker failure.
- Bound provider caches without limiting catalogue size, group full-refresh episodes by series to reuse provider results, and defer individual metadata repaint events during bulk maintenance until the final catalogue refresh.
- Source syntax, provider worker message routing, cache eviction and synthetic catalogue grouping fixtures checked. Installed Electron worker startup, real-provider integration, playback under concurrent load and measured large-library responsiveness remain unverified. The full maintenance orchestration is still asynchronous in the renderer; the new worker isolates public-provider matching and decoding, not every operation. No library reset, media-file changes, new dependency or branch.

# DK Kinehall 1.71.0 development catalogue worker build

- Route native scope updates, scan ingestion, reconciliation, initial title repair, library reset/trash, verified metadata, artwork and selected catalogue writes through a dedicated browser worker using the existing IndexedDB transactions and exact filename parser. Verify shared storage before dispatch; local fallback only if worker startup fails. Playback history writes remain independent. Never silently replay an interrupted mutation.
- Coalesce catalogue invalidation during scans and maintenance; refresh snapshots at phase boundaries, yield during category enrichment, throttle status updates and use indexed card lookups.
- Source syntax and worker factory/parser fixtures checked. Installed Electron Blob worker launch, shared IndexedDB, concurrent playback and cancellation, provider latency and performance require actual device testing. Provider requests remain asynchronous in the renderer and use the existing native bridge; full provider-worker isolation is not established. No changes to media files, library caps or database schema.

# DK Kinehall 1.70.0 development performance build

- Move native filesystem discovery and FFprobe validation into a persistent worker thread, retaining cancellation, partial results and the warm verification cache.
- Window vertical movie, TV, episode, Home, Favorites and Collections grids to viewport rows with overscan; discard offscreen cards and release their artwork URLs. Full catalog remains accessible by scrolling.
- Source syntax and virtual-row range fixtures checked. Installed Electron worker launch, actual scroll geometry, keyboard navigation, simultaneous playback and scan/metadata latency require real-device validation. Renderer-side IndexedDB ingestion and metadata enrichment remain cooperative rather than fully worker-isolated. No library size cap or media-file changes.

# DK Kinehall 1.69.0 development performance build

Cached library navigation, series indexes, batched hierarchy reads, targeted history refresh, bounded artwork memory, cooperative maintenance, viewer catalogue worker and reduced Jellyfin rebuilds. Installed performance acceptance pending.

---

# DK Kinehall 1.68.0 development repair

Fix portrait-card CSS ratios that caused the 1.67.0 local updater to roll back. Preserve the full-width guide and all earlier changes. Portrait invariant source check passed; local packaging and acceptance pending.

---

# DK Kinehall 1.67.0 development build

Home Stop Scan, title totals, scroll reset, inline toolbar counts, independent metadata refresh and TVmaze series-first match. Manual metadata locks retained during scan writes. Installed acceptance pending.

---

# DK Kinehall 1.66.0 development repair

Radio and Live TV Grid Guide, Channel Cards and Channel List sizing repaired; stale network filters cleared. Existing radio playback unchanged. Chromium layout fixture and syntax checks passed; installed visual acceptance pending.

---

# DK Kinehall 1.65.0 development repair

Movies and TV Shows totals share the collection toolbar with the enlarged, high-contrast controls. No playback or guide changes. Installed visual acceptance pending.

---

# DK Kinehall 1.64.0 development build

Persistent left-aligned movie, TV series, radio station, My TV and IPTV counts. No episode or on/off-air totals. Existing playback and guide code retained. Prior acceptance remains pending.

---

# DK Kinehall 1.63.0 development repair

Flush Live TV and Radio TV layout, batched local catalogue checks, broader guide sources, and direct artwork sources for 24 GTA stations. Installed results not verified.

---

# DK Kinehall 1.62.0 development build

Radio TV network tabs, On Air first, station favorites and Wiki references, optional Wiki artwork and non-destructive display clicks. VLC-style speed keyboard shortcuts for finite playback. Actual artwork retrieval and installed behaviour remain unverified.

---

# DK Kinehall 1.61.0 development build

Antenna and IPTV programme guide matching, PSIP/online fallback, direct guide refresh, search-scoped guide requests and actual listing coverage. Existing stations and local My TV/Radio schedules retained. Installed tuner and online guide coverage remain unverified.

---

# DK Kinehall 1.60.0 development build

Restores immediate My TV station visibility before programme scheduling, remembers My TV, isolates stale online guide work, allows WebVTT and E-AC-3 for IPTV playback and DVR, and extends graceful Jellyfin shutdown. Saved stations and rotations are preserved. Installed verification pending.

---

# DK Kinehall 1.59.0 development build

Live TV startup hardening: deferred startup, sequential public channel/catalog loads, validated programme cache restoration and no unfiltered automatic XMLTV fetch. Radio remains independent and existing recordings are untouched. Installed crash resolution and hardware reception remain unverified.

---

# DK Kinehall 1.58.0 development build

AM/FM hardware receiver panel alongside My Radio, adapted from DK Media Plus. V4L2/ALSA FM and optional RTL-SDR AM/FM paths, frequency tuning and live Player integration. Supported hardware/tools are required; physical acceptance remains pending. Includes 1.57.0 Live TV isolation and independent Radio sidebar.

---

# DK Kinehall 1.57.0 development build

Independent Radio sidebar, on-demand television/radio schedule scopes, async catalogue checks, bounded scheduling, deduplicated requests and live-only radio controls. Native renderer-exit diagnostics. AM/FM source audit completed; hardware receiver integration pending. Installed verification pending.

---

# DK Kinehall 1.56.0 development build

My Radio station-specific original artwork, user-selected local artwork, display-name and number editing with preserved folder identities, and dedicated vintage radio face for audio-only broadcasts. Reuses the existing optional spectrum/waveform visualization and Player transport. Corrects stale native displayed version and README version. Installed verification and tagging remain pending.

---

# DK Kinehall 1.55.0 development build

Persistent Scan History and View Last Scan under Library Management, clickable issue paths, Go to File, Inspect Video, targeted retry and confirmed Clear History. Recent reports persist in bounded local storage, with a separate retry report and no unrelated missing-file reconciliation. Previously discarded reports are not retroactively recovered. Source changes committed; installed acceptance and tag publication pending.

---

# DK Kinehall 1.54.0 development build

Automatic My Radio station-folder detection and network-parent sorting, with a ten-second scan, 60-second modification-age safeguard, no overwrite or source deletion, persistent import receipts, and revision-based guide refresh. Existing station folders, rotation, artwork and playback engine retained. Unmatched files stay where they are. Source regression fixtures added; installed acceptance and tagging pending.

---
# DK Kinehall 1.53.0 development build

Network-scoped automatic radio folder import with filename matching, folder picker and drag/drop, safe exclusive publication of completed recordings, and detailed import results. Original files are preserved; recently modified, ambiguous and unmatched recordings are skipped. Version reconciles the documented 1.52.0 development milestone and subsequent misnumbered 1.36.0–1.37.1 source changes. No historical tags are rewritten. Installed acceptance, standalone packaging and tag publication remain pending.

---

# DK Kinehall 1.37.1 development repair

Corrected the 1.37.0 Live TV card styles rejected by the existing standalone packaging portrait-card invariant. Cards retain 3:4 geometry and artwork containers retain 2:3 geometry in both card and list views; larger artwork widths, equal card sizing and the 116px guide rows with 120 × 90px guide logos remain. The packaging guard is unchanged. Source invariant checked before committing; installed updater verification remains pending.

---

# DK Kinehall 1.37.0 development build

Enlarged the shared TV/Radio guide to uniform 116px desktop rows, 120 × 90px logos, 20px station names and numbers, 18px programme labels and a wider station column aligned with the time header. Responsive container rules preserve guide geometry in narrower windows. Card and list views now use larger uniform layouts and logos; empty stations show prominent OFF AIR text. No sidebar, playback, media or rotation changes. Installed visual acceptance and packaging remain pending.

---

# DK Kinehall 1.36.0 development build

Eight specialty My TV stations with offline vector icons and local metadata-based rotations: Food, Masterclass, Nature, Science, Travel, Home & Garden, Automotive and Military. Existing Documentary and History are unchanged. One-time migration preserves custom channel numbers and rotations; empty channels show Off Air. Manual and hybrid rotation controls remain available. Source regression fixtures added; installed playback and packaging acceptance remain pending. Release gate remains closed.

---

# DK Kinehall 1.31.0 development build

A multi-feature development increment following 1.30.0: the compact unified DVR Center, Live TV and virtual-network source work, Card/List browsing, a compact and minimizable Discover with editable decade/genre preferences, and a read-only second-screen companion. Most of these features were committed previously on `main`; version metadata had not been advanced at that time.

**VLC parity continuation in 1.31.0:** Extended the existing optional native HDMI/IEC958 compressed-audio route with source-validated receiver-format reports from Linux ALSA ELD. When a selected HDMI card has a uniquely identifiable connected receiver, known missing Dolby/DTS format support prevents starting passthrough; receiver disconnect or capability loss ends the native session and returns the original Player to decoded PCM. Unknown ELD/S/PDIF is reported as unverified rather than treated as a false failure. The existing Audio menu shows route readiness and failure details. No core Player replacement, new account, or native disc decoder replacement.

Code and packaging checks were added, but no real HDMI receiver bitstream tests, latency/sync acceptance, distribution license audit or end-to-end installed Ubuntu verification have been completed. `release_ready=false` remains unchanged. This is **development version 1.31.0**, not a claim of full VLC parity or a public production release. Tag publication is pending confirmation.

---

# DK Kinehall 1.30.0 development build

Added the original-player ATSC 1.0 Linux DVB source path for locally scanned channels on devices such as Hauppauge WinTV-HVR-955Q. The native helper accepts only saved channel identities, tunes the stored broadcast frequency, reads PAT/PMT and filters transport PIDs for the requested service. It streams MPEG-TS to Kinehall's existing loopback network proxy; the original player and bundled FFmpeg path handle audio/video decode. The Antenna TV guide now offers Watch Live for scanned services. Channel changes, source release and shutdown terminate the previous tuner stream. Old scan-only helpers are refused for playback; the standard updater recompiles the helper when a suitable compiler is installed. Source unit-test fixtures and contract checks are included.

This development source is **not** tested reception: the user's Ubuntu kernel detected the 955Q, frontend, demux and DVR nodes, but working picture, sound, selected subchannel, broadcast guide, signal lock, codec bundle, installed packaging and USB/tuner stability still require actual viewing. ATSC recording, live pause/rewind and physical tuner signal diagnostics are not complete. No alternate player, subscription, credentials, third-party streaming app, or commercial TV feed is introduced.

# DK Kinehall 1.29.0 development build

Built-in public U.S. and Free-TV IPTV directories through the existing Live TV page. Six primary choices, optional state/territory playlists, a twelve-hour listings refresh with bounded cache and automatic fallback to previously cached lists. Existing World TV, favorites, live guide, IPTV import, tuner discovery, original player streaming and DVR controls are preserved. Public URLs are not bundled television content or guaranteed broadcasts. Local ATSC channel playback, actual stream playback and recordings have not been accepted on installed hardware. This release adds no alternate player or third-party executable. Source/module contract assertions have run; installed GUI acceptance remains pending.

# DK Kinehall 1.28.0 development build

VLC physical-disc navigation increment: accessible VIDEO_TS authored DVD menu PGC/program metadata can now be browsed inside Kinehall's existing disc dialog using keyboard Up/Down (menu), Left/Right (program), Enter (preview), pointer buttons and the existing menu drop-down. A bounded, duplicate-filtering menu metadata helper supports English and Russian labels and validates FFmpeg menu coordinates. Preview results now preserve their authored menu coordinates when reopening the dialog and retain the return-to-title path. The DVD dialog uses a modest width increase and compact focusable controls at high zoom.

This is **not** full authored menu interaction: FFmpeg menu demuxing previews PGC video but does not execute DVD VM highlight/button commands; native libdvdnav menu state, DVD pointer hotspots, and Blu-ray HDMV/BD-J overlays remain open VLC parity gaps. Source-level regression and syntax checks pass; installed real DVD playback, overlay and hardware acceptance still pending. No new third-party libraries, codec downloads, alternate player or app redesign.

# DK Kinehall 1.27.0 development build

VLC physical-media parity increment: the original Player's DVD & Blu-ray dialog now exposes Blu-ray playlist, starting chapter and camera angle. Both initial folder/ISO opening and changing a currently authorized disc selection route through the existing FFmpeg/libbluray input and native scoped IPC. Authored playlist metadata constrains unsupported angles when readable; chapter/angle values have bounded validation. FFprobe-derived chapter marks continue into Kinehall's existing queue/chapter handling. Audio/video decoder architecture, player UI layout, offline behavior and session-only source grants remain unchanged.

Codec packaging and local updater now include the small Blu-ray navigation helper, with installed-runtime archive verification so a missing helper fails the staged update rather than breaking the launched player. Regression tests cover input argument construction, invalid selections and authored angle bounds. Installed FFmpeg capabilities and real disc/playback/seek tests remain outstanding; authored HDMV/BD-J and DVD interactive menu activation are NOT implemented by this increment. No new codec, external dependency, engine or package purchase.

# DK Kinehall 1.26.0 development build

App-wide dialog dismissal correction: the shared controller now adopts a dialog's existing Close command as its single top-right × instead of creating a second dismiss button. The DK Studio header has one ×; DVD selection, time-jump and recording controls explicitly designate their existing dismiss action. Existing busy/disabled guards and outside-click/Escape handler remain intact.

The Player Studio menu now opens the same five existing Studio workspaces as Library Home. Video and audio tools, disc functions, restoration diagnostics, conversion/export and recording remain wired to the established native tools; non-editing commands are grouped under Media, Playback and Settings without removing them. Studio project creation/import/export remains planning functionality, not a working multitrack timeline. The next-stage dockable editor direction is documented in docs/STUDIO_EDITOR_BLUEPRINT.md and is deferred until VLC parity. Static source and syntax checking only; installed UI acceptance still pending. No new third-party dependency or engine.

# DK Kinehall 1.25.1 development correction

Player top-bar Tools menu renamed Studio. Existing Server, Network, DVD & Disc, add-on, media conversion, recording and diagnostic commands remain in place. Existing menu behavior and styling preserved. Settings hierarchy and underlying action identifiers unchanged. Source/UI correction, not a new VLC capability; installed visual verification pending.

# DK Kinehall 1.25.0 development build

Continuous-music audio handoff: preload the next compatible direct-play local audio track using a second browser audio decoder during the final 20 seconds. At the verified end of the current track, start the warmed audio immediately while the existing Kinehall player loads, seeks and takes over the next track. Keep the existing queue, resume, controls and decoder fallback. Skip the handoff when the format, codec, custom device, digital passthrough, effects or output configuration cannot be safely shared; preserve the existing no-countdown path. Cleanup covers Stop, manual queue changes, disabling continuous music, page exit, audio errors and completion. Source implementation; real media timing, audio hardware, effects, volume boost and exact sample-accurate gapless parity remain open. No alternate player, layout changes or new runtime. Git tag not published via current connector.

# DK Kinehall 1.24.0 development build

Optional global desktop media keys. Settings → Hotkeys can enable OS-wide Play/Pause, Stop, Previous and Next controls. Registration uses Electron's global shortcut facility and the existing bounded Kinehall playback-command bridge; unavailable or occupied desktop shortcuts fail individually and are reported in the UI. Disabled by default so Kinehall does not seize another media application's keys. Source implementation; installed X11/Wayland desktop acceptance remains pending. No alternate player.

# DK Kinehall 1.23.0 development build

Offline libcdio CD-Text/TOC metadata for existing audio CD playback and ripping. Disc and track names, metadata tags, descriptive filenames, disc-change check and numbered fallback. No new playback engine. Online metadata/artwork remain open. No tag published via connector.

# DK Kinehall 1.22.0 development build

Owner-directed rollback of 1.20.0/1.21.0 alternate VLC player. Preserve original 1.19.0 player and add authored local ASS/SSA rendering through the existing included FFmpeg/libass filter, CC selection and playback clock. No alternate engine or UI. Capability depends on installed decoder. No tag published via connector.

# DK Kinehall 1.19.0 development build

Four VLC implementation slices: legacy text subtitle import (MicroDVD, SubViewer, SAMI, MPL2); subtitle rate correction; expanded customizable Player hotkeys; customizable Library hotkeys. Source implementation. No global shortcuts or full ASS typesetting claim. No tag published via connector.

# DK Kinehall 1.18.0 development build

Text subtitle appearance (size, font, colour, background, edge, vertical placement), selectable external encoding and plain-dialogue ASS/SSA import added. Full ASS effects not implemented.

Signed audio synchronization for local video: native audio advance, separately decoded Matroska audio timestamps and compressed digital clock offsets. Retain per-video storage and reset. Source implementation; no hardware acceptance claim. Disc and sequence advance excluded. No tag published via connector.

# DK Kinehall 1.17.0 development build

English-only Player, Library and web UI; Russian sources retained inactive. Initial audio synchronization (0–5000 ms, 50 ms steps, per-video preference, reset and seek-buffer recreation) for decoded local video through the media element. Negative offsets and independent audio/passthrough paths not implemented. JavaScript syntax and five simulated audio-delay graph checks passed; no installed playback or production release acceptance. No tag published via the available connector.

# DK Kinehall 1.16.0 development build

Audit clarification (2026-11-30): selectable subtitle synchronization increments enhance the existing 250 ms subtitle-delay feature; they do not add a new VLC capability. Outside-click dismissal already existed in 1.13.0 and the duplicate implementation needs consolidation. See [project audit](docs/PROJECT_AUDIT_2026-11-30.md). No application version change.

Imperial Cinema flat muted buttons; movie and episode detail-first browsing, explicit Play and Add to Queue, shared dialog dismissal, Settings-only Back to Top, and adjustable subtitle synchronization increments (50/250/1000 ms). Syntax checks, queue planning and fine subtitle timing helper assertions passed; no accepted binary release or installed UI verification. Prior broadcast converter and diagnostics work remains in place. No tag published through the available connector.

# DK Kinehall 1.15.0 development build

Owner-directed priority: universal native video format coverage beyond VLC; keep extension infrastructure as a bridge for features not yet native, rather than the main development focus.

First historical format increment: Autodesk Animator FLI and FLC animation. Accept .fli/.flc through existing Add Files, folder ingestion and Library classification; native discovery recognizes valid FLIC headers and permits small classic animations below the existing 1 MiB threshold. Existing Automatic playback probes the source video codec and routes non-browser FLIC video through bundled FFmpeg. Require the flic decoder and demuxer in future verified codec payloads. No additional end-user dependencies or UI changes. Existing installed codec binaries remain unchanged by the standard updater; FLIC must be present in that payload for playback.

Five complete JavaScript syntax checks and filename classification checks passed. A generated three-frame palette-based FLC sample was probed and decoded/transcoded by this environment's system FFmpeg to VP9 WebM; FFprobe confirmed all three decoded output frames. This validates a representative codec path, not installed Kinehall playback, the existing installed decoder inventory, or every FLI/FLC variant. Installed acceptance remains pending. No tag published through available connector.

# DK Kinehall 1.14.0 development build

End-of-playback recommendations: after a confirmed local video completion with no next queued item and no active repeat, consult the current local library and existing collection membership. Movies suggest the next local collection film by year and cached release date, or the earliest unwatched film after the last film, then a different library movie (prefer unwatched). TV suggests the next locally available episode, including across seasons, then a randomly selected different series with its earliest unwatched episode or first available episode if watched. Exclude unavailable, hidden, archived and sample files, and avoid duplicate film identities. Show cached artwork when available, title, episode information, cached description or prompt and a 30-second progress countdown. Play only on explicit acceptance using existing library playback and queue handling; ignore, dismiss, outside click or Escape closes without starting media. Manual queued items and existing repeat/continuous-audio behavior remain unchanged. Collection membership is refreshed from local storage and rebuilt from local entries. Same-year release order without cached date uses title as a deterministic fallback. No online lookup required. Seven synthetic selection fixtures passed; installed end-of-playback, artwork, timing and queue integration still require verification.

Move Home and Player Server status lights after the word Server, preserving existing live status and button geometry.

VLC Lua strings API slice: resolve_xml_special_chars, convert_xml_special_chars and from_charset, including named XML entities, numeric references and binary input for character-set decoding. Actual embedded Python/Lua runtime tests remain pending. Four JavaScript source syntax checks passed. No tag published through available connector.

# DK Kinehall 1.13.1 development build

Settings buttons on both Home and Player use the approved white faceted artwork and dark text. Player Server shortcut beside Forget folder now includes a live status lamp using the same state colours as Home, reading the existing native Jellyfin status endpoint on startup, visibility changes and every three seconds while visible. Green for ready/scanning, red for off/unavailable, pale for transitions, grey for unknown/external. Preserve button sizes, placement and Server Settings handoff. No server lifecycle changes. Player and host JavaScript syntax checks passed; installed visual and live-status verification pending.

# DK Kinehall 1.13.0 development build

Owner UI corrections: separate Player from media navigation with a horizontal divider, and Studio/Add-ons/Skins from Player with a second matching divider; retain the Settings divider. Shared foreign add-on manager opens as a centered top-layer modal on Home or Player, rather than switching from Home to the Player to browse/install. Only selecting playable media from Home requests the existing network grant and switches to Player; add-on media is not marked as live TV. Both pages share the same catalog and manager implementation.

Floating HTML dialogs gain mouse/touch outside-click dismissal. Require both down and up outside the dialog with little movement; dragging does not dismiss. Use native requestClose/cancel handling to respect existing in-progress operation guards and cleanup. Existing anchored dropdowns retain their behavior. Non-modal dialog stacking is raised; modal Add-ons is above the video surface. Native OS dialogs are outside this change.

VLC parity resumed at owner direction, preserving Studio, Kodi and Plex backlogs. Next Lua API increment provides vlc.io.readdir, stat (type/size/mode/ownership/timestamps/inode/device/link count), mkdir, unlink and rename using the local Python worker and current OS user's permissions. No added dependency or new sandbox claim. This is an initial filesystem API subset; full VLC compatibility, actual Lua runtime and installed tests remain outstanding.

Four modified JavaScript sources passed syntax checks. Installed mouse/touch dismissal, modal layering, add-on handoff and Lua filesystem runtime verification remain pending. No Git tag published through the available connector.

# DK Kinehall 1.12.0 development build

Owner-directed interface corrections: rename the red Player Library shortcut to Home (house icon, Russian Главная); add a white Server shortcut alongside Forget folder in the two-column folder action grid, opening Home Settings → Server through the existing native page switch; move the Home Server shortcut and its status lamp from the sidebar to immediately beside the language selector, matching its 120 × 46 pixel zoom-adjusted dimensions. Remove Maintenance from the sidebar; place scan, metadata refresh and trash management in Settings → Maintenance, retain folder management under Library and diagnostics under Server. Future backup, duplicates and file repair remain planned.

Standalone Library and Player HTML dialogs share mouse/touch title-area dragging, saved positions, double-click reset and viewport clamping. Dialogs without a heading have a drag grip. Library Settings is a movable floating window; button-anchored player settings and dropdown menus remain anchored. Native OS file choosers use OS window behavior. Existing player controls and tricolour artwork retained.

Owner product direction: Kinehall is the unified free media suite, with separate creation workspaces and future filmmaker-grade editing, compositing, colour grading, 3D and CGI tooling. Preserve offline-first usage, no subscriptions/premium tier, and the existing license. Keep this as a development objective, not a claim of professional pipeline readiness.

Full modified JavaScript source syntax checks passed. Installed mouse/touch dragging, viewport behavior, button geometry, IPC handoff and localization remain to be tested on Ubuntu. No tag published through available connector.

# DK Kinehall 1.11.1 development build

Extend existing Maglite button sound to trusted primary clicks and touch-generated clicks on the video surface, including empty screen and canvas. Use the existing sound asset, volume, setting and debounce; no extra touch listener, no change to playback or fullscreen behavior. Exclude interactive controls and dialogs from surface fallback. Existing button and keyboard feedback remains unchanged. Source syntax checked; installed mouse/touch audio acceptance pending.

# DK Kinehall 1.11.0 development build

Library navigation now includes Studio, Add-ons, Skins and Maintenance, retaining the existing Player, Live TV, Server and Settings controls. Add-ons opens the existing Kodi/Plex manager via the native Player bridge. Maintenance links existing folder, scan, metadata refresh, trash and server diagnostics actions. Skins identifies the current default appearance and documents adaptive compatibility goals; importing or applying third-party skins is not yet implemented.

DK Studio provides five separate workspaces: Video Studio, Audio Studio, Disc Studio, Cover Designer and Restoration Studio. Local project records support creation, selection, naming, notes, deletion, JSON import/export, source-reference lists with ordering and track categories, and persistent settings. Source references currently store filenames and byte sizes, not durable media access handles. Disc Studio estimates raw capacity for CD, DVD, dual-layer DVD and Blu-ray. Cover Designer creates a customizable 129 × 183 mm vector front-cover preview with title, subtitle and colours and downloadable SVG. Video/audio/disc/restoration shortcuts reuse existing native tools and shared settings. This is substantial workspace scaffolding, not completed timeline rendering, waveform editing, optical authoring/burning or AI restoration.

Next Studio work: durable project media handles, timeline/clip model, preview and FFmpeg render pipeline; audio waveform and multitrack mixing; optical disc creation and verification; full cover layouts and artwork; restoration processing. Adaptive skins must preserve access to DK-specific controls. Existing Kodi/Plex and paused VLC work retained.

Three complete modified JavaScript files passed syntax validation. Installed layout, project persistence, export and native handoffs have not yet been tested. No new dependency or branch. No tag published through the available connector.

# DK Kinehall 1.10.0 development build

Legacy Plex compatibility: the DK Add-ons Manager now offers Open on installed Plex bundles. The initial Python 3 channel adapter loads Contents/Code/__init__.py in a separate worker, invokes Start and a registered channel handler or MainMenu/Main, handles decorated routes and serializable Callback arguments, normalizes ObjectContainer, DirectoryObject, VideoClipObject, MediaObject and PartObject results, and passes compatible HTTP/HTTPS media to the existing player. Basic HTTP, JSON, XML, logging, persistent Dict storage (explicit Save), default preferences and bundled library import paths are provided. This is an initial channel framework subset, not a complete Plex runtime. Python 2-only bundles, metadata agents, interactive preferences, complex media resolution, full framework APIs and external service compatibility remain open.

Kodi compatibility: read declared settings defaults from resources/settings.xml, support typed Boolean/integer/number/string settings access and persistence, and provide basic Monitor and notification constants. External module dependencies, repository browsing and broader Kodi API support remain pending.

Both modified JavaScript files passed complete source syntax checks. Embedded Python execution, actual third-party add-ons and installed playback remain unverified. Both compatibility workers execute trusted add-on code with the user's OS access; they are not security sandboxes. VLC remains paused; no card or player layout changes. No tag published through the available connector.

# DK Kinehall 1.9.0 development build

Both Continue Watching and Up Next arrows use card offsets relative to the first card in unzoomed CSS scroll coordinates instead of zoomed bounding rectangles. Next/previous clicks target adjacent whole-card starts and clamp at shelf ends. Existing card dimensions, arrows, wheel scrolling and recency remain unchanged. Seven target fixtures and complete library JavaScript syntax validation passed; installed zoomed UI acceptance pending.

Kodi Python compatibility increment: Tools → DK Add-ons Manager → Open on installed Python plugin-source add-ons executes the declared entry point in a separate Python process with basic xbmc, xbmcgui.ListItem, xbmcplugin directory/resolved URL, xbmcaddon metadata/settings and xbmcvfs APIs. Local package extraction is temporary, persistent settings are per package, same-add-on plugin routes can be browsed with Back, and HTTP/HTTPS results use the existing network playback bridge. The worker runs with the current OS user's access, not a security sandbox; use trusted packages. This is an initial API subset, not full Kodi compatibility. External dependencies, dialogs, header-bearing playback URLs, DRM/inputstream, repositories, broad settings and third-party tests remain open. Legacy Plex package import remains available; its execution adapter is still pending. VLC work remains paused. Full modified JavaScript syntax checks passed; Python worker execution and installed UI/media tests remain unverified. No tag published through the available connector.

# DK Kinehall 1.8.0 development build

Owner-directed pause of VLC parity: preserve the unfinished VLC backlog and resume it later. Active work is the shared foreign add-on manager, beginning with Kodi and legacy Plex.

Tools → DK Add-ons Manager imports Kodi ZIP or unpacked add-on folders (addon.xml) and legacy Plex ZIP or .bundle folders (Contents/Info.plist). It identifies package type, ID, name, version, Kodi author, declared dependencies and entry points. Imported copies and metadata persist in the application user-data directory; listing and removal work without touching the original. Archives remain intact and are not extracted or executed. Duplicate IDs are rejected rather than silently overwritten; path traversal, duplicate paths and symbolic links are rejected during inspection. The native chooser and existing player IPC are used; no new third-party Python dependency or network service. The separate VLC manager remains available.

This is the package-management foundation, not executable Kodi/Plex compatibility. Next: implement Kodi Python plugin API, directory browsing and media playback handoff, then Plex legacy Python framework adapter and media routes. Repository catalogs, dependency resolution, updates, unified VLC manager and installed acceptance are pending. Both complete modified JavaScript files passed syntax checks. Python package operations and installed Electron UI are not yet verified. No Git tag created (connector lacks tag creation).

# DK Kinehall 1.7.0 development build

Player header: Library and language selector now share the measured Choose folder button width and height, the same 8px gap, and the same 14px inset from the right panel border. The existing ResizeObserver updates sizing as the sidebar changes. Library stays red, language white; no changes to menu appearance, library card sizing or shelf navigation.

VLC Lua compatibility: add documented config.datadir(), userdatadir(), homedir(), configdir(), cachedir() and datadir_list(name) directory lookups. The native worker uses the installed root, user's home and app-owned persistent lua-data, lua-config and lua-cache subdirectories of Electron userData; these are created on demand. This does not implement arbitrary VLC config.get/set, multi-file package installation or full extension compatibility. Source committed; installed visual and runtime verification remain pending. No release tag created because tag creation is not exposed by the available GitHub connector.

# DK Kinehall 1.6.0 development build

Continue Watching and Up Next now have small left/right overlay chevrons that appear only when more cards exist in the indicated direction. Clicking advances to the adjacent card position; mouse-wheel scrolling and shelf track sizes are unchanged. Arrows refresh after scrolling, content changes and resizing; labels are localized in English and Russian. Up Next retains its scroll position on a full redraw when the leading item is unchanged.

VLC Lua dialog API adds HTML/rich-text widgets, local image widgets, and spin icons with finite or continuous animation and animate/stop methods. Images are read by the worker and embedded as image data; relative paths resolve from the installation root. HTML is rendered in an isolated read-only frame, not in the privileged application document. Six arrow-position and seven dialog-model fixtures passed against the actual source, plus three JavaScript syntax checks. Installed visual, Lua worker and Electron dialog tests remain pending. Version 1.6.0 is a feature build, not a verified full parity release. No new branch or changes to other shelf dimensions, server or release acceptance. Git tag remains pending because the connector does not expose tag creation.

---

# DK Kinehall 1.5.0 development build

November 29, 2026. The version now reflects the accumulated development milestones. This is a source baseline correction, not a claim of full VLC parity or an accepted standalone release.

| Development milestone | Scope |
| --- | --- |
| 1.0.0 | Standalone player, native decoder integration and core playback |
| 1.1.0 | Cinema library, collections, artwork and viewing history |
| 1.2.0 | Live TV, IPTV, Jellyfin and home-network viewing |
| 1.3.0 | Advanced audio/video, recording, conversion and translation |
| 1.4.0 | Broadcasting, scripting, CLI and remote playback control |
| 1.5.0 | Lua runtime, extension installation, dialogs, networking and playback callbacks |

Recent additions include persistent Lua extension management, native Lua execution, basic dialog widgets, network streams and TCP APIs, playback event callbacks, and Continue Watching ordering and resume repairs. Complete extension compatibility, bundled Lua and other runtime acceptance remain in development.

See [development history](docs/DEVELOPMENT_HISTORY.md), [roadmap](docs/ROADMAP.md) and [Linux update instructions](docs/PORTABLE_LINUX.md).

---

# DK Media v0.1.11 Public Preservation Release

This repository is a runnable public packaging of the original DK Media v0.1.11 source recovered from the supplied historical archive.

Public-release changes are deliberately narrow: the embedded personal SubDL API credential was removed, machine-specific launcher paths were replaced with portable Linux launchers, and Ubuntu/Debian install and package-building support was added.

The original player behavior and UI were not redesigned. The supplied historical preservation bundle, kept separately from this lean GitHub tree, contains the original documentation, regression tests, and compiled ELF launcher.

The GitHub-upload connector has per-write text limits, so the three largest original Python modules are reconstructed at import time from ordered source fragments. The resulting layout was validated with `python3 -m dkmedia --help`, direct module imports, and Python `compileall` before publication.

### 1.245.0 · Compact workspace controls

Radio country, region and genre filters, card/list icons, matching station count and page navigation share one compact toolbar. Language, decade, clear filters and directory scanning remain in Radio Settings. First/previous/next/last page and direct page jump are available for TV and Radio; disabled end controls remain visible. Shared white SVG card/list controls begin with library and guide views. Remove the branded bottom strip and its reserved height. Narrow windows retain horizontal access to the toolbar. Installed Chromium visual and playback acceptance pending.

### 1.246.0 · Standard Radio transport

Replace the experimental Radio Guide mini bar with the normal player-style purple timeline, original white transport glyphs, inline yellow volume slider and white percentage. Station navigation, start/stop, favourite and Full Player remain available; move the transport slightly left. The guide timeline reflects actual player progress and is read-only; unknown-duration broadcasts show LIVE, and replay seeking remains in the Full Player. Remove the duplicate yellow station-card progress indicator, retaining the Full Player timeline. Normal movie and TV playback layout remains unchanged. Installed visual and playback acceptance pending.

### 1.247.0 · Radio guide return and worldwide Home rotation

Explicit Stop from the Full Player ends radio playback and returns to the Radio Guide; background stop and profile shutdown do not navigate. Preserve the existing radio filter context when returning, locate the stopped station when it matches, and fall back to the Radio Guide if the original stream grant is unavailable. Home and sidebar Radio tiles now load World Radio without opening the guide, rotate across worldwide and local radio with favourite/recent weighting and short-term repeat avoidance, use directory artwork or a fallback station mark, and route internet stations through the existing validated World Radio tuner and preview grant. Rename Radio TV to Radio. No new station directory provider or acoustic recognition. Installed visual, stream and navigation acceptance pending.

### 1.248.0 · Consistent guide and personalisation controls

Remove the Grid Guide option and its render path from Live TV; retain Card and List views and migrate legacy grid preferences to List. Preserve channel pagination and programme details. Give favourite stars and colour presets a shared semantic CSS layer with priority over generic menu button surfaces. Favourite stars use bare white outlines and filled gold when saved, with no surrounding button surface and a visible keyboard-focus indication. Restore all seven existing preset colours in the shared transactional colour picker, retain selection highlighting and Apply/Cancel/Restore behaviour, and fill the custom colour input. No new palette or playback behaviour. Installed visual acceptance pending.

### 1.251.0 · VLC TTML sequential timing

Support finite sequential TTML body/div paragraph blocks in the original plain-text subtitle decoder. Each sequential child starts relative to the previous active end; nested containers, explicit duration/end and ancestor clipping are handled, retaining parallel timing. Reject untimed sequential paragraphs rather than guessing their duration. Timed inline spans, styling, animation and non-media time bases remain unsupported. Reference: W3C TTML1 third edition §10.2.4 and media time semantics, https://www.w3.org/TR/ttml1/. No player or Home layout changes. Browser regression fixtures added; installed acceptance pending. Synchronize host version with development gate after intervening 1.250.0 changes.

### 1.252.0 · VLC external subtitle loading parity

Use the subtitle converter's single supported-extension registry for the Player file chooser and manual file validation. Restore manual access to PJS, AQTitle, MPSub, RealText, JACOSub, VPlayer, UTF, WebVTT and recognised legacy TXT content already supported by the converter. Reject files above the existing 8 MiB text limit before reading. Original ASS/SSA native styling, encoding, frame-rate settings and sidecar behaviour remain unchanged. Add regression fixtures for registry and chooser integration. Installed acceptance pending.

### 1.253.0 · Permanent white Up Next cards

Restore pure white (#FFFFFF) on both the queued-item row and its playback button, including the current item and hover/keyboard/pressed states. Exclude queue controls from generic Metro menu button styling; enforce the card surface in the existing priority semantic-controls layer. Retain the red current-item outline, dark readable text, bare dark unsaved and gold saved favourite stars, red remove glyph, drag/drop indicators, artwork and card geometry. Add browser computed-style regression fixture. Includes prior 1.251.0 and 1.252.0 VLC subtitle increments; no new VLC feature or playback changes in this visual repair. Installed acceptance pending.

### 1.254.0 · Secondary toolbar personalisation and VLC timed subtitles

Extend the existing Metro personalisation experience and shared seven-colour picker to the eight expanded More menu headings, their generated action buttons, queue file/play-order/folder buttons, and selected stable Library toolbar actions. Right-click, keyboard context menu and touch long-press expose labels, colour previews, Apply/Cancel/Restore, group-local reordering, group lock and layout reset. Store validated choices in the current offline profile; move original nodes and preserve their existing handlers, action identities, disabled state and Server status light. Existing primary toolbar and Home/sidebar editors remain in place; dynamic contextual/media-card controls and arbitrary third-party menus are not yet covered. Preserve white queue cards. VLC increment: timed parallel inline TTML spans and line breaks are clipped to their ancestors, split at timing boundaries and converted into bounded plain-text WebVTT cues. Sequential inline containers, animation, full styling and native broadcast teletext remain outstanding. Syntax checks and secondary layout model checks passed; browser fixtures added, installed UI and media acceptance pending.

### 1.255.0 · VLC subtitle, caption and continuous-audio compatibility group

Extend the original TTML decoder with explicitly timed sequential inline spans (including finite nested sequences), fractional offsets without a leading zero, existing parallel spans and ancestor clipping. Ambiguous untimed sequential children and animation remain rejected. Improve synchronized LRC: empty time markers clear lyrics, identical timestamps group and deduplicate lines, and short intervals are not artificially extended. Avoid repeated scans of duplicate timestamps in legacy dialogue. Reject reversed SRT timing, skip reversed ASS dialogue, and enforce the existing byte limit for every text encoding. Adjacent .sub and .xml are offered only for recognized text subtitle signatures, not binary VobSub or unrelated XML; newer rescan requests supersede older results and unreadable preferred sidecars no longer block remaining choices. Expand native subtitle track selection to SubViewer/SubViewer1, MPL2, JACOsub, PJS, VPlayer, Spruce STL and demuxed EIA-608/CEA captions where the bundled FFmpeg can decode and convert them. Report empty converted tracks/teletext pages instead of claiming success. Continuous audio discards stale warm decoders after seeks outside the preload window, checks source presence, and avoids a handoff at the auxiliary decoder's end. No new menus, layout, dependencies or sample-accurate gapless claim. TTML reference: https://www.w3.org/TR/ttml1/ (time containers). Syntax, synthetic subtitle/sidecar checks and system FFmpeg decoder inventory verified; installed media, physical devices, real native subtitle extraction and full browser tests pending. Live teletext and interactive optical menus remain partial.

Live TV and Radio navigation hotfix: remove the obsolete gridChoice.dataset assignment that threw a ReferenceError during first guide initialization following the Grid Guide removal. Retain Card and List views. Refresh guide script cache version. Installed navigation acceptance pending.

### 1.257.0 · VLC advanced text subtitle appearance

Extend existing text subtitle settings with weight, italic/upright, underline, horizontal placement, more text/background colours, and a thicker outline. Use bounded CSS values; vertical and horizontal placement retain independent original cue geometry and can be restored separately. Existing bitmap and libass-burned captions retain source styling. Synchronize desktop host version. No new dependencies or unrelated layout changes. Source and isolated style model checks passed; installed Chromium rendering, live teletext, full authored optical menus, and complete VLC parity remain outstanding.

### 1.258.0 · VLC authored DVD menu entry points and Lua volume

Expose the native DVD VM subtitle, audio, angle and chapter menu calls alongside root/title; allow these entry points to reopen expired sessions and keep existing owner/media token validation. Clear the old snapshot when calling another menu. Preserve the bounded snapshot renderer and explicit title handoff: full moving menus, continuous VM playback and applying every authored audio/subtitle/angle selection are not claimed. Discs without the requested authored menu report an error. VLC Lua volume increment/decrement now uses 32-unit steps, with finite numeric input and the application's existing 0–200% limit. References: libdvdnav DVDMenuID_t (https://fossies.org/dox/xine-lib-1.2.13/dvd__types_8h.html), VLC Lua README (https://github.com/videolan/vlc/blob/master/share/lua/README.txt). JavaScript syntax and source wiring checked; Python/Lua runtime and physical media acceptance pending.

### 1.259.0 · VLC native live teletext path

Enable selectable DVB teletext captions for native-decoded network video when the probe exposes a DVB teletext track and the bundled FFmpeg includes libzvbi_teletextdec. Decode bitmap teletext into the existing sub2video compositor, with automatic subtitle page or validated 100–899 page selection. Existing native playback restart/fallback, stream grants, local-file timed-text extraction and subtitle toggle remain intact. This does not implement a full interactive teletext browser or captions in browser-only/compatible-preview paths that do not expose the native subtitle track. System FFmpeg decoder options and changed JavaScript syntax checked; actual network broadcast, bundled decoder and installed compositor acceptance pending.

### 1.260.0 · VLC Lua player controls and continuous audio reliability

Extend the trusted Lua bridge with modern player time, fractional position, rate, absolute and relative seeking, supported speed steps and basic item metadata, plus legacy rate get/set. Use the existing bounded same-user playback RPC; reject unsupported speeds, non-seekable live playback and malformed numeric requests. Relative seeks are calculated atomically against the current player state and clamped within the seekable duration. Continuous audio handoff rejects ended/seeking auxiliary decoders, retries synchronization on time updates and clears on remote seeks; it is not sample-accurate gapless playback. Lua API reference: https://github.com/videolan/vlc/blob/master/share/lua/README.txt. JavaScript syntax and command validation fixtures checked. Installed Lua and audio acceptance remain pending.

### 1.261.0 · VLC DVD first-play and pointer navigation

Add native DVD VM reset/first-play and menu escape/resume commands; resume only in the established disc session. Native mouse selection updates the authored highlight, separate from activation, with bounded hover requests and a queued click while hover is busy. Preserve reported authored angle when handing a selected title and chapter to the existing playback engine. Keep existing source grants and bounded snapshot rendering. No continuous VM video/audio, full resume position, Blu-ray menu engine or exact subpicture composition claim. Native APIs checked against libdvdnav header: https://sources.debian.org/src/kodi/2%3A21.2%2Bdfsg-4/libdvdnav-embedded/src/dvdnav/dvdnav.h/. JavaScript syntax and source wiring checks passed; installed DVD VM and Python execution remain unverified.

### 1.262.0 · VLC Blu-ray angle and authored chapter reliability

Correct one-based camera angle selection to FFmpeg's zero-based libbluray index (chapter input remains one-based). Read native authored chapter start times for Blu-ray images and drives using the libbluray title/chapter structure; bound directory timestamps to 16,000 entries and reject incomplete, nonzero-origin, out-of-range or unordered chapter tables without discarding the authoritative count. Existing grants and folder MPLS parser remain intact. Sources: https://ffmpeg.org/doxygen/trunk/bluray_8c_source.html and https://github.com/ShiftMediaProject/libbluray/blob/master/src/libbluray/bluray.h. JavaScript syntax and isolated angle/chapter model checks passed. Native Python ABI, real media and full authored interactive Blu-ray menus remain unverified or incomplete.

### 1.263.0 · VLC native bitmap captions and Blu-ray menu diagnostics

Expand the existing native bitmap compositor to Blu-ray PGS, DVD bitmap subtitles in regular files, and XSUB, including per-codec decoder availability checks. Preserve local browser-based MKV caption support and native playback fallback. Add read-only libbluray 1.1+ capability inspection for authorized Blu-ray folders, images and drives: HDMV/BD-J title counts, first-play/top-menu availability and Java runtime status. Bound the subprocess, reject unexpected ABI versions and invalid results, and ignore stale dialog responses. This does not execute BD-J applications or implement an interactive menu renderer. Source: https://videolan.videolan.me/libbluray/bluray_8h_source.html. System FFmpeg decoder inventory and JavaScript syntax/model tests checked; actual subtitle composition, bundled libbluray ABI and physical media remain unverified.

### 1.264.0 · VLC Blu-ray chapter-relative playback timeline

Use native libbluray authored chapter information for explicitly selected playlists in folders as well as images and drives. When a complete validated chapter table is available, derive the remaining segment duration and rebase chapter marks to the selected chapter, retaining authored chapter numbers. Avoid displaying full-playlist MPLS fallback chapter marks or duration for later-chapter starts when the native table is unavailable; preserve demuxer-reported metadata in that case. Existing FFmpeg chapter and angle arguments, grants and folder fallback parser retained. Reference: https://ffmpeg.org/doxygen/trunk/bluray_8c_source.html and https://videolan.videolan.me/libbluray/bluray_8h.html. JavaScript syntax and isolated segment timeline cases checked. Actual optical playback, seek behavior, native ABI and full interactive disc menus remain unverified or incomplete.

### 1.265.0 · VLC DVD menu frame navigation

Extend the existing native DVD VM snapshot session with explicit Refresh frame and Continue still actions. Track the actual libdvdnav still event, disallow refresh while held, require a successful native still-skip before advancing, and clear obsolete picture data on new NAV packets. Keep the current authorized disc/session, native button selection, bounded reads and title handoff. This is manual snapshot navigation, not continuous animated menu video/audio or full authored subpicture composition. JavaScript syntax and menu action policy checks passed; Python worker and physical media acceptance remain pending. No unrelated layout changes or new dependencies.

### 1.266.0 · VLC continuous audio synchronization

Require a freshly preloaded auxiliary audio decoder near the start of its track. Recheck actual primary and auxiliary playback clocks after each alignment seek, use only known seekable ranges, wait for metadata/progress when the target is not yet seekable, and fall back after three unsuccessful alignment seeks or the existing eight-second deadline. Retain the existing muted primary during transition, queue identity, resume and output restrictions. JavaScript syntax and nine clock-plan fixtures passed. This is a bounded best-effort transition, not sample-accurate gapless playback; installed audio and optical acceptance remain pending.

### 1.267.0 · VLC recorded teletext graphics

Offer the original graphical teletext page renderer as an explicit option for local recorded broadcasts. Preserve default timed-text extraction, selected page and existing native network teletext behavior; use the native libzvbi bitmap decoder and sub2video compositor only for supported regular media files, and restore text extraction when graphical rendering cannot start. No new network grants or dependencies. JavaScript syntax and isolated decoder/renderer-routing checks passed. Actual recorded broadcast graphics, seek/restart and live hardware acceptance remain pending; this is not a full interactive teletext page cache or subpage browser.

### 1.268.0 · VLC authored DVD still timing

Read the native DVDNAV_STILL_FRAME event length, preserve indefinite/unknown holds, and use a monotonic native deadline for finite stills. The existing menu dialog schedules a single guarded tick, rechecks the native deadline before release, and cancels on close or user action. Longer authored holds receive a bounded session-idle extension. No automatic title playback, continuous menu video/audio or exact subpicture rendering claim. JavaScript syntax and isolated timing policy fixtures passed; actual native worker, disc timing and installed acceptance remain pending. Reference: https://sources.debian.org/src/libdvdnav/5.0.1-1%2Bdeb8u1/src/dvdnav/dvdnav_events.h/ .

### 1.269.0 · VLC native DVD moving-menu audiovisual excerpts

Add explicit Play menu excerpt to the existing authorized native DVD VM. Collect at most 2 MiB of menu program-stream blocks, transcode up to four seconds to bounded VP9/Opus WebM, and show the excerpt in the existing dialog with native browser transport controls. Pause main playback before excerpt audio, respect current mute/volume, release object URLs and restore the interactive native frame on return, navigation, error or dialog close. Render original authored 4:3/16:9 display aspect using libdvdnav's documented codes and retain normalized pointer coordinates. Bound snapshot retries and fix timed-still busy retry to avoid restarting the authored delay. Keep fallback snapshot and title controls. Excerpts are not synchronized continuous DVD VM playback; audio uses the first available stream, and exact subpicture composition, continuous menu playback, Blu-ray HDMV/BD-J and physical disc acceptance remain incomplete. JavaScript syntax, isolated payload/action fixtures and a real system FFmpeg synthetic MPEG-2/AC-3 to VP9/Opus conversion passed; native Python worker and bundled codec execution remain unverified. No new dependencies or unrelated layout changes. Reference: https://sources.debian.org/src/kodi/2%3A21.2%2Bdfsg-4/libdvdnav-embedded/src/dvdnav/dvdnav.h/ .

### 1.270.0 · VLC native Blu-ray HDMV navigation preview

Add a bounded, session-authorized native libbluray HDMV worker using authored first-play, top-menu call, pop-up, directional/select and four colored key commands. Read native playlist and still events, render a bounded video snapshot with the authored interactive graphics plane via native RLE/palette callbacks, and allow explicit manual still release or playlist handoff from its beginning. Reuse the existing isolated optical worker lifecycle and validate every returned payload. Reject BD-J/mixed/unsupported discs before starting their menu engine; keep direct playlist playback. No continuous synchronized audio/video or overlay presentation clock, pointer interaction, exact color fidelity, BD-J execution or verified real-media menu support claimed. JavaScript syntax and isolated payload/command-policy fixtures passed; native Python ABI, actual graphics rendering, installed integration and physical discs remain unverified. References: https://videolan.videolan.me/libbluray/bluray_8h_source.html and https://videolan.videolan.me/libbluray/keys_8h_source.html .

### 1.271.0 · Native Blu-ray pointer navigation and authored stills

Add normalized click/touch selection through bd_mouse_select followed by native mouse activation only when the pointer hits a button. Retain menu holds during directional input; distinguish ordinary pause from explicitly skippable still-time events, respect finite still deadlines with guarded native release, and extend worker idle lifetime for long holds. Clear stale playlist information on stop/end and snapshots on discontinuity; process bounded native event queues. Playlist handoff now uses reported chapter and angle with explicit first-chapter/angle fallback when unknown. The HDMV path remains a bounded preview: no continuous optical video/audio, BD-J, presentation-clock synchronization or physical media acceptance claimed. Native Python execution and packaged codec integration remain unverified. JavaScript syntax and isolated payload, timing and input-policy fixtures passed. References: https://videolan.videolan.me/libbluray/bluray_8h.html and https://videolan.videolan.me/libbluray/keys_8h_source.html .

### 1.272.0 · VLC HDMV audiovisual excerpts and hover navigation

Add explicit Play menu excerpt using the active HDMV navigation session, at most 3 MiB of native transport data and a bounded four-second VP9/Opus WebM conversion. Keep graphical navigation separate from the video excerpt because overlay presentation times are not yet synchronized. Pause main playback, respect current mute/volume, release clip URLs on return, navigation, error and dialog close; preserve the interactive preview. Add throttled native mouse hover selection without activation and queue a click behind a pending hover. Validate the bounded clip payload and preserve native source authorization and session limits. JavaScript syntax and isolated payload/command tests passed; a real system FFmpeg test generated an MPEG-2/AC-3 M2TS fixture and converted it with the same options to verified 640x360 VP9 and Opus. Python worker execution, actual authored menu decoding, bundled codec and hardware testing remain pending. BD-J, continuous playback and synchronized graphics remain incomplete. References: https://videolan.videolan.me/libbluray/bluray_8h.html .

### 1.273.0 · Episode-specific Player Favourites

The Now Playing star reads and toggles the same individual episode identity as the queue star, rather than the parent series. Its accessible label identifies an episode. Existing series-wide Favourites remain untouched and separately manageable in the Library. Movie, live channel and radio station favourite behavior and the approved bare-star appearance are preserved. JavaScript syntax and isolated production favourite storage/player-handler regression checks passed. Installed visual and playback acceptance remain pending. No unrelated player or layout changes.


### 1.274.0 · VLC archival subtitle compatibility

Add PowerDivX PSB, DKS and basic SubViewer 1 text subtitle import, including SubViewer 1 signed integer delay and explicit clearing timestamps. Register PSB/DKS in the manual file picker and adjacent subtitle scanner; recognize signatures for ambiguous SUB files and avoid treating binary Photoshop PSB files as captions. Preserve existing byte limits and plain-text rendering. No layout, playback-engine or codec payload changes. Isolated production parser and registry checks passed; full Node, browser, installed and physical-media acceptance pending. Continuous optical menu playback, BD-J, sample-accurate gapless playback and other outstanding VLC coverage remain incomplete. References: https://www.ffmpeg.org/doxygen/trunk/subviewer1dec_8c_source.html and https://videolan.videolan.me/vlc/master/subtitles_8c.html .


### 1.275.0 · Windows navigation symbol and VLC playlist interoperability

Use the Player's exact existing white Windows navigation SVG on the Library Windows tile, in both Metro and classic navigation renderers. Preserve the MW application/dock icon, Library header brand, tile colours, layout and navigation. Network playlist import preserves complete EXTINF display names containing commas, including quoted IPTV attributes; ignores PLS keys outside the playlist section; selects the first usable alternate XSPF/ASX location; accepts case variants of XML attributes; and refuses to enqueue HLS media segments as independent items, directing the user to the original network URL instead. Original address validation, source grants, bounds and playback paths remain unchanged. Source syntax and isolated parser/glyph checks using mock URL/XML APIs passed; installed visual, real URL/XML and actual network playback acceptance pending. Full VLC parity remains incomplete.


### 1.276.0 · VLC authored optical navigation reliability

Preserve native DVD still events even when there is no interactive highlight; allow finite holds to advance on the authored timer and indefinite holds to wait for an explicit Continue command. Validate nullable highlights only in a held still, hide the empty highlight and disable unavailable directional/pointer actions. Restore DVD resume access from a selected title in an existing VM session, reject failed native wait release, and defer automatic still advancement while an audiovisual menu excerpt is open. Blu-ray end/playlist-stop events invalidate the old interactive plane, and pointer selection is exposed only when the overlay actually encodes successfully. Add authored Blu-ray numeric keyboard commands 0–9 to the existing HDMV session. Preserve all source grants, bounded worker lifecycle, original playback handoff and app layout. JavaScript source and isolated host/control policy checks passed; native Python fixtures added but not executed here. Continuous synchronized optical playback, BD-J, actual disc and installed acceptance remain incomplete. Reference: https://videolan.videolan.me/libbluray/bluray_8h.html and https://videolan.videolan.me/libbluray/keys_8h_source.html .


### 1.277.0 · VLC native external audio compatibility

When the original browser audio slave cannot decode a user-selected local soundtrack, automatically prepare a seekable Ogg/Opus stereo compatibility copy using the bundled FFmpeg without replacing the main video decoder. Restrict input demuxers/protocols, bound output to 512 MiB and six hours, use a private temporary directory and single tokenized loopback HTTP range endpoint, cancel and remove the job on source changes, explicit removal, window close or shutdown. Original audio stays active during preparation. External audio follows the source timeline including native decoder seek offsets, pauses during buffering and resumes with the video. No persistent copy, external upload or new dependency. Native conversion and browser playback are not exercised in this environment; isolated production range and source-clock checks passed. Owner deferred installed hardware acceptance and directed continued VLC implementation. Continuous optical playback and full VLC feature parity remain incomplete.


### 1.278.0 · VLC Audio CD navigation and extraction formats

Add a named CD track selector within the existing optical-media dialog, showing authored track number, title, artist and duration and using the original chapter seek clock. Add AAC/M4A, Opus, Vorbis, ALAC/M4A and WavPack extraction options alongside FLAC, WAV, MP3 and raw AAC, subject to installed encoder support; preserve source CD and no-overwrite behavior. Include track total, songwriter, arranger and available release date metadata where the chosen output container supports them. Recheck known disc TOC identity when resolving playback and before/after each rip, preventing a replaced disc from silently receiving the previous album's labels. Keep the existing offline fallback when no TOC identity is available. Source syntax and isolated policy checks passed; owner deferred device acceptance. No unrelated layout changes or new dependencies. Full VLC parity remains incomplete.


### 1.279.0 · VLC teletext page navigation and recorded page reader

Add previous/next page, page 100 and automatic subtitle shortcuts in the original teletext controls. Recorded DVB teletext now has an independent text-page reader with previous/next received update and current playback time selection. It reuses the bundled decoder's guarded subtitle extraction, does not replace active subtitles, renders plain text, and caches up to four bounded pages per selected item/track. Prevent overlapping caption-page changes and restore the previous graphical page selection on decoder startup failure. Select the requested teletext decoder stream ordinal in native extraction. No new dependencies or unrelated interface changes. Source syntax and isolated page/time parser fixtures passed. Hardware acceptance deferred by owner. This is a recorded text-page reader plus existing live graphical page selection, not a full live page/subpage cache or complete VLC parity.


### 1.280.0 · VLC continuous audio preflight and clock handoff

Extend no-countdown continuous audio sequencing to additional legacy and native-decoded audio formats. For compatible direct playback, begin next-track preflight up to 35 seconds early, populate the bounded native probe cache, and only warm the direct decoder when its audio stream matches the existing selection and requires no native conversion. Preserve audible auxiliary position in the player clock during the transition; tighten handoff tolerance to 25 ms, preserve the audible position on compatible timeout/fallback/pause, and prevent stale warmed sources or changed playback modes from being used. The existing primary media, queue, effects, resume and native decoder paths remain intact. Source syntax and isolated policy checks passed; installed acceptance deferred by owner. This reduces transition delays but is not sample-accurate gapless playback across independently clocked media elements.


### 1.281.0 · VLC moving DVD menu progression

Add an explicit Play moving menu command to the existing authored DVD navigator. Automatically advance successive bounded audiovisual excerpts after playback completes, stop on native still/title/end, cancellation, errors, source changes or explicit navigation, and limit each run to 120 requests. Preserve native button commands, finite still scheduling and existing original Player. This is sequential preview progression, not seamless continuous MPEG program-stream playback or synchronized subpicture compositing. JavaScript syntax and isolated eligibility checks passed; hardware acceptance deferred.


### 1.282.0 · VLC moving Blu-ray HDMV menu progression

Add an explicit moving-menu playback command using successive native HDMV excerpts, limited to reported visible menus with an active playlist and at most 120 requests per run. Stop on authored stills, disappearance of the menu, source changes, cancellation, playback errors or user navigation. Preserve the existing native controls, playlist handoff and timed holds. This remains bounded preview progression, not seamless Blu-ray transport or synchronized graphics, and does not execute BD-J. JavaScript syntax and isolated eligibility checks passed; installed acceptance deferred.


### 1.283.0 · VLC live teletext text-page cache

Add an opt-in live text reader for selected DVB teletext tracks on native-decoded network video. The existing authorized FFmpeg input emits ordinary audio/video plus a separate WebVTT pipe for the selected page, avoiding a second tuner or network input. Keep the latest 64 bounded updates in memory, expose them only to the original Player using the active decoder token, and offer previous, next and latest update controls. Switching to text reader restarts the native decoder and replaces graphical teletext, which remains selectable. Cache is session-local; this is selected-page text caching, not a simultaneous all-page/subpage graphical browser. Requires installed libzvbi and WebVTT encoder. JavaScript syntax and isolated incremental cache parser checks passed; actual stream acceptance deferred.


### 1.284.0 · VLC native Blu-ray navigation-position handoff

Expose the authorized HDMV worker's libbluray read-head clock using bd_tell_time and validate a bounded playlist-relative position across IPC. Add an explicit Play from native read position action; use the selected playlist and angle from chapter one, then start the original decoder at the reported time, avoiding double chapter offset. Preserve the separate chapter-based action. This position is the native read head, not necessarily the displayed preview frame, and FFmpeg seeking is approximate. Fix late moving-menu preview responses after cancellation, and update live teletext regression assertions for text mode. JavaScript syntax and isolated validation/route checks passed; native disc acceptance deferred. Full continuous VM playback and BD-J remain incomplete. API reference: https://videolan.videolan.me/libbluray/bluray_8h.html .


### 1.285.0 · VLC authored DVD buttonless moving sequences

Add bounded preview and automatic excerpt progression for authored DVD first-play and menu-domain video without selectable buttons. Keep native title handoff, finite/indefinite stills and button/pointer authorization; reject buttonless motion outside DVD menu domains. Preserve a bounded video sample across short buttonless VOBUs to improve frame decoding. Distinguish buttonless motion in the UI and avoid a misleading error after cancellation. Regression fixtures extended; owner requested continued development without verification, so source/runtime/hardware tests were not run. This is bounded preview progression, not continuous synchronized DVD VM playback; BD-J and sample-accurate gapless audio remain incomplete.

### 1.286.0 · VLC authored optical navigation progression

Allow explicit bounded HDMV moving-sequence preview even before an interactive graphics plane appears. Bind each automatic progression run to its initial native playlist; stop at a playlist change, still, cancellation, error or existing request limit rather than automatically entering another title. Preserve native snapshot and playlist/position handoffs. Add DVD Go Up using the authored libdvdnav command in an existing authorized session, retaining the current frame on rejected commands. Correct cancellation and still status. No new dependency or unrelated interface change. Regression fixtures updated; source/runtime/hardware verification deferred at owner request. These remain bounded previews, not continuous synchronized VM playback, BD-J or verified full VLC parity. DVD API reference: https://sources.debian.org/src/kodi/2%3A21.2%2Bdfsg-4/libdvdnav-embedded/src/dvdnav/dvdnav.h/ .

### 1.287.0 · VLC live broadcast teletext page browser

Add an opt-in live DVB broadcast page browser alongside the existing selected-page WebVTT reader. The same authorized FFmpeg input copies the selected teletext stream to a dedicated MPEG-TS pipe; a bounded packet/PES cache decodes basic Hamming-coded page and subpage addresses, odd-parity text rows and erase/serial-header controls. Retain up to 256 received page/subpage combinations in session memory, with a received-page selector and direct page number browsing without restarting playback on page changes. Existing graphical and selected-page modes remain available. This is basic plain-text teletext, not a full graphical Level 2.5 renderer, national character mapping, enhancement packets or complete subpage presentation; real broadcaster and packaged muxer compatibility remain unverified. Regression fixtures added but not executed per owner direction. References: ETSI EN 300 472 and EN 300 706; FFmpeg mpegtsenc and libzvbi teletext decoder source.

### 1.288.0 · VLC native continuous audio preflight

Extend continuous audio preflight to native-decoded audio sources and next tracks, including legacy formats that cannot warm a browser decoder. Use the native source duration and position to start a bounded, deduplicated probe up to 35 seconds before the end; share the same promise with compatible direct warmup. Permit native-to-direct warm handoff when the existing track-selection and output-effect restrictions allow it. Retain no-countdown fallback, user seek/pause/output restrictions and original decoder path; no new decoder or dependency. Native-to-native remains probe-warmed sequential playback, not sample-accurate gapless output. Fixtures updated but not executed per owner direction.

### 1.289.0 · Universal modern video routing and studio roadmap

Inventory-driven AVS2/AVS3/EVC decoder selection in the existing native FFmpeg process, explicit source stream routing and missing-decoder diagnostics. Expanded candidate inventory validation for modern codecs and LCEVC configuration; accept accurately documented GPL-enabled candidates in the same integrated engine, retain distribution/release gate. Correct renamed repository codec archive URL acceptance. Add dual identity and unified studio roadmap, production workflow benchmarks and upstream research. No libraries compiled or installed; real-media and LCEVC enhancement unverified. Tests not executed.

### 1.290.0 · VLC graphical broadcast teletext

Extend the same-input DVB teletext cache to preserve 40-column base-level display codes. Add a graphical page view with basic foreground/background colours, contiguous/separated mosaics, flash, double height, held mosaics, conceal/reveal and page hold. Keep selectable plain-text view, existing subtitle mode and uninterrupted page browsing; clear retained graphics on source changes. Rendering is preliminary, not full ETSI teletext enhancement, national character or exact timing conformance. Update GPL candidate inventory fixture for 1.289.0. Tests added but not run; no real broadcast or installed playback validation. Optical navigation and continuous audio still outstanding.

### 1.291.0 · ProRes RAW generation and full creative programme

Extend native decoder routing and expanded candidate requirements to Apple ProRes RAW, APV and RealVideo 6. Require actual private FFmpeg decoder inventory and configuration comparison during expanded candidate staging and release extraction. Existing legacy bundles remain supported; this does not supply a compiled FFmpeg 8+ binary, RAW development/colour accuracy or verified camera sample playback. Add full filmmaking/animation roadmap, grounded Transformers (2007) visual benchmark, free-for-now business strategy, reproducible competitive benchmarks and future licensing/acquisition options. Tests added but not executed.

### 1.292.0 · Cumulative universal format discovery

Expand the curated universal registry from 378 to 531 targets, including obsolete mobile phone media, historical storage/recovery, still images, animation, creative project interchange and unknown/future format intake. Import 4566 distinct source identifiers from pinned FFmpeg 8.0 and PRONOM/DROID V125 sources; PRONOM contains non-media entries and requires triage. Preserve separate namespaces and cumulative merge script; source identifiers are not verified playback or distinct media formats. Fix inventory parsing for spaced demuxer/muxer flags. Backward compatibility is cumulative; retain regression evidence and do not silently drop historical support. No new decoder binaries or installed playback tests.


### 1.293.0 · Historical audio and image codec inventory; performance-capture programme

Add 79 decoder names and 50 demuxer names to the cumulative required native bundle inventory, including AMR, QCELP, EVRC, ATRAC, RealAudio, WMA, legacy speech, lossless audio, DSD and historical raster formats. Expand explicit local broadcast/media inspection allowlist for single-file legacy audio and cinematics while retaining the file-only protocol restriction. The existing library and player routes remain unchanged; no new decoder binary or verified installed playback is supplied. Extend the professional studio roadmap with live keying, virtual production, creator workflows, motion capture and physics-driven animation.


### 1.294.0 · VLC received teletext navigation and full professional studio programme

Add previous/next received page and subpage controls to the existing live teletext cache. Browse actual received pages in sorted cyclic order, preserve automatic subpage selection when changing pages, clear held graphics on manual navigation, and reset received-page controls on source token changes. No new decoder or installed verification. The studio roadmap now includes advanced DAW, film sound, immersive audio, professional equipment and legacy hardware compatibility, creator and enterprise production, plus upstream reuse and a separate VLC completion register. Continuous disc playback, full teletext conformance and sample-accurate gapless audio remain open.


### 1.295.0 · VLC source inventory and historical audio routing

Import an additive, identifier-only VLC 3.0.21 module baseline (496 unique IDs parsed from VideoLAN modules/MODULES_LIST; upstream blob 994dd37b46330cf99c59d2d4717e87ebfa9f4a57). Add a maintainer report comparing assessed IDs against the baseline, preserving unknown targets and requiring evidence for verified status. Consolidate historical audio file classification across folder ingest and continuous playback, including AMR-WB, QCP, SMAF, ATRAC, speech and DSD suffixes; extend external audio picker hints. Native probe video classification takes precedence. Existing decoder routes, UI and output modes are retained. This is source routing and an upstream audit baseline, not an imported libVLC binary or verified new codec playback. Continuous optical navigation, BD-J, sample-accurate gapless audio and full teletext remain open; installed tests deferred.


### 1.296.0 · Native mpv gapless audio candidate and PCM boundary evidence

Add a maintainer-only executable harness that uses the existing private mpv runtime's upstream gapless-audio implementation with a single audio output and a fixed lossless PCM format. Generate distinct deterministic adjacent WAV fixtures, render through mpv's PCM output, and compare every output byte to the expected concatenation, reporting sample counts and the first differing sample. Exercise both gapless and disabled modes separately. No external audio devices, source files, user configuration or network are needed. Pin upstream mpv v0.40.0 documentation/code references. This harness is not wired to the ordinary Player queue; the private mpv payload is unavailable in the authoring environment and execution/installed acceptance remain outstanding. VLC continuous optical navigation, BD-J, full teletext and normal-player sample-accurate gapless playback remain open.


### 1.297.0 · Completed playback history and watched corners

Allow up to one second of clock rounding (at most one percent for short clips) only on confirmed source EOF, not ordinary progress or seeks. Preserve incomplete/early decoder ends and prevent late progress from restoring the local resume clock after completion. Clear completed resume/sequence-selection state, refresh watched library cards and live-tile pools on catalog changes, invalidate completed Continue Watching and Up Next faces and rotation history, and paint separate top-right yellow watched folds on Windows tiles, sidebar faces and queue cards. Series overview indicators require all catalogued episodes complete; individual episode indicators use the exact episode. Retain favourite stars and existing layout. Source changes only; installed playback and visual acceptance pending. No complete VLC parity claim; VLC register remains open.


### 1.298.0 · Radio live tile guide destination and station highlighting

Windows and sidebar Radio live tiles open the Radio Guide at the selected station ID, rather than a full Player or station page. Keep the guide destination through delayed catalogue loading and pagination refreshes, center the exact row or poster, show selection separately from confirmed Now Playing/Tuned state, and keep audio in the existing mini-player with Home autoplay preference respected. Manual search, filter, page changes and scrolling release the automatic location. Reopening Radio locates the currently tuned station when available. Source implementation only; installed runtime acceptance remains pending.


### 1.299.0 · External drive visibility and Discover artwork fallback

Check the deepest live mount for native catalogue rows, including legacy rows without volume identity, remembered mount boundaries and recorded filesystem device numbers. Keep disconnected media out of the visible catalogue, history shelves, Discover, tiles and viewer publication without deleting stored records. Reconnect at the original path restores matching records; changed device identity may need incremental reconciliation. My TV catalogue and file verification caches include mount topology. Discover decodes cached backdrops, falls back to cached posters, requests alternate provider artwork and backs off failed requests for two minutes; late requests cannot overwrite a different title. Source changes only; installed acceptance remains pending.

See [shared engine and legacy integration programme](studio/README.md).


### 1.300.0 · Studio foundation, legacy recovery, collection navigation and fast-start cache

Rename Windows Video Editing tile to Studio. Add local image compressor workspace candidate, recover Nougat Studio and DK Media Plus sources at recorded commits, pin 16 upstream projects, add explicit source acquisition, Theia package composition and OpenUSD scene round-trip fixture. Document shared programmable CGI/mocap/game-engine architecture, hardware, startup performance milestones, and legacy migration. Movie details offer current collection, All Collections and Library routes. Share in-flight startup tile cache reads and retry after mount initialization. No third-party runtime compiled or packaged; installed verification and full startup benchmarks pending.


## 1.301.0: VLC teletext national characters

Port the eight base-level national G0 character subsets from VLC 3.0.21 telx.c (LGPL-2.1-or-later). Read header selection per page/subpage, map text and canvas glyphs without changing mosaic or control codes, and regenerate cached text from raw cells. Extended X/26, X/28 and M/29 enhancements and installed broadcast validation remain open. No DVD, Blu-ray or gapless closure claimed.


## 1.302.0: Native mpv gapless audio queue

Add an explicit local audio-only queue mode in Player playback settings. One private upstream mpv process owns the queue and audio output with gapless-audio=yes, inherited validated file descriptors and narrowly scoped native IPC. In-window controls include pause, previous/next, seek, position and volume. Stop on close, player replacement or normal playback; existing default playback remains unchanged. Limit 2–64 finite local audio-only tracks; no video, radio, effects, history, shuffle or physical-output continuity claim. Runtime validation and full Player transport integration remain pending.


## 1.303.0: Live TV tile actions

Separate Windows-screen Live TV tile context actions: Go to TV Guide highlights the captured channel without tuning; Tune to Live Channel opens the captured channel in Player, including an already tuned channel. Disable tune when no preview is ready. Left-click tunes the visible channel or opens the guide when none is available. Sidebar and Radio behavior unchanged. Installed verification pending.


## 1.304.0: Live replay menu integration

Remove the four persistent replay overlay buttons from the shared full/mini Player. Append Live TV & Replay to the existing More menu and add the same actions to the existing video context menu (including mini Player). Both surfaces invoke the original buffer start/pause/snapshot/go-live handlers, with original source eligibility, busy guard, radio replay support and radio buffer status preserved. Keep all eight prior More groups, their order and IDs, existing context sections, and the mini favourite star. Installed visual and live replay validation pending.


## 1.305.0: Radio tile actions

Separate Windows Radio tile actions: Go to Radio Guide highlights the captured station without requesting playback; Tune to Radio Station releases the preview, tunes the captured local or worldwide station independently of Home autoplay, and explicitly opens the Player. Already playing stations open without retuning. Disable Tune when no station is displayed. Preserve ordinary guide-first left-click, favourites, rotation, previews and autoplay. No native playback engine changes; installed validation pending.
