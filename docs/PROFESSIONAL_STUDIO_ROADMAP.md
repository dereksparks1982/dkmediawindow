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

## Advanced audio and music production (planned)

All workflows share the same source clock, nondestructive project system and media engine. Target Pro Tools, Fairlight, Logic Pro, Cubase, REAPER, Audition, iZotope RX and FL Studio capabilities; support both home creators and high-end cinema stages without artificial feature tiers.

| ID | Department | Acceptance target |
|---|---|---|
| ST-29 | Recording | Low-latency multitrack punch, overdub, monitor mixes, hardware clocks, microphone/instrument interfaces, recoverable takes, measured latency and dropout rates |
| ST-30 | Editing | Sample-accurate waveform and spectral editing, nondestructive fades, elastic time/pitch, clip gain, phase alignment and undo |
| ST-31 | Mixing | Real-time routing matrix, buses, sends, sidechains, automation, gain staging, PDC, freeze, offline bounce and recallable console sessions |
| ST-32 | Effects/restoration | EQ, compression, limiting, gates, reverb, convolution, de-ess, denoise, de-click, de-hum, clipping repair, source separation; known reference fixtures |
| ST-33 | Film dialogue/Foley | ADR cue lists, take matching, timecode, lip sync, multilingual dubbing, Foley recording, sound libraries and scene-linked effects |
| ST-34 | Music and score | MIDI 1/2, piano roll, notation, tempo maps, virtual instruments, sampling, orchestral articulation and soundtrack composition |
| ST-35 | Spatial/cinema | Stereo, multichannel, 5.1/7.1, binaural, ambisonics, object metadata, Dolby Atmos and DTS:X research; calibrated monitoring, channel mapping, authorized encoders/renderers where required |
| ST-36 | Mastering and delivery | Loudness/true peak, EBU R128/ITU BS.1770, BWF/RF64, ADM, stems, DCP/IMF, broadcast and streaming masters; reproducible analysis and round-trip checks |
| ST-37 | Plugin hosting | LV2, CLAP, VST3, LADSPA and other historical/current ecosystems; safe discovery, process isolation, latency reporting, presets and crash recovery |
| ST-38 | Audio interchange | AAF/OMF, MIDI, BWF and historical/proprietary sessions; preserve metadata, media references and unsupported objects for later work |

## Universal professional hardware compatibility (planned)

Every generation, including discontinued gear, remains a research target. Implement documented vendor interfaces and independent compatible adapters when available; do not equate a brand name with verified device support. Maintain model/firmware/driver/transport/OS-specific capability records, latency, clock/colour validation and regression fixtures. Linux first, existing consumer workflows remain intact.

| ID | Department | Hardware and standards targets |
|---|---|---|
| HW-01 | Cinema cameras | ARRI, RED, Blackmagic, Sony, Canon, Panavision, Phantom; RAW, lens metadata, remote control, multi-camera ingest, camera sync |
| HW-02 | Capture | Blackmagic DeckLink, AJA, Magewell, Elgato; SDI, HDMI, USB/UVC, NDI, SMPTE ST 2110, SRT, genlock and timecode |
| HW-03 | Audio interfaces | Focusrite, RME, Universal Audio, MOTU, Apogee, Audient, Sound Devices; ALSA, JACK, PipeWire, USB Audio, AES3, ADAT, MADI, Dante, AES67, word clock |
| HW-04 | Consoles/control | SSL, Neve, Yamaha, Allen & Heath, Avid; MIDI, MIDI 2.0, Mackie Control, HUI, OSC, fader automation and feedback |
| HW-05 | Motion capture | Vicon, OptiTrack, Qualisys, Xsens, Rokoko, camera-only body/face/hand/animal capture; model-specific sync and data interchange |
| HW-06 | Tracking/lighting | Mo-Sys, stYpe, Ncam, ARRI, Aputure, ETC; DMX512, Art-Net, sACN, lens calibration and tracked stage lighting |
| HW-07 | Colour/monitoring | Blackmagic, Tangent, JLCooper panels; Sony, EIZO, Flanders Scientific and Dolby reference displays; calibrated HDR/SDR clean feed |
| HW-08 | Cinema/virtual stages | Christie, Barco, NEC projectors; LED volumes, controllers, virtual camera, projection mapping and calibration |
| HW-09 | Compute/storage | NVIDIA, AMD, Intel; CUDA, Vulkan, OpenCL, VA-API, CPU fallback, RAID/NAS/SAN/LTO, render nodes and fault recovery |
| HW-10 | Timing | PTP, LTC, VITC, genlock, word clock, timestamp mapping and drift correction across capture, sound, animation and render |
| HW-11 | Historical equipment | Tape/deck ingest, serial controls, FireWire/DV, SCSI, MIDI legacy devices, analog capture and original clock/cadence preservation |

