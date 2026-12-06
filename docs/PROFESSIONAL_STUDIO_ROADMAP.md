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

## Full creation programme (planned)

| ID | Workflow | Acceptance target |
|---|---|---|
| ST-14 | Nonlinear editing | Multitrack video/audio, trims, transitions, keyframes, retimes, proxies, undo, interchange; frame-accurate edit and export |
| ST-15 | Compositing and motion graphics | Layer/node graphs, keying, masks, rotoscoping, tracking, mattes, alpha and multilayer EXR, camera solve and original footage matching |
| ST-16 | 3D asset creation | Mesh modeling, UVs, materials, scene graph, asset import/export, non-destructive modifiers and reusable libraries |
| ST-17 | Animation | Rigging, skinning, IK/FK, facial/blendshape animation, curves, cameras and sequencing; original character and mechanical animation fixtures |
| ST-18 | Physical simulation | Rigid/soft bodies, particles, cloth, hair, fur, fluids, smoke/fire, debris and caches; stable reproducible motion |
| ST-19 | Cinema rendering | Physically based materials, light transport, global illumination, reflections, shadows, motion blur, depth of field, AOVs and compositing; 2007 Transformers grounded live-action benchmark |
| ST-20 | Audio production | Multitrack recording/editing, mixing, automation, effects, sync, routing and deliverable stems |
| ST-21 | Feature production | Shot/sequence/scene management, asset versioning, render scheduling, recovery, collaborative interchange and final delivery |

These are engineering targets, not current features. Assess [Blender](https://projects.blender.org/blender/blender), [OpenUSD](https://github.com/PixarAnimationStudios/OpenUSD), [MaterialX](https://github.com/AcademySoftwareFoundation/MaterialX), [OpenImageIO](https://github.com/AcademySoftwareFoundation/OpenImageIO), [OpenVDB](https://github.com/AcademySoftwareFoundation/openvdb) and existing media-engine work for reuse before implementation. Follow the [commercial and creative strategy](COMMERCIAL_AND_CREATIVE_STRATEGY.md).

## Live FX and performance capture expansion (planned)

| ID | Workflow | Acceptance target |
|---|---|---|
| ST-22 | Live and offline keying | Green/blue screen and luma key; despill, edge recovery, garbage/holdout mattes, transparent hair, shadows, motion blur, multilayer EXR and clean plates; known foreground/background fixtures |
| ST-23 | Virtual production | Camera tracking and lens calibration, live compositing, virtual sets, SDI/NDI and timecode/genlock, LED wall preview and tracked perspective; measured latency and calibration error |
| ST-24 | Creator workspace | Webcam/phone and screen capture, simple background replacement, captions, audio mixer, scene presets, landscape and portrait output; same project/engine as professional workspace |
| ST-25 | Performance capture | Optical markers, inertial sensors, markerless single/multi-camera body tracking, hand tracking and facial capture; calibration, synchronized capture, confidence and occlusion reporting |
| ST-26 | Motion processing | BVH/C3D/FBX/USD/glTF interchange, skeleton mapping, retargeting, foot contact, IK/FK, smoothing, gap filling, facial blendshapes, take editing and synchronized audio; source-preserving round trips |
| ST-27 | Procedural character animation | Physics-driven balance, contacts, falls, reactive movement and animation blending; repeatable simulations and measured contact errors |
| ST-28 | Capture-to-final workflow | Direct recording, preview, cleanup, rig application, virtual camera, live composite and final render; timestamp continuity and independent export |

Competitive research: ASSIMILATE Live FX (virtual production and compositing), Rockstar's in-house performance capture, Dynamixyz and Faceware facial capture, NaturalMotion Euphoria procedural character motion, Autodesk MotionBuilder and Maya, Vicon and OptiTrack optical capture, inertial and camera-only capture. These are benchmarks and interoperability research targets, not claims of current integration or specific unconfirmed Rockstar hardware. Prioritize documented interfaces and independently developed functionality. Support home creators and professional stages through one integrated engine; no separate feature licences. All capture and format targets remain cumulative.
