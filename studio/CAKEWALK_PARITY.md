# Full Cakewalk / SONAR-class DAW and film scoring
Independent implementation of the entire useful workflow, not merely a few audio effects. Proprietary Cakewalk code, assets and bundled plugins are not assumed available. Research original Cakewalk, SONAR Platinum and later versions; maintain a version-specific feature inventory.
| ID | Target | Acceptance |
|---|---|---|
| DAW-01 | Tracks, buses, console, folders, templates, screensets | project routing round-trip |
| DAW-02 | Multitrack recording, takes, comping, punch, loop, nondestructive edits, stretch, fades | sample-accurate recording/export |
| DAW-03 | MIDI, piano roll, step sequencer, drum maps, event list, quantization, humanization, MPE, SysEx | MIDI round-trip |
| DAW-04 | Instruments, samples, samplers, synths, articulation maps, notation, orchestral templates | playable/exportable arrangement |
| DAW-05 | VST3, CLAP, LV2, LADSPA, historic VST2/DirectX research, automation, freeze/bounce, latency compensation, sidechains | latency/crash isolation |
| DAW-06 | Tempo/meter, markers, arrangement, chords, pitch/time editing | timing fixtures |
| DAW-07 | Locked picture, SMPTE, spotting, hit points, cue sheets, tempo fitting, conductor/click tracks, streamers/punches, orchestral mockups, reconform, stems | frame-accurate picture sync |
| DAW-08 | ADR, Foley, sound design, surround, immersive delivery, loudness/mastering | reference stems and levels |
| DAW-09 | Legacy WRK/CWP/CWB import research, MIDI/SMF, WAV/BWF, AAF/OMF, MusicXML, SF2/SFZ | preserve originals, report unsupported data |
| DAW-10 | ALSA, PipeWire/JACK, ASIO on future Windows port | latency, xruns, clock drift, hotplug |
| DAW-11 | USB/Thunderbolt/PCIe/network audio interfaces, mic preamps, instrument Hi-Z, line inputs, mixers, DI, headphones/monitors | actual device I/O |
| DAW-12 | ADAT, S/PDIF, AES3, word clock, MADI, Dante/AES67 where supported | clock and channel mapping |
| DAW-13 | MIDI keyboards, electronic drums, synths, sequencers, pedals, MIDI 1/2, USB/DIN, control surfaces, motorized faders via MCU/HUI/MIDI learn | bidirectional control |
| DAW-14 | Outboard effects, insert/return, round-trip latency compensation, direct monitoring where supported | loopback calibration |
| DAW-15 | Focusrite, MOTU, RME, Universal Audio, PreSonus, Steinberg, Audient, Behringer, Tascam, SSL, Avid, Allen & Heath, Yamaha, Roland, Korg, Akai, NI, Arturia, Mackie and historic equipment | exact model/firmware/OS/driver/transport register |
| DAW-16 | Offline projects, autosave, recovery, portable sessions, stems/MIDI export | reopen on fresh install |
Research Ardour, Qtractor, MusE, JACK, PipeWire, ALSA, PortAudio, RtAudio, RtMidi, JUCE, iPlug2, LV2, CLAP, VST3 SDK, FluidSynth, SFZ engines, Rubber Band, libsndfile, MuseScore/MusicXML. Review licenses and driver support before reuse; no blanket device claims. Phantom power and gain are hardware capabilities, controllable only on supported devices.
