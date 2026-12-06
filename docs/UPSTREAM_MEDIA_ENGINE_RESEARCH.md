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
