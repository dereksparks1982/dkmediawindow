# Private LibVLC offline package import

Maintainer operation only. No end-user installation of VLC or first-run downloads. A review record and all package/source bytes must be supplied before running the importer.

1. Choose one compatible target distribution and architecture, and an exact VLC release. Acquire the complete binary dependency closure from its signed package repository, with corresponding source, licence notices, and build materials. Verify repository signatures independently. Do not mix distro versions or use an unreviewed system installation as the package source.
2. Record every package's exact package name, package version, architecture and SHA-256 in a JSON import lock. Record exact regular archive members and private destinations, per-ELF licence/source/review reference and the retained material paths. For symlink aliases, map the actual regular versioned file to each required SONAME destination. Do not execute package maintainer scripts. Include every plugin and its non-host dependencies needed for intended features, including dynamically loaded components.
3. Run `python3 maintenance/import_vlc_packages.py --lock reviewed-vlc.json --inputs /path/to/reviewed-inputs --output "$HOME/.local/share/dk-kinehall/vlc-runtime"`. The destination must not already exist. Import is offline and creates a private payload, not an accepted build.
4. Build the standalone candidate with the existing builder. Its runtime gate now rejects unresolved and unreviewed host-linked dependencies, wrong architecture, absent retained source/licence records, non-private VLC core/plugins, and failed multi-format or memory-output decode. Host ABI/driver exceptions require exact SONAME and a recorded reason. These gates do not prove dynamically loaded dependencies or legal clearance; separately review those and run actual graphical/audio acceptance on the target host.
5. Preserve the existing working installation until candidate acceptance and owner approval. Never substitute a host VLC installation, switch the default engine prematurely, or claim parity from the package inventory.

## Lock shape (illustrative placeholders, NOT a reviewed or runnable lock)

```json
{
  "schema": 1,
  "version": "3.0.24",
  "source": "https://code.videolan.org/videolan/vlc",
  "sourceRevision": "<verified source revision>",
  "architecture": "amd64",
  "reviewReference": "<redistribution review record>",
  "allowedHostLibraries": {"libc.so.6": "<host glibc ABI review>"},
  "packages": [{
    "file": "<reviewed .deb filename>",
    "sha256": "<64 lowercase hex digits>",
    "package": "<exact package name>",
    "version": "<exact distribution package version>",
    "architecture": "amd64",
    "files": [{
      "member": "<exact regular archive member>",
      "destination": "lib/libvlc.so.5",
      "license": "<reviewed component licence>",
      "source": "<exact corresponding source>",
      "reviewReference": "<component review>",
      "licenseFile": "licenses/<retained notice>",
      "sourceFile": "source/<retained source archive>"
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
