# VLC completion register

## 1.426.0 — Legacy native audio input expansion

Add DSF/DSDIFF, Musepack SV7/SV8, XM 1.04, IT, S3M and selected tagged MOD to the explicit native audio preview. Header and extension admission only; retain regular inherited descriptor and existing probe. No decoder availability or GME/OpenMPT/DSD output parity claim; installed qualification remains open.

## 1.425.0 — Continuous optical seek and repeat title guard

Guard queued seek/jump/A–B controls against a change of authored title at renderer, IPC and worker boundaries. Direct local file playback unchanged. Isolated host/source checks; Python runtime, actual optical discs and exact menu/branching acceptance pending.

## 1.424.0 — Native A–B repeat and transition invalidation

A–B repeat requests carry original track identity and transition epoch; revalidate before each file-local update. Unstable snapshots retire stale seek/skip, chapter, stream and repeat controls. Existing user-visible layout unchanged. Mock regression and source checks; real mpv output and sample continuity pending. Owner target: complete VLC parity by 31 December 2026, without artificial closure.

## 1.423.0 — Native audio relative skip identity

Relative skip uses the selected source descriptor and transition epoch, with native duration/path revalidation before seeking. Disabled while no seekable track identity is available. Retain existing buttons and increments. Installed gapless audio and physical output verification pending.

## 1.422.0 — Teletext transport recovery

Reject malformed private-stream PES/data-unit bounds before applying any page units; invalidate active association on conflicting same-counter payload while preserving exact retransmissions and completed cached pages. Existing broadcast fixture expanded. Installed broadcast and full Teletext parity pending.

## 1.396.0 — Optical chapter guard and gapless diagnostics

Guard continuous optical chapter requests against title changes in renderer, host and LibVLC worker. Clear stale authored descriptions. Gapless maintainer harness now reports individual encoded track lengths and boundaries, rejects compensated length errors, and includes AAC/M4A. No new runtime dependency. Physical audio, installed optical playback and packaged verification remain open.

## 1.394.0 — Subtitle import, mixed-track conversion and VLC module triage

External USF text now opens from the picker or alongside a video. Only the first group with supported text is imported. Styling, referenced images, effects and embedded USF remain open. MKV conversion copies compatible tracks and converts other supported text tracks individually to SubRip. Plain-text conversion can lose formatting. Explicit stream copy stays unchanged.

The 496-ID inventory now has 227 partial, 202 research and 67 platform-specific entries, with zero verified in the ledger. Reviewed the final 190 against VideoLAN 3.0.24 modules/MODULES_LIST (same blob as the pinned baseline). Of these, 174 are research tasks grouped by subsystem, 14 are platform or processor specific and two have partial implementation. Research evidence points to review targets, not demonstrated functionality. The capability audit remains open.

Node mapping checks covered 19 text codecs. System FFmpeg preserved both captions and their timing in a generated mixed MOV text/SubRip MKV. USF fixture passed under Node with a Python XML DOM adapter. Browser, installed payload and real media qualification remain pending. Next prioritize continuous disc navigation and gapless output verification.

**Authoritative owner decision:** [Engine reuse and commercial licensing policy](ENGINE_REUSE_POLICY.md). LGPL is approved with compliance; GPL is case-by-case; no blanket prohibition. This supersedes conflicting historical notes.


This is an engineering closure register, not a declaration of parity. Existing DK Media Window UI and every implemented feature must remain intact. Reuse upstream libraries where practical rather than inventing redundant decoders. User has deferred installed tests for iterative source builds, not changed the meaning of verification.

| ID | Outstanding capability | Current state | Next implementation and closure evidence |
|---|---|---|---|
| VLC-C01 | Continuous DVD VM playback | Authored buttons, stills, bounded moving previews and title handoff | Integrate libdvdnav or private libVLC continuous input; preserve menus, angle, highlight/subpicture, audio clock, seek, resume and navigation; real authored discs and ISO fixtures |
| VLC-C02 | Continuous HDMV and BD-J | HDMV menu excerpts and native playlist/read-position handoff | libbluray/libVLC continuous transport, interactive planes and authorized BD-J runtime; verify menus, branching, chapter/angle, return and stills; real discs |
| VLC-C03 | Sample-accurate gapless audio | Native/direct preflight and clock handoff; native-native sequential | Evaluate mpv gapless-audio and a single native audio output clock/queue; handle encoder delay/padding, format changes and track boundaries; capture PCM output and compare sample continuity |
| VLC-C04 | Teletext | Selected-page subtitle/text modes, live page/subpage cache, basic graphical attributes and received-page navigation | ZVBI/VLC adapter for national character sets, enhancements, page/subpage presentation and timing; recorded transport fixtures and real broadcasts |
| VLC-C05 | Full feature inventory | Many VLC-derived functions implemented; no independently complete feature-by-feature certification | Pin a VLC release/source revision, enumerate modules and user capabilities; map to DK source, packaged runtime and evidence; add every missing item to this register, including historical variants |

