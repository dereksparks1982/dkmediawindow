# Private LibVLC offline package import

Maintainer operation only. No end-user installation of VLC or first-run downloads. A review record and all package/source bytes must be supplied before running the importer.

1. Choose one compatible target distribution and architecture, and an exact VLC release. Acquire the complete binary dependency closure from its signed package repository, with corresponding source, licence notices, and build materials. Use a separately trusted distribution archive keyring and retain the matching detached Release.gpg signature, Release file, and binary Packages/source Sources indices. The importer now verifies the detached signature itself and checks the SHA-256 and sizes of both indices and every selected binary and corresponding source archive. Do not mix distro versions or use an unreviewed system installation as the package source.
2. Record every package's exact package name, package version, architecture and SHA-256 in a JSON import lock. Record exact regular archive members and private destinations, per-ELF licence/source/review reference and the retained material paths. For symlink aliases, map the actual regular versioned file to each required SONAME destination. Do not execute package maintainer scripts. Include every plugin and its non-host dependencies needed for intended features, including dynamically loaded components.
3. Run `python3 maintenance/import_vlc_packages.py --lock reviewed-vlc.json --inputs /path/to/reviewed-inputs --keyring /path/to/independently-trusted-archive-keyring.gpg --output "$HOME/.local/share/dk-kinehall/vlc-runtime"`. The destination must not already exist. Import is offline and creates a private payload, not an accepted build.
4. Build the standalone candidate with the existing builder. Its runtime gate now rejects unresolved and unreviewed host-linked dependencies, wrong architecture, absent retained source/licence records, non-private VLC core/plugins, and failed multi-format or memory-output decode. Host ABI/driver exceptions require exact SONAME and a recorded reason. These gates do not prove dynamically loaded dependencies or legal clearance; separately review those and run actual graphical/audio acceptance on the target host.
5. Preserve the existing working installation until candidate acceptance and owner approval. Never substitute a host VLC installation, switch the default engine prematurely, or claim parity from the package inventory.

## Lock shape (illustrative placeholders, NOT a reviewed or runnable lock)

```json
{
  "schema": 2,
  "version": "3.0.24",
  "source": "https://code.videolan.org/videolan/vlc",
  "sourceRevision": "<verified source revision>",
  "architecture": "amd64",
  "reviewReference": "<redistribution review record>",
  "allowedHostLibraries": {"libc.so.6": "<host glibc ABI review>"},
  "repository": {
    "origin": "<exact signed Origin>",
    "suite": "<exact signed Suite>",
    "codename": "<exact signed Codename>",
    "release": "Release",
    "releaseSha256": "<64 lowercase hex digits>",
    "signature": "Release.gpg",
    "signatureSha256": "<64 lowercase hex digits>",
    "indices": [
      {"file": "Packages.xz", "path": "universe/binary-amd64/Packages.xz"},
      {"file": "Sources.xz", "path": "universe/source/Sources.xz"}
    ]
  },
  "packages": [{
    "file": "<reviewed .deb filename>",
    "sha256": "<64 lowercase hex digits>",
    "package": "<exact package name>",
    "version": "<exact distribution package version>",
    "architecture": "amd64",
    "repositoryPath": "<exact signed Filename field>",
    "sourceMaterials": {"<source .dsc filename>": "source/<source .dsc filename>", "<source archive filename>": "source/<source archive filename>"},
    "files": [{
      "member": "<exact regular archive member>",
      "destination": "lib/libvlc.so.5",
      "license": "<reviewed component licence>",
      "source": "<exact corresponding source>",
      "reviewReference": "<component review>",
      "licenseFile": "licenses/<retained notice>",
      "sourceFile": "source/<source archive filename>"
    }]
  }],
  "materials": [{
    "file": "<local reviewed source archive or notice>",
    "sha256": "<64 lowercase hex digits>",
    "destination": "source/<retained source archive>"
  }]
}
```

This example omits the actual core, plugin/dependency inventories and licence inputs on purpose. No package bytes or legal approvals are supplied here. Existing schema-1 payloads must be reimported/reviewed before the new acceptance gate will accept them.

## Signed archive constraints

The schema-2 import lock currently supports a single signed Release snapshot, detached Release.gpg, and plain, gzip, xz or bzip2 indices. Every binary package needs an exact signed Packages record, and its Source field (or binary name/version when absent) must resolve to a signed Sources record. All Checksums-Sha256 artifacts, including the .dsc, must have corresponding retained materials. Supply all needed component indices; do not mix pockets or releases. Expired Valid-Until metadata and dates more than one day in the future are rejected. The independently trusted keyring is a maintainer input, not a key supplied by an untrusted lock. gpgv and dpkg-deb are maintainer tools only; no new end-user dependencies are introduced. Existing schema-1 import locks must be migrated; previously generated schema-2 runtime manifests do not retrospectively prove archive authenticity. The recorded repositoryProof identifies the authenticated inputs at import time, but is not a substitute for keeping the original signed metadata and keyring in the maintainer records or for redistribution review. Actual signed-input and target-host execution remain required.
