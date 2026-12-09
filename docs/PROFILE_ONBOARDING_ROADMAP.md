# Profile avatar collection and personalised Discovery
Owner direction 2026-12-09. ROADMAP ONLY; do not claim implementation or installation.

## Visual asset queue
Use the existing approved Profiles cat artwork at docs/assets/local-utility-art/profiles.webp as the authoritative visual reference, and the owner’s 09:32 Windows screenshot for the shared black glass tile style. Each animal is a separate square image, never a contact sheet or combined collage. Match frame thickness, corner radius, optical glass depth, monochrome black background, subject scale and lighting of the original artwork. No coloured backgrounds, metallic solid sculptures, captions, or labels in art. Preserve the cat unchanged. Eyes open naturally unless separately approved. Generate one animal at a time and obtain approval before repository integration; do not reintroduce rejected iterations.

| Animal | State |
|---|---|
| Cat | Existing approved asset, preserve exact file |
| Fox | Latest open-eye candidate generated; owner requested subsequent animals in same style. Earlier full-body, metal-looking and closed-eye candidates rejected. Confirm exact final artwork before publishing. Megan's existing preset:fox is the target, not her profile data. |
| Elephant | Individual candidate generated this turn; approval and publishing pending |
| Donkey | Next individual candidate |
| Snake | Queued |
| Cow | Queued |
| Fish | Queued |
| Bear | Queued |
| Other optional animals | Proposed: dog, rabbit, horse, owl, wolf, lion, tiger, panda, penguin, deer, squirrel, raccoon, turtle, frog, dolphin, sheep, goat, duck, eagle and octopus. Generate separately only when authorised. |

Latest chat artwork references (not GitHub assets): open-eye fox file_000000000584822f83c56f777cab9170 (a_polished_3d_glass_icon_in_the_exact_same_gloss.png); elephant file_000000007354822f859622ff5e07aca8 (a_highly_detailed_glossy_glass_black_chrome_app.png). These IDs are continuation breadcrumbs, not proof of future file accessibility. Preserve originals if available; otherwise ask for the approved originals rather than silently replacing them.

## Existing foundations checked
- docs/profile-avatars.js: existing preset registry, shared avatar source function, cat uses local artwork; fox still uses coloured SVG. Custom JPEG support remains.
- docs/profiles.js: existing create/edit workflow and avatar choice rendering; profile switching, default and deletion preserved.
- docs/profile-context.js: profile-keyed storage namespace; owner legacy keys preserved.
- docs/discover-taste.js: era and genre settings, weighted random external suggestions. It currently defaults to 80s/early90s and even the any-year setting favours pre-2000 titles 97% of the time. This is not neutral all-era discovery; new profiles must not inherit Derek's historical taste defaults. Do not overwrite any existing explicit preference.

## Onboarding delivery groups
| Group | Proposed implementation and acceptance |
|---|---|
| PR01 | Add approved image assets and stable avatar registry. Existing preset:fox maps to approved fox image; new animal IDs persist. Same picker in Add and Edit, keyboard/touch grid, preview, cancel/save, custom uploads preserved. No changes to cat, home geometry or live-tile behaviour. |
| PR02 | New-profile optional welcome wizard after name/avatar creation: choose favourite films AND TV series using local catalogue search, genre and era preferences, select several titles, skip, back, finish. Use real title/year/series identities; never confuse remakes or episodes. Default all eras and genres unless explicitly selected. No mandatory sign-in, account, API key, external download or network access. |
| PR03 | Local profile-specific seed storage (versioned, bounded, validated), reset/edit taste from existing profile settings; preserve old profiles, history, favourites, default selection and uploaded avatars. Save atomically; cancelled wizard leaves a valid usable profile. |
| PR04 | Rank local catalogue from seeds using metadata features: genres, keywords, cast, director, series, decade and other available fields. Use sparse weighted similarity to avoid all-pairs matrices; deduplicate editions and TV series; diversify results, neutral fallback on sparse metadata. Keep inference local, bounded/cached and defer expensive work during playback. |
| PR05 | Optional profile-local feedback: explicit likes/dislikes, favourites, viewing history as separate signals. User can edit/reset their recommendation preferences. No telemetry, cross-profile history sharing, accounts or external model calls. |
| PR06 | Connect the same ranker to existing Discover candidates and existing controls, without redesigning Windows or Library. Respect local/external labels; do not claim external availability without evidence. Continue Watching remains only unfinished started media; Up Next episode handoff remains strict same-series order. |
| PR07 | Verify cold-start, skipped onboarding, duplicate title/year matching, missing metadata, two isolated profiles, edit/cancel, reset, offline use, 35k-video catalogue performance and no playback regression. Standalone candidate must contain all implemented assets/dependencies and launch without first-run downloads. |

## Upstream candidate review (2026-12-09)
- https://github.com/stanleyfok/content-based-recommender — MIT; JS TF-IDF/cosine similarity, useful reference, depends on NLP tooling, older package; do not adopt all-pairs similarity on a large collection without profiling. https://www.npmjs.com/package/content-based-recommender
- https://github.com/gorse-io/gorse — Apache-2.0; larger Go recommendation system with item/tag similarity, collaborative filtering and feedback/ranking. https://gorse.io/docs/concepts/recommenders/item-to-item . Architectural reference or later reviewed private bundled engine; do not add a database/service now.
- https://github.com/lenskit/lenskit — MIT; algorithm/evaluation reference, not selected as runtime.
Recommendation (maintainer proposal, not owner-approved dependency): extend existing JS scoring and local profile infrastructure first; evaluate reusable permissively licensed algorithms with fixed versions and complete dependency/licence inventory. No external datasets, heavy ML, remote inference or additional service unless justified and authorised. No third-party code integrated by this documentation update.

## Protection and sequencing
VLC parity remains a separate urgent workstream. Build only on explicit request; stop immediately when told. Preserve approved Windows screen, Library, startup, seek/volume placement and navigation. No automatic builds, local updates, public release or advertisement. Avatar work is individually approved, not a permission to regenerate the rest of the UI.

## Avatar delivery — owner approval 2026-12-09
PR01 source implementation: approved open-eye fox and elephant images resized/padded to individual 144×144 WebP assets, verified Git blob hashes, existing shared registry now maps preset:fox to the new fox and accepts preset:elephant. Cat, legacy choices, profile IDs and custom photos unchanged. The runtime override manifest publishes these assets and registry together with native validation. Local profile editor and active-profile icon verification pending. Next individual image remains donkey; do not generate other animals without request.
