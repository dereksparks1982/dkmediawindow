# DK Metadata Engine — architecture and delivery roadmap

Owner-approved 11 December 2026. Target: Plex-quality identification, enrichment and artwork without Plex, registration, subscriptions, mandatory API keys or separate installation. This is a source scaffold, not an enabled replacement or parity claim.

## M1.1 source checkpoint — 11 December 2026

TVmaze episode-by-number route restored through a narrowly validated HTTPS allowlist (only season and episode number). Provider backoff now honours Retry-After seconds/date, 30-second minimum, 24-hour maximum; competing failures cannot shorten the cooldown. Cinemeta movie search uses the existing paced request/retry path. Movie pickers reject missing requested release years, ambiguous same-year results and invalid Cinemeta IDs; independent artwork recovery rejects incorrect TV premiere years and does not infer uniqueness from artwork availability. Runtime overlay includes the changed artwork recovery script. 32 synthetic logic checks (fixture URL in V8; real Node and installed acceptance pending). No new provider, dependency, layout or data migration. Remaining M1 work: actual provider requests, cancellation through live IPC, per-host scheduling and measured baseline; M2 generic cross-provider matching remains open.

## Foundation and boundaries
One canonical identity and field-level provenance per movie/series/episode, shared by Library, Windows, Discover, Continue Watching, Up Next, Collections, Player and Studio. File identity, metadata identity, edition and profile history are separate. Never modify source media, filenames, playback history, favourites or approved layouts as a side effect. Preserve existing metadata and manual locks, including intentionally empty fields. Metadata networking is optional for offline playback; all engine code is bundled. No first-run dependency downloads. No new credentials, no contacting Plex. Prefer existing upstream modules under ENGINE_REUSE_POLICY.md.

Current source: docs/episode-metadata.js, docs/artwork-recovery.js, docs/library-store.js, docs/library-home.js, desktop/library-host.cjs, desktop/library-indexer.cjs. Existing StreamX-derived code handles credits, not the whole StreamX service. Wikidata currently supplies independent credits and portraits. Cinemeta, TVmaze, Metahub, Apple and local Jellyfin integrations already exist. TMDB remains optional legacy token access, not required or newly enabled.

## Architecture
Scanner -> parse local evidence -> candidate discovery -> identity resolution -> field reconciliation -> artwork recovery -> atomic local store -> existing consumers.
The scaffold in desktop/metadata/engine.cjs implements a provider inventory, strict ID/episode compatibility, conservative fill-only reconciliation with provenance and manual locks, bounded capability planning and cancellation precheck. It has no network or storage side effects and is not loaded by the live application. No claim of identity verification from title alone. Episode IDs in the scaffold represent series identity plus numbering/order; adapters must map provider episode IDs separately before integration. Provider ID namespaces are scoped by media kind. Conflicting shared identifiers reject a candidate; independent IDs without a verified mapping remain unresolved. No new IDs are added during field reconciliation.

## Provider register
| Provider | Status | Work |
|---|---|---|
| Local/NFO/embedded | Existing routes, adapter pending | Preserve explicit IDs and manual locks; verify NFO parsing and permissions |
| Cinemeta | Existing | Wrap existing keyless movie/series lookups, verify redirects and failures |
| TVmaze | Existing | Wrap episode/alias/cast routes; comply with attribution and CC BY-SA terms |
| StreamX | Partial | Reuse existing credits code; review additional modules and upstream licence |
| Wikidata | Partial | Add identity/alias/cross-ID lookup with provenance and bounded requests |
| Metahub, Apple | Existing | Keep artwork independent and verify rights, coverage and failures |
| Jellyfin | Existing local integration | Use existing local routes only, preserve account-free DK operation |
| TMDB | Existing optional token route | No mandatory key, not part of keyless default |
| Cadrame, OFDB, Wikipedia, Commons | Candidates, disabled | Verify actual API, access, coverage, terms, data/image rights and attribution before activation |

