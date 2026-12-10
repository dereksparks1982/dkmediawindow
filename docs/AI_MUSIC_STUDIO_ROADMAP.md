# DK Media Window Studio: AI music production roadmap

Owner direction, 10 December 2026. Applies to the existing DK Media Window application and repository. This is a cumulative engineering programme, not a new application or a claim of implemented capability.

## Product contract

- One application, one launch entry point, one Studio workspace system and one updater. All implemented music engines, models, tokenisers, native libraries, dependencies and required helpers must be included in DK Media Window's distributed runtime. Internal subprocesses are implementation details, not separate applications or installers. No first-run dependency/model downloads, accounts, subscriptions, credits, mandatory cloud inference or developer-specific paths.
- Windows live-tile screen is the only Home screen. Studio now opens directly to the Video workspace by default or to an explicitly requested workspace; the redundant Studio Home page and Home tab are removed. Existing workspace tabs and saved projects remain available. Implemented in source on 10 December 2026; installed UI verification pending.
- Make complete original songs from a description: lyrics, melody, singing, instruments, arrangement, mixing and mastering. Also support user-written lyrics and instrumental compositions. Preserve editable projects and original recordings.
- Target convincing, commercially release-quality music comparable to leading AI music services such as Suno and Udio, ultimately with an integrated DAW and album-production workflow. This is a quality benchmark, not a claim of parity, record deals, income or copyright eligibility.
- Standard, Professional and Record Label are proposed production presets in the same free application, not product editions, price tiers or feature paywalls.
- Prefer complete, mature upstream components; integrate with thin adapters and preserve notices. Follow [engine reuse policy](ENGINE_REUSE_POLICY.md). Use only genuinely necessary GitHub Actions, one main branch, explicit builds and incremental updates. No unrelated playback/layout changes.

## Verified baseline and immediate blocker

Snapshot at main 89da2e5829e22ea6d334fb36d03bec7589a486b3, 2026-12-10:
- ACE-Step source submodule pinned at ca1e85fe9430179831e6bc6be790c332190a3866; upstream source wheel built and verified in run 48522509380.
- Run 48533440082 completed source retrieval, pinned historical model-card preflight, Python inference dependencies and four model component acquisition/hash checks. Offline CPU generation step still in progress at the time of this document. No completed inference evidence or retained runtime archive reported.
- Standard turbo model configuration and 1.7B language model are first candidates. Exact weights in [model lock](../studio/ai-music/model-lock.json); source and model redistribution/dependency obligations are distinct.
- Song briefs, adapter, native job manager, restricted IPC, cancellation, file validation, profile/project recording archive and export exist in source. Only source checks have been reported for the recent archive; end-to-end integration is not proven.
- Generation is unavailable in the installed application because a complete qualified engine payload and its readiness manifest/launcher have not been integrated. Do not bypass the readiness gate or label a disabled button a working generator.
- Current qualification workflow preserves evidence, not the complete model/dependency payload. A separate maintainer packaging step must create the actual integrated application payload. Reuse verified artifacts where possible; do not repeat a successful acquisition merely to produce a log.
- No additional engines below are acquired or integrated by this roadmap.

## Milestones and evidence gates

| ID | Work package | Exit evidence | State |
|---|---|---|---|
| AIM-01 | Finish existing offline inference qualification | Actual decoded song, generated lyrics, non-silent audio, duration, engine/model identities, error logs and offline evidence | In progress |
| AIM-02 | Integrate complete ACE-Step runtime | Relocatable bundled interpreter, native dependencies, all pinned weights/tokenisers, launcher, notices and checksums; no host Python/pip or online downloads | Pending |
| AIM-03 | Connect real generation to Studio | Automatic lyrics/vocals/instruments, custom lyrics and instrumental jobs from installed UI; cancellation and restart; save, reopen and audition; no fake progress | Source partial |
| AIM-04 | Resource admission and acceleration | Measure CPU, RAM, VRAM, storage, latency, thermal behaviour; qualify supported NVIDIA CUDA, AMD and Intel paths individually; safe CPU fallback or clear unsupported-hardware reason | Pending |
| AIM-05 | Unified engine adapter and registry | Explicit capability matrix, immutable model identity, validated requests/results, lazy engine loading/unloading, common cancellation, provenance and project assets | Pending |
| AIM-06 | Additional generator qualification | Pin/review each candidate; acquire complete approved runtime; offline test and blind quality comparison; integrate only if it adds useful capability | Research |
| AIM-07 | Song direction and arrangements | Genre, tempo, key, language, instrumentation, voice descriptors, sections, verses/chorus/bridge, harmonies, duets, backing vocals and variations; measure actual control fidelity | Pending |
| AIM-08 | Original virtual performers | Reusable original or consented voice profiles, versioned voice assets and style consistency across songs; evidence of rights and no unauthorised impersonation | Pending |
| AIM-09 | Audition and version management | In-app playback, waveform, seek, A/B, notes, take selection, preserved originals and provenance; integrate generated recordings into existing audio project media pool | Pending |
| AIM-10 | Section editing and extension | Regenerate or extend selected sections using supported upstream functionality; preserve timing and surrounding material; nondestructive revision history | Pending |
| AIM-11 | Stem separation and multitrack | Verified vocal/drum/bass/other stem outputs, sample alignment, gain/pan/fades, track editing, routing and non-destructive project interchange | Pending |
| AIM-12 | Mixing, mastering and quality control | EQ, compression, limiting, stereo/phase, clipping/noise checks, integrated loudness and true peak measurement; compare to reference targets without destructive processing | Pending |
| AIM-13 | Production and album presets | Standard for resource-conscious use, Professional for detailed control, Record Label for multiple takes, editing/mastering and consistent albums; all free | Pending |
| AIM-14 | Release preparation | High-quality lossless masters, MP3/FLAC where appropriate, artwork, lyrics, track ordering, metadata, credits, provenance and export checks; human review | Pending |
| AIM-15 | Commercial and distribution readiness | Reviewed exact source/weight/dependency terms, output-use restrictions, rights records, current distributor/platform requirements and release checklist; no guarantee of acceptance | Pending |
| AIM-16 | Production acceptance | Original multi-song pilot album from prompt to edit, mastering, export and reopened project; independent listening assessment and reproducible runtime/package evidence | Pending |

