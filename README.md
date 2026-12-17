# DK Media Window

**Every era. Every Format. One Player.**

DK Media Window is a free, offline-first desktop media player, personal cinema library and entertainment centre from **DK Softworks**.

**Platform:** Linux desktop

## Features

- **Media Player:** Local video and audio playback, subtitles, playback queues, resume positions, chapter navigation, picture and audio controls.
- **Library:** Movies, television, metadata, collections, favourites, Continue Watching and Up Next. Continue Watching and Up Next above independently collapsible All Media, Movies and TV Shows sections in a single Library. Configurable discovery shelves for recent additions/releases/airdates, unwatched or lapsed viewing, ratings, directors, genres and a saved collection; upper scan controls, poster size, summary view, folder/season/episode/version browsing and bulk ordered/shuffled playlist drafts. Disk-confirmed missing-file reconciliation protects existing catalogue entries from incomplete discovery.
- **Live TV:** Supported antenna broadcasts, IPTV, programme guides and personal My TV channels.
- **Radio:** Local music, internet radio and personal My Radio stations.
- **DVR Centre:** Supported recordings, downloads, transfer management and media conversion.
- **Studio:** An evolving video editing workspace.
- **Personalisation:** Customisable live tiles, layouts, controls and offline household profiles.
- **Home media access:** Optional Jellyfin integration and a home-network viewer.

Local playback does not require an account, subscription or internet connection. Online services require connectivity. Format support and hardware compatibility depend on the installed runtime and equipment.

## Installation and updates

See the [Linux installation guide](docs/PORTABLE_LINUX.md). A fully verified fresh-install distribution package is not currently published.

### Update an existing installation

```bash
bash -c 'set -o pipefail; curl -fsSL https://raw.githubusercontent.com/dereksparks1982/dkmediawindow/main/maintenance/update_existing_linux.sh | bash'
```

The maintainer updater installs an approved complete published runtime, handles shutdown, backup and restart, and leaves the existing installation unchanged if no approved payload is available.

## Getting started

Open the Library, choose Movies or TV Shows, and add your media folders. Open the Player, Live TV, Radio or DVR Centre for other playback and media tools.

## Documentation

- [Linux installation guide](docs/PORTABLE_LINUX.md)
- [Contact DK Softworks](CONTACT.md)

## Licence

Copyright © 2026 DK Softworks.

DK Softworks' original software is free for personal and business use under the [DK Softworks Original Work License](LICENSE). Selling, paywalling or repackaging the covered software for distribution requires prior written permission. Third-party components retain their respective licenses; see [Third-Party Notices](THIRD_PARTY_NOTICES.md).
