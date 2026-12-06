# Universal format engineering intake

**Policy: Every era. Every Format. One Player.** All discovered media technologies remain on the roadmap, including proprietary, undocumented, obsolete and experimental formats. The standard integrated DK Media Window installation is the target; users should not need external players or codec packs.

The [permanent registry](UNIVERSAL_FORMAT_REGISTRY.json) is a seed catalogue, not an exhaustive finite list. It contains 531 named families and research targets. Actual runtime inventories contribute every enumerated codec, encoder, decoder, demuxer and muxer via the audit below. Existing coverage must be assessed rather than assumed missing or verified.

## For each newly encountered format, recording device, profile or variant

1. Assign a stable registry ID, manufacturer/model, era, known names/extensions, signatures and representative samples with provenance. Preserve the existing parent family. For unknown names use a stable provisional ID.
2. Identify the container and stream structure, compression, pixel/sample layout, timing, metadata, encryption/key requirements and sidecars independently.
3. Record existing open-source implementations, specifications, SDKs, patent/licensing and source availability as implementation or distribution considerations, never as grounds for silently dropping a research target.
4. Where no decoder exists, scaffold an independent implementation: bounded signature detection, parser, decoder, synthetic and authentic fixtures, error handling, resource limits, and integration with the normal player. Do not execute arbitrary historical application code simply to render media.
5. Treat encoders and conversion separately; where the original specification supports them, investigate independent implementations too.
6. Verify actual integrated playback, audio/video timing, seeking, profiles, colour/bit-depth, malformed input handling and file-preservation. Link evidence. Never promote an inventory listing to verified playback.

## Audit every native runtime

Run against the actual private FFmpeg executable and libraries (or a trusted maintainer candidate):

```sh
python3 maintenance/audit_universal_formats.py \
  --ffmpeg /path/to/bin/ffmpeg \
  --libdir /path/to/lib \
  --output format-inventory-first.json
```

For each later inventory, pass `--previous format-inventory-first.json` and a new output name. The cumulative inventory preserves identifiers even if a future backend loses them. Review missing historical and required capabilities, then retain the audit with the engineering record. This audit does not install or alter a runtime. Add new independent decoder inventories as they are integrated.

## No silent exclusions

Keep unresolved formats as explicit work, including obscure camera generations, unsupported profiles and unknown recording structures. Record blockers and the next experiment. Encrypted media may require authorized keys; missing or corrupt original data may be unrecoverable. These constraints must be recorded accurately, not used to pretend decoding has succeeded. No finite seed catalogue can name undiscovered formats; the intake process is mandatory for every discovery.


## Pinned discovery catalog and permanent backward compatibility

[Discovery catalog](UNIVERSAL_FORMAT_DISCOVERY.json) retains all extracted codec descriptors, encoder/decoder declarations, muxer/demuxer declarations, protocol declarations and PRONOM V125 format identifiers. PRONOM includes unrelated documents and other digital objects; triage rather than claim they are media codecs. Each snapshot records source revision and blob hash. Merge later JSON snapshots with `python3 maintenance/merge_format_discovery.py previous.json incoming.json merged.json`; preserve previous assessment and historical names. Research sources for future import include Library of Congress Sustainability of Digital Formats (https://www.loc.gov/preservation/digital/formats/), MediaInfo and NihAV. Every new format, device generation and lost profile remains a target. Preserve working historical playback and metadata through upgrades using regression fixtures and actual packaged playback evidence. Media recovery is read-only against authorized originals or images; unknown formats and incomplete samples remain research targets.
