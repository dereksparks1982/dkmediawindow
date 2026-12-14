#!/usr/bin/env python3
"""Continuous optical playback through the complete upstream Python libVLC binding.
Linux X11 child drawable; no separate VLC GUI, no renderer-supplied media options.
"""
import ctypes as C
import json
import math
import os
import stat
from pathlib import Path
import sys
import time
from urllib.parse import quote

OUT = os.fdopen(os.dup(1), "w", encoding="utf-8", buffering=1)
os.dup2(2, 1)
XID = C.c_ulong
U = C.c_uint
I = C.c_int
P = C.c_void_p

ADJUST_RANGES = {"contrast": (1, 0, 2, 1), "brightness": (2, 0, 2, 1),
                 "hue": (3, -180, 180, 0), "saturation": (4, 0, 3, 1),
                 "gamma": (5, 0.1, 10, 1)}

def disc_adjust(player, requested, action, value):
    if action == "adjust-reset":
        requested = {"enabled": False, **{k: row[3] for k, row in ADJUST_RANGES.items()}}
    elif action == "adjust":
        if type(value) is not dict or set(value) != {"enabled", *ADJUST_RANGES} or type(value["enabled"]) is not bool:
            raise RuntimeError("Invalid optical image adjustment")
        for key, (_, low, high, _) in ADJUST_RANGES.items():
            v = value[key]
            if type(v) not in (int, float) or not math.isfinite(v) or not low <= v <= high:
                raise RuntimeError("Invalid optical image adjustment: " + key)
        requested = dict(value)
    else:
        raise RuntimeError("Unsupported optical image adjustment")
    # VLC 3 uses float options for all five parameters. Enable is integer.
    for key, (option, _, _, _) in ADJUST_RANGES.items():
        player.video_set_adjust_float(option, requested[key])
    player.video_set_adjust_int(0, int(requested["enabled"]))
    return requested

class Surface:
    def __init__(self, parent):
        self.x = C.CDLL("libX11.so.6")
        self.display = None
        self.window = 0
        self.parent = parent
        def bind(name, result, *args):
            fn = getattr(self.x, name)
            fn.restype, fn.argtypes = result, args
            return fn
        init = bind("XInitThreads", I)
        if not init():
            raise RuntimeError("X11 thread initialization failed")
        op = bind("XOpenDisplay", P, C.c_char_p)
        self.close_display = bind("XCloseDisplay", I, P)
        self.geometry = bind("XGetGeometry", I, P, XID, C.POINTER(XID),
                             C.POINTER(I), C.POINTER(I), C.POINTER(U),
                             C.POINTER(U), C.POINTER(U), C.POINTER(U))
        create = bind("XCreateSimpleWindow", XID, P, XID, I, I, U, U, U, XID, XID)
        self.move = bind("XMoveResizeWindow", I, P, XID, I, I, U, U)
        self.map = bind("XMapRaised", I, P, XID)
        self.sync = bind("XSync", I, P, I)
        self.destroy = bind("XDestroyWindow", I, P, XID)
        self.display = op(None)
        if not self.display:
            raise RuntimeError("Cannot open the X11 display")
        try:
            self.size()
            self.window = create(self.display, parent, 0, 0, 1, 1, 0, 0, 0)
            if not self.window:
                raise RuntimeError("Cannot create native child drawable")
        except Exception:
            self.close()
            raise
        self.last = None

    def size(self):
        root, x, y, w, h, border, depth = XID(), I(), I(), U(), U(), U(), U()
        if not self.geometry(self.display, self.parent, C.byref(root), C.byref(x),
                             C.byref(y), C.byref(w), C.byref(h),
                             C.byref(border), C.byref(depth)):
            raise RuntimeError("Application drawable is unavailable")
        return w.value, h.value

    def place(self, rect):
        if not isinstance(rect, list) or len(rect) != 4 or any(
            type(v) not in (int, float) or not math.isfinite(v) for v in rect
        ):
            raise RuntimeError("Invalid native video rectangle")
        x, y, w, h = rect
        if not (0 <= x < 1 and 0 <= y < 1 and w > 0 and h > 0
                and x+w <= 1.00001 and y+h <= 1.00001):
            raise RuntimeError("Native video rectangle outside Player")
        pw, ph = self.size()
        px, py = round(pw*x), round(ph*y)
        actual = (px, py, min(pw-px, round(pw*w)), min(ph-py, round(ph*h)))
        if actual[2] < 80 or actual[3] < 45:
            raise RuntimeError("Native video area is too small")
        if actual != self.last:
            self.move(self.display, self.window, *actual)
            self.map(self.display, self.window)
            self.sync(self.display, 0)
            self.last = actual

    def close(self):
        if self.display:
            if self.window:
                self.destroy(self.display, self.window)
            self.close_display(self.display)
            self.display = None