Priority: AIM-01 through AIM-03 before further decorative UI or broad engine expansion. Begin alternative-engine research in parallel where it does not block working generation. Preserve existing VLC-first playback release commitments; owner-directed music builds are authorised work, not a waiver of playback acceptance.

## Upstream candidate register

The URLs below identify candidates from the owner-approved direction. They are not an immutable dependency lock, verified licences or claims of commercial clearance. Exact revisions, model cards, transitive dependencies, asset rights, hardware requirements and actual performance must be checked before acquisition/inclusion.

| Component | Candidate source | Intended use | Status |
|---|---|---|---|
| ACE-Step 1.5 | https://github.com/ACE-Music/ACE-Step-1.5 | Primary complete song generator | Source pinned/built; model acquisition verified; inference and integrated packaging pending |
| ACE-Step XL | https://huggingface.co/ACE-Music/acestep-v15-xl-turbo | Higher-capacity candidate for quality comparison | Research; confirm current model ID, exact revision, terms and VRAM |
| HeartMuLa | https://github.com/HeartMuLa/heartlib | Alternative full-song generation, vocals and composition | Research |
| DiffRhythm 2 | https://github.com/ASLP-lab/DiffRhythm2 | Alternative song generation | Research |
| YuE v1 | https://github.com/multimodal-art-projection/YuE/tree/YuE-v1 | Long-form music and vocals | Research; examine v1 specifically rather than assuming later model rights |
| Demucs | https://github.com/facebookresearch/demucs | Stem separation | Research; review maintained forks and exact weights |
| pyloudnorm | https://github.com/csteinmetz1/pyloudnorm | Loudness measurement | Research |
| Existing bundled FFmpeg and audio stack | Existing DK runtime | Decode, encode, waveform and validated audio processing | Reuse; verify applicable filters, formats and licence conditions |

Do not blindly combine multiple generators into a single inference graph. Use separate qualified engines behind common project/job contracts; select a suitable engine or compare multiple complete takes. Chain only compatible production stages (e.g. generator -> stems -> nondestructive mix -> loudness/peak QC -> export). Never promise isolated original instrument stems from a generated stereo mix; separation is an estimated reconstruction.

## Integrated runtime and product architecture

1. Maintain reviewed source pins, model revisions and SHA-256 inventory; retain full upstream notices and applicable corresponding source. Track acquisition, build, package, installed tests and quality approval separately.
2. Build a complete runtime payload inside the normal application distribution. Verify relocation on a clean supported Linux environment without existing DK installation or developer caches. No user setup. Any supported implemented engine must already be present; choose/load engines only when needed. Future unsupported engines remain visibly unavailable until they are qualified and included.
3. Host owns the engine lifecycle and private job directories; authenticated IPC/loopback as needed, no renderer-controlled network address or arbitrary filesystem path. Enforce offline operation, resource limits, cancellation and clean shutdown. Keep expensive inference off the normal player startup path. Do not falsely declare offline isolation merely because an environment variable requests it.
4. Maintain profile/project-scoped originals, takes, stems, mix settings and release metadata. Atomic publication, crash recovery, no overwrites or destructive cleanup, preserve actual model/revision/seed where supplied. Reopen after restart. Validate media by decoding and check file confinement. No invented audio.
5. Use one coherent Studio experience; direct controls should behave predictably and responsively, including mouse and touch. No additional Home screen, mandatory external applications or unrelated changes.