Public access is not redistribution permission. Record provider data and image licences separately from code. Verify public endpoints, terms, cache rules, attribution, rate limits and availability. Do not bulk harvest, bypass auth, or ship third-party data without rights review. Candidates can be dropped if unsuitable.

## Delivery milestones
- M0 **Scaffold (source only):** registry, pure identity/reconciliation functions, planner, synthetic tests, documentation. No live provider changes.
- M1 **Transport and baseline:** audit bridge allowlist; TVmaze artwork recovery requests /shows/:id/episodebynumber but current native metadata filter omits it. Confirm actual callers, add narrowly validated route and tests. Audit redirects, timeouts, 429/503, error classification, retries, per-host pacing, queue fairness and cancellation. Measure current matching/artwork failures before changing defaults.
- M2 **Identity:** robust title/year/alias/folder/embedded ID parsing; numeric titles, punctuation, editions, Unicode and episode ordering. Candidate ranking with ambiguity margins; cross-ID mappings only when corroborated; never accept unrelated title or wrong remake. Existing hardcoded fixes for Casino Royale, The Man with the Golden Gun and 24 must remain regression fixtures until generic matching proves equivalent.
- M3 **Adapters and merge:** adapt current providers rather than rewrite; field quality and provenance, verified cross-ID enrichment, local user override priority, recoverable negative caching, candidate provider gates. No every-provider fan-out. Use existing transport boundary; no arbitrary renderer URLs.
- M4 **Artwork and collections:** independent poster/backdrop/episode still retry; preserve chosen images, verify identity, use local video thumbnail fallback; establish collection and edition relationships with no duplication. Candidate images require allowed host, safe MIME/size and rights handling at transport/store boundary.
- M5 **Persistence and repair:** versioned transactional migration with rollback, dry-run diagnostics, resumable incremental repair, manual Fix Match locks, cached offline metadata. Keep file IDs and profile state unchanged. Stop Scan immediately cancels scheduling, signals native work and preserves existing 15-minute automatic scan cooldown; profile switch drains writes. Never restart a stopped scan.
- M6 **Integration:** shadow evaluation against current engine, then staged opt-in internal routing, compare actual results, switch defaults only after regression and installed acceptance. No new UI or layout required for scaffold. Existing routes remain fallback until evidence supports retirement.
- M7 **Parity evaluation:** benchmark Plex and DK using the same legally available test media and filenames, record known expected IDs/episodes/artwork. Test historical, obscure, foreign-language, remakes, collections, outages, manual corrections and 35k-file load on low-memory hardware. Publish measured match precision, recall, artwork coverage, repair success, latency, request counts and peak memory internally. No claim of parity until measured; no arbitrary completion percentages.

## Acceptance
Run node --test or directly run node desktop/tests/metadata-engine.test.cjs (standalone assert suite). M0 tests are synthetic, not provider/network or installed acceptance. Future gates: no wrong positive matches in regression set; deterministic merging; no loss of manual fixes, playback data or library identities; no duplicate entries; no compulsory user setup; cancellation and retry correctness; no mass refresh without explicit command; measurable improvement versus existing baseline. Existing source and shipped runtime must be reconciled using the established standalone packaging process, with dependency closure, source tests and local verification. No automatic release or advertising.

## M2/M3.1 shadow adapter checkpoint — 11 December 2026

Added `desktop/metadata/adapters.cjs`: normalises Cinemeta movie/series and TVmaze series/episode responses, preserves Unicode titles, validates IMDb/TVmaze identities, rejects conflicting or unlinked candidates, requires exact title/year or explicit identity evidence, and supports conservative reconciliation via the existing engine. No title-only auto-match and no unsupported episode ordering conversion. 22 synthetic adapter checks passed. These adapters are still shadow-only; no live routing, external requests, candidate activation or data writes. A single exact title/year result is a candidate, not proof of identity; installed benchmark and migration gates remain mandatory. Next: provider scheduling/cancellation and shadow evaluation over actual existing records.

