# VLC completion register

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


### VLC-C01/C02 continuous LibVLC route (1.306.0)

Import the complete unmodified python-vlc 3.0.21203 generated binding and LGPL-2.1 license text from oaubert/python-vlc (upstream blob 4a088abc8aee581c7950ccb0e310813e876d5246). Add an explicit continuous DVD/Blu-ray navigation route using system libVLC 3.x with an embedded X11 child video drawable, authored input navigation, pause, chapter, seek, volume and session lifecycle control. Existing FFmpeg title routes and bounded menu previews remain available. Requires a separately installed compatible system LibVLC and X11 session; Wayland, standard Player transport/history integration, real DVD/HDMV/BD-J and packaging validation remain open. BD-J depends on native runtime/Java/disc capabilities and is not certified. No binary bundled, no system packages installed.
