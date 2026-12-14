# Picture-only buffering ring (v1.404.0)
Approved visual: centred white circular stroke and percentage directly on the existing picture. Transparent centre; no panel, label, background scrim, or surrounding window. No playback controls are added. The ring remains independent of cinematic auto-hide.

Show after 180 ms of preparation or waiting to avoid flashing during quick resumes. For a stream with an existing buffer gate use its actual target; for finite video use buffered seconds ahead relative to a two-second display target, shortened near EOF. This is a buffer-target percentage, not an estimate of time remaining or whole-file loading. Never show 100% prematurely: the real playing event removes the element immediately (unless an actual stream buffer gate is still active). If buffering cannot be measured or the decoder is not ready despite a full target, use a rotating arc with no invented percentage.

The ring observes loading, playing, seeking, stalling and native decoder startup. User pause, stop, source change, errors, end and page exit clear it. No video frame copies, decoder settings or buffering thresholds changed. When the engine itself replaces the video source, the browser may briefly show no frame; the ring adds no background of its own.

21 isolated numeric and visibility assertions executed in the development tool environment. Matching Node fixture included; packaged Electron, fullscreen and pause/resume runtime acceptance pending. Local update remains on hold.