## M1.2/M3.2 scheduler and episode aggregation — 11 December 2026

Added bounded provider dispatch state machine (queue cap, per-provider pacing, one in-flight job per provider, global concurrency cap, duplicate suppression, retry backoff, maximum three attempts, cancellation and late-result discard). Active cancellation returns IDs for the future transport adapter to abort; active slots remain reserved until completion. This is not yet connected to live Stop Scan or IPC. Added Cinemeta episode adapter with verified series ID, exact aired coordinates, optional exact composite video ID, placeholder/ambiguity rejection and TVmaze field-level reconciliation. 20 scheduler and 8 episode synthetic checks passed. Actual provider access, rights, live cancellation and installed shadow benchmark pending.

## M1.3 cancellable transport runner — 11 December 2026

New runner wraps the scheduler with an injected approved transport, duplicate-promise sharing, per-attempt timeout signals, batch cancellation, late-result discard, bounded dispatch and teardown. Active slots stay reserved until the transport settles even after cancellation or timeout; transport must honour AbortSignal. 16 asynchronous synthetic checks with deterministic timers and mock transport passed. No live network, renderer IPC or Stop Scan integration yet. Next: bind approved existing transport endpoints and run shadow comparison, never arbitrary URL fetching.

## M1.4 approved endpoint binding — 11 December 2026

Typed Cinemeta IMDb movie/series and TVmaze series/episode keys now map to existing approved HTTPS endpoints. The central runner has an internal native host factory using the existing request boundary with AbortSignal propagation and a single six-second HTTP deadline across redirects and reads. User cancellation returns 499 without creating a provider cooldown; concurrent successful requests no longer clear a newer active cooldown. 17 endpoint checks passed with injected transport; no actual provider fetch or live scan/IPC activation. The factory is available for controlled shadow evaluation; existing library default remains unchanged. Next: explicit bounded shadow benchmark and Stop Scan wiring before default migration.

## M6.1 explicit read-only shadow benchmark — 11 December 2026

Native internal compareMetadataShadow entry point compares up to 32 supplied normalised records with existing IDs, using the approved central runner. Reports matching/conflicting/unmatched identities, candidate missing-field coverage, locked fields and differing populated values, without returning names/paths or writing library data. Per-run provider requests shared by typed key, cancellation stops remaining records. 13 synthetic checks passed. No actual dataset/provider measurement yet; no title search for records without IDs, no persistent repair, no automatic activation. Existing library records must be mapped to the canonical structure before controlled installed testing.

## M2.1 unidentified-media discovery — 11 December 2026

Typed Cinemeta film/series title search and TVmaze series search use existing approved native HTTP routes. Exact normalised title and year, explicit provider kind and corroborated cross-ID evidence distinguish remakes and ambiguous candidates. Bounded results, path rejection, array response validation and shadow candidate counts; no candidate IDs or metadata written. Episodes without IDs report parent-series candidates only. 16 synthetic checks passed. Existing-ID comparison remains active within explicit shadow invocation; no automatic scan or live provider test.

## M6.2 actual library record shape mapping — 11 December 2026

Read-only adapter maps current native movie/TV entry, hierarchy and artwork snapshots to canonical metadata records. Separates episode and series identifiers, excludes hidden/missing/unavailable records, retains manual locks (including empty fields), prefers explicit manual identity, rejects conflicting automatic IDs, omits paths/history, and remaps bounded benchmark results to original input indices. Internal compareLibraryMetadataShadow factory accepts these snapshots; no renderer invocation or live IndexedDB sampling yet. 19 synthetic checks passed. Existing artwork represented as presence only; no artwork download or write. Next: explicit read-only IndexedDB sampling and actual benchmark.

## 1.383.0 — Explicit library benchmark and merge guards

