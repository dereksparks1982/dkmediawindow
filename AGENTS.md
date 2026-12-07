# DK Media Window — permanent development requirements

## Continue Watching: last actually watched episode first (mandatory)

This is a standing owner requirement, not an optional UI preference. It takes precedence over generic episode sorting and must survive every build, refactor, metadata refresh, library scan and playback-engine integration.

- Use the active profile's actual playback history and most recent playback activity to select the episode shown for a television series in Continue Watching. Never select an episode merely because it has the highest season/episode number, newest air date, newest library entry or last position in a sorted episode array.
- Opening Continue Watching must start with the actual last watched/started episode and restore its saved playback position when unfinished. If it is completed, preserve the existing completed-item eligibility rules; do not jump to the final available episode.
- The playback queue must begin at that episode, with subsequent episodes following in ascending season/episode order. Next advances to the immediate following episode; Previous navigates to the immediate preceding episode when available. Do not wrap to the series finale or require repeated Next presses to return to the user's actual last episode.
- Continue Watching cards are ordered by actual playback recency, newest first (far left), not by episode number, air date, scan date or library sort.
- Apply this consistently across the Windows screen/live tile, library, Continue Watching card, and player entry points that resume a series. Preserve separate profile histories and resume positions.
- Do not change layouts or unrelated behaviour to implement this requirement.

### Required regression coverage

Before declaring a related change complete, add or retain automated tests that exercise the actual selection and queue-building logic:
1. A series contains S05E01–S05E20. The profile most recently played S05E03 (partially watched), even if it previously played a higher-numbered episode. Continue Watching must select S05E03, restore its saved position, and Next must select S05E04.
2. A library rescan, metadata refresh, restart, or addition of S05E21 does not change that resume target.
3. A later playback event for another series moves that series to the far left. Another profile's activity does not alter the active profile's resume target.
4. Normal sequential navigation crosses season boundaries correctly; completed-item eligibility remains intact.

Treat any recurrence of the finale-selection bug as a regression. Do not report it fixed until the relevant regression tests pass. This document is a permanent instruction for future development sessions.