Hardware acceptance requires actual connected-device evidence; SDK and firmware availability, redistribution and proprietary protocol issues are explicit engineering tasks, not grounds for deleting a target. No manufacturer endorsements or certifications are claimed.

## Full in-house feature film production

Develop screenplay, storyboards, previz, shot planning, scheduling, capture, dailies, editing, motion capture, rigging, simulation, CGI, virtual production, compositing, grading, dialogue/Foley, score, mix, mastering, QC, accessibility, localization, deliverables and archive in one project. Benchmark grounded 2007 Transformers-style effects, creator workflows, ASSIMILATE live production and professional capture without copying proprietary assets. Maintain ordinary playback, universal codec compatibility and VLC completion as independent regression gates. See the [VLC completion register](VLC_COMPLETION_REGISTER.md).

See [shared engine and legacy integration programme](../studio/README.md).


### 1.300.0 · Studio foundation, legacy recovery, collection navigation and fast-start cache

Rename Windows Video Editing tile to Studio. Add local image compressor workspace candidate, recover Nougat Studio and DK Media Plus sources at recorded commits, pin 16 upstream projects, add explicit source acquisition, Theia package composition and OpenUSD scene round-trip fixture. Document shared programmable CGI/mocap/game-engine architecture, hardware, startup performance milestones, and legacy migration. Movie details offer current collection, All Collections and Library routes. Share in-flight startup tile cache reads and retry after mount initialization. No third-party runtime compiled or packaged; installed verification and full startup benchmarks pending.


## Owner-approved ASSIMILATE Live FX Studio workspace reference (2026-12-06)

**Status: approved design direction, planned implementation after VLC completion.** The owner specifically selected the appearance and arrangement of the ASSIMILATE Live FX DMX panel reference, not merely a generic dark editor. Preserve these source references for future handoffs:

- Primary visual reference: https://www.assimilateinc.com/wp-content/uploads/2021/10/LFX_DMX_Panel.jpg
- Workflow reference: https://www.cinematography.world/assimilate-announces-new-live-fx-and-live-fx-studio-software/

Use the primary image as the visual acceptance reference when implementing the Live Production workspace: reproduce its professional panel proportions, compact control density, viewport-centered arrangement, equipment controls and monitoring workflow as closely as practicable using DK-owned UI and assets. Do not substitute a simplified dashboard, giant consumer tiles or a generic video editor. Keep Metro Obsidian charcoal and DK yellow selection accents as the application's identity; preserve functional control colors and calibrated image previews. The screenshot takes precedence over earlier illustrative layouts for this workspace, not over all editing/audio/CGI workspaces. Use the approved Dockview direction for resizing, tabbing, floating, docking, saved presets, multi-monitor layouts and reset. Provide compact laptop and expanded soundstage layouts. Inspect the reference at implementation and compare a real running workspace against it; no screenshot or static mockup counts as implementation.

### Additional production milestones (cumulative with ST-01–38 and HW-01–11)