Do not mark the above complete merely because a source route or preview exists. Evaluate [VLC](https://github.com/videolan/vlc), [libdvdnav](https://code.videolan.org/videolan/libdvdnav), [libbluray](https://code.videolan.org/videolan/libbluray), [ZVBI](https://github.com/zapping-vbi/zvbi) and [mpv](https://github.com/mpv-player/mpv). No external player window, no change to established app layout; preserve existing private runtime and source authorization. Distribution review and installed verification remain separate from source implementation.

## Pinned initial module inventory (1.295.0)

See [VLC module identifiers](VLC_MODULE_BASELINE.json) for the 496 parsed unique module IDs from VLC 3.0.21. This is one stable reference baseline, not a claim that 3.0.21 is the latest release or that module count equals user-facing feature count. All entries begin unassessed; use `python3 maintenance/audit_vlc_modules.py --assessment assessment.json` to generate a gap report. Add later source versions cumulatively and assess platform-specific, obsolete and alternate implementations instead of silently removing them. No dependency has been linked by this inventory import.

### VLC-C03 implementation evidence candidate (1.296.0)

Run `python3 maintenance/check_mpv_gapless.py --mpv /path/to/digital-audio/bin/mpv --libdir /path/to/digital-audio/lib`. This invokes upstream mpv gapless playback through its actual PCM output and compares known lossless samples across three files. It is an offline engine experiment, not proof of real-time hardware continuity or Player integration. Next: integrate one authorized native queue with Player state, pause/seek, track selection, device selection, volume, effects and recovery, then test encoded delay/padding, mixed rates and physical output. Do not mark C03 closed based on this fixture alone.


### VLC-C04 national character implementation (1.301.0)

Port the eight base-level national G0 character subsets from VLC 3.0.21 telx.c (LGPL-2.1-or-later). Read header selection per page/subpage, map text and canvas glyphs without changing mosaic or control codes, and regenerate cached text from raw cells. Extended X/26, X/28 and M/29 enhancements and installed broadcast validation remain open. No DVD, Blu-ray or gapless closure claimed.


### VLC-C03 native queue implementation (1.302.0)

Add an explicit local audio-only queue mode in Player playback settings. One private upstream mpv process owns the queue and audio output with gapless-audio=yes, inherited validated file descriptors and narrowly scoped native IPC. In-window controls include pause, previous/next, seek, position and volume. Stop on close, player replacement or normal playback; existing default playback remains unchanged. Limit 2–64 finite local audio-only tracks; no video, radio, effects, history, shuffle or physical-output continuity claim. Runtime validation and full Player transport integration remain pending.


### VLC-C03 queue transport extension (1.307.0)

Add validated direct track selection and track/queue repeat commands through the existing native audio IPC; serialize renderer requests and skip redundant polls while commands are queued. No new upstream dependency. Physical-output continuity, encoded gapless fixtures and full Player integration remain open.


### VLC-C04 transport recovery (1.308.0)

Invalidate active magazine/page associations on transport errors and explicit discontinuities, validate adaptation fields before reading payloads, and abandon incomplete PES data at a new boundary. Retain cached pages and resume on valid headers. Add regression fixtures for recovery, duplicate and missing packets. No new imported code; enhancements and installed broadcast verification remain open.


### VLC-C04 graphical sizing (1.309.0)

Original implementation based on [ETSI EN 300 706 V1.2.1](https://www.etsi.org/deliver/etsi_en/300700_300799/300706/01.02.01_60/en_300706v010201p.pdf), table 26 and annex C.3. Support horizontal and combined enlargement, lower-row suppression with retained background, safe boundary reduction and held-mosaic size transitions. No new code import. X/26 overlays, broader character sets and installed broadcast evidence remain open.


### VLC-C05 first persistent assessment (1.310.0)

See [VLC_MODULE_ASSESSMENT.json](VLC_MODULE_ASSESSMENT.json). 38 of 496 modules have source-level partial assessments with existing regression references and explicit limits; 458 remain unassessed. No module is marked verified. Run `python3 maintenance/audit_vlc_modules.py --summary` for the outstanding IDs, or omit the switch for individual evidence. This is an audit milestone, not closure or a percentage of user-facing parity. Prefer public-domain, MIT/BSD/ISC/Apache and similar permissive code; do not introduce new GPL/LGPL or paid dependencies without owner approval. Keep proprietary format compatibility on the roadmap regardless of source implementation choice.


### VLC-C03 native audio settings (1.311.0)

Select enumerated output devices through the existing private runtime, refresh device list, mute and change speed using bounded presets. Device changes can interrupt output and do not establish sample-accurate continuity. Installed runtime, encoded gapless fixtures, physical output and full Player integration remain open. No new code imports.


### VLC-C01 authored title handoff (1.312.0)

Optional automatic handoff from authored DVD VM title results after explicit activation or automatic progression, with title/chapter/angle validation, cancelled-motion guard, session-local default off, and retained manual retry. Existing snapshot engine and decoder reused. Continuous DVD playback across VM domains and exact synchronized subpictures remain outstanding; no new imported code.


### VLC-C01/C02 optical handoff and cancellation (1.313.0)

Add session-local, default-off HDMV automatic playlist handoff after a menu-visible to menu-closed transition and a permitted authored action. Start at the selected chapter and angle, not an assumed exact preview timestamp. Preserve manual playlist and native-position playback. Prevent native session creation after a close invalidates a pending source resolution, and guard stale asynchronous disc selection. No new imported code. Continuous DVD/HDMV navigation and BD-J remain open; no parity certification.


### VLC-C01/C02 continuous optical engine restored (1.314.0)

Owner approved compliant upstream reuse, including LGPL. Restore complete unmodified python-vlc 3.0.21203 and system LibVLC 3.x X11 drawable route. Existing independent preview and title routes remain. Native controls serialize user actions; close the helper on leaving Player or teardown. Requires installed LibVLC and suitable optical plugins. BD-J depends on runtime support, Java and actual disc; do not mark verified. Wayland, real disc fixtures, full transport integration and commercial compliance review remain open. Do not redistribute GPL plugins as if covered by LibVLC's LGPL license.

### Commercial distribution policy

Prefer public-domain and permissive libraries; allow LGPL components when obligations are recorded and met. Use GPL components only after reviewing the particular integration and corresponding-source duties. Keep proprietary DK code separate where legally appropriate; separate processes are not a blanket exemption. Paid licences remain last resort. Preserve all notices, exact source versions and source availability, library replacement/relinking rights and required reverse-engineering permissions; audit actual distributed binaries, transitive dependencies and patent obligations before sale. Format compatibility goals are unchanged.


### VLC-C01/C02 optical audio and subtitle tracks (1.316.0)

Use the existing LibVLC runtime to enumerate and select audio/subpicture tracks and mute. Bound and validate track data; reject stale IDs against the current engine's available tracks. Keep controls synchronized with disc title changes and preserve manual fallback paths. JavaScript syntax and source-wiring checks passed; actual LibVLC playback, Python runtime execution and authored disc acceptance are pending. No new dependency.


### VLC-C01/C02 system runtime preflight (1.317.0)

The existing disc dialogue now checks Linux X11 session eligibility and initializes a system LibVLC 3.x instance/player with the pinned Python binding, using the same sanitized environment as playback. Disable the optional continuous route if unavailable and retain existing disc playback; reject stale probe responses. This is not detection of particular optical plugins, successful video embedding, real disc playback or BD-J. No system package is installed or redistributed. Installed Python/LibVLC verification remains pending.


### VLC-C02 system BD-J diagnostics (1.318.0)

Reuse the existing bounded libbluray disc-info probe against the system library only, with the continuous LibVLC worker environment. Distinguish this report from the private preview library's capabilities. Expose HDMV/BD-J counts and detected JVM/JAR status; retain the continuous route and playlist fallback even when capability information is unavailable. The libbluray API defines `bdj_handled` as detection of a usable JVM and libbluray.jar (https://videolan.videolan.me/libbluray/structBLURAY__DISC__INFO.html). Ubuntu supplies libbluray-bdj separately (https://packages.ubuntu.com/noble/libbluray-bdj). The probe does not establish the exact library linked by every installed VLC plugin, successful Java execution or authored menu playback. No Java packages installed or bundled. Java/runtime compatibility, actual BD-J menus and installed acceptance remain open.


### VLC-C01/C02 direct title and chapter selection (1.319.0)

Add direct title and chapter selection to the continuous system LibVLC optical route. Use engine-reported zero-based indexes and current counts, validate commands at both IPC and native worker boundaries, refresh controls after navigation, report rejected volume changes and retain previous playback routes. No new dependencies; actual disc and BD-J verification pending. Counts are bounded to 10,000; selection uses raw engine indices rather than assuming disc-authored title numbering. No angle, exact subpicture synchronization or authored disc acceptance claim.


### VLC-C03 selected-track startup and encoded boundary fixtures (1.320.0)

Native gapless audio starts at the selected queue item, retaining the original queue order and validating the start index through renderer, preload and native engine. Check the actual mpv playlist position before unpausing, close conflicting optical playback and recover from rejected nonfatal controls without automatically ending the queue. Expand the offline PCM boundary fixture with optional FFmpeg-generated FLAC, MP3 and Opus cases and decoded sample-count comparison. No new dependency or runtime bundled; encoded tests and physical audio continuity remain unverified.

Run `python3 maintenance/check_mpv_gapless.py --mpv /path/to/mpv --ffmpeg /path/to/ffmpeg` (optional `--libdir` for the private runtime). Compare decoded PCM and original sample counts separately; different decoder rounding can produce a strict comparison failure without proving a gap. See https://mpv.io/manual/stable/ for `--playlist-start` and `--gapless-audio`. This fixture does not establish physical output continuity, mixed-rate transitions, full Player history or effect integration.


### VLC-C04 X/26 character enhancements (1.321.0)

Add bounded X/26 Latin character enhancements to the live broadcast teletext page cache: Hamming 24/18 single-bit correction and double-bit rejection, designation-ordered triplets, explicit row positioning and common accented-character overlays in both plain text and graphical display. Preserve the base-level row cache, held pages and erase-page behavior. Unsupported object and character-set commands stop enhancement interpretation rather than guessing. Original adapter based on ETSI EN 300 706 clauses 8.3 and 12.3; no new upstream code or dependency. Full G2/G3, X/28, M/29, advanced attributes and installed broadcast acceptance remain outstanding.

Reference: https://decode-orc.github.io/analogue-video-specifications/teletext/ETSI-EN-300-706-2003/ETSI-EN-300-706-2003/ . Added synthetic error-correction and overlay regression fixture; not run in this source commit. Updated five existing module evidence records and added three partial module assessments. 41 of 496 modules have partial source assessments; 455 unassessed. No verified modules claimed.


### VLC-C01/C02/C05 optical synchronization and expanded audit (1.322.0)

Extend continuous system LibVLC optical playback with signed audio and subtitle delays in milliseconds (±60 seconds), converted to native microseconds, engine readback and bounded IPC validation. Rejected adjustments are nonfatal. Expand persistent module evidence using existing codec, orientation, audio, statistics, tuner and conversion fixtures. Every build report must include the current assessed/total meter, remaining count and explicit distinction from verified playback parity. No new dependencies; installed tests deferred.

35 additional partial module assessments; 76 of 496 assessed, 420 remaining, 0 verified. This is source evidence review, not a new codec implementation or installed certification. The audit summary now emits assessed_total, verified_total, assessment_percent and remaining_assessments for consistent build reports.


### VLC-C01/C02/C05 optical transport and source review (1.323.0)

Extend continuous optical playback using the existing system LibVLC binding: playback rate presets 0.25x–2x, capability-aware pause/resume, paused forward frame stepping, native rate readback and bounded commands. Unsupported rate/step requests do not automatically close the session. Frame output and actual playback speed depend on the underlying disc and runtime. No new dependencies; installed verification deferred. Review additional existing source routes for the VLC module audit.

24 additional partial module assessments, 100/496 assessed, 396 remaining, 0 verified. These records describe existing routes and their limitations; no claim of newly implemented equivalent VLC modules. The new source regression fixture is not executed in this commit.


### VLC-C03/C05 native queue audio processing and source review (1.324.0)

Native gapless audio queue now exposes track/album ReplayGain with explicit clipping prevention, and pitch preservation during speed changes. Use the existing private mpv runtime and bounded property IPC with readback; unavailable properties disable their controls, and rejected changes are nonfatal. Defaults remain ReplayGain off and pitch preservation on. The mpv reference manual documents these options (https://mpv.io/manual/stable/). The pinned v0.41.0 runtime has not been executed in this source commit. Audio filter changes may interrupt playback and do not establish gapless continuity. No new dependencies.

22 additional partial source assessments, 122/496 assessed, 374 remaining, 0 verified. These represent existing alternate routes or partial equivalent capabilities, not added upstream VLC modules. Native queue mocked IPC regression fixture added but not run. Full Player integration, physical continuity and mixed-rate transition tests remain open.


### VLC-C01/C02/C05 native optical picture controls (1.325.0)

Extend the existing system LibVLC continuous optical route with bounded native aspect ratio and crop presets, automatic fit or 50/100/200-percent source scaling, and off/blend/bob/yadif/yadif2x deinterlacing. Group controls under collapsed Picture options, reset on session launch, validate at host and worker boundaries, and preserve nonfatal command handling. The binding exposes void setters, so the UI labels the values as requested settings rather than claiming verified video output. Native output and menu behavior vary. No new dependency; source fixtures added, installed verification deferred.

12 additional partial source assessments, 134/496 assessed, 362 remaining, 0 verified. Existing alternate paths are explicitly not new upstream module implementations. Native picture source regression fixture added but not executed. Verify the collapsed and expanded dialog on small displays, output geometry, authored menu hit testing and actual deinterlacing before closure.


### VLC-C05 legacy external soundtrack compatibility and codec research (1.326.0)

Align external soundtrack file picker and native FFmpeg adapter with 60 extensions and 43 allowed demuxer names, including legacy mobile, voice, MiniDisc/ATRAC containers, Shorten, DSD, RealAudio, Speex and ADPCM routes. Reuse the existing bounded local decoder, stereo Opus output and synchronization path. File/pipe protocol policy, duration and output limits retained. This adds candidate input routes, not guaranteed playback of every extension or codec; raw headerless formats may need explicit parameters in a future implementation. No new dependencies. Source regression fixture added but not executed.

28 additional assessment records; 162/496 assessed (136 partial, 26 research), 334 remaining, 0 verified. Packaging inventory targets alone are research records, not implemented or verified packetizers. Preserve the distinction in every build report.


### VLC-C05 soundtrack runtime preflight and module review (1.327.0)

External soundtrack fallback now intersects the configured single-file demuxer allowlist with actual FFmpeg and FFprobe runtime demuxer inventories, then probes the selected source for an audio stream, recognized container and six-hour duration ceiling before conversion. Preserve file/pipe-only protocol policy, cancellation checks, original soundtrack fallback, and existing output limits. Report a small allowlisted set of useful errors to the renderer. Runtime preflight detects demuxer availability but is not a successful decode test; headerless codec parameters and actual installed compatibility remain open. No new dependencies. Source regression fixtures added/updated but not executed.

11 additional partial source assessments; 173/496 assessed (147 partial, 26 research), 323 remaining, 0 verified. Source routes are not runtime certification. The preflight uses bounded asynchronous process calls; cancellation is checked after each probe, not an immediate kill of an in-flight inventory/probe command.


### VLC-C05 SRT output and shared sender preflight (1.328.0)

Add SRT caller-mode MPEG-TS stream output using the existing FFmpeg runtime, for direct local-file streaming and scheduled/continuous playlist channels. Validate unicast IPv4 and port, use a fixed 200 ms requested latency and bounded connection/I/O timeouts, display the receiver-side listener URL and retain saved profiles. This initial route is unencrypted; use a trusted network. Add shared output-side muxer/protocol capability checks to single-file and continuous broadcast routes, instead of accepting an input-only protocol. FFmpeg SRT options documented at https://ffmpeg.org/ffmpeg-protocols.html#srt. No new dependency or installed package. Source regression fixture added but not executed; actual SRT receiver interoperability, encrypted SRT, RIST output and installed acceptance remain open.

3 additional partial assessments; 176/496 assessed (150 partial, 26 research), 320 remaining, 0 verified. The new test is source-only; add real local SRT listener capture and playlist boundary verification before claiming runtime compatibility.


### VLC-C05 RIST broadcast output (1.329.0)

Add unencrypted unicast IPv4 RIST MPEG-TS broadcast output through the existing FFmpeg/librist route, for direct local-file streams and scheduled/continuous playlists. Main-profile runtime defaults, compatible listener address, saved profiles and shared output-side preflight; no new dependency. The receiver must be started separately. FFmpeg protocol reference: https://ffmpeg.org/ffmpeg-protocols.html#rist. Source regression fixture added, not executed. Installed interoperability, packet-loss recovery and encrypted output remain open.

210/496 assessed (151 partial, 26 research, 33 platform-specific); 286 unassessed; 0 verified. 33 platform-only classifications are not implemented features.


### VLC-C01/C02 optical audio channel modes (1.330.0)

Continuous system LibVLC optical playback adds audio channel mode selection (stereo, reverse stereo, left, right and Dolby Surround mode) through the pinned Python binding, with native readback, bounded IPC values, unavailable-state handling and nonfatal errors. Existing disc routes remain. Dolby mode selection does not establish matrix surround decoding or multichannel output. No new dependency. Regression fixture added, not executed; installed disc audio acceptance remains open.

232/496 assessed (152 partial, 27 research, 53 platform-specific); 264 unassessed; 0 verified. Twenty additional non-Linux platform classifications, one existing X11 route assessment and one Dolby decoding research assessment; no platform implementations claimed.


### VLC-C01/C02 optical audio output devices (1.331.0)

Continuous system LibVLC optical playback adds native audio output device enumeration, explicit refresh, selection restricted to a fresh enumerated device list, and reported-versus-requested device status. The upstream list is released after enumeration; the current device getter uses the pinned binding's free-on-return wrapper and is throttled to two seconds after enumeration. Collapsed controls avoid clutter. No new dependencies. Device switching is a request, not proof of output; hardware support and installed disc acceptance remain open. Regression fixture added, not executed.

234/496 assessed (154 partial, 27 research, 53 platform-specific); 262 unassessed; 0 verified. Two partial assessments for PulseAudio routing/listing; no native module equivalence or verification claimed.


### VLC-C01/C02 optical equalizer (1.332.0)

Continuous optical playback adds native LibVLC equalizer preset enumeration, selection and Off, through the existing binding. Preset enumeration is on demand, handles are freed after applying, selection is validated at the native worker and IPC, and controls are collapsed. No new dependency. Audible effect and installed hardware acceptance remain open; source fixture added, not executed.

234/496 assessed (154 partial, 27 research, 53 platform-specific); 262 unassessed; 0 verified. Existing equalizer evidence updated; no new module assessment claimed.


### VLC-C01/C02 native optical custom graphic equalizer (1.333.0)

Continuous optical playback extends the native LibVLC equalizer with actual runtime frequency bands, editable preamp and per-band gain (-20 to +20 dB), explicit Apply, preset gain readback, Custom indication and Off. Validate bounded gains and actual band count in the worker, release each native handle after use, avoid replacing an unsaved edit on routine identical status replies. No new dependency; fixed-frequency graphic equalization, not arbitrary parametric EQ. Source regression fixture added, not executed; audible effect and installed acceptance remain open.

234/496 assessed (154 partial, 27 research, 53 platform-specific); 262 unassessed; 0 verified. Existing equalizer evidence expanded.


### VLC-C05 local hardware playback and file diagnostics (1.334.0)

Local playback performance: remove the network-only VA-API restriction for regular local files, allow 10-bit 4:2:0 HEVC/VP9 decode surfaces, and prefer runtime-listed h264_vaapi/scale_vaapi for clean local MP4 compatibility streams. If hardware encoding is unavailable, VA-API decode may feed software encoding; hardware startup failure keeps existing software fallback. Bound local software MP4 encoder and filter threads on low-memory hosts. Local Media Information statistics now request decoder mode, output encoder and video-copy state using the existing session-token route. This is still compatibility transcoding, not full native zero-copy HEVC presentation. Full direct playback, background-preview and scan throttling, hardware initialization on the Surface, memory improvement and frame continuity remain open. No new dependency.

235/496 assessed (155 partial, 27 research, 53 platform-specific); 261 unassessed; 0 verified.


### VLC-C01/C02/C05 optical descriptions and native statistics (1.335.0)

Native system LibVLC optical title and chapter descriptions now load on demand with real authored names, durations and chapter start offsets. Copy a bounded first 64 records per list and release the original native allocation using its full count; retain numeric navigation for unlisted entries. Clear stale chapter descriptions when titles change. Native media counters now expose input/demux bytes, corruption/discontinuities, decoded video/audio, displayed/lost pictures and played/lost audio buffers, with unavailable counters labelled and native bitrate converted to Mbps. The query is manual, not part of the 350 ms status loop. Existing X11-only optical route and software fallback remain unchanged; installed DVD/Blu-ray tests and full BD-J behavior remain open. No new dependency.

235/496 assessed (155 partial, 27 research, 53 platform-specific); 261 unassessed; 0 verified. Existing partial assessments strengthened; no new module classification or verification claimed.


### VLC-C01/C02 native optical video tracks (1.336.0)

Native system LibVLC optical playback now exposes video-track enumeration, current track readback and validated switching between available video streams in the existing collapsed Picture controls. Revalidate the requested nonnegative track ID in the worker; disabling video is intentionally excluded to preserve authored menu visibility. Unsupported changes are nonfatal. This is alternate video stream selection, not DVD/Blu-ray angle selection. No new dependencies. Source fixture added but not executed; installed optical verification remains open. VLC audit: 235/496 assessed, 261 remaining, 0 verified.


### VLC-C01/C02 native optical transport and repeat (1.337.0)

Continuous system LibVLC DVD/Blu-ray playback now supports native-clock ±10 and ±60 second seek jumps and A–B repeat through a collapsed transport panel. Markers are scoped to the current seekable title; B must be at least one second after A and before the title end. Explicit navigation and seeking clear markers; polling also clears repeat on title changes, unavailable seeking or a failed return. Repeat uses the existing 350 ms status loop and is approximate, not frame-accurate or sample-accurate. No new dependencies. Source regression fixture added but not executed; installed optical verification remains open. VLC audit: 235/496 assessed, 261 remaining, 0 verified.


### VLC-C03 native queue shuffle and seek jumps (1.338.0)

Native gapless local audio queue adds mpv playlist shuffle/unshuffle and exact relative ±10/60-second seek requests using the existing private v0.41.0 runtime. The host maps the native playlist to original queue identities by the unique inherited file descriptor paths, validates a complete permutation, and converts direct track selection back to native playlist positions. The displayed queue follows native order; no path is returned to the renderer. Duplicate songs retain distinct identities. Unshuffle attempts to restore the prior order; unavailable identity data disables shuffle or shuffled selection rather than silently selecting a wrong track. No new dependency. Existing engine audio clock remains in use; shuffled boundary continuity, runtime command behavior and installed acceptance remain unverified. Source mock fixture added but not executed. VLC audit: 235/496 assessed, 261 remaining, 0 verified.

Upstream command reference: https://github.com/mpv-player/mpv/blob/v0.41.0/DOCS/man/input.rst


### VLC-C03 native audio output layout and diagnostics (1.339.0)

Native gapless local audio queue now requests safe system-preferred, mono or stereo channel layouts using the pinned mpv audio-channels option, and provides on-demand decoder/audio API output format, sample rate, channel layout/count, selected codec, output driver and packet bitrate diagnostics. Validate layout values at the host; bound and sanitize native properties before returning them to the UI. Clear stale diagnostics on track changes. No new dependency. Requested layout and actual audio API format are distinct, not proof of physical speaker configuration. Runtime layout switching may interrupt output; installed playback and sample continuity remain unverified. VLC audit: 235/496 assessed, 261 remaining, 0 verified.

Upstream: https://github.com/mpv-player/mpv/blob/v0.41.0/DOCS/man/options.rst and https://github.com/mpv-player/mpv/blob/v0.41.0/DOCS/man/input.rst


### VLC-C04 X/27 editorial links (1.340.0)

Live broadcast teletext adds X/27 designation 0 editorial/Fastext page links. Decode Hamming-protected decimal page and relative magazine addresses, retain explicit subpage targets or the all-subpages wildcard, and show red/green/yellow/cyan/index shortcuts only from valid broadcast packets advertising the navigation row. Links are held with the displayed page, cleared on erase or navigation, and can request pages not yet received. No new dependency or upstream source import; original implementation checked against ZVBI packet and navigation behavior. TOP, X/28/M/29 enhancements and installed broadcast verification remain open. VLC audit: 235/496 assessed, 261 remaining, 0 verified.

Behavior references: https://github.com/zapping-vbi/zvbi/blob/main/src/packet.c and https://github.com/zapping-vbi/zvbi/blob/main/src/teletext.c


### VLC-C05 native video restoration and effects batch (1.341.0)

Add 14 native FFmpeg restoration/effect presets: deflicker, Gaussian blur, sharpening, weighted temporal blend, gradfun, monochrome, RGB plane extraction, selective red/green/blue colour, vintage film grain and analog VHS chroma/noise. Reuse the existing local compatibility pipeline, fixed host/preload/renderer allowlists and runtime filter inventory; no arbitrary filter strings or new dependencies. Original mode and existing settings remain. Local system FFmpeg accepted every individual effect expression in a synthetic short-video smoke check; installed DK runtime and combined playback paths remain unverified. Vintage-film and VHS looks are explicitly approximate, not full upstream algorithm ports. 10 newly assessed modules with partial source evidence: 245/496 assessed (165 partial, 27 research, 53 platform-specific), 251 unassessed, 0 verified. No canvas padding added.

Continue prioritizing unassessed modules in related batches rather than repeatedly expanding already assessed modules. Assessment coverage is not verified parity.


### VLC-C03/C05 native DSP and video effects (1.342.0)

Seven optional native audio effects in the private mpv queue (chorus, flanger, dynamic normalization, stereo karaoke cancellation, headphone crossfeed, optional SoX 48 kHz and bandlimited 48 kHz resampling). Fixed host-only lavfi graphs with explicit Off and attempted rollback on rejected changes; no arbitrary renderer-supplied filter expressions. Add two native FFmpeg picture effects: SAR-aware 16:9 black canvas padding and time-based psychedelic hue cycling. All seven audio graphs ran against synthetic local system FFmpeg audio; native padding preserved a non-square source SAR and produced 16:9 DAR, and hue graph passed a short video smoke check. Bundled mpv and installed playback unverified; audio effects can disturb gapless transitions, and SoX requires runtime support. Eight new partially implemented module assessments: 253/496 assessed (173 partial, 27 research, 53 platform-specific), 243 unassessed, zero verified. No new dependencies.

Upstream mpv command reference: https://github.com/mpv-player/mpv/blob/v0.41.0/DOCS/man/input.rst


### VLC-C05 native format and AV1 compatibility batch (1.343.0)

22 new native converter presets: 13 video (I420, NV12, planar 4:2:2, YUY2, UYVY, BGR24, BGRA32, 10-bit planar 4:2:0, grayscale, v210, r210, AV1/libaom and Motion JPEG 4:2:2) and nine audio (TwoLAME MP2, Shine MP3, AIFF 24-bit, AU 16-bit, CAF 24-bit, AC-3, WavPack, TTA and SMPTE 302M AES3). Runtime inventory gates optional encoders; all new outputs require full decoding and expected video codec/pixel format or audio codec readback before publication. Software AV1 playback prefers libdav1d, falls back to libaom or native AV1; preserve VA-API hardware path. Individual synthetic files on system FFmpeg 7.1.5 encoded, probed and decoded. Excluded P010/NUT due to incorrect reopen pixel format and multipart JPEG due to demux error. No new dependencies. 16 newly partially assessed modules: 269/496 assessed (189 partial, 27 research, 53 platform-specific), 227 unassessed, 0 verified. Installed runtime, UI and full real-media parity remain unverified.


### VLC-C05 expanded native formats and effects (1.344.0)

36 new native converter profiles (18 video and 18 audio) and seven picture presets. Video: H.264 High 10, HEVC Main 10, lossless RGB H.264, VP8, VP9 10-bit, Theora/Vorbis, Xvid, MJPEG 4:4:4, three raw planar profiles, PNG and JPEG 2000 MOV, Snow, ASUS Video 1/2 and Microsoft MPEG-4 v2/v3. Audio: G.711 A-law/mu-law, IMA/MS/Yamaha ADPCM and QuickTime IMA, GSM and MS GSM, Speex, Vorbis, Opus, E-AC-3, G.722, CAF float, WAV 24-bit/float, ALAC and Codec2. Runtime demuxer checks and decoder aliases accompany the existing encoder/muxer and full-decode/codec readback gates; RGB H.264 explicitly distinguishes input BGR24 from decoded GBRP. Picture presets: motion difference, edges, negative, pixel blocks, light trails, vibrance and soft focus. System FFmpeg 7.1.5 synthetic encode/probe/decode and filter smoke checks passed; P010 and ADX candidates excluded after failed round trips. No new dependencies. 271/496 modules assessed (191 partial, 27 research, 53 platform-specific), 225 unassessed, 0 verified. Only two previously unassessed modules gained partial evidence; other profiles expand already assessed families. Installed integration, actual media, optical discs, physical gapless and full parity remain unverified.

### VLC-C05 native postprocessing and legacy conversion (1.345.0)

11 native converter profiles (WMV7, Sorenson Video 1, Zlib, lossless JPEG, FFmpeg HuffYUV, TIFF, SGI, Hap, V308, V408 and V410) and 14 optional native picture presets, including three postprocessing modes, lens corrections, histogram equalization, tone/contrast and alignment grid. Existing FFmpeg runtime inventory and full-decode/codec/pixel checks retained. System FFmpeg 7.1.5 synthetic checks passed at 176×144 for the selected video profiles and 160×120 for the filters; installed integration remains unverified. No new dependencies. VLC assessment: 272/496 assessed (192 partial, 27 research, 53 platform-specific), 224 unassessed, 0 verified. Postproc added as partial, not full parity.


### VLC-C05 native puzzle, ripple and logo removal (1.347.0)

Four native video presets: deterministic block scrambling, animated ripple distortion, and dimension-bounded top-left/top-right logo removal. Existing FFmpeg filter discovery controls availability. Three additional VLC modules receive partial assessments (puzzle, ripple, erase); interactive puzzle controls, arbitrary mask editing, exact VLC equivalence and installed playback remain open.


### VLC-C05 native resampling and motion vectors (1.349.0)

Native queue fast basic 48 kHz resampling, bandlimited 44.1/96 kHz resampling, stereo widening and native video motion-vector visualization. System FFmpeg synthetic input smoke checks succeeded; packaged mpv/FFmpeg and installed playback remain unverified. Fast basic resampling is a functional alternative to VLC ugly_resampler, not a source port. Motion vectors are not VLC motion-detection rectangles.


### VLC-C05 native key matte and clone previews (1.350.0)

Four native video presets: blue- and green-screen greyscale key matte previews, two-view horizontal duplication and four-view duplication. Synthetic FFmpeg filter smoke checks passed on the development environment. The bluescreen and clone modules receive partial assessments only: full compositing, separate output windows, exact VLC equivalence and installed runtime tests remain open.


### VLC-C05 elementary exports and multipart JPEG investigation (1.351.0)

Five video-only elementary export profiles (raw MJPEG, MPEG-1, MPEG-2, H.264 and HEVC), with encoder/decoder/muxer/demuxer capability checks, no audio or subtitle streams, and full decode/codec/pixel verification before publication. Synthetic encode/decode/probe checks for these formats passed with development system FFmpeg; packaged converter tests and installed verification remain pending. Multipart MJPEG was investigated but not enabled: FFmpeg mpjpeg output ends with a boundary that triggers strict demux EOF failure, including after a closing-boundary experiment.

Reproduction: `ffmpeg -f lavfi -i testsrc2=size=128x96:rate=25 -t 0.24 -an -pix_fmt yuvj420p -c:v mjpeg -threads 1 -f mpjpeg out.mpjpeg`; `ffmpeg -xerror -i out.mpjpeg -map 0:V:0 -f null -` fails strict EOF validation with the development FFmpeg. Resolve before enabling the profile. This is research, not implemented mux parity.


### VLC-C05 elementary audio exports (1.352.0)

Six elementary audio conversion profiles: DTS, MLP, TrueHD, native MP2, aptX and aptX HD, fixed stereo 48 kHz. DTS/MLP/TrueHD use explicitly experimental FFmpeg encoders. Encoder, decoder, muxer and demuxer availability checks and full output decoding, codec, sample rate and channel checks are required before publication. Six synthetic one-second stereo 48 kHz exports with system FFmpeg passed automatic input detection, strict decoding and ffprobe codec/rate/channel checks. Packaged application tests and multi-channel output remain pending.


### VLC-C05 surround audio exports (1.353.0)

Seven surround export profiles: DTS 5.1, MLP 5.1 at 48/96 kHz, TrueHD 5.1 at 48/96 kHz, AC-3 5.1 and E-AC-3 5.1. MLP uses rear channels; other profiles use side channels. Fixed output channel layouts may remix the source and do not create discrete surround information from stereo. Added exact rate/layout/stream verification; repaired the conversion probe whitelist for raw MJPEG, DTS, MLP, TrueHD, aptX and aptX HD from the preceding builds. All seven system FFmpeg synthetic six-channel tone exports passed strict decoding and whitelisted ffprobe codec/rate/layout checks. Packaged runtime and UI tests remain pending. DTS/MLP/TrueHD encoders remain upstream experimental. No new VLC module classification.


### VLC-C05 eight-channel audio exports (1.354.0)

Eight native eight-channel audio export profiles: FLAC 24-bit 7.1 at 48/96/192 kHz, WAV 24-bit PCM 7.1 at 48 kHz, WAV 32-bit float PCM 7.1 at 96 kHz, WavPack 32-bit 7.1 at 96 kHz, Ogg Opus 7.1 at 48 kHz, and ALAC 24-bit 7.1(wide) at 96 kHz. Added output bit-depth validation where applicable and FLAC to the output inspection whitelist. All eight synthetic eight-channel tone exports passed system FFmpeg encoding, strict decoding and ffprobe layout/rate/codec checks; integer bit depths checked where reported. These fixed-layout presets may remix input; ALAC wide layout differs from standard 7.1. The tested FFmpeg MLP/TrueHD encoders support at most six channels, so no eight-channel MLP/TrueHD preset was enabled. Installed runtime tests remain pending; no new VLC module assessment.

### VLC-C05 legacy audio exports (1.355.0)

Eight native legacy audio export profiles: SEGA CRI ADX, LEGO Racers ALP, Ubisoft Rayman 2 APM, Argonaut Games ASF, Flash ADPCM and Nellymoser audio, Creative Voice VOC and Yamaha SMAF. Fixed sample rates and channel counts are validated along with codec and reported channel layout where supported by the container; all eight passed one-second synthetic system FFmpeg encode, strict decode and whitelisted ffprobe checks. Availability is conditional on the packaged encoder, decoder, muxer and demuxer; installed UI/runtime acceptance remains pending. These presets can remix or resample source audio. No new VLC module IDs assessed; ADPCM source evidence upgraded from research to partial.

### VLC-C05 legacy PCM and compressed audio exports (1.356.0)

Twelve native legacy and professional audio export profiles: WMA 1 and 2, RealAudio 1.0 14.4K, LEGO Mindstorms RSO, SoX 32-bit PCM, Sony Wave64 24-bit PCM, Berkeley IRCAM 32-bit float, Nintendo AST, CAF 64-bit float, AIFF signed 8-bit, Sun AU 32-bit PCM, and elementary Bluetooth SBC. All twelve one-second synthetic system FFmpeg 7.1.5 encode, strict decode and whitelisted ffprobe checks passed. Fixed rate/channel count and reported layout where available are validated. Installed codec inventory controls availability; packaged runtime and UI remain unverified. No Bluetooth transmission or WMA fixed-point equivalence claimed. PCM module evidence upgraded from research to partial; no new module IDs assessed.

### VLC-C05 video wall, motion mask, scopes and inventory expansion (1.357.0)

Eight native video presets: four selectable video-wall quadrant crops, thresholded motion-difference mask, luminance waveform, colour vectorscope and video histogram. All eight synthetic FFmpeg filter-to-MPEG4 smoke checks passed on the development system. Wall modes use one output only, motion mask is not object tracking, and scopes replace the picture. Existing functional routes mapped to the pinned VLC inventory: 14 new module assessments (12 partial, 2 research), with explicit gaps. Installed UI/runtime tests remain pending. No new dependency.

### VLC-C05 native effects (1.358.0)

Default DK Purple program-wide palette replaces stored custom button/tile colours once, including saved layouts and profile preferences; geometry, labels, fonts, lock states, layout names and ordering remain intact. Subsequent custom colours persist. Right-click tile colour picker is available even when positions are locked. Independent show and episode favourite stars appear inline in Player, queue, Library cards/details, Windows tiles and sidebar; episode metadata bold, existing text sizes retained, film single-star. 22 native playback effect presets (13 audio, 9 video) added through existing FFmpeg/mpv routes; all 22 synthetic system FFmpeg 7.1.5 filter expressions passed, independent favourites and one-time migration regression checks passed. Installed program visual/layout and runtime checks pending. No new dependencies.

### VLC-C05 game and tracker soundtracks; inventory expansion (1.359.0)

Expanded external soundtrack decoding to 36 additional candidate extensions and 15 demuxers, with bundled FFmpeg/ffprobe inventory gating, existing duration limits and local-file protocol restrictions. Eleven legacy generated samples (ADX, ALP, APM, Argonaut ASF, RSO, SoX, Wave64, IRCAM, AST, SBC, FLV Nellymoser) plus synthetic ProTracker MOD and Sega VGM passed system FFmpeg 7.1.5 probe and stereo Opus conversion. Optional tracker, console music and Musepack support depends on installed demuxers; individual untested formats remain candidates. No new third-party dependency added, no bundled-runtime verification. Twelve newly assessed VLC inventory modules (9 partial, 3 research). No theme/layout changes.

### VLC-C05 additional legacy soundtrack formats (post-1.359.0)

Expanded the existing external soundtrack route by 35 candidate extensions and 34 demuxers, including legacy console/game containers, speech and digital audio transport. System FFmpeg 7.1.5 generated KVAG (SSI ADPCM), S/PDIF-wrapped AC-3, aptX, aptX HD and G.722 samples; all five passed automatic probe with the expanded whitelist and strict conversion to stereo 48 kHz Opus. Other candidates require real source fixtures; both bundled decoder inventories gate availability. No hardware S/PDIF passthrough, DRM support, primary-player format certification or new dependency claimed. No menu or layout changes. Installed runtime verification pending.

### Additional legacy audio conversion outputs

Added five capability-gated audio conversion output profiles through the existing selector: aptX, aptX HD (.aptxhd), G.722, KVAG and IEC 61937 S/PDIF-wrapped AC-3. Local FFmpeg 7.1.5 synthetic encode, automatic probe (codec, sample rate and channels), and strict decode checks passed for all five. Raw aptX HD uses .aptxhd because .aptx_hd was not reliably autodetected for a short fixture. Existing output verification and decoder/encoder/demuxer/muxer inventory gating retained. No hardware passthrough, licensed third-party component, new VLC module completion or installed-runtime verification claimed.

### Legacy audio extension checkpoint (2026-12-07)

External soundtrack source expansion: Amiga IFF 8SVX (.8svx, .svx, .iff), plus capability-gated Sierra SOL, Maxis XA and Ensoniq PARIS (.sol, .xa, .epaf) candidates. System FFmpeg 7.1.5: the same synthetic 22.05 kHz mono signed PCM 8SVX content under all three extensions automatically probed as IFF and passed strict stereo 48 kHz Opus conversion and decode. SOL/XA/EPAF need real fixtures; Westwood AUD is deliberately not added because a generated ADPCM sample probed but strict demux failed at EOF. Existing local-file protocols, duration limits, inventory gating, UI layout and controls unchanged. No new module certification or installed verification.

### Archival and speech audio export batch (2026-12-07)

Added 11 capability-gated output profiles: AIFF-C float 32/64-bit, WAV integer 64-bit, Sun AU float 32/64-bit, CAF A-law/mu-law/IMA ADPCM, G.723.1 speech, DFPWM WAV and AAC LOAS/LATM. System FFmpeg 7.1.5 synthetic encode, automatic probe and strict decode passed for each. Three other tested variants already had related presets and were not added. Added missing G.723.1/LOAS and existing KVAG/S/PDIF demuxers to conversion verification whitelist. Fixed rates/channel counts and reported layouts validated; no hardware transport claim. Regression fixture added; installed runtime/UI and full parity certification pending. No new module IDs or dependencies.

### Additional native effects batch (2026-12-07)

Added 12 fixed native queue audio effects and 12 native picture restoration/effect presets. All 24 FFmpeg 7.1.5 synthetic filter smoke tests passed with strict non-empty output checks; video fixtures used three seconds of 320×240 test video encoded to MPEG-4. Added regression fixture for menu mappings and filter availability. Audio is native mpv queue only, with existing rollback on unsupported filters; picture filters use the existing FFmpeg inventory and transcode path. CPU-intensive denoise may be unsuitable for real-time playback on older hardware. No new dependencies, layout changes or verified VLC module classifications. Installed player and bundled engine verification remain pending.


### VLC-C04 default Latin G2 supplementary characters (2026-12-07)

Implement X/26 column mode 15 for printable default Latin G2 symbols and letters (ETSI EN 300 706 V1.2.1 table 37 and clause 12.3). Ignore reserved positions and standalone diacritic codes; retain existing header protection, position context, corrupt-packet and unsupported character-set handling. Four extracted pure-function assertions passed, including previous accent overlays. Expanded repository regression fixture; full installed transport and rendering, X/28/M/29 designation and non-Latin sets remain open. No dependency or UI/layout change.


### VLC-C03 explicit surround output preferences (2026-12-07)

Extend the existing native audio output selector with 5.1/stereo and 7.1/5.1/stereo layout preference lists, validated in the host. Default auto-safe unchanged. Requested versus reported output remains distinct; no guarantee of hardware layout, upmix quality, passthrough or sample continuity. Upstream: https://mpv.io/manual/stable/#options-audio-channels . Nine extracted mock-control checks passed; repository fixture extended, installed runtime and HDMI/speaker verification pending. No new dependency or layout redesign.


### VLC-C03 native queue chapter navigation (2026-12-07)

Add embedded chapter enumeration and direct chapter selection for native audio-only queues (including chaptered audiobooks and podcasts). Use the existing mpv chapter-list/chapter properties, bounded labels/timestamps, current inherited file identity validation, and a collapsible chapter panel. Reject stale or malformed chapter selections and leave existing queue transport unchanged. Eight extracted mock-control assertions passed; repository fixture added. Actual chaptered M4B/Matroska playback and physical audio continuity remain unverified. No new dependencies or main-window layout change.


### VLC-C03 native A–B repeat (2026-12-07)

Add Mark A, Mark B and Clear Repeat to native audio-only queues using mpv file-local-options/ab-loop-a and ab-loop-b, inherited source validation, track transition epoch checks and minimum marker spacing. The upstream file-local option mechanism restores previous values at file end (https://mpv.io/manual/stable/#properties). Native status reads actual marker values only after explicit use. Nine extracted mock checks and host/renderer syntax compilation passed. Repository fixture added; actual mpv looping, track transitions and sample continuity remain unverified. Existing main Player and layouts unchanged.


### VLC-C01/C02 optical image adjustment and expanded picture modes (2026-12-07)

Continuous DVD/Blu-ray LibVLC sessions now support bounded brightness, contrast, hue, saturation and gamma, explicit filter enable and reset, four extra aspect/crop ratios and six additional deinterlace modes including inverse telecine. Existing optical picture details extended without changing the main player layout. Uses LibVLC 3 video adjustment API (https://videolan.videolan.me/vlc-3.0/group__libvlc__video.html). Requested values are not evidence of rendered output. 26 extracted host mock assertions and both JavaScript syntax checks passed; Python worker regression fixture added, actual LibVLC output and disc tests pending. No new dependencies.


### VLC-C03 native ten-band graphic equalizer (2026-12-07)

Native audio queues now support a ten-band graphic equalizer at 31 Hz through 16 kHz with bounded ±12 dB gain and preamp. The host constructs a fixed FFmpeg lavfi graph from numeric values only, replaces the active optional audio effect, and restores the preceding graph after a rejected change where possible. Flat and disable controls are included. 17 extracted mock assertions and host/renderer syntax checks passed; installed mpv filter acceptance, audible output and gapless behaviour remain unverified. No additional dependencies.


### VLC-C03 native embedded audio stream selection, metadata and ReplayGain controls (2026-12-07)

Native audio queues now enumerate embedded audio streams, select a stream using a file-local mpv option with source and transition-epoch validation, and display bounded allowlisted metadata (including ReplayGain tags). Advanced ReplayGain exposes preamp, fallback gain and optional clipping with native readback; fallback gain may apply when ReplayGain is inactive. 16 extracted mock assertions and host/renderer syntax checks passed. Reference: https://mpv.io/manual/stable/ . Real runtime acceptance, file-local restoration and audio continuity remain to be tested. No dependencies or main layout changes.


### VLC-C04 teletext language designation and secondary alphabets (2026-12-07)

Implement X/28 and M/29 basic text designation packets, page precedence over magazine defaults, Latin national option expansion, Cyrillic and Greek G0/G2 selection, secondary G0 switching with ESC, and X/26 G0 and modified charset selection. Both text and graphical views consume the selected glyph mapping. Source: ETSI EN 300 706 V1.2.1 clauses 15.2–15.3 and tables 32–43 (https://www.etsi.org/deliver/etsi_en/300700_300799/300706/01.02.01_60/en_300706v010201p.pdf). Arabic/Hebrew, DRCS, full enhanced colour and object rendering remain open. No tests run or added in this implementation-only batch.


### VLC-C05 HTTP multipart Motion JPEG output (2026-12-07)

Implemented a dedicated mpjpeg stream output option with fixed multipart boundary, MJPEG encoding at 10 fps and a bounded 1280×720 canvas, video-only playback, existing file identity checks and inherited descriptors, HTTP receiver limits, local interface binding, stop handling, saved profiles and single-file scheduled channels. HTTP MPEG-TS and MJPEG cannot reserve the same local address/port simultaneously. Playlist-based MJPEG output is not supported. No separate tests run or added at owner request; real runtime availability and receiver interoperability remain unverified. Updated existing mux_mpjpeg assessment from research to partial.

### VLC-C06 AV1 elementary and IVF export, HTTP MJPEG correction (2026-12-08)

Four optional video-only converter profiles: AV1 low-overhead OBU and IVF, VP8 IVF and VP9 IVF. Existing runtime capability checks, complete decode and codec/pixel readback gates apply; the output probe now permits OBU. Selected-source conversion enforces video-only stream maps for every silent historical profile and the existing converter hides irrelevant audio/subtitle selectors. Single-file HTTP MJPEG now sends the actual multipart MIME type and boundary on GET and HEAD and preflights the MJPEG encoder. No new dependencies or layout changes. No new tests executed; packaged runtime verification remains outstanding. AV1 packetizer moves from research to partial alternate output evidence only; 306/496 assessed (224 partial, 29 research, 53 platform-specific), 190 unassessed, 0 verified.

### VLC-C07 Shared rolling HTTP Live Streaming output (2026-12-08)

Added native HLS broadcast option: one shared FFmpeg encoder, four-second MPEG-TS segments, six-segment rolling playlist, atomic publication, bounded HTTP requests, random local route, H.264/AAC capability gating, file identity checks, scheduled single-source channels and stop/expiry cleanup. Existing stream dialog and saved profiles accept HLS. Final window retained for 30 seconds. No adaptive variants, encryption or multi-file HLS. No new dependencies, layout changes or runtime tests. 306/496 assessed (225 partial, 28 research, 53 platform-specific), 190 unassessed, zero verified.

### Private upstream runtime integration (2026-12-09)

Owner directs upstream-first development and continued review of VideoLAN releases; the approved Windows home screen, Library, themes and Player controls are protected. VLC 3.0.24 is the current comparison target. Its `modules/MODULES_LIST` blob `994dd37b46330cf99c59d2d4717e87ebfa9f4a57` matches the original 3.0.21 snapshot exactly (496 parsed unique IDs). The existing assessment is retained; module-list equality does not establish source or capability equality.

The standalone builder now requires a complete, reviewed private VLC 3.0 runtime in `DK_VLC_RUNTIME` (default: `$XDG_DATA_HOME/dk-kinehall/vlc-runtime`, using the usual local-share fallback). `maintenance/vlc_runtime.py` stages and validates its pinned payload inventory, licence/source records and SHA-256 hashes, isolates private libraries/plugins from the global codec collection, and exercises the actual bundled LibVLC with a generated audio/video MKV. Acceptance repeats this decode check. The existing continuous optical adapter prefers this private core and plugin path; legacy local installations retain their prior system-runtime route until a new standalone candidate exists. No first-run acquisition.

**Not yet packaged:** the reviewed upstream binaries, plugin dependency closure and corresponding source/build materials must be supplied. No graphical surface, actual optical disc, hardware decoding, normal Player integration or full parity claim. The direct MKV fixture deliberately uses dummy outputs and software decode to verify decoder wiring independently of the approved UI.

Runtime input layout: `lib/libvlc.so.5`, `lib/libvlccore.so.9`, `plugins/<category>/*_plugin.so`, `licenses/`, `source/`, and `MANIFEST.json` with `version`, `source`, `sourceRevision`, and `files` keyed by relative payload path (each entry has `sha256`; native files also require `license` and `source`, with `reviewReference` for GPL components). Resolve symlinks to regular files before staging. This is an input contract, not a certification of legal clearance. Preserve exact source and notices and review all binary dependencies.

### Direct local LibVLC transport (2026-12-09)

Extend the existing native X11 transport with a dedicated selected MKV/WebM file route using upstream LibVLC `media_new_fd`. The renderer can request only an explicitly picked or verified catalogue file through the established preload; main checks an ordinary EBML descriptor and passes it to the worker. The route requires a private packaged core, shares lifecycle and validated native transport commands with the optical adapter, disables optical menu commands for files, and never passes a renderer path to the VLC worker. Existing normal playback, player controls, menus, Library and Windows screen are unchanged. Added source and descriptor regression fixture `desktop/tests/vlc-direct-local-file.cjs`. JavaScript parsing and simulated descriptor checks passed at authoring time; real descriptor fixture, Python compilation, private runtime, graphical output, existing controls/history/autoplay integration and actual playback remain unverified. This is not enabled as the default player or presented as a completed feature.

### Buffered seek timeline (2026-12-09)

Owner approved a YouTube-style buffered-range indicator on the existing seek bar. Real HTML media buffered ranges, translated by the active native decoder's source offset, are painted grey beneath the unchanged yellow progress. Disjoint ranges retain gaps. Unknown-duration and non-seekable virtual live/radio sources do not advertise a buffer. Clear on stop and source changes; no background timer, additional reads, layout or home-screen changes. JavaScript syntax and seven extracted range-mapping checks passed; installed visual verification pending. The indicator measures media-element buffered data, not guaranteed disk throughput or upstream cache depth.

### Playback interruption diagnostics (2026-12-09)

Existing VLC-style Media Information statistics retain the most recent waiting/stalled event per playback load, including source timeline position, actual buffered seconds ahead, available dropped-frame count, ready state, and observed time until playing resumes on the same media source. Capture is event-driven, including while the panel is closed; reset clears evidence. No new polling, file reads, automatic playback changes or home-screen changes. JavaScript syntax checked; real playback evidence pending.

### Expanded native local transport and multi-format runtime acceptance (2026-12-09)

Expanded the isolated selected-file descriptor route from EBML only to ISO BMFF/QuickTime, AVI, Ogg, FLV, ASF, MPEG programme/transport streams (188/192-byte packet layouts), and MXF. Bounded signature checks reject mismatched files, playlists and non-regular descriptors. Staging now verifies a sibling candidate before swapping the private runtime and restores the previous runtime on installation failure. The standalone acceptance gate now requires nine actual audio/video decode fixtures through LibVLC media_new_fd, with private plugin provenance and no silently skipped formats. MXF/3GP and additional extension aliases are admitted by signature only; they have no individual decode evidence yet. Existing X11 restriction remains, and the owner's Wayland session cannot use the native video surface. No packaged binaries, Wayland renderer, normal-player switch or full VLC parity claimed. Source JavaScript syntax checked; fixture and Python/runtime execution remain pending. No home or player layout changes.

### Native memory-frame transport (2026-12-09)

Implemented an isolated LibVLC 3 vmem local-file route that does not require an X11 drawable. It uses the existing verified file descriptor and private core, upstream video callbacks, aligned BGRX pixels, a bounded unlinked 0600 mailbox, display-time publication, sequence consistency checks and owner/token-validated frame pulls at at most ~33 fps. Existing continuous transport commands remain available. Fixed dimensions are explicitly limited to 1280×720; caller must choose an aspect-preserving size. Reference: https://videolan.videolan.me/vlc-3.0/group__libvlc__media__player.html and upstream 3.0.24 modules/video_output/vmem.c. Memory callbacks are a CPU-copy path, not zero-copy GPU rendering, and may be slower than native output. Renderer presentation, actual playback acceptance and packaged native runtime remain outstanding; no automatic selection or default playback changes. JavaScript parsed, worker and actual LibVLC callbacks not executed in authoring environment. Existing Windows/Library/Player layouts unchanged.

### Native memory preview presentation (2026-12-09)

Added a bounded 960×540 canvas presenter using single-flight frame pulls, sequence validation, BGRX to RGBA conversion, aspect-aware sizing and cancellation on session close. Existing native transport dialog is reused by explicit local-file preview; private core preflight is user-initiated, disc-only navigation hidden, no automatic renderer selection. Preview begins at zero and does not advance normal playback history or trigger automatic next episodes. Runtime acceptance additionally requires three distinct nonblank display-time memory frames from the MKV fixture while actual audio/video decode counters advance. The existing normal player route, approved controls and Windows screen remain unchanged. JavaScript syntax and extracted sizing/pixel checks passed; Python and real runtime/Wayland acceptance remain unexecuted. CPU-copy rendering is experimental, not a stutter fix, zero-copy path or full VLC parity.

### Offline reviewed package importer and native dependency closure (2026-12-09)

Added a maintainer-only offline Debian-package importer for checksum-pinned, explicitly selected regular members and retained source/licence materials. It does not install packages or execute package scripts. Schema-2 manifests require exact architecture and review references; all native entries link to retained review materials. Standalone acceptance now checks ELF machine type and rejects system VLC/plugin resolution and unreviewed host-linked libraries, recording reviewed host ABI exceptions. Existing shared app libraries remain allowed; dynamically loaded dependencies need separate review. See PRIVATE_VLC_PACKAGE_IMPORT.md. No actual payload imported or published: authoring host lacks VLC and cannot resolve the package repository. No change to playback UI, default engine or installed application. Importer and dependency checks require execution with actual reviewed inputs before claiming runtime acceptance.


### Signed archive authentication for offline VLC import (2026-12-09)

The importer now requires a schema-2 review lock, an independently trusted distribution archive keyring, a detached signed Release record, and authenticated binary Packages and source Sources indices. It verifies SHA-256 and sizes through the signed metadata chain, exact distribution identity and package versions, corresponding source identity and all retained source artifacts; each native component must reference its authenticated source. Import records repository provenance in the manifest. Single Release snapshot only, no expired Valid-Until metadata, no new end-user dependencies. Existing schema-1 locks require migration. No real package bytes or corresponding source acquired: authoring environment cannot resolve archive.ubuntu.com and has no LibVLC installed. No runtime publication, local update, GUI changes, normal-player engine switch or verified VLC parity gain. Signed-input execution is unverified. Implementation: 5b6633a6; documentation: c7e03399. Next: obtain one compatible signed package/source snapshot and independently reviewed dependency closure, then import and exercise actual native decode on the target host. Preserve existing working installation and approved UI.


### Official VLC 3.0.24 review candidate qualified; headless local audio preview (2026-12-09)

GitHub Actions run 48366084957, job 148525311751, completed successfully at commit b9a27132a8309183481afed0886fa6e4d9c8e31c. All nine existing inherited-FD A/V fixtures (MKV, MP4, AVI, MPEG-TS, MPEG-PS, WebM, Ogg video, ASF/WMV and FLV) decoded both streams. MKV memory output produced six distinct nonblank frames, 44 decoded pictures and 130 decoded audio buffers; private plugin mapping reported 311 plugins. Review artifact 16313428457 is 112287956 bytes, ZIP SHA-256 7da6ec4586a21ec913d71c738113ae9f35f1846380f78f4b643ae8d9621e0a2d; expiry 2026-12-16. This is isolated decode evidence, not release or full VLC parity acceptance.

The existing explicit native file preview now admits local audio-only files through its same narrow IPC route (zero dimensions designate audio-only). Main verifies the regular inherited descriptor and bounded container magic for MPEG audio, FLAC, WAV/RF64, AIFF, Ogg/Opus, MP4 audio, AAC, WMA, APE, WavPack and AU. Worker selects private LibVLC with video disabled, no X11 drawable or frame mailbox, reuses transport, audio tracks, device selection, equalizer, delay, volume and A–B repeat. Video-only commands rejected in host and worker; existing preview hides picture/subtitle controls only for audio. Five audio-only fixture formats added to qualification and standalone acceptance; require actual audio decode and zero decoded video. New code JavaScript syntax checked; real audio-only runtime, output devices, complete format coverage and installed UI remain unverified. No automatic engine switch, programme installation, bundled runtime publication or home-screen modifications. Existing normal audio queue unchanged. GPL/LGPL and dependency redistribution review still required.


### Native VLC stream information and metadata (2026-12-09)

Prior audio qualification run 48424389034/job 148733950124 succeeded: MP3, FLAC, WAV, M4A and Opus all decoded audio (115, 29, 56, 142 and 192 buffers respectively) with zero decoded video; nine A/V formats and memory output also passed. New implementation uses the public LibVLC 3 media-track union layout rather than the incorrect successive-pointer layout in the generated Python binding. It reads a bounded stream inventory, codec descriptions/FourCCs, native channel count/sample rate, dimensions, source frame rate/pixel aspect, bitrate/profile/level, subtitle encoding and allowlisted embedded metadata. Releases original native allocations exactly once, limits rows and strings, validates every field in main, and extends only the existing opt-in native media information/statistics panel. No network metadata lookups or normal engine change. Qualification and standalone gates now require native stream information in addition to decode evidence. Source reference: https://videolan.videolan.me/vlc-3.0/structlibvlc__media__track__t.html . JavaScript syntax checked; actual new native track readback and UI remain pending. No home-screen or saved layout modifications, runtime publication, or local installation. Licensing review remains open.


### Native local audio format expansion (2026-12-09)

The existing opt-in audio-only LibVLC preview accepts additional Matroska audio (MKA), Core Audio Format (CAF), True Audio (TTA), TAK, Creative Voice (VOC), AMR narrowband/wideband and raw AC-3/E-AC-3 streams. The existing regular-file descriptor boundary, no-follow open and private runtime path are retained; bounded format-specific header checks reject obvious extension mismatches, truncated headers and playlist inputs. Dolby stream headers distinguish AC-3 from E-AC-3 by bitstream ID. No default engine change or layout change. New header fixtures are present but unexecuted; actual decoding and device output for these formats depend on the reviewed private plugin payload and remain unverified. Existing standalone acceptance gates unchanged; no new dependency, runtime publication or installed update.


### Independent native file preparse, silent-video qualification and legacy video input (2026-12-09)

The opt-in LibVLC preview no longer requires the normal player to have decoded a frame. A single bounded private-worker preparse operates on a validated inherited regular descriptor using local-only LibVLC parse flags and typed media information; main limits output and execution time, and the renderer rejects stale selections. Existing FFprobe is the fallback when the native preparse is skipped or fails, including descriptor-access limitations. The current file's source dimensions or confirmed audio-only streams determine the existing preview size. File A–B controls now permit seekable local sources without a disc title index. Existing approved layout, normal playback and history policy are unchanged.

Direct local video admission additionally recognises RealMedia/RMVB, NUT, IVF (VP8/VP9/AV1 headers), YUV4MPEG2, FLI/FLC, OGM and elementary MPEG video. Signature checks are bounded and do not imply actual decoder support. An independent silent-video worker verification mode checks native video decode, zero decoded audio and source stream metadata; the official review-candidate qualifier has an explicit --extended maintainer switch for VP8/VP9 IVF, MPEG-2 elementary, NUT, Y4M, H.264, HEVC and AV1 fixtures. This does not change the established acceptance gates or trigger a build. Actual private worker preparse, format decoding, extended qualification and installed playback remain unverified. No dependencies or runtime publication.

### VLC-C03 native queue IPC and startup reliability (11 December 2026)

Hardened native mpv queue: bounded per-frame newline parsing accepts valid fragmented and coalesced messages, stops on terminal events, ignores non-response messages, limits pending RPCs, requires selected audio and no selected video before startup, and rechecks ownership/session after unpause. Eleven synthetic IPC/readiness checks passed. No physical output, actual mpv runtime, full Player regression or sample-accurate gapless closure claimed. Existing queue UI and transport commands retained.

### VLC-C03 native startup deadline and probe cache (11 December 2026)

Read queue readiness properties concurrently within remaining startup deadline; avoid three sequential full RPC timeouts per poll. Recheck session after source resolution and probing before further work. Local probe cache keys include device, inode and ctime to avoid reuse for replaced files sharing size/mtime. Six synthetic/source checks; actual mpv/FFprobe runtime and installed integration, encoded samples and physical continuity remain unverified. No new modules marked complete.

### Continuous native LibVLC worker response reliability (11 December 2026)

Validate native reply envelopes, bound worker errors, distinguish recoverable reported errors from malformed responses, close the session on invalid state, detect stdout EOF/errors and stderr errors, and handle synchronous write failure. 12 synthetic envelope checks passed; live worker and installed verification pending. DVD/BD-J and Wayland native disc navigation remain open.

### Native optical source-loss handling (11 December 2026)

Close continuous disc session immediately when source verification fails during control/status, preserve original error and leave local file playback unchanged. 4 synthetic checks passed. Actual disc ejection, physical drive recovery and installed DVD/BD-J/Wayland testing remain pending; no parity closure.

### VLC-C03 native queue track-transition snapshot (11 December 2026)

Verify playlist position and track lifecycle epoch across native status collection, returning an explicit transition marker when collected track-specific values are inconsistent. The existing renderer skips painting that marker without ending playback. Six synthetic predicate checks and two source-contract checks passed. Actual native transition and physical gapless continuity remain unverified.

### Native H.264 and HEVC elementary file admission (11 December 2026)

Explicit native local preview accepts .h264/.264/.avc and .h265/.265/.hevc via bounded Annex B parameter-set header checks and existing inherited regular-file descriptor boundary. 10 synthetic header checks passed; this is not actual LibVLC decoding, renderer acceptance or full codec certification. Existing playback defaults unchanged.

### Native broadcast transport and DTS input admission (11 December 2026)

Existing explicit LibVLC preview adds 204-byte Reed-Solomon transport packet sync recognition and .m2t alias; retains 188/192-byte modes. Adds raw .dts admission for four DTS core sync byte orders with bounded header checks. 16 synthetic header checks passed. Header recognition is not demux/decode certification; real runtime and renderer file-selection tests pending.

### 1.383.0 native audio admission and queue source identity

Add MPEG audio aliases .mp1/.mpa, Ogg Speex .spx, MPEG-4 ringtone .m4r, ADTS .adts and LOAS/LATM .loas/.latm admission to existing explicit native LibVLC preview. ADTS validates sample-rate index and frame length; LOAS checks bounded sync/length. Native gapless queue file preparation also verifies ctime to detect same-size/mtime replacement or modification. 11 synthetic header/identity checks passed; actual decoder availability, source selection, mpv and installed runtime acceptance remain pending.

### 1.384.0 native repeat control reliability

Read actual mpv repeat properties, clear conflicting mode before enabling, confirm native readback and attempt rollback after failure; synchronous queue IPC write failures clear pending RPC/timer. 12 synthetic checks. Actual bundled runtime and installed acceptance pending.