class MemorySurface:
    """VLC 3 vmem output: one aligned picture, bounded latest-frame mailbox.
    Upstream vmem serialises Prepare/Display on its video output thread.
    Publish only at display time. The odd/even sequence guards torn reads.
    """
    def __init__(self, fd, width, height):
        import struct
        if sys.byteorder != "little" or not 16 <= width <= 1280 or not 16 <= height <= 720 or width % 8:
            raise RuntimeError("Unsupported memory surface dimensions")
        self.fd, self.width, self.height = fd, width, height
        self.length = width * height * 4
        if not stat.S_ISREG(os.fstat(fd).st_mode) or os.fstat(fd).st_size != 16 + self.length:
            raise RuntimeError("Invalid frame mailbox")
        self.buffer = C.create_string_buffer(self.length + 31)
        self.address = (C.addressof(self.buffer) + 31) & ~31
        # Keep a bounded view of the aligned LibVLC picture. pwrite can
        # consume this buffer directly without a per-frame Python bytes copy.
        self.pixels = (C.c_ubyte * self.length).from_address(self.address)
        self.pixel_view = memoryview(self.pixels).cast("B")
        self.sequence = 0
        self.pack = struct.Struct("<Q")
        self.failed = False
        self.callbacks = None

    def attach(self, vlc, player):
        @vlc.cb.VideoLockCb
        def lock(opaque, planes):
            planes[0] = self.address
            return None

        @vlc.cb.VideoUnlockCb
        def unlock(opaque, picture, planes):
            pass

        @vlc.cb.VideoDisplayCb
        def display(opaque, picture):
            if self.failed:
                return
            try:
                self.sequence += 2
                # Commit sequence last; consumer checks both reads of it.
                self.write(self.pack.pack(self.sequence - 1), 0)
                self.write(self.pixel_view, 16)
                self.write(self.pack.pack(self.sequence), 0)
            except Exception:
                self.failed = True

        self.callbacks = (lock, unlock, display)
        # The generated binding takes opaque callback pointer subclasses;
        # vlc.cb supplies the actual CFUNCTYPE signatures. Retain the
        # callable objects until player.release() and cast only at the ABI.
        player.video_set_callbacks(C.cast(lock, vlc.VideoLockCb),
                                   C.cast(unlock, vlc.VideoUnlockCb),
                                   C.cast(display, vlc.VideoDisplayCb), None)
        player.video_set_format("RV32", self.width, self.height, self.width * 4)

    def write(self, data, offset):
        view = memoryview(data)
        while view:
            written = os.pwrite(self.fd, view, offset)
            if written <= 0:
                raise RuntimeError("Frame mailbox write failed")
            offset += written
            view = view[written:]

    def place(self, rect):
        if self.failed:
            raise RuntimeError("Native video frame output failed")

    def close(self):
        self.callbacks = None
        self.pixel_view.release()
        self.pixels = None


def track_options(rows):
    result = []
    seen = set()
    for ident, label in (rows or []):
        if type(ident) is not int or not -1 <= ident <= 2147483647 or ident in seen:
            continue
        if isinstance(label, bytes):
            label = label.decode("utf-8", errors="replace")
        label = " ".join(str(label or "").split())[:100]
        result.append({"id": ident, "label": label or ("Disabled" if ident == -1 else "Track " + str(ident))})
        seen.add(ident)
        if len(result) >= 48:
            break
    return result

def device_id(value):
    if isinstance(value, bytes):
        try:
            value = value.decode("utf-8")
        except UnicodeDecodeError:
            return None
    if not isinstance(value, str) or not value or len(value.encode("utf-8")) > 256:
        return None
    if any(ord(ch) < 32 or 127 <= ord(ch) <= 159 for ch in value):
        return None
    return value

def disc_audio_devices(vlc, player):
    head = player.audio_output_device_enum()
    rows, seen = [], set()
    try:
        node = head
        for _ in range(128):
            if not node or len(rows) >= 32:
                break
            item = node.contents
            ident = device_id(item.device)
            if ident is not None and ident not in seen:
                label = (item.description or b"").decode("utf-8", errors="replace")
                label = " ".join(label.split())[:120] or ident[:120]
                rows.append({"id": ident, "label": label})
                seen.add(ident)
            node = item.next
    finally:
        if head:
            vlc.libvlc_audio_output_device_list_release(head)
    return rows

def disc_equalizer_presets(vlc):
    rows = []
    for index in range(min(64, vlc.libvlc_audio_equalizer_get_preset_count())):
        name = vlc.libvlc_audio_equalizer_get_preset_name(index)
        if name:
            label = " ".join(name.decode("utf-8", errors="replace").split())[:100]
            if label:
                rows.append({"id": index, "label": label})
    return rows

def disc_equalizer_frequencies(vlc):
    count = vlc.libvlc_audio_equalizer_get_band_count()
    if not 1 <= count <= 32:
        return []
    values = [vlc.libvlc_audio_equalizer_get_band_frequency(i) for i in range(count)]
    return values if all(math.isfinite(v) and 0 < v <= 100000 for v in values) else []

def equalizer_gain(value):
    return type(value) in (int, float) and math.isfinite(value) and -20 <= value <= 20

def equalizer_values(vlc, eq, count):
    preamp = vlc.libvlc_audio_equalizer_get_preamp(eq)
    bands = [vlc.libvlc_audio_equalizer_get_amp_at_index(eq, i) for i in range(count)]
    if not equalizer_gain(preamp) or not all(equalizer_gain(v) for v in bands):
        raise RuntimeError("Invalid native equalizer values")
    return {"preamp": preamp, "bands": bands}

def apply_custom_equalizer(vlc, player, value, frequencies):
    if not isinstance(value, dict) or not frequencies or not equalizer_gain(value.get("preamp")):
        raise RuntimeError("Invalid custom equalizer")
    bands = value.get("bands")
    if not isinstance(bands, list) or len(bands) != len(frequencies) or not all(equalizer_gain(v) for v in bands):
        raise RuntimeError("Invalid custom equalizer bands")
    eq = vlc.libvlc_audio_equalizer_new()
    if not eq:
        raise RuntimeError("Cannot create custom equalizer")
    try:
        if vlc.libvlc_audio_equalizer_set_preamp(eq, value["preamp"]) != 0:
            raise RuntimeError("Equalizer preamp rejected")
        for index, gain in enumerate(bands):
            if vlc.libvlc_audio_equalizer_set_amp_at_index(eq, gain, index) != 0:
                raise RuntimeError("Equalizer band rejected")
        applied = equalizer_values(vlc, eq, len(frequencies))
        if player.set_equalizer(eq) != 0:
            raise RuntimeError("Disc output rejected custom equalizer")
        return applied
    finally:
        vlc.libvlc_audio_equalizer_release(eq)