| ID | Department | Acceptance target |
|---|---|---|
| ST-39 | Live FX workspace | Reference-driven dense docked UI, live/program/source viewers, transport/record controls, device status, cue and timeline views, fixture and parameter inspectors; functional controls, saved layouts and screenshot comparison |
| ST-40 | Lighting desk | Fixture patch/address/universe management, DMX512, Art-Net and sACN, dimmer/color/CCT/RGB(W) channels, groups, presets, cues, fades, manual override, blackout and safe reconnect; simulated fixtures then real hardware validation |
| ST-41 | Image-based lighting | Sample live footage/CGI/HDR environments into fixture regions, color-space transforms, exposure and temporal smoothing, per-fixture mapping, calibrated output and timestamped playback; compare measured light response and latency |
| ST-42 | Camera and stage control | Camera discovery and supported remote controls, lens/pose calibration, tracking feeds, live multi-camera compositing, clean feeds, green/blue screen keying, masks and despill, genlock/timecode and recording of original feeds with metadata |
| ST-43 | LED volumes and projection | Screen geometry, projection mapping, tracked frustum, multi-output rendering, color calibration, perspective correction, stage preview and synchronization; verify with test patterns and measured tracking/latency |
| ST-44 | Programmable production | Integrated code editor, syntax highlighting, debugging and scripting for shots, CGI, shaders, mocap, lighting cues, audio and automation; Python/C++/GLSL/HLSL candidates, documented APIs, sandboxed workers, reproducible scene builds and optional real-time game-engine development |
| ST-45 | Live production interchange | Evaluate Unreal Engine, Unity, Godot and OpenUSD connections, camera and render feeds, OSC and MIDI control, NDI/SDI and shared scene data; validate supported protocol/version pairs without requiring commercial engines for ordinary use |
| ST-46 | Complete stage-to-delivery workflow | Ingest and dailies, live lighting and effects, motion/facial/body capture, editing, grounded photoreal CGI, compositing, color scopes/LUTs, professional recording, advanced audio/score/Foley, rendering, QC and export within one recoverable project |

### Reuse and implementation research