Maintainer-only renderer entry point `await window.DKRunMetadataBenchmark({offset:0,limit:32,kind:null})` snapshots selected current entry/hierarchy/art records in a readonly IndexedDB transaction; sends bounded projected data without file paths, artwork bytes or history to native IPC; comparison is restricted to active profile/library, cancels on Stop Scan, scan start, profile switch, Player priority, window destruction or two-minute deadline. `window.DKCancelMetadataBenchmark()` cancels explicitly. No automatic invocation or layout change. Added cross-provider secondary-ID conflict and disabled-provider rejection, existing artwork presence protection, bounded eight-key response cache. 10 synthetic projection/merge checks passed; actual IndexedDB, Electron IPC, live providers and installed benchmark not yet executed. Persistent canonical store and default migration remain gated.

## 1.384.0 — M5.1 canonical provider cache

Explicit internal singleton store under userData/dk-metadata-canonical-v1; schema 1, verified exact identities with episode order, sanitised Cinemeta/TVmaze observations, 128 entries, 4 Mi-character limit, 24-hour TTL, serial updates, valid previous snapshot backup and corrupt-primary recovery. Refuses overwrite if both snapshots invalid. Atomic private files, fsync and no-follow reads; 16 mock checks. Filesystem test added but not executed. No automatic persistence or provider rights activation, no catalogue/history migration. This is a bounded cache foundation, not the full unified catalogue.

### 1.384.0 follow-up — Linux cache qualification and episode evidence

The canonical filesystem and store checks passed on Linux using real temporary
directories. In the read-only comparison, a TVmaze result explicitly naming a
different series or episode is now a conflict, not an ordinary miss. It blocks
proposed fills, including artwork, even if another provider returned a match.
Absent data still permits a verified provider to fill gaps. Cinemeta no longer
treats null, blank or other coerced season coordinates as season-zero specials.
All 13 metadata test files passed. This is a correction and qualification of the
existing comparison/cache batch, not a separate numbered build. No current scan
routing, library data, layout, installed or public package changed. Plex parity
and real-library accuracy are not yet measured.

## 1.385.0 — Coverage and provider outcomes
The read-only benchmark counts missing/fillable fields appropriate to the media
kind; episode coverage no longer counts series posters and titles. Manual locks
remain visible in the report. Aggregated per-provider outcomes distinguish a
successful response, an explicit not-found response, a service failure and a
cancellation. Each dispatched lookup is counted once, even when several records
reuse its response. No record titles, IDs or URLs are added to the report.

## 1.386.0 — Cross-provider identifiers
Read-only benchmark resolves an IMDb-only series/episode through TVmaze's documented lookup endpoint and a TVmaze-only record through its explicit IMDb external ID. Only same-host HTTPS redirects to a numeric show resource are accepted; no title-only cross-ID or automatic identity writes. Wrong IDs block fills; absent mappings do not. Existing episode ordering rules remain. 64 isolated JavaScript checks passed, including 18 new cross-ID checks. Native URL and large-wave tests added; actual Node execution, live providers, installed testing and Plex parity remain unverified. Reference: https://www.tvmaze.com/api (show lookup).

## 1.387.0 — Batch efficiency and atomic canonical transactions
Separate six-entry shared series LRU and two-entry leaf response LRU preserve the eight-response memory bound; aggregate cache hits/evictions are reported without IDs. A 12-episode fixture uses 14 dispatches and 22 cache hits. Rejected transports are counted as unavailable. Canonical putMany/getMany stage up to 32 exact records, reject duplicate/oversized/conflicting batches before writing, retain one backup and one atomic primary commit, evict only older records and respect cancellation/expiry. No automatic cache writes or migration. 59 simulated metadata checks passed, including 14 new batch checks; actual filesystem batch and installed/live tests remain pending.