# The convenience generators in python-vlc do not release the native
# descriptions. Copy bounded records while the allocation is alive, then
# release exactly once using the original count, including truncated lists.
def disc_descriptions(vlc, player, chapter_title=None):
    chapters = chapter_title is not None
    record = vlc.ChapterDescription if chapters else vlc.TitleDescription
    pointer = C.POINTER(record)()
    if chapters:
        count = vlc.libvlc_media_player_get_full_chapter_descriptions(player, chapter_title, C.byref(pointer))
        release = vlc.libvlc_chapter_descriptions_release
    else:
        count = vlc.libvlc_media_player_get_full_title_descriptions(player, C.byref(pointer))
        release = vlc.libvlc_title_descriptions_release
    rows = []
    try:
        if count <= 0 or not pointer:
            return {"count": max(0, count), "rows": rows}
        array = C.cast(pointer, C.POINTER(C.POINTER(record)))
        for index in range(min(count, 64)):
            entry = array[index]
            if not entry:
                continue
            item = entry.contents
            label = " ".join((item.name or b"")[:96].decode("utf-8", errors="replace").split())[:64]
            row = {"id": index, "label": label, "duration": item.duration / 1000 if 0 <= item.duration <= 864000000 else None}
            if chapters:
                row["offset"] = item.time_offset / 1000 if 0 <= item.time_offset <= 864000000 else None
            else:
                row["flags"] = int(item.flags)
            rows.append(row)
        return {"count": min(count, 10000), "rows": rows}
    finally:
        if pointer and count >= 0:
            release(pointer, count)

# LibVLC 3's media-track ABI contains ONE union of three pointers.
# The pinned generated binding describes them as three successive fields.
# Keep the vendored binding intact, call its allocator/releaser, and cast
# the returned entries to the exact public LibVLC 3 layout here.
# https://videolan.videolan.me/vlc-3.0/structlibvlc__media__track__t.html
class MediaTrackData(C.Union):
    _fields_ = [("audio", P), ("video", P), ("subtitle", P)]

class MediaTrackABI(C.Structure):
    _fields_ = [("codec", C.c_uint32), ("original", C.c_uint32),
                ("id", I), ("type", I), ("profile", I), ("level", I),
                ("data", MediaTrackData), ("bitrate", U),
                ("language", C.c_char_p), ("description", C.c_char_p)]

def media_text(value, limit=160):
    if isinstance(value, bytes):
        value = value[:limit * 4].decode("utf-8", errors="replace")
    if not isinstance(value, str):
        return ""
    return " ".join(value.split())[:limit]

def media_positive(value, maximum):
    return value if type(value) is int and 0 < value <= maximum else None

def media_ratio(numerator, denominator, maximum):
    if not numerator or not denominator:
        return None
    value = numerator / denominator
    return round(value, 4) if 0 < value <= maximum else None

def media_fourcc(value):
    return "".join(chr(b) if 32 <= b <= 126 else "." for b in int(value).to_bytes(4, "little")) if value else ""

MEDIA_TAGS = ("Title", "Artist", "Album", "AlbumArtist", "Genre",
              "Date", "TrackNumber", "TrackTotal", "DiscNumber", "DiscTotal",
              "Director", "ShowName", "Season", "Episode", "Publisher",
              "Language", "Copyright", "EncodedBy")

def media_information(vlc, media):
    pointer = C.POINTER(vlc.MediaTrack)()
    count = vlc.libvlc_media_tracks_get(media, C.byref(pointer))
    rows = []
    try:
        if count and pointer:
            array = C.cast(pointer, C.POINTER(C.POINTER(MediaTrackABI)))
            for index in range(min(count, 24)):
                if not array[index]:
                    continue
                t = array[index].contents
                kind = {0: "audio", 1: "video", 2: "subtitle"}.get(t.type, "unknown")
                codec = media_text(vlc.libvlc_media_get_codec_description(vlc.TrackType(t.type), t.codec), 120) if kind != "unknown" and t.codec else ""
                row = {"id": int(t.id), "type": kind, "codec": codec,
                       "fourcc": media_fourcc(t.codec), "originalFourcc": media_fourcc(t.original),
                       "profile": t.profile if t.profile >= 0 else None,
                       "level": t.level if t.level >= 0 else None,
                       "bitrate": media_positive(t.bitrate, 4294967295),
                       "language": media_text(t.language, 40),
                       "description": media_text(t.description, 120)}
                if kind == "audio" and t.data.audio:
                    audio = C.cast(t.data.audio, C.POINTER(vlc.AudioTrack)).contents
                    row.update(channels=media_positive(audio.channels, 1024),
                               sampleRate=media_positive(audio.rate, 2000000))
                elif kind == "video" and t.data.video:
                    video = C.cast(t.data.video, C.POINTER(vlc.VideoTrack)).contents
                    row.update(width=media_positive(video.width, 65536),
                               height=media_positive(video.height, 65536),
                               frameRate=media_ratio(video.frame_rate_num, video.frame_rate_den, 10000),
                               pixelAspect=media_ratio(video.sar_num, video.sar_den, 1000))
                elif kind == "subtitle" and t.data.subtitle:
                    subtitle = C.cast(t.data.subtitle, C.POINTER(vlc.SubtitleTrack)).contents
                    row["encoding"] = media_text(subtitle.encoding, 64)
                rows.append(row)
    finally:
        if pointer:
            vlc.libvlc_media_tracks_release(C.cast(pointer, C.POINTER(C.POINTER(vlc.MediaTrack))), count)
    # Metadata is taken from the current media only, without requesting
    # artwork URLs, remote parsing or any external metadata service.
    tags = {}
    for key in MEDIA_TAGS:
        value = media_text(media.get_meta(getattr(vlc.Meta, key)), 160)
        if value:
            tags[key] = value
    return {"count": int(count), "tracks": rows, "tags": tags}

