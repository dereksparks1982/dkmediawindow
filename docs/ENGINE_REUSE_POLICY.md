# Owner-approved engine reuse and commercial licensing policy

**Decision date: 2026-12-06. Applies to DK Media Window, DK Studio and future DK engines. This is the authoritative policy for new development threads.**

## Decision

- Use the best proven upstream engine, complete module, library, SDK or tool in its usable form wherever possible. VLC itself composes upstream components, including FFmpeg, libdvdnav and libbluray. Do not waste time recreating an established engine merely to own its implementation.
- Prefer public-domain/CC0, MIT, MIT-0, BSD, ISC and Apache-2.0 components. Other open-source licences are not automatically prohibited. Absence of a licence does not establish permission.
- **LGPL is explicitly approved**, subject to compliance. Earlier instructions rejecting all LGPL imports are superseded by the owner's decision of 2026-12-06. Do not remove the restored Python LibVLC bindings merely because they are LGPL.
- GPL components are reviewed case by case for the actual architecture and distribution obligations. Do not assume separate processes or folders automatically avoid copyleft. Paid proprietary licences remain the last resort.
- Commercial sale must remain possible subject to applicable terms. GPL/LGPL permit commercial sale; they do not inherently require royalty payments. Retain copyright and licence notices, make corresponding source available as required, preserve library replacement/relinking and applicable reverse-engineering rights, and review the exact binaries, build flags, plugins, assets and transitive dependencies. No declaration of commercial clearance until the actual distribution is reviewed. Patents and format royalties are separate issues.
- Support every media format, codec and historical variant feasible, including proprietary formats, independently of the preferred implementation licence. Research independent implementations or authorised upstream components where necessary. Recognition does not equal playback, encoding or verified support.

## Integration rules

Pin upstream sources and versions; retain their notices and source availability; prefer whole components, minimal adapters and upstream build instructions. Do not replace the established DK interface or remove existing working features. Keep the runtime optional where appropriate, and avoid starting large Studio engines during ordinary playback. Record acquisition, compilation, integration, packaging and installed verification separately. No claim of parity from a source import alone.

## Current VLC priority

Finish VLC parity before unrelated Studio expansion. Use the restored unmodified python-vlc 3.0.21203 binding (LGPL-2.1-or-later) and installed system LibVLC 3.x with compatible optical plugins for continuous DVD/HDMV navigation. The DK adapter uses Linux X11 today; no VLC application or system runtime binary is redistributed by the restoration. BD-J needs an appropriate runtime, Java and real-disc evidence. Keep the existing FFmpeg, DVD/HDMV preview and mpv routes; finish gapless audio, enhanced teletext and the module-by-module audit. See [VLC completion register](VLC_COMPLETION_REGISTER.md) and [third-party notices](../THIRD_PARTY_NOTICES.md).

## Workflow across threads

Read this policy, [current handoff](CURRENT_HANDOFF.md), README, release gate and completion register before continuing. Inspect actual main HEAD; don't assume old conversation state is current. One branch, main. Build only on explicit owner authorization; stop when instructed. Update README and roadmap before acceptance; preserve release tags and distinguish source commits from installed builds. Do not claim local updates, full verification or commercial clearance that did not occur. The existing owner-deferred installed testing policy is not a waiver of licensing or verification requirements.

## Hosted build resource policy (owner reaffirmed 2026-12-10)
Use GitHub Actions only where genuinely necessary (e.g. required external dependency acquisition, native compilation or runtime qualification not achievable in the available local environment). Normal source changes, scaffolding and local incremental updates do not justify hosted builds. Reuse existing verified artifacts and results; identify and repair concrete failures before authorising a retry. Do not initiate speculative or redundant workflows. Explicit build authorisation remains required.
