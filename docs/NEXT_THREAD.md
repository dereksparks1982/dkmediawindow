# START HERE — DK Media Window continuation checkpoint

Read this file first in any new development thread. Do not reload the full repository, long conversation history or historical handoff. Project: dereksparks1982/dkmediawindow, main only. Use targeted source ranges and compact tool outputs; build larger related batches. Owner requests British English, no redesign of approved layouts, one updater, no release notes in public README. Programme already at functional 1.0. Complete VLC parity target 2027-01-01; no advertising before VLC parity AND considerable usable Studio suite. Canonical vision: docs/MASTER_VISION_AND_ROADMAP.md. Current audit: docs/PROJECT_AUDIT_2026-12-08.md. Permanent rules: AGENTS.md. 

## Current checkpoint
- 2026-12-08: owner installed 875630c and approved shared sidebar editor (much better). Both live tile surfaces share automatic rotation hover freeze + 10s grace. Local verification pending for this build.
- 2026-12-08: extracted actual sidebar direct-drag/resize pointer controller into DKMetroSidebar.createTileEditor; Home uses same controller with independent section geometry and saved layouts. Existing target stays stationary before drop; Home retains cross-section support. Source checks only; installed touch/drag/resize tests pending.
- 2026-12-08: owner-approved Movies/TV browse toolbar: grid/list at far right of Viewing History/Watchlist/Cast & Crew/Metadata Manager/Playlists row; title count aligned with folder/scan buttons below. Shared dialog banner-close fix (7a74b53) retained. Source only; installed visual acceptance outstanding. See latest main commit.
- VLC: 306/496 assessed (225 partial, 28 research, 53 platform-specific, 190 unassessed; 0 verified in ledger). This is assessment, not functional parity. Recent AV1/IVF, MJPEG and HLS output implemented; installed payload/receiver verification open.
- Latest radio/logo and shared fallback fixes c8527ba; owner reported improvement. Keep exact Continue Watching item pinned; do not auto-rotate, and keep Up Next separate. Preserve profile-specific histories, artwork before fallback icons.
- Next: continue larger VLC batches with real capability gates; tackle audit TILE-02 profile cache and normal-use bugs alongside. Aim 80% VLC/20% reliability work until January 1 (proposed allocation). Keep release gate truthful.
- Update this short checkpoint after each build; do not append long logs. Report exact main commit, implementation vs verification, local update status and VLC count. No claimed local installation unless actually executed on owner machine.

For an explicit "build", continue from current main, not a stale SHA. For "update local", use the standard existing Ubuntu updater; do not pretend remote source commits are installed.