def media_info_matches(info, audio_only=False, video_only=False):
    tracks = info["tracks"]
    audio = any(t["type"] == "audio" and t.get("channels") and t.get("sampleRate") and t["fourcc"] for t in tracks)
    video = any(t["type"] == "video" and t.get("width") == 160 and t.get("height") == 90 and t["fourcc"] for t in tracks)
    return bool(video if video_only else audio and (audio_only or video))

DISC_COUNTERS = ("read_bytes", "demux_read_bytes", "demux_corrupted", "demux_discontinuity",
                 "decoded_video", "decoded_audio", "displayed_pictures", "lost_pictures",
                 "played_abuffers", "lost_abuffers")

def disc_statistics(vlc, media):
    stats = vlc.MediaStats()
    if not vlc.libvlc_media_get_stats(media, C.byref(stats)):
        return None
    result = {name: getattr(stats, name) if getattr(stats, name) >= 0 else None for name in DISC_COUNTERS}
    # LibVLC's input/demux rate is bytes per millisecond (not bits/sec).
    # Preserve its native units rather than imply measured display FPS.
    for name in ("input_bitrate", "demux_bitrate"):
        value = getattr(stats, name)
        result[name] = value if math.isfinite(value) and 0 <= value <= 1e9 else None
    return result

def disc_audio_channel(player):
    # libVLC 3 reports -1 when unavailable; do not guess a default.
    value = player.audio_get_channel()
    return value if type(value) is int and value in (1, 2, 3, 4, 5) else None

def reply(ok, result=None, error=None):
    OUT.write(json.dumps({"ok": ok, "result": result, "error": error},
                         separators=(",", ":"))+"\n")

def load_vlc():
    # The isolated worker imports only the pinned binding.
    sys.path.insert(0, str(Path(__file__).resolve().parent / "vendor" / "python-vlc"))
    import vlc
    version = vlc.libvlc_get_version().decode("utf-8", errors="replace")[:120]
    if not version.startswith("3."):
        raise RuntimeError("LibVLC 3.x runtime required")
    return vlc, version

def create_instance(vlc, audio_only=False):
    options = ["--ignore-config", "--no-video-title-show", "--no-metadata-network-access", "--no-interact"]
    if audio_only:
        options.append("--no-video")
    instance = vlc.Instance(*options)
    if not instance:
        raise RuntimeError("Cannot initialize LibVLC; check system plugins")
    return instance

def probe():
    instance = player = None
    try:
        vlc, version = load_vlc()
        instance = create_instance(vlc)
        player = instance.media_player_new()
        if not player:
            raise RuntimeError("Cannot create LibVLC player")
        # This is a core initialization check, not proof of optical plugins,
        # protected disc playback, Java/BD-J, or an X11 video surface.
        reply(True, {"version": version, "binding": vlc.__version__})
    except (Exception, SystemExit) as error:
        reply(False, error=str(error)[:240] or "Cannot load LibVLC")
    finally:
        if player:
            player.release()
        if instance:
            instance.release()

def inspect_fd():
    """Preparse a selected regular descriptor using only the private core."""
    instance = media = None
    try:
        root = (Path(__file__).resolve().parents[1] / "vlc-runtime").resolve(strict=True)
        if Path(os.environ.get("PYTHON_VLC_LIB_PATH", "/")).resolve() != root / "lib/libvlc.so.5" or Path(os.environ.get("VLC_PLUGIN_PATH", "/")).resolve() != root / "plugins":
            raise RuntimeError("Private LibVLC runtime required")
        if not stat.S_ISREG(os.fstat(3).st_mode):
            raise RuntimeError("Invalid inherited media descriptor")
        vlc, _ = load_vlc()
        instance = create_instance(vlc)
        media = instance.media_new_fd(3)
        if not media or media.parse_with_options(vlc.MediaParseFlag.local, 4000) != 0:
            raise RuntimeError("LibVLC could not begin local preparse")
        deadline = time.monotonic() + 5
        while time.monotonic() < deadline:
            status = media.get_parsed_status()
            if status == vlc.MediaParsedStatus.done:
                info = media_information(vlc, media)
                if not info["tracks"]:
                    raise RuntimeError("Native preparse returned no tracks")
                reply(True, info)
                return
            if status in (vlc.MediaParsedStatus.failed, vlc.MediaParsedStatus.skipped, vlc.MediaParsedStatus.timeout):
                raise RuntimeError("Native local preparse did not complete")
            time.sleep(.05)
        media.parse_stop()
        raise RuntimeError("Native local preparse timed out")
    except (Exception, SystemExit) as error:
        reply(False, error=str(error)[:240] or "Native local preparse failed")
    finally:
        if media:
            media.release()
        if instance:
            instance.release()

