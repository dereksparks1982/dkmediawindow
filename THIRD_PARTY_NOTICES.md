# Third-party notices

DK Kinehall's **standalone Linux distribution** includes Electron,
Chromium, Node.js and their associated third-party libraries under their
respective open-source licenses. Upstream licenses and notices ship inside
the bundled Electron runtime, including Chromium's LICENSES file.
The portable runtime is distributed without charging for DK Softworks code.

The Chromium-based web player remains available without installing anything
and includes the third-party notices already carried in its own assets.

DK Softworks-owned original source is governed by the repository's
DK Softworks Original Work License. That license does not override the
separate license terms of the third-party runtime.

## Native codec components under development

The planned standalone codec bridge can bundle independent FFmpeg, FFprobe,
libavcodec/libavformat/libavutil and third-party codec libraries such as
libvpx and libopus. GPL-linked libx264 is optional, not a mandatory
dependency of the standalone decoding bridge. Actual redistribution rights depend on the
specific compiled binaries. Native packages must carry applicable third-party
licenses plus accurate FFmpeg build flags and decoder/encoder inventories.
DK Softworks' sale restrictions do not replace those third-party licenses.
A codec-enabled Electron release has not yet been verified or distributed.

## Pinned upstream sources (source only)

The `third_party/` repository entries pin upstream source trees for:
**mpv-prebuilt** (MIT build scripts; generated LGPL/GPL libraries have independent
terms), **mpv-examples** (review each example's license before incorporating),
**mediainfo.js** (BSD-2-Clause), and **JavascriptSubtitlesOctopus** (MIT
wrapper; libass and associated WASM dependencies retain their own terms).
These are auditable source references and do not mean the final standalone
package already contains those compiled libraries. Jellyfin Desktop (GPL)
and other GPL components are **not** imported into the proprietary-restricted
DK Softworks source license. Full pinned references are in
`third_party/SOURCES.md`.

## Online artwork providers

DK Kinehall can query TVmaze for episode artwork , Cinemeta for keyless film poster links, and the Apple iTunes Search
API as a fallback. Artwork and associated names belong to their
respective rights holders. DK Softworks does not grant any license to
third-party images or claim their ownership. No artwork images are bundled
or redistributed with the application. See the provider terms:

- TVmaze: https://www.tvmaze.com/api (episode metadata and images, attribution under CC BY-SA as applicable)
- Cinemeta: https://v3-cinemeta.strem.io/
- Apple Search API: https://performance-partners.apple.com/search-api

The original Jellyfin Web image-selection code attribution remains in
`docs/jellyfin-artwork.js` and `docs/vendor/jellyfin/`.

## Live TV channel artwork

The standalone updater imports the original 101 BMP channel logos from DK Media Plus, pinned to commit `6b99ca5244cbbc5d24a104e033b9106e649782be`, from `assets/channel_logos/builtin/`. Network and station marks belong to their respective owners. DK Softworks claims no ownership or endorsement. Individual artwork redistribution permissions are not verified; review before a public bundled distribution. Programme guide timing and identity concepts are adapted from DK Media Plus `modules-live-tv.js`.

The Linux ATSC scanner and broadcast guide implementation in `desktop/dvb/tuner_backend.cpp` and `.hpp` are carried over from DK Media Plus commit `6b99ca5244cbbc5d24a104e033b9106e649782be`, retaining its original source and project stewardship. The new CLI bridge is Kinehall-specific.

World TV optionally retrieves IPTV-ORG public playlists (https://github.com/iptv-org/iptv) and free regional XMLTV files from EPGShare01 (https://epgshare01.online/). Channel logos and broadcasts are provided by their respective owners; no rights to redistribute them are asserted. Sources are accessed on demand rather than bundled.

## DVR engines

The P2P engine and localhost stream server under `desktop/dvr/` are ported from DK Softworks' original [DK Media Plus](https://github.com/dereksparks1982/dkmediaplus) source at `6b99ca5244cbbc5d24a104e033b9106e649782be`. The optional helper links to libtorrent-rasterbar, whose separate license terms and library dependencies apply. The updater downloads a checksum-verified official yt-dlp standalone executable when available; yt-dlp and its bundled dependencies retain their upstream licenses. No libtorrent binary is stored in the Git tree.

## Studio source recovery and upstream candidates
See studio/README.md and studio/upstream-lock.json. Original DK project source snapshots retain their source attribution and existing terms. Upstream source pins are not distributed binaries; preserve each upstream license and notices during integration. The original Nougat README refers to a LICENSE absent from the inspected tree; review before redistribution. No proprietary Pixar technology included.


## VLC teletext national character tables

Adapted eight base-level national subsets from VideoLAN VLC 3.0.21 [`modules/codec/telx.c`](https://github.com/videolan/vlc/blob/3.0.21/modules/codec/telx.c), blob `ffbaae513268c2d11e836c5437eff10c5ece04d4`. Copyright (C) 2007 Vincent Penne; some original code converted from ProjectX (c) 2001–2005 dvb.matt. Licensed under LGPL-2.1-or-later; [license text](https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html). Source adaptation in `desktop/codec-host.cjs`. Preserve these notices and the applicable license text on distribution.


## Complete Python LibVLC bindings

`docs/vendor/python-vlc/vlc.py`: unmodified generated Python bindings 3.0.21203 for LibVLC 3.0.21, [oaubert/python-vlc](https://github.com/oaubert/python-vlc/blob/master/generated/3.0/vlc.py), blob `4a088abc8aee581c7950ccb0e310813e876d5246`. Copyright (C) 2009–2017 the VideoLAN team; authors Olivier Aubert, Jean Brouwers and Geoff Salmon. LGPL-2.1-or-later. Full upstream license reproduced in `docs/vendor/python-vlc/COPYING` (blob `4362b49151d7b34ef83b3067a8f9c9f877d72a0e`). The native LibVLC runtime and its plugins are separate system packages with independent licenses; none is redistributed by this change.

Commercial distribution must separately review the runtime's exact plugins, corresponding source and licence obligations; the optional system runtime is not shipped by this change.

## Windows utility tile artwork

The four owner-supplied retro images in `docs/assets/local-utility-art/` are used for Studio, DVR Centre, Settings and Server. The original files are unchanged. Individual authorship and redistribution permissions have not been established; do not treat these files as cleared for commercial distribution. Review and obtain permission or replace with cleared assets before release.

## ACE-Step 1.5 (AI Music Studio candidate)
Upstream https://github.com/ACE-Music/ACE-Step-1.5, pinned ca1e85fe9430179831e6bc6be790c332190a3866, MIT source licence (Copyright (c) 2026 ACEStep). Git submodule at third_party/ACE-Step-1.5 retains the full upstream source and notices when checked out. No upstream binaries, weights or dependency payload redistributed by this registration. Independently review weight licences, vendored components, Python packages, acceleration libraries and corresponding obligations before shipping.
