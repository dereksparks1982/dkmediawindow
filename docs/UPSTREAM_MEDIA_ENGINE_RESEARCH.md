# Upstream research — 2026-12-06

Candidates, not imported dependencies or completed compatibility.

| Project | Integration objective |
|---|---|
| [FFmpeg](https://github.com/FFmpeg/FFmpeg) | Existing native engine and full decoder inventory |
| [davs2](https://github.com/pkuvcl/davs2) | AVS2 via libdavs2 |
| [uavs3d](https://github.com/uavs3/uavs3d) | AVS3 baseline via libuavs3d |
| [xevd](https://github.com/mpeg5/xevd) | EVC via libxevd |
| [LCEVCdec](https://github.com/v-novaltd/LCEVCdec) | Enhancement decode, not just base layer |
| [NihAV EOFDEC](https://nihav.org/eofdec.html) | Exotic and historical format research |
| [NihAV game tool](https://nihav.org/game_tool.html) | Obscure game media |
| [LibRaw](https://github.com/LibRaw/LibRaw) | Still camera RAW and sequence ingest, not universal cinema RAW |
| [RawSpeed](https://github.com/darktable-org/rawspeed) | RAW sensor decoding and camera definitions |
| [OpenEXR](https://github.com/AcademySoftwareFoundation/openexr) | High-precision layered image sequences |
| [OpenColorIO](https://github.com/AcademySoftwareFoundation/OpenColorIO) | Grading and color transforms |
| [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO) | Conforming and editorial interchange |
| [MediaInfoLib](https://github.com/MediaArea/MediaInfoLib) | Technical metadata and QC |
| [DROID](https://github.com/digital-preservation/droid) | Historical signatures |
| [VLC](https://code.videolan.org/videolan/vlc) | Playback and navigation reference |
| [libdvdnav](https://code.videolan.org/videolan/libdvdnav) | DVD VM |
| [libbluray](https://code.videolan.org/videolan/libbluray) | HDMV/BD-J and graphics clocks |
| [mpv](https://github.com/mpv-player/mpv) | Clock, audio gapless and track switching |

FFmpeg documents --enable-libdavs2, --enable-libuavs3d, --enable-libxevd, --enable-liblcevc-dec (https://ffmpeg.org/ffmpeg-codecs.html). Compile pinned reviewed sources into the same private engine; record GPL configuration, corresponding source and notices, not a separate player. Preserve release approval and distribution obligations. Independent decoder research remains a target even where reuse fails.

Teletext acceleration: evaluate [ZVBI](https://github.com/zapping-vbi/zvbi) and VLC's teletext decoder modules for complete national sets, enhancements and authored presentation. The new basic graphical renderer does not import those libraries.

FFmpeg 8.0 generation includes native ProRes RAW, APV and RealVideo 6 decoders: https://ffmpeg.org/ and https://ffmpeg.org/doxygen/8.0/codec__desc_8c_source.html . The expanded candidate must include these decoder IDs and the previously specified modern codecs; actual RAW color development, genuine samples, output validation and manufacturer authorization remain separate tasks.

## Audio, capture and VLC acceleration candidates

- [VideoLAN VLC](https://github.com/videolan/vlc) and [libVLC API](https://videolan.videolan.me/vlc/group__libvlc.html): evaluate a private integrated backend for continuous authored optical navigation, clocked video/audio, subpictures and track controls; retain existing UI. Existing libdvdnav/libbluray and ZVBI work remains useful. Compare native API and process boundary, avoid copying UI or replacing existing working paths.
- [Ardour](https://github.com/Ardour/ardour): professional DAW engine and audio/MIDI routing architecture; GPL integration review.
- [PipeWire](https://gitlab.freedesktop.org/pipewire/pipewire), [JACK2](https://github.com/jackaudio/jack2), [ALSA](https://github.com/alsa-project/alsa-lib): Linux low-latency hardware interfaces and routing.
- [libltc](https://github.com/x42/libltc), [libebur128](https://github.com/jiixyj/libebur128), [libsamplerate](https://github.com/libsndfile/libsamplerate), [libsndfile](https://github.com/libsndfile/libsndfile): timecode, loudness, resampling and sound-file I/O.
- [CLAP](https://github.com/free-audio/clap), [LV2](https://gitlab.com/lv2/lv2), [VST3 SDK](https://github.com/steinbergmedia/vst3sdk): plugin interoperability; review each version/license and sandbox architecture.
- [Open Sound Control](https://opensoundcontrol.stanford.edu/), [liblo](https://github.com/radarsat1/liblo), [Open Lighting Architecture](https://github.com/OpenLightingProject/ola): equipment control, lighting and synchronization.

These are research candidates, not new linked or distributed dependencies. Pin versions, validate platform support and test real devices before marking any implementation complete.

VLC 3.0.21 source inventory is now pinned by upstream blob in [VLC_MODULE_BASELINE.json](VLC_MODULE_BASELINE.json). Use its module IDs for coverage accounting. Direct source reuse must include the applicable notices and corresponding-source obligations; prefer native library integration when it can keep the existing DK interface and actual playback state synchronized.