def main():
    surface = instance = player = media = None
    try:
        kind, source, xid = sys.argv[1:4]
        memory_output = kind == "file-frame"
        audio_only = kind == "file-audio"
        direct = kind in ("file-fd", "file-frame", "file-audio")
        if direct:
            if source != "3" or not stat.S_ISREG(os.fstat(3).st_mode):
                raise RuntimeError("Invalid inherited media descriptor")
            root = Path(__file__).resolve().parents[1] / "vlc-runtime"
            if Path(os.environ.get("PYTHON_VLC_LIB_PATH", "/")).resolve() != root.resolve() / "lib/libvlc.so.5":
                raise RuntimeError("Direct file playback requires private LibVLC")
        elif kind not in ("dvdnav", "bluray") or not os.path.isabs(source):
            raise RuntimeError("Invalid optical source")
        surface = None if audio_only else MemorySurface(4, int(sys.argv[4]), int(sys.argv[5])) if memory_output else Surface(int(xid))
        vlc, _ = load_vlc()
        instance = create_instance(vlc, audio_only)
        player = instance.media_player_new()
        if not player:
            raise RuntimeError("Cannot create LibVLC player")
        media = instance.media_new_fd(3) if direct else instance.media_new_location(kind+"://"+quote(source, safe="/"))
        if not media:
            raise RuntimeError("Cannot open optical source")
        if kind == "bluray":
            media.add_option(":bluray-menu")
        player.set_media(media)
        if memory_output:
            surface.attach(vlc, player)
        elif not audio_only:
            player.set_xwindow(surface.window)
        player.video_set_mouse_input(not direct)
        player.video_set_key_input(not direct)
        started = False
        loop_a = loop_b = loop_title = None
        loop_pending = None
        loop_note = ""
        devices = []
        current_device = None
        device_requested = None
        device_checked_at = 0.0
        eq_presets = []
        eq_selected = -1
        eq_frequencies = []
        eq_values = {"preamp": 0, "bands": []}
        adjustment = {"enabled": False, **{k: row[3] for k, row in ADJUST_RANGES.items()}}
        picture = {"aspect": "default", "crop": "default", "scale": "fit", "deinterlace": "off"}
        ratios = ("default", "4:3", "16:9", "16:10", "1:1", "5:4", "3:2", "21:9", "2.21:1", "2.35:1", "2.39:1")
        # Use integer ratio strings accepted by VLC's aspect/crop parsers.
        ratio_values = {"2.21:1": "221:100", "2.35:1": "235:100", "2.39:1": "239:100"}
        scales = {"fit": 0, "half": 0.5, "original": 1, "double": 2}
        deinterlace_modes = ("off", "discard", "blend", "mean", "bob", "linear", "x", "yadif", "yadif2x", "phosphor", "ivtc")
        nav = {"activate": vlc.NavigateMode.activate, "up": vlc.NavigateMode.up,
               "down": vlc.NavigateMode.down, "left": vlc.NavigateMode.left,
               "right": vlc.NavigateMode.right, "popup": vlc.NavigateMode.popup}
        for line in sys.stdin:
            if len(line) > 4096:
                break
            try:
                cmd = json.loads(line)
                action = cmd.get("action")
                extra = {}
                if direct and action in ("activate", "up", "down", "left", "right", "popup", "title"):
                    raise RuntimeError("Disc menu navigation is unavailable for files")
                if audio_only and action in ("frame-step", "video-track", "subtitle-track", "subtitle-delay", "aspect", "crop", "scale", "deinterlace", "adjust", "adjust-reset"):
                    raise RuntimeError("Video controls are unavailable during audio-only playback")
                if action == "close":
                    break
                if action == "start":
                    if started:
                        raise RuntimeError("Optical playback already started")
                    if surface:
                        surface.place(cmd.get("rect"))
                    if player.play() == -1:
                        raise RuntimeError("LibVLC could not begin optical playback")
                    started = True
                elif not started:
                    raise RuntimeError("Start optical playback first")
                elif action == "status":
                    if surface:
                        surface.place(cmd.get("rect"))
                    if loop_a is not None and ((not direct and player.get_title() != loop_title) or (player.get_state() in (vlc.State.Playing, vlc.State.Paused) and not player.is_seekable())):
                        loop_a = loop_b = loop_title = loop_pending = None
                        loop_note = "Repeat cleared after disc navigation"
                    if loop_b is not None and player.get_state() == vlc.State.Playing:
                        now = player.get_time()
                        if loop_pending is not None:
                            if loop_a - 1000 <= now < loop_b:
                                loop_pending = None
                            elif time.monotonic() - loop_pending >= 2:
                                loop_a = loop_b = loop_title = loop_pending = None
                                loop_note = "Disc did not return to the repeat range"
                        elif now >= loop_b:
                            player.set_time(loop_a)
                            loop_pending = time.monotonic()
                elif action in ("loop-a", "loop-b", "loop-clear"):
                    expected_title = cmd.get("expectedTitle")
                    if not direct and (type(expected_title) is not int or not 0 <= expected_title < 10000 or player.get_title() != expected_title):
                        raise RuntimeError("Disc title changed; select repeat again")
                    if action == "loop-clear":
                        loop_a = loop_b = loop_title = loop_pending = None
                        loop_note = ""
                    else:
                        now, length, title = player.get_time(), player.get_length(), 0 if direct else player.get_title()
                        if player.get_state() not in (vlc.State.Playing, vlc.State.Paused) or not player.is_seekable() or title < 0 or not 0 <= now < min(length, 86400000):
                            raise RuntimeError("Repeat markers require a seekable disc title")
                        if not direct and title != expected_title:
                            raise RuntimeError("Disc title changed; select repeat again")
                        if action == "loop-a":
                            loop_a, loop_title = now, title
                            loop_b = loop_pending = None
                            loop_note = ""
                        else:
                            if loop_a is None or title != loop_title or now - loop_a < 1000 or now > length - 500:
                                raise RuntimeError("Mark B at least one second after A, before the title ends")
                            if not direct and player.get_title() != expected_title:
                                raise RuntimeError("Disc title changed; select repeat again")
                            loop_b = now
                            player.set_time(loop_a)
                            loop_pending = time.monotonic()
                            loop_note = ""
                elif action == "jump":
                    expected_title = cmd.get("expectedTitle")
                    if not direct and (type(expected_title) is not int or not 0 <= expected_title < 10000 or player.get_title() != expected_title):
                        raise RuntimeError("Disc title changed; select seek again")
                    value = cmd.get("value")
                    now, length = player.get_time(), player.get_length()
                    if type(value) is not int or value not in (-60, -10, 10, 60) or not player.is_seekable() or not 0 <= now < length:
                        raise RuntimeError("Disc seek jump is unavailable")
                    target = max(0, min(length - 1, now + value * 1000))
                    if not direct and player.get_title() != expected_title:
                        raise RuntimeError("Disc title changed; select seek again")
                    loop_a = loop_b = loop_title = loop_pending = None
                    loop_note = ""
                    player.set_time(target)
                elif action == "disc-descriptions":
                    title = player.get_title()
                    extra["discDescriptions"] = {"title": title,
                        "titles": disc_descriptions(vlc, player),
                        "chapters": disc_descriptions(vlc, player, title) if title >= 0 else {"count": 0, "rows": []}}
                elif action == "disc-statistics":
                    extra["discStatistics"] = disc_statistics(vlc, media)
                    extra["mediaInformation"] = media_information(vlc, media)
                elif action == "pause":
                    if player.get_state() != vlc.State.Paused and not player.can_pause():
                        raise RuntimeError("Disc cannot pause at this position")
                    player.pause()
                elif action == "frame-step":
                    if player.get_state() != vlc.State.Paused:
                        raise RuntimeError("Pause the disc before stepping a frame")
                    player.next_frame()
                elif action == "rate":
                    value = cmd.get("value")
                    if type(value) not in (int, float) or value not in (0.25, 0.5, 0.75, 1, 1.25, 1.5, 2):
                        raise RuntimeError("Unsupported optical playback rate")
                    if player.set_rate(value) != 0:
                        raise RuntimeError("Disc rejected the playback rate")
                elif action in nav:
                    if action in ("activate", "popup"):
                        loop_a = loop_b = loop_title = loop_pending = None
                        loop_note = ""
                    player.navigate(nav[action])
                elif action == "previous":
                    loop_a = loop_b = loop_title = loop_pending = None
                    loop_note = ""
                    player.previous_chapter()
                elif action == "next":
                    loop_a = loop_b = loop_title = loop_pending = None
                    loop_note = ""
                    player.next_chapter()
                elif action in ("title", "chapter"):
                    value = cmd.get("value")
                    expected_title = cmd.get("expectedTitle")
                    if action == "chapter" and not direct:
                        if type(expected_title) is not int or not 0 <= expected_title < 10000 or player.get_title() != expected_title:
                            raise RuntimeError("Disc title changed; select its chapter again")
                    count = player.get_title_count() if action == "title" else player.get_chapter_count()
                    if type(value) is not int or not 0 <= value < min(count, 10000):
                        raise RuntimeError("Requested disc title or chapter is unavailable")
                    loop_a = loop_b = loop_title = loop_pending = None
                    loop_note = ""
                    if action == "title":
                        player.set_title(value)
                    else:
                        if not direct and player.get_title() != expected_title:
                            raise RuntimeError("Disc title changed; select its chapter again")
                        player.set_chapter(value)
                elif action == "seek":
                    expected_title = cmd.get("expectedTitle")
                    if not direct and (type(expected_title) is not int or not 0 <= expected_title < 10000 or player.get_title() != expected_title):
                        raise RuntimeError("Disc title changed; select seek again")
                    value = cmd.get("value")
                    if type(value) not in (int,float) or not math.isfinite(value) or not player.is_seekable() or not 0 <= value <= 86400 or value*1000 >= player.get_length():
                        raise RuntimeError("Seek is unavailable")
                    if not direct and player.get_title() != expected_title:
                        raise RuntimeError("Disc title changed; select seek again")
                    loop_a = loop_b = loop_title = loop_pending = None
                    loop_note = ""
                    player.set_time(round(value*1000))
                elif action == "volume":
                    value = cmd.get("value")
                    if type(value) is not int or not 0 <= value <= 100:
                        raise RuntimeError("Invalid audio volume")
                    if player.audio_set_volume(value) != 0:
                        raise RuntimeError("Disc audio output rejected the volume change")
                elif action in ("audio-track", "subtitle-track"):
                    value = cmd.get("value")
                    audio = action == "audio-track"
                    available = track_options(player.audio_get_track_description() if audio else player.video_get_spu_description())
                    if type(value) is not int or not any(row["id"] == value for row in available):
                        raise RuntimeError("Requested disc track is unavailable")
                    setter = player.audio_set_track if audio else player.video_set_spu
                    if setter(value) != 0:
                        raise RuntimeError("Disc rejected the track change")
                elif action == "video-track":
                    value = cmd.get("value")
                    available = track_options(player.video_get_track_description())
                    # Do not offer video disable in the authored menu surface.
                    if type(value) is not int or value < 0 or not any(row["id"] == value for row in available):
                        raise RuntimeError("Requested disc video track is unavailable")
                    if player.video_set_track(value) != 0:
                        raise RuntimeError("Disc rejected the video track change")
                elif action == "equalizer-presets":
                    eq_presets = disc_equalizer_presets(vlc)
                    if eq_selected == -1:
                        eq_frequencies = disc_equalizer_frequencies(vlc)
                        eq_values = {"preamp": 0, "bands": [0] * len(eq_frequencies)}
                elif action == "equalizer-custom":
                    eq_values = apply_custom_equalizer(vlc, player, cmd.get("value"), eq_frequencies)
                    eq_selected = -2
                elif action == "equalizer":
                    value = cmd.get("value")
                    if type(value) is not int or (value != -1 and not any(row["id"] == value for row in eq_presets)):
                        raise RuntimeError("Invalid optical equalizer preset")
                    if value == -1:
                        if player.set_equalizer(None) != 0:
                            raise RuntimeError("Disc equalizer could not be disabled")
                        eq_values = {"preamp": 0, "bands": [0] * len(eq_frequencies)}
                    else:
                        eq = vlc.libvlc_audio_equalizer_new_from_preset(value)
                        if not eq:
                            raise RuntimeError("Cannot create equalizer preset")
                        try:
                            applied = equalizer_values(vlc, eq, len(eq_frequencies))
                            if player.set_equalizer(eq) != 0:
                                raise RuntimeError("Disc output rejected equalizer")
                            eq_values = applied
                        finally:
                            vlc.libvlc_audio_equalizer_release(eq)
                    eq_selected = value
                elif action == "audio-devices":
                    devices = disc_audio_devices(vlc, player)
                    current_device = device_id(player.audio_output_device_get())
                    device_checked_at = time.monotonic()
                elif action == "audio-device":
                    value = device_id(cmd.get("value"))
                    if value is None:
                        raise RuntimeError("Invalid audio device identifier")
                    devices = disc_audio_devices(vlc, player)
                    if not any(row["id"] == value for row in devices):
                        raise RuntimeError("Audio device is no longer available")
                    # Upstream setter is void; a request is not confirmation.
                    player.audio_output_device_set(None, value.encode("utf-8"))
                    device_requested = value
                    current_device = device_id(player.audio_output_device_get())
                    device_checked_at = time.monotonic()
                elif action == "audio-channel":
                    value = cmd.get("value")
                    if type(value) is not int or value not in (1, 2, 3, 4, 5):
                        raise RuntimeError("Invalid disc audio channel")
                    if disc_audio_channel(player) is None or player.audio_set_channel(value) != 0:
                        raise RuntimeError("Disc audio output rejected the channel mode")
                elif action in ("audio-delay", "subtitle-delay"):
                    value = cmd.get("value")
                    if type(value) is not int or not -60000 <= value <= 60000:
                        raise RuntimeError("Invalid synchronization delay")
                    setter = player.audio_set_delay if action == "audio-delay" else player.video_set_spu_delay
                    if setter(value * 1000) != 0:
                        raise RuntimeError("Disc rejected the synchronization delay")
                elif action in ("adjust", "adjust-reset"):
                    adjustment = disc_adjust(player, adjustment, action, cmd.get("value"))
                elif action in ("aspect", "crop", "scale", "deinterlace"):
                    value = cmd.get("value")
                    if type(value) is not str:
                        raise RuntimeError("Invalid optical picture preset")
                    if action in ("aspect", "crop"):
                        if value not in ratios:
                            raise RuntimeError("Unsupported optical picture ratio")
                        ratio = None if value == "default" else ratio_values.get(value, value)
                        setter = player.video_set_aspect_ratio if action == "aspect" else player.video_set_crop_geometry
                        setter(ratio)
                    elif action == "scale":
                        if value not in scales:
                            raise RuntimeError("Unsupported optical scale")
                        player.video_set_scale(scales[value])
                    else:
                        if value not in deinterlace_modes:
                            raise RuntimeError("Unsupported optical deinterlace mode")
                        player.video_set_deinterlace(None if value == "off" else value)
                    picture[action] = value
                elif action == "mute":
                    value = cmd.get("value")
                    if type(value) is not bool:
                        raise RuntimeError("Invalid mute state")
                    player.audio_set_mute(value)
                else:
                    raise RuntimeError("Unsupported optical command")
                state = str(player.get_state()).split(".")[-1]
                if devices and time.monotonic() - device_checked_at >= 2:
                    current_device = device_id(player.audio_output_device_get())
                    device_checked_at = time.monotonic()
                reply(True, {"state": state, "time": max(0,player.get_time())/1000,
                             "duration": max(0,player.get_length())/1000,
                             "seekable": bool(player.is_seekable()),
                             "repeatRange": {"a": None if loop_a is None else loop_a/1000,
                                             "b": None if loop_b is None else loop_b/1000,
                                             "note": loop_note},
                             "pausable": bool(player.can_pause()),
                             "rate": player.get_rate(),
                             "pictureRequested": picture, "adjustmentRequested": adjustment,
                             "volume": player.audio_get_volume(),
                             "title": player.get_title(), "chapter": player.get_chapter(),
                             "titleCount": max(0, min(10000, player.get_title_count())),
                             "chapterCount": max(0, min(10000, player.get_chapter_count())),
                             "audioTrack": player.audio_get_track(), "subtitleTrack": player.video_get_spu(),
                             "videoTrack": player.video_get_track(),
                             "videoTracks": [row for row in track_options(player.video_get_track_description()) if row["id"] >= 0],
                             "audioChannel": disc_audio_channel(player),
                             "audioDevices": devices, "audioDevice": current_device,
                             "audioDeviceRequested": device_requested,
                             "equalizerPresets": eq_presets, "equalizerSelected": eq_selected,
                             "equalizerFrequencies": eq_frequencies, "equalizerValues": eq_values,
                             "muted": player.audio_get_mute() == 1,
                             "audioDelay": player.audio_get_delay()/1000,
                             "subtitleDelay": player.video_get_spu_delay()/1000,
                             "audioTracks": track_options(player.audio_get_track_description()),
                             "subtitleTracks": track_options(player.video_get_spu_description()), **extra})
            except Exception as error:
                reply(False, error=str(error)[:240])
    except Exception as error:
        reply(False, error=str(error)[:240])
    finally:
        if player:
            player.stop()
            player.release()
        if media:
            media.release()
        if instance:
            instance.release()
        if surface:
            surface.close()