## Release-quality acceptance

- Real generation: description-only automatic songwriting, supplied lyrics with intelligible singing, instrumental-only with no unintended vocals, multiple genres/languages, full-length songs and coherent endings. Verify actual duration, sample rate, channels, decode, non-silence, peak/clipping and repeatability where supported.
- Human listening: blind comparisons across engines and reference tracks; assess pronunciation, natural phrasing, pitch/timing, melody, rhythm, arrangement, instrumentation, continuity, artifacts, repetition and mastering. Report actual results rather than equating larger model size with quality. No promise of guaranteed professional quality.
- Device matrix: current low-memory Surface-class Ubuntu device and future higher-memory desktop; CPU/GPU paths individually qualified. Record elapsed generation time and peak resources, preserve player responsiveness, reject unsafe resource demand cleanly. No universal hardware-support claim.
- Project workflow: generate two or more takes, audition, select, edit, separate stems, mix, master, export, reopen and recover from cancellation/crash. Verify originals and prior profile data are untouched.
- Packaging: fresh complete DK Media Window distribution starts directly; all enabled engines work with external network blocked and without first-run downloads or installed Python/ML tools. Verify complete payload inventory and actual runtime, not just source tree.
- Commercial review: evaluate exact licences for code, weights, training/reference assets, dependencies and output restrictions separately. Record human songwriting/editing/production contributions, consented voice/reference assets, applicable platform disclosures and provenance. Use original or authorised performer identities; do not imitate a real artist's identity without permission. Review current distributor/streaming rules before release. Fully AI-generated material may not qualify for US copyright protection. No guaranteed platform acceptance, monetisation, ownership of every generated element or record deal.

## Reporting and change control

Update this roadmap when a milestone changes. A passing syntax check, downloaded weights or a source commit is not proof of installed inference. A running hosted job is not a completed build. Report blockers, actual evidence, commit and local-install state. Do not create a new workflow for documentation. Do not reset libraries, profiles or saved projects.

### 2026-12-10 reference and implementation checkpoint
Owner quality reference: https://www.youtube.com/watch?v=drjltnetKtQ (audio/title not accessible during review; no track-specific musical analysis claimed). Aim for comparable release-quality original productions, not a copy of a particular singer or recording. Runtime review 48533440082 ended unsuccessfully after model acquisition; failure logs unavailable. Internal Unix-socket/network-namespace launcher and integrated payload verification path implemented in source; actual packaged inference, relocation, licensing and installed UI remain pending. No new hosted workflow started.

### Inference recovery checkpoint
Previous job exceeded its intended internal timeout, with no retained log. Corrected qualification harness: direct instrumental isolation before automatic songwriting, CPU thread bounds, actual-duration reporting, atomic phase records, process-group cleanup, namespace watchdog and independently uploaded diagnostics. One necessary recovery workflow triggered by its own workflow edit; do not start further retries until its evidence is examined. Exact original failure remains unconfirmed.

### First successful synthesis checkpoint
Recovery run 48546098987 completed direct offline instrumental synthesis and retained evidence artifact 16405589450. Automatic mode remains in progress. Integrated assembly and relocated three-mode qualification scripts added; no complete payload, rights approval or installed test yet. Direct instrumental/custom path avoids unnecessary language-model work; automatic target duration remains advisory.

### Portable dependency build checkpoint
The maintainer build now has a concrete locked non-editable CPython dependency construction path, linked sandbox library collection and evidence binding to the integrated payload inventory. Still requires execution with reviewed portable CPython/bubblewrap inputs, full three-mode packaged qualification and redistribution clearance. Existing recovery job continues; do not repeat it solely for source changes.

### Integrated build orchestration checkpoint
Pinned portable CPython asset and implemented one maintainer entrypoint for interpreter, dependency and model acquisition plus assembly. Added release sealing against actual sample hashes and independently supplied redistribution approval; fixed incorrect nano-vLLM module name. Existing inference job still active; assembled binary payload and qualification not yet produced.

### Actual integrated assembly build
Added and triggered one dedicated hosted integrated candidate build. It assembles real portable Python, locked dependencies, verified source and models and tests the actual private relocated launcher. Candidate review uses hosted FFmpeg solely for diagnostic audio validation; final release evidence uses the DK-bundled decoder. No runtime redistribution approved or claimed. Existing automatic inference review is independent.

### Complementary upstream pins
HeartMuLa, DiffRhythm2, YuE-v1, Demucs and pyloudnorm are now immutable source submodules, not merely proposed links. Exact source revisions and initial licences recorded in studio/upstream-lock.json. Model snapshots, their terms, dependency closure and actual execution remain unqualified. First read-only production QC worker uses pyloudnorm and estimates oversampled peak; final mastering is separate. ACE-Step XL remains a model candidate. No new CI run.
