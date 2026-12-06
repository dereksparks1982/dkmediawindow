# DK Media Window — Universal Studio programme

DK Softworks (Russian identity) and Culture House Softworks (Western identity) are two identities of the same organization. Retain DK Media Window, the existing repository, code, executable, paths and updater. No technical rename.

**Every era. Every Format. One Player.** Aim to lead universal playback and production workflows for every format, including consumer, historical, scientific and industrial media, not only professional cinema. One standard integrated application, free workspaces, no separate feature licences or paid editions. Share source authorization, media engine, project storage and rendering.

| ID | Workflow | Engineering acceptance target |
|---|---|---|
| ST-01 | Ingest | Signature identification, checksummed copy, immutable originals, spanned clips, reel/timecode and sidecar metadata; recover interrupted ingest |
| ST-02 | Dailies | Bins, scene/take/slate, sync by timecode/waveform, channel mapping, selects, notes, burn-ins, proxies, looks, batches and reports; verify frame mapping and audio sync |
| ST-03 | VFX review | Version stacks, A/B, wipe, difference, frame annotation, EXR multilayer/alpha and image sequences, color-managed display; verify frame alignment |
| ST-04 | Conforming | EDL/AAF/XML/OTIO interchange, source relink, reel/timecode, handles, retimes, transitions, missing media and version replacement; round-trip validation |
| ST-05 | On-set grading | Non-destructive exposure, white balance, lift/gamma/gain, curves, masks, LUT/CDL, camera RAW/log, scopes, matching and reference stills; known reference transforms |
| ST-06 | Quality control | Missing/duplicate/black/frozen frames, timestamps, clipping, chroma, HDR, loudness/true peak, sync, channels, captions and timecoded reports; known defect fixtures |
| ST-07 | Professional rendering | Batch outputs, exact cadence, high-bit-depth/chroma/alpha, HDR/SDR, ProRes and all other deliverable formats, multichannel audio, captions, IMF/DCP research; round-trip evidence |
| ST-08 | Camera metadata | All camera generations, RAW controls, lens/gyro/GPS metadata, original color science, spanned clips, sequences and independent decoder development |
| ST-09 | Monitoring | Dual-screen clean feed, calibrated output, SDI/HDMI, genlock/timecode, 8K+, high bit depth, HMD/VR, stereo/360; hardware acceptance |
| ST-10 | Live production | Multi-source ingest, switcher, multiview, ISO recording, mixer, live looks, streaming and recovery |
| ST-11 | Restoration | Historic, consumer, scientific, industrial, medical, surveillance and game formats; cadence, stabilization, noise/defect repair, reversible archival export |
| ST-12 | Projects | Local project schema, shared bins/jobs, autosave, undo/redo, nondestructive grades/annotations, source relink and capability reporting |
| ST-13 | Performance | Bounded CPU/GPU/RAM, responsive scrubbing, proxy/cache strategies, low-spec/tablet support and representative measurements |

All milestones are planned; assess existing features for reuse. Keep source implementation, packaged integration and real-media verification separate. No production-credit claim.

## Production workflow benchmarks

ASSIMILATE examples previously researched: Ozark and Dexter: New Blood (VFX review and conforming ST-03/04); Bad Boys for Life (VFX dailies ST-02/03); Loki (VFX review ST-03); Jojo Rabbit, All Quiet on the Western Front, Yellowstone and Vikings (dailies ST-02); Jurassic World Dominion (dailies/QC ST-02/06); Deadpool (ARRI Alexa XT footage review and on-set grading ST-05/08).

## Order

Shared source/project infrastructure and universal decode first; dailies/QC, review/conform, grading/monitoring/rendering, live production, restoration. Maintain VLC parity in parallel. Preserve ordinary viewing experience and all targets in the [permanent format registry](UNIVERSAL_FORMAT_REGISTRY.json).