def verify_private(sample, memory_output=False, audio_only=False, video_only=False):
    """Verify actual decoded pictures and audio from a local fixture, no GUI."""
    instance = player = media = None
    fd = None
    mailbox = surface = None
    try:
        root = Path(__file__).resolve().parents[1] / "vlc-runtime"
        root = root.resolve(strict=True)
        if Path(os.environ.get("PYTHON_VLC_LIB_PATH", "/")).resolve() != root / "lib/libvlc.so.5":
            raise RuntimeError("Private LibVLC library not selected")
        if Path(os.environ.get("VLC_PLUGIN_PATH", "/")).resolve() != root / "plugins":
            raise RuntimeError("Private VLC plugin path not selected")
        vlc, version = load_vlc()
        options = ["--ignore-config", "--no-video-title-show", "--no-metadata-network-access", "--no-interact", "--aout=dummy", "--vout=dummy", "--no-plugins-cache", "--avcodec-hw=none"]
        if audio_only:
            options.append("--no-video")
        if video_only:
            options.append("--no-audio")
        instance = vlc.Instance(*options)
        if not instance:
            raise RuntimeError("Private VLC initialization failed")
        fd = os.open(Path(sample).resolve(strict=True), os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise RuntimeError("Fixture is not a regular file")
        media = instance.media_new_fd(fd)
        player = instance.media_player_new()
        if not media or not player:
            raise RuntimeError("Private VLC fixture setup failed")
        player.set_media(media)
        if memory_output:
            import tempfile
            mailbox = tempfile.TemporaryFile()
            mailbox.truncate(16 + 160 * 90 * 4)
            surface = MemorySurface(mailbox.fileno(), 160, 90)
            surface.attach(vlc, player)
        if player.play() == -1:
            raise RuntimeError("LibVLC refused fixture")
        deadline = time.monotonic() + 12
        evidence = None
        info = None
        frames = set()
        last_sequence = 0
        while time.monotonic() < deadline:
            if surface:
                import hashlib
                seq = int.from_bytes(os.pread(mailbox.fileno(), 8, 0), "little")
                if seq and not seq % 2 and seq != last_sequence:
                    pixels = os.pread(mailbox.fileno(), surface.length, 16)
                    if len(pixels) == surface.length and int.from_bytes(os.pread(mailbox.fileno(), 8, 0), "little") == seq:
                        last_sequence = seq
                        if any(pixels[0::4]) or any(pixels[1::4]) or any(pixels[2::4]):
                            frames.add(hashlib.sha256(pixels).hexdigest())
            stats = disc_statistics(vlc, media)
            video_ok = stats and ((stats["decoded_video"] or 0) == 0 if audio_only else (stats["decoded_video"] or 0) >= 12)
            audio_ok = stats and ((stats["decoded_audio"] or 0) == 0 if video_only else (stats["decoded_audio"] or 0) > 0)
            if stats and video_ok and audio_ok and (not memory_output or len(frames) >= 3):
                candidate = media_information(vlc, media)
                if media_info_matches(candidate, audio_only, video_only):
                    evidence, info = stats, candidate
                    break
            if player.get_state() in (vlc.State.Error, vlc.State.Ended):
                break
            time.sleep(.05)
        if evidence is None:
            raise RuntimeError("No verified audio-only decode and track information" if audio_only else "No verified audio/video decode and track information")
        # Detect accidental core/plugin use from a system VLC installation.
        mapped = set()
        for line in Path("/proc/self/maps").read_text().splitlines():
            fields = line.split(None, 5)
            if len(fields) != 6 or not fields[5].startswith("/"):
                continue
            p = Path(fields[5].removesuffix(" (deleted)"))
            if p.name.startswith(("libvlc.so", "libvlccore.so")) or p.name.endswith("_plugin.so"):
                mapped.add(p.resolve())
        if not mapped or any(not p.is_relative_to(root) for p in mapped):
            raise RuntimeError("Unexpected system VLC core/plugin mapping")
        if not any(p.name.endswith("_plugin.so") for p in mapped):
            raise RuntimeError("No private VLC decoding plugin loaded")
        reply(True, {"version": version, "binding": vlc.__version__,
                     "decodedVideo": evidence["decoded_video"],
                     "decodedAudio": evidence["decoded_audio"],
                     "input": "inherited-file-descriptor",
                     "audioOnly": audio_only,
                     "videoOnly": video_only,
                     "mediaInformation": info,
                     "distinctMemoryFrames": len(frames) if memory_output else None,
                     "privatePluginsLoaded": sum(p.name.endswith("_plugin.so") for p in mapped)})
    except (Exception, SystemExit) as error:
        reply(False, error=str(error)[:240] or "Private runtime verification failed")
    finally:
        if player:
            player.stop()
            player.release()
        if media:
            media.release()
        if instance:
            instance.release()
        if surface:
            surface.close()
        if mailbox:
            mailbox.close()
        if fd is not None:
            os.close(fd)

if __name__ == "__main__":
    if sys.argv[1:] == ["--probe"]:
        probe()
    elif sys.argv[1:] == ["--inspect-fd"]:
        inspect_fd()
    elif len(sys.argv) == 3 and sys.argv[1] in ("--verify-private", "--verify-private-memory", "--verify-private-audio", "--verify-private-video"):
        verify_private(sys.argv[2], sys.argv[1] == "--verify-private-memory", sys.argv[1] == "--verify-private-audio", sys.argv[1] == "--verify-private-video")
    else:
        main()