## 1.388.0 — Public fixture qualification
Maintainer-only command `node maintenance/metadata_fixture_benchmark.cjs` runs five known public film/TV fixtures, including the two Casino Royale films and an aired episode. Typed endpoint adapter and bounded scheduler, 90-second batch deadline, capped responses, a single narrow TVmaze redirect and no arbitrary URL input, credentials, library reads or writes. Distinguishes identity/expected-field conflict from outages or incomplete evidence; outputs aggregate outcomes, not provider payloads. 8 mocked fixture checks passed; live network execution and installed comparison remain pending. A fixture pass is not Plex parity.

## 1.390.0 — Explicit verified cache integration
Native-only warmCanonicalMetadata and previewCanonicalMetadata connect the bounded shadow runner and persistent canonical store. Warm stores verified provider observations only, deduplicates exact identities, skips unverified candidates, refuses conflicting/incomplete provider runs and respects cancellation. Offline preview uses exact cache keys and reports fillable fields with manual locks honoured; no library writes or history, no automatic invocation or renderer IPC. Added runtime override for cache-bridge.cjs. 15 simulated bridge checks passed; live provider, disk and installed qualification pending. No Plex parity claim.

## 1.391.0 — Snapshot-guarded repair planning
Native-only prepareCanonicalRepairs maps existing library snapshots and reads exact cached provider evidence. Produces opaque in-memory plans for missing metadata fields only (not title, year or identity); manual locks, populated fields and existing artwork are preserved. Materialization rechecks identity, coordinates, order, fields and locks against a fresh snapshot and returns an isolated canonical patch with provenance. No actual database writes, artwork download, new IPC or scan activation; future database commit must independently guard the row. 17 simulated repair checks passed. Runtime override registered; actual library transaction and installed qualification pending.

## 1.392.0 — Guarded movie catalogue transaction boundary
Added explicit local prepareCanonicalMovieSnapshot/commitCanonicalMovieRepair in the existing IndexedDB store. Single-use five-minute local token binds source stamp and projected snapshot, rechecks live row/art in one readwrite transaction, preserves current playback/profile fields and only fills missing description, genres, cast, directors, runtime and rating. No title, identifier, artwork, episode or collection writes. Native plans expire after five minutes. No new IPC or automatic caller; connecting the native evidence materialization to this transaction and real IndexedDB qualification remain outstanding. 14 isolated mocked transaction checks passed, including stale snapshot, cancellation and abort. No default migration.

## 1.393.0 — Explicit end-to-end movie repair route
Maintainer-only renderer command `await window.DKRunMovieMetadataRepair({offset:0,limit:8,refresh:false,apply:false})` defaults to a read-only cache preview. Explicit refresh warms verified provider cache; explicit apply commits missing movie detail fields using original local snapshot tokens and guarded transactions. Native IPC is library/active-profile scoped, bounded to eight movies and 256 KiB, shares benchmark cancellation/timeout, rejects conflicting or inconclusive refreshes, returns only supported provider-derived fields. Renderer reports only statuses and field names; partial cancellation reports prior committed rows. No automatic invocation or user-facing layout changes. Artwork, episode, identity and collection writes remain gated. 8 isolated bridge checks passed; actual Electron/IndexedDB, provider and installed qualification pending.

## 1.422.0 — Guarded episode detail repair route

`await window.DKRunEpisodeMetadataRepair({offset:0,limit:8,refresh:false,apply:false})` defaults to cache preview. Explicit refresh/apply uses the shared cancellable native job, exact parent series identity and aired episode coordinates, five-minute one-use local source/series snapshot and atomic current-row transaction. Only missing episode description/runtime accepted from Cinemeta or TVmaze; existing episode details, locks, manual matches, alternate order, titles, artwork and playback/profile history protected. No automatic scan integration or mass refresh. Isolated fixture checks; live providers and installed IndexedDB pending.

## 1.423.0 — Missing episode-name repair

Existing explicit guarded episode route can additionally fill a genuinely blank episode title using verified provider evidence. Never replace a populated title or manual lock; reject generic Episode N placeholders and malformed provider-specific parent IDs. Preserve explicit episode ordering in projected snapshots. No automatic invocation or catalogue-wide migration. Installed qualification pending.