Review existing Nougat Studio and DK Media Plus recovery work and the pinned components in [studio/README.md](../studio/README.md) first. Candidate upstream foundations (not claims of current integration): [Open Lighting Architecture](https://github.com/OpenLightingProject/ola) for DMX and network lighting; [OpenCV](https://github.com/opencv/opencv) for tracking/calibration; [OpenColorIO](https://github.com/AcademySoftwareFoundation/OpenColorIO), [OpenEXR](https://github.com/AcademySoftwareFoundation/openexr) and OpenImageIO for cinema color and imagery; [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO) for edit interchange; [Natron](https://github.com/NatronGitHub/Natron) for compositing workflows; [Ardour](https://github.com/Ardour/ardour) for audio workflows; [Godot](https://github.com/godotengine/godot) for real-time engine research; Blender, OpenUSD, MaterialX and OpenVDB for creation/rendering; Theia for integrated development. Prefer existing compatible implementations over rebuilding equivalent engines. Check license, provenance, version, packaging and actual usable integration before importing code; use independent adapters or documented interfaces when direct reuse is unsuitable.

Sequence after immediate VLC completion: reference-driven workspace and shared project/clock foundation; simulated lighting desk and live capture; real lighting/camera integration and keying; tracked sets and LED/projection; mocap, animation, CGI and advanced audio; programmable pipeline and integrated delivery. Hardware-dependent features require appropriate devices to verify. Preserve all previously recorded formats, equipment, creative targets and existing working tools. Support creators using webcams as well as professional film stages. No release date, acquisition target, implementation claim or new product tier is implied by this roadmap.


## Autodesk-class creation and animation expansion (owner request, 2026-12-06)

Add Maya, MotionBuilder, 3ds Max and Mudbox as cumulative workflow benchmarks, not bundled proprietary products. See https://www.autodesk.com/products/maya/product-details. Preserve the approved Assimilate reference for Live Production; add specialist creation workspaces.

| ID | Benchmark / target | Acceptance |
|---|---|---|
| ST-47 | Maya Graph Editor, Dope Sheet and Time Editor | Editable keyframe curves, weighted tangents, stepped/spline interpolation, channel sets, layers, clips, retiming, pose library, shot sequencing and exact save/reopen |
| ST-48 | HumanIK / MotionBuilder | Modular rig builder, constraints, IK/FK switching, full-body retargeting, skin weights, corrective shapes, facial rig and picker, mocap cleanup, foot contacts and root motion; test characters with differing proportions |
| ST-49 | Maya modeling / 3ds Max / Mudbox | Polygon and subdivision editing, NURBS research, booleans, topology/retopology, UV unwrapping, sculpting, multiresolution, texture painting, architectural/mechanical assets; reversible edits |
| ST-50 | XGen / Bifrost / MASH | Grooming, hair/fur, scatter/instancing, procedural geometry, motion graphics, particles, rigid/soft bodies, cloth, fluids, smoke/fire and destruction; cached and repeatable simulations |
| ST-51 | Arnold / LookdevX / Hypershade | Material graphs, physically based shading, CPU/GPU path tracing, AOVs, light linking, volumes, motion blur, denoising and calibrated color; use existing Cycles/MaterialX/OSL targets |
| ST-52 | Maya dependency graph / scripting / pipeline | Typed node connections, dirty propagation, cycle detection, parallel evaluation, undo, scene references, namespaces, asset variants, shot management, plugin SDK, Python scripting, debugging, MEL interoperability research |
| ST-53 | Autodesk project compatibility | FBX import and export tracked separately; USD/Alembic round trips; research Maya ASCII (.ma), Maya Binary (.mb), MotionBuilder, 3ds Max and Mudbox files, preserve unsupported nodes and disclose loss; no claim of full native compatibility |

### Additional repository shortlist (research candidates, not new pins)

| Source | Reuse plan |
|---|---|
| https://projects.blender.org/blender/blender | Largest creation accelerator: modeling, sculpting, animation, rigging, geometry nodes, hair, simulation and rendering; evaluate separate Blender worker and native data/command integration, GPL obligations |
| https://github.com/guillaumeblanc/ozz-animation | MIT C++ skeletal runtime, animation sampling/blending and compression; native DK character playback foundation |
| https://github.com/mgear-dev/mgear | Modular rigging, facial tools, pose/animation picker and solvers; Maya-dependent, adapt suitable code/algorithms only after license and API review, not a standalone engine |
| https://github.com/libigl/libigl | C++ geometry processing, mesh deformation, parameterization and related algorithms; review optional dependencies |
| https://github.com/ufbx/ufbx | Standalone FBX reader for meshes, rigs, materials and animation; separate exporter required |
| https://github.com/freemocap/freemocap | Multi-camera markerless capture and calibration workflow; evaluate capture worker and model dependencies, no claim of high-end optical accuracy |
| https://github.com/OpenLightingProject/ola | DMX/Art-Net/sACN equipment-control foundation for Assimilate-style desk |
| https://github.com/NatronGitHub/Natron | Node compositor and OpenFX workflows, GPLv2; evaluate separately integrated worker |
| https://github.com/AcademySoftwareFoundation/openfx | Standard effect plugin API; requires host and plugin implementations |
| https://github.com/Autodesk/maya-usd | Autodesk's Maya/USD interoperability source, Maya devkit dependent; study mapping and bridge for installed Maya, not the Maya engine |
| https://github.com/Autodesk/maya-hydra | Autodesk viewport integration reference, Maya-dependent; reuse common Hydra foundation rather than proprietary Maya APIs |
| https://github.com/opencv/opencv | Calibration, tracking and vision primitives |

Keep existing 16 source pins and legacy recovery intact. Prioritize shared USD scene model, Blender worker feasibility, ufbx and ozz, then OLA and FreeMoCap, rig/geometry tools, compositing and Autodesk interchange. Evaluate per-component licensing, dependency/ABI, GPU/RAM cost, source version, offline packaging and reproducible fixtures before changing lockfile. Maya, HumanIK, Bifrost, XGen and Arnold are not assumed to be available as open-source engines. One Studio experience, user-owned projects, no paid feature tiers; do not make ordinary media playback depend on loading these runtimes. VLC completion remains first. No application implementation or compatibility claim from this documentation update.


## Adobe creative suite coverage programme (owner request, 2026-12-06)

**Approved scope:** all Adobe creative applications and their distinct workflows, including separately marketed Substance 3D tools, desktop/mobile equivalents, historical products and formats, document/publishing, asset management, review and web creation. This extends, not replaces, ST-01–53, HW-01–11, Assimilate visual reference, Autodesk/Maya, DAW, game engine and universal format plans. Adobe products are benchmarks, not code dependencies or claims of compatibility.

References: https://www.adobe.com/creativecloud/all-apps.html ; https://www.adobe.com/creativecloud/integrations.html ; https://www.adobe.com/products/substance3d.html . Inventory is a living starting point, not an exhaustive audited list of every feature/version. Include discontinued tools rather than requiring subscriptions or removing old format support.

### Independently actionable work packages

Every AD row is planned. Implement its lettered subfeatures as separately trackable slices; update acceptance evidence per slice rather than marking an entire product equivalent complete after a single feature. Reuse prior ST/HW milestones instead of duplicating their engines. No paid tiers, mandatory cloud accounts or external service requirement for ordinary local creation.

| ID | Adobe benchmark | Incremental feature targets | Candidate reuse (research, not installed) |
|---|---|---|---|
| AD-01 | Premiere Pro / Premiere Rush / Premiere Elements | A: bins, proxies, trims/ripple/roll/slip/slide, nested timelines; B: multicam, sync, captions, titles, transitions; C: keyframes, stabilization, reframing, speed ramps; D: color/audio, delivery, project interchange | MLT, Kdenlive, FFmpeg, OpenTimelineIO |
| AD-02 | After Effects | A: layer compositor, parenting, precomps, keyframes, expressions; B: masks, roto, tracking, keying, matte and blend modes; C: 2.5D/3D camera/light layers, particles, text animation, motion blur; D: motion graphics templates, effect SDK, render queue and Dynamic Link equivalent | Natron, Blender, OpenFX, Friction, Gaffer |
| AD-03 | Photoshop / Photoshop Elements / Express / Camera | A: raster layers/groups, selections, masks, blend modes, adjustment layers; B: healing/clone, inpainting, content-aware fill, transforms, smart-object equivalents; C: brushes, filters, typography, paths, CMYK/ICC, HDR and high bit depth; D: panoramas, focus stacks, batch actions, PSD/PSB import/export and loss reports | GIMP, GEGL, Krita, psd-tools, OpenImageIO |
| AD-04 | Illustrator / Adobe Capture | A: vector shapes, Bézier paths, boolean operations, strokes and fills; B: gradients, patterns, artboards, symbols, typography; C: tracing, perspective, appearance stacks, variable data; D: SVG/PDF/EPS/AI interchange, print separations and asset export | Inkscape, Graphite, Skia, HarfBuzz, VTracer |
| AD-05 | Lightroom / Lightroom Classic / Camera Raw | A: RAW demosaic, lens correction, white balance, exposure, curves; B: local masks, denoise, sharpening, HDR/panorama; C: catalogs, ratings, metadata, virtual copies, presets, batch and tether; D: XMP and non-destructive edit interchange, calibrated export | darktable, RawTherapee, LibRaw, Exiv2, digiKam |
| AD-06 | Fresco | A: pressure/tilt brushes, raster and vector drawing; B: watercolor/oil simulation, mixing, brush presets; C: animation onion skin, touch/stylus workflows, layered export | Krita, libmypaint, Inkscape |
| AD-07 | Audition / Soundbooth / Cool Edit | A: waveform/spectral editor and destructive/non-destructive modes; B: multitrack buses, effects and automation; C: noise/clip repair, dialogue matching, restoration, podcast and surround; D: loudness, cue markers, stems and session interchange | Ardour, Audacity, existing Cakewalk roadmap, FFmpeg |
| AD-08 | Animate / Flash Professional | A: frame/tween timeline, vector/raster animation, onion skin; B: symbols, nested clips, rigging and lip sync; C: interactive HTML5/canvas exports, sprites, game assets; D: FLA/XFL/SWF research and isolated legacy playback | OpenToonz, Synfig, Glaxnimate, Ruffle |
| AD-09 | Character Animator | A: 2D puppet rigs, face/body/hand tracking; B: audio lip sync, triggers, layered performances, physics; C: live broadcast and recorded takes; D: puppet project interoperability | OpenCV, MediaPipe, FreeMoCap, OpenToonz |
| AD-10 | Media Encoder | A: queue, presets, batch, watch folders, retry/resume; B: hardware acceleration, proxies, subtitles and metadata; C: all supported formats/cadence/color/audio, validation; D: scheduled/local distributed render jobs | FFmpeg, existing universal converter, HandBrake |
| AD-11 | Substance 3D Painter | A: UV/UDIM texture painting, PBR channels, layers/masks; B: brush/projection, stamps, smart-material equivalents; C: AO/normal/curvature/ID baking, texture sets; D: export to USD, glTF and engine presets | Blender, ArmorPaint, MaterialX, OpenImageIO |
| AD-12 | Substance 3D Designer | A: typed procedural texture graphs, exposed parameters, reusable subgraphs; B: noise, pattern, filters, height/normal and PBR generators; C: seamless/seeded variants, GPU baking, asset library; D: SBS/SBSAR compatibility research and loss reports | Material Maker, MaterialX, Blender |
| AD-13 | Substance 3D Sampler | A: photo-to-material, tiling and de-lighting; B: photogrammetry, depth and material capture; C: PBR map generation, scans, HDR environments and calibrated export | Meshroom/AliceVision, COLMAP, OpenCV, Material Maker |
| AD-14 | Substance 3D Stager / Dimension | A: scene placement, cameras, lighting, environment and materials; B: product mockups, decals and digital twins; C: ray-traced renders, shadows, compositing, variants and output | Blender, Cycles, OpenUSD |
| AD-15 | Substance 3D Modeler | A: clay/voxel sculpt, brushes and symmetry; B: booleans, remeshing and retopology; C: desktop and VR tools, mesh/UV exports | Blender, OpenVDB, libigl, OpenXR |
| AD-16 | Substance 3D Viewer / Aero | A: model inspection, conversion, materials and lighting; B: AR placement, scene anchors, interaction, animation; C: offline preview and USDZ/glTF/AR export | Godot, OpenUSD, OpenXR |
| AD-17 | Mixamo | A: auto-rigging, skeleton templates and skin weights; B: motion library, retargeting and preview; C: motion editing and FBX/USD/glTF exchange, only authorized assets | Blender, ozz-animation, mGear concepts |
| AD-18 | InDesign / PageMaker | A: page layout, master pages, grids, guides, linked text/image frames; B: typography, styles, tables, footnotes and long documents; C: preflight, CMYK, bleed, PDF/X and print; D: EPUB, accessible PDF and IDML/INDD research | Scribus, HarfBuzz, FreeType, Little CMS |
| AD-19 | InCopy / Story | A: screenplay and manuscript editor, styles, word counts; B: tracked changes, comments, assignments, editorial history; C: script-to-scene/shot/production linkage and document interchange | Nougat recovery, LibreOffice, ProseMirror |
| AD-20 | Acrobat Pro / Reader / Scan / Fill & Sign | A: PDF viewing, search, annotation, forms and accessibility; B: reorder/merge/split/compress, edit, conversion and OCR; C: actual redaction, passwords, encryption, digital signatures and verification; D: scanned documents, PDF/A/X and PDF/UA validation | PDFium, qpdf, Poppler, Tesseract, LibreOffice |
| AD-21 | Bridge / Prelude | A: asset browser, metadata, tags, thumbnails, search and collections; B: ingest, rename, checksums, proxies, logging and rough cuts; C: versioned asset dependencies, offline cache, XMP sidecars and relink | existing media library, Exiv2, digiKam, OpenAssetIO |
| AD-22 | Frame.io / Share for Review / Camera to Cloud | A: timecoded comments, annotations and review versions; B: compare, approval states and export reports; C: optional self-hosted team review, permissions, audit, resumable camera ingest; no mandatory account for local tools | existing server, OpenTimelineIO, Kitsu |
| AD-23 | Dreamweaver / Muse / GoLive / Edge tools | A: code editor, HTML/CSS/JS completion, preview and debugging; B: responsive visual web design, DOM/CSS inspector; C: site assets, local publishing/export and optional deployment | existing Theia/Monaco, GrapesJS |
| AD-24 | XD / Fireworks | A: UI artboards, reusable components, variants, constraints; B: interactive prototype, states and transitions; C: design tokens, SVG/CSS/assets export and handoff | Penpot, Inkscape, Graphite |
| AD-25 | Express / Spark | A: template editor, reusable brand assets, text/image/video design; B: resizing, thumbnails, posters, social layouts, subtitles; C: local template packs, batch creation, export and editable source | shared raster/vector/timeline engines |
| AD-26 | Firefly / Sensei creative functions | A: optional local segmentation, masking, denoise, speech-to-text; B: image generation/inpainting/outpainting, vector and texture assistance; C: optional video/audio generation and editing, provenance, model license records, GPU limits and human review | ONNX Runtime, whisper.cpp, ComfyUI; separately review model licenses and safety |
| AD-27 | Color / Fonts / Stock / Libraries | A: palette tools, ICC/OCIO, font discovery/preview and typography; B: reusable brushes/materials/assets with tags, versions, licensing/provenance; C: optional external catalogs and local-first library sharing; no copying commercial stock or fonts | Little CMS, Fontconfig, FreeType, OpenColorIO, OpenAssetIO |
| AD-28 | Portfolio / Behance / Adobe Live | A: local portfolio and showreel creation; B: exportable web galleries, tutorial/demo projects; C: optional publishing/community interoperability without social login for editing | web workspace, shared asset browser |
| AD-29 | Captivate / Presenter / Connect / RoboHelp | A: screen capture, narrated interactive learning, quizzes, captions; B: branching courses, manuals/help sites and SCORM/xAPI export; C: optional self-hosted webinars/remote review and accessible playback | H5P, OBS Studio, Jitsi, MkDocs |
| AD-30 | Encore / Director / Shockwave / Authorware / FreeHand | A: authored DVD/Blu-ray menus, chapters, subtitles, discs; B: historical multimedia authoring, vector import and interactive presentations; C: legacy project conversion and isolated emulation research, preserve original files | FFmpeg, dvdauthor, existing disc support, ScummVM/Ruffle where appropriate |
| AD-31 | Acrobat Sign / document services | A: offline signing/verification and audit manifests; B: optional authorized remote signing workflows and consent; C: document batch APIs and accessibility checks; no legal certification claims | qpdf, PDFium, OpenSSL, existing API foundation |
| AD-32 | Creative Cloud integration / UXP / CEP / ExtendScript | A: shared project/bin, linked assets and live updates across departments; B: extension SDK, scripts/actions, safe plugin isolation; C: research native project formats and plugin compatibility, no assumption Adobe plugins run unchanged; D: archive/restore, portable projects and offline updater | DK project schema, OpenUSD, OTIO, Theia, OpenFX |
| AD-33 | Adobe enterprise family (separate research backlog) | Inventory Experience Manager, Workfront, GenStudio, Commerce, Analytics, Customer Journey Analytics, Experience Platform, Campaign, Marketo, Target, Journey Optimizer, Real-Time CDP, Mix Modeler, Advertising, ColdFusion, FrameMaker and other current/legacy products. Research content management, work tracking, documentation, storefront, analytics, campaign and web/server workflows separately from core Studio; no enterprise integration implied or priority change. | Evaluate only when individual scope is selected; preserve as future research rather than silently omit |

### Upstream source acquisition candidates

Primary source locations to inspect before pinning: https://github.com/mltframework/mlt ; https://invent.kde.org/multimedia/kdenlive ; https://gitlab.gnome.org/GNOME/gimp ; https://gitlab.gnome.org/GNOME/gegl ; https://invent.kde.org/graphics/krita ; https://gitlab.com/inkscape/inkscape ; https://github.com/psd-tools/psd-tools ; https://github.com/darktable-org/darktable ; https://github.com/RawTherapee/RawTherapee ; https://github.com/LibRaw/LibRaw ; https://github.com/Exiv2/exiv2 ; https://github.com/mypaint/libmypaint ; https://github.com/audacity/audacity ; https://github.com/Ardour/ardour ; https://github.com/opentoonz/opentoonz ; https://github.com/synfig/synfig ; https://github.com/ruffle-rs/ruffle ; https://github.com/google-ai-edge/mediapipe ; https://github.com/HandBrake/HandBrake ; https://github.com/armory3d/armorpaint ; https://github.com/RodZill4/material-maker ; https://github.com/alicevision/Meshroom ; https://github.com/colmap/colmap ; https://github.com/AcademySoftwareFoundation/OpenAssetIO ; https://github.com/qpdf/qpdf ; https://pdfium.googlesource.com/pdfium/ ; https://github.com/tesseract-ocr/tesseract ; https://github.com/penpot/penpot ; https://github.com/GrapesJS/grapesjs ; https://github.com/GraphiteEditor/Graphite ; https://github.com/harfbuzz/harfbuzz ; https://github.com/ggml-org/whisper.cpp ; https://github.com/microsoft/onnxruntime ; https://github.com/comfyanonymous/ComfyUI ; https://github.com/obsproject/obs-studio ; https://github.com/scummvm/scummvm . Also evaluate Scribus, Poppler, FreeType, Little CMS, Kitsu, Friction, Gaffer, H5P and other listed candidates from their canonical upstream. URLs are acquisition leads; verify availability, provenance and license at the selected revision, including all assets/models and transitive dependencies.

### Execution and acceptance

1. Finish VLC independently. Preserve the ordinary media player, fast startup and existing projects.
2. Reuse existing converter, shared project storage, asset browser and editing/audio infrastructure. Implement individual AD-10, AD-21, AD-01 and AD-07 slices.
3. Integrate raster/vector and RAW foundations (AD-03/04/05/06), then compositing and animation (AD-02/08/09), sharing assets and timing.
4. Integrate existing Maya/Blender/USD milestones with AD-11–17 and the approved Assimilate lighting/camera workflow; do not build duplicate scene, animation or rendering engines.
5. Expand publishing, PDF, web/UI, creator templates, collaboration, optional local AI, legacy authoring and specialist workflows as separately accepted slices. Owner can reorder at any time.
6. For each subfeature: record upstream candidate, pinned revision and license/compatibility review; track source acquired, adapted, compiled, integrated, packaged, tested and accepted separately. Use real project/format fixtures; compare behavior and round-trip fidelity, preserve unknown data, report limitations. Add implemented feature to user-facing documentation only after actual implementation. Do not mark a whole Adobe product complete based on recognition, an imported repository, a stub, a mockup or one working tool. No dates, cost/acquisition targets, or claim of full audited Adobe parity.

This is a documentation-only cumulative backlog. No source imports, installs, builds or local changes are implied.

## Upstream-first policy (owner direction, 2026-12-06)
The [Studio implementation policy](../studio/README.md#upstream-first-implementation-policy-owner-direction-2026-12-06) applies across every ST, HW and AD milestone. Pull in complete upstream tools, modules and engines as-is wherever practical and license-compatible. Prefer upstream builds and thin adapters to rewrites; preserve full usable capabilities and supported formats. No mandatory DK-owned replacements or arbitrary rewrite timeline. Record exact license obligations and compatible integration/packaging paths, retain notices, and track actual integration and acceptance separately from source acquisition. This supersedes earlier default preferences for rewriting existing engines. VLC completion remains first.

## AI Music production programme (owner direction, 2026-12-10)
See [AI Music Studio roadmap](AI_MUSIC_STUDIO_ROADMAP.md) for AIM-01–16, multi-engine acquisition and commercial-release quality targets. The complete production chain is part of the same DK Media Window application. Standard, Professional and Record Label are proposed free production presets, not editions. Windows live tiles remain the only Home screen; redundant Studio Home navigation is to be removed without losing workspaces or projects. These are cumulative requirements, not a completion claim.
