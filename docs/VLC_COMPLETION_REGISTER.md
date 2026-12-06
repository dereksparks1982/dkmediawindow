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
