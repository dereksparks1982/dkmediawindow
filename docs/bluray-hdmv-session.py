#!/usr/bin/env python3
"""Bounded HDMV-only authored navigation preview using the libbluray 1.x API."""
import base64
import ctypes as C
import json
import math
import time
import os
from pathlib import Path
import struct
import subprocess
import sys
import zlib

P, U, I = C.c_void_p, C.c_uint32, C.c_int
B, W = C.c_uint8, C.c_uint16
MAX_PIXELS = 1920 * 1080
MAX_READ = 3 * 1024 * 1024
MAX_CLIP_OUTPUT = 900000
NUMERIC_KEYS = {"bd-digit-"+str(n): n for n in range(10)}
KEYS = {"bd-popup": 11, "bd-up": 12, "bd-down": 13, "bd-left": 14,
        "bd-right": 15, "bd-enter": 16, "bd-red": 403, "bd-green": 404,
        "bd-yellow": 405, "bd-blue": 406}
class Disc(C.Structure):
    _fields_ = [("detected", B), ("name", P), ("volume", P), ("id", B*20),
                ("no_menu", B), ("first_play", B), ("top_menu", B), ("titles", U),
                ("table", P), ("first_title", P), ("top_title", P), ("hdmv", U),
                ("bdj", U), ("unsupported", U), ("bdj_detected", B)]
class Event(C.Structure):
    _fields_ = [("event", U), ("param", U)]
class Palette(C.Structure):
    _fields_ = [("y", B), ("cr", B), ("cb", B), ("alpha", B)]
class Run(C.Structure):
    _fields_ = [("length", W), ("color", W)]
class Overlay(C.Structure):
    _fields_ = [("pts", C.c_int64), ("plane", B), ("cmd", B), ("palette_update", B),
                ("x", W), ("y", W), ("w", W), ("h", W),
                ("palette", C.POINTER(Palette)), ("image", C.POINTER(Run))]
CALLBACK = C.CFUNCTYPE(None, P, C.POINTER(Overlay))

def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind+data)&0xffffffff)

def rgba(entry):
    y = 1.164383 * (entry.y - 16)
    cr, cb = entry.cr-128, entry.cb-128
    return bytes([max(0,min(255,round(v))) for v in
                  (y+1.792741*cr, y-.532909*cr-.213249*cb, y+2.112402*cb)] + [entry.alpha])

class Graphics:
    def __init__(self):
        self.width = self.height = 0
        self.work = None
        self.visible = None
        self.revision = 0
        self.partial = False

    def update(self, event):
        if not event:
            self.__init__()
            return
        e = event.contents
        if e.plane != 1:
            return
        if e.cmd == 0:
            if e.x or e.y or not (0 < e.w <= 1920 and 0 < e.h <= 1080 and e.w*e.h <= MAX_PIXELS):
                self.partial = True
                return
            self.width, self.height = e.w, e.h
            self.work = bytearray(e.w*e.h*4)
            self.visible = None
            self.revision += 1
            return
        if e.cmd == 1:
            self.work = self.visible = None
            self.revision += 1
            return
        if self.work is None:
            return
        if e.cmd == 2:
            self.work[:] = bytes(len(self.work))
            return
        if e.cmd == 5:
            self.visible = None
            self.revision += 1
            return
        if e.cmd == 6:
            self.visible = bytes(self.work)
            self.revision += 1
            return
        if e.cmd not in (3,4):
            self.partial = True
            return
        x,y,w,h = e.x,e.y,e.w,e.h
        if not w or not h or x+w>self.width or y+h>self.height:
            self.partial = True
            return
        if e.cmd == 4:
            clear = bytes(w*4)
            for row in range(y,y+h):
                i = (row*self.width+x)*4
                self.work[i:i+w*4] = clear
            return
        if not e.palette or not e.image:
            self.partial = True
            return
        colors = [rgba(e.palette[i]) for i in range(256)]
        # Native library owns the RLE buffer. Copy it only during the callback.
        # Each validated positive run must fit the announced rectangle.
        rect = bytearray()
        remaining = w*h
        index = 0
        while remaining:
            if index >= w*h:
                self.partial = True
                return
            r = e.image[index]
            if not 0 < r.length <= remaining or r.color > 255:
                self.partial = True
                return
            rect.extend(colors[r.color]*r.length)
            remaining -= r.length
            index += 1
        for row in range(h):
            i = ((y+row)*self.width+x)*4
            self.work[i:i+w*4] = rect[row*w*4:(row+1)*w*4]

    def png(self):
        if self.visible is None:
            return ""
        # Full native coordinate space is retained; use a bounded half-size
        # raster for the preview where the native plane exceeds 960x540.
        step = 2 if self.width>960 or self.height>540 else 1
        w,h = (self.width+step-1)//step,(self.height+step-1)//step
        raw = bytearray()
        for y in range(0,self.height,step):
            row = self.visible[y*self.width*4:(y+1)*self.width*4]
            raw.append(0)
            if step == 1:
                raw.extend(row)
            else:
                for x in range(0,self.width,step):
                    raw.extend(row[x*4:x*4+4])
        data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR",struct.pack(">IIBBBBB",w,h,8,6,0,0,0)) + chunk(b"IDAT",zlib.compress(raw,3)) + chunk(b"IEND",b"")
        if len(data)>900000:
            self.partial = True
            return ""
        return base64.b64encode(data).decode("ascii")

class Navigator:
    def __init__(self, disc, libs, ffmpeg):
        self.lib = None
        for file in sorted(Path(libs).glob("libbluray.so*")):
            try:
                self.lib = C.CDLL(str(file))
                break
            except OSError:
                pass
        if self.lib is None:
            raise RuntimeError("Bundled libbluray is unavailable")
        version = self.bind("bd_get_version",None,C.POINTER(I),C.POINTER(I),C.POINTER(I))
        a,b,c = I(),I(),I()
        version(C.byref(a),C.byref(b),C.byref(c))
        if a.value!=1 or b.value<1:
            raise RuntimeError("Unsupported libbluray ABI")
        self.close = self.bind("bd_close",None,P)
        op = self.bind("bd_open",P,C.c_char_p,C.c_char_p)
        get = self.bind("bd_get_disc_info",C.POINTER(Disc),P)
        self.play = self.bind("bd_play",I,P)
        self.menu = self.bind("bd_menu_call",I,P,C.c_int64)
        self.read = self.bind("bd_read_ext",I,P,P,I,C.POINTER(Event))
        self.tell_time = self.bind("bd_tell_time",C.c_uint64,P)
        self.input = self.bind("bd_user_input",I,P,C.c_int64,U)
        self.mouse = self.bind("bd_mouse_select",I,P,C.c_int64,W,W)
        self.get_event = self.bind("bd_get_event",I,P,C.POINTER(Event))
        self.skip = self.bind("bd_read_skip_still",I,P)
        register = self.bind("bd_register_overlay_proc",None,P,P,CALLBACK)
        self.handle = op(os.fsencode(disc),None)
        if not self.handle:
            raise RuntimeError("Cannot open Blu-ray")
        try:
            ptr = get(self.handle)
            if not ptr:
                raise RuntimeError("Disc information unavailable")
            d = ptr.contents
            # Do not start Java programs or mixed HDMV/BD-J discs in this path.
            if d.detected!=1 or d.no_menu or not d.hdmv or d.bdj or d.bdj_detected or d.unsupported:
                raise RuntimeError("HDMV-only supported disc required; use playlist playback for other discs")
            self.graphics = Graphics()
            self.callback = CALLBACK(self.on_overlay)
            register(self.handle,None,self.callback)
        except Exception:
            self.close(self.handle)
            self.handle = None
            raise
        self.ffmpeg = ffmpeg
        self.started = False
        self.playlist = self.chapter = self.angle = None
        self.still = self.menu_visible = False
        self.releasable = False
        self.deadline = None
        self.picture = ""

    def bind(self,name,result,*args):
        fn = getattr(self.lib,name)
        fn.restype,fn.argtypes = result,args
        return fn

    def on_overlay(self,_,event):
        try:
            self.graphics.update(event)
        except Exception:
            self.graphics.partial = True

    def snapshot(self,data):
        if not data:
            return ""
        try:
            out = subprocess.run([self.ffmpeg,"-nostdin","-hide_banner","-loglevel","error",
                "-protocol_whitelist","pipe","-f","mpegts","-i","pipe:0","-map","0:v:0","-an","-sn",
                "-frames:v","1","-vf","scale=960:540,setsar=1","-c:v","mjpeg","-q:v","4",
                "-f","image2pipe","pipe:1"],input=bytes(data),stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,timeout=7)
            if out.returncode==0 and 4<len(out.stdout)<=400000 and out.stdout.startswith(b"\xff\xd8"):
                return base64.b64encode(out.stdout).decode("ascii")
        except (OSError,subprocess.TimeoutExpired):
            pass
        return ""

    def motion_clip(self,data):
        if not data:
            return ""
        try:
            out = subprocess.run([self.ffmpeg,"-nostdin","-hide_banner","-loglevel","error",
                "-protocol_whitelist","pipe","-fflags","+genpts","-f","mpegts","-i","pipe:0",
                "-map","0:v:0","-map","0:a:0?","-sn","-t","4","-vf","scale=640:360,setsar=1",
                "-c:v","libvpx-vp9","-deadline","realtime","-cpu-used","7","-threads","2",
                "-b:v","500k","-maxrate","700k","-bufsize","700k","-pix_fmt","yuv420p",
                "-c:a","libopus","-b:a","64k","-ac","2","-fs",str(MAX_CLIP_OUTPUT),
                "-f","webm","pipe:1"],input=bytes(data),stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,timeout=8)
            if out.returncode==0 and 4<len(out.stdout)<MAX_CLIP_OUTPUT and out.stdout.startswith(b"\x1a\x45\xdf\xa3"):
                return base64.b64encode(out.stdout).decode("ascii")
        except (OSError,subprocess.TimeoutExpired):
            pass
        return ""

    def apply_event(self, code, param):
        if code in (1,2,3):
            raise RuntimeError("Blu-ray navigation read failed or disc is unsupported")
        if code in (6,10,22):
            self.playlist = param if code==6 and param<=99999 else None
            self.chapter = self.angle = None
            self.picture = ""
            self.still = self.releasable = False
            self.deadline = None
            if code in (10,22):
                # End/stop invalidates the previous interactive plane. Keep
                # native callbacks registered for the next authored playlist.
                self.menu_visible = False
                self.graphics.__init__()
        elif code == 8:
            self.chapter = param if 1<=param<=999 else None
        elif code == 4:
            self.angle = param if 1<=param<=9 else None
        elif code == 30:
            self.menu_visible = bool(param)
        elif code == 26:
            if not self.releasable:
                self.deadline = time.monotonic()+param if 1<=param<=300 else None
            self.still = self.releasable = True
        elif code == 25:
            self.still = bool(param)
            if not self.still:
                self.releasable = False
                self.deadline = None
        elif code in (23,24):
            self.picture = ""
        return code in (6,10,22,23,24)

    def drain_events(self):
        event = Event()
        for _ in range(128):
            if not self.get_event(self.handle,C.byref(event)):
                break
            self.apply_event(event.event,event.param)

    def result(self):
        remaining = None
        if self.releasable and self.deadline is not None:
            remaining = max(0,min(300000,math.ceil((self.deadline-time.monotonic())*1000)))
        overlay = self.graphics.png()
        pointer = bool(overlay) and 0<self.graphics.width<=1920 and 0<self.graphics.height<=1080
        # Native read-head position, not the timestamp of the displayed JPEG.
        ticks = self.tell_time(self.handle) if self.playlist is not None else None
        position = ticks / 90000 if ticks is not None and 0 <= ticks <= 86400*90000 else None
        return {"kind":"bd-preview","position":position,"playlist":self.playlist,"chapter":self.chapter,"angle":self.angle,
                "still":self.still,"releasable":self.releasable,"stillRemainingMs":remaining,
                "menuVisible":self.menu_visible or self.graphics.visible is not None,
                "pointer":pointer,"image":self.picture,"overlay":overlay,"partial":self.graphics.partial}

    def advance(self, probe_held=False, motion=False):
        data = bytearray()
        buf = C.create_string_buffer(61440)
        event = Event()
        before = self.graphics.revision
        for _ in range(128):
            if self.still and not (probe_held and _ == 0):
                break
            n = self.read(self.handle,buf,len(buf),C.byref(event))
            if n<0 or n>len(buf):
                raise RuntimeError("Blu-ray navigation read failed")
            code,param = event.event,event.param
            if self.apply_event(code,param):
                data.clear()
            if n and len(data)+n<=MAX_READ:
                data.extend(buf.raw[:n])
            if self.still or code in (10,28) or len(data)>=MAX_READ-len(buf):
                break
            if not motion and self.graphics.revision!=before and len(data)>=512*1024:
                break
            if not n and not code:
                break
        if data:
            self.picture = self.snapshot(data) or self.picture
        result = self.result()
        if motion:
            result["clip"] = self.motion_clip(data)
        return result

    def command(self,cmd):
        action = cmd.get("action")
        if action=="bd-start":
            if self.started:
                raise RuntimeError("Close and reopen the navigation session to restart")
            if self.play(self.handle)!=1:
                raise RuntimeError("Disc first-play is unavailable")
            self.started = True
        elif not self.started:
            raise RuntimeError("Start authored navigation first")
        elif action=="bd-top":
            if self.menu(self.handle,-1)!=1:
                raise RuntimeError("Authored top menu unavailable")
            self.still = self.releasable = False
            self.deadline = None
        elif action in ("bd-continue","bd-still-tick"):
            if not self.releasable:
                return self.result()
            if action=="bd-still-tick" and (self.deadline is None or time.monotonic()<self.deadline):
                return self.result()
            if self.skip(self.handle)==0:
                raise RuntimeError("No releasable authored still")
            self.still = self.releasable = False
            self.deadline = None
        elif action=="bd-motion":
            if self.still or self.playlist is None:
                raise RuntimeError("Select a moving Blu-ray playlist first")
        elif action in ("bd-click","bd-hover"):
            x,y = cmd.get("x"),cmd.get("y")
            if not all(type(v) in (int,float) and math.isfinite(v) and 0<=v<1 for v in (x,y)):
                raise RuntimeError("Invalid pointer coordinates")
            if self.graphics.visible is None or not (0<self.graphics.width<=1920 and 0<self.graphics.height<=1080):
                raise RuntimeError("No visible interactive graphics")
            px,py = int(x*self.graphics.width),int(y*self.graphics.height)
            selected = self.mouse(self.handle,-1,px,py)
            if selected<0:
                raise RuntimeError("Blu-ray rejected the pointer")
            if action=="bd-hover" or selected==0:
                self.drain_events()
                return self.result()
            if self.input(self.handle,-1,17)<0:
                raise RuntimeError("Blu-ray rejected mouse activation")
        elif action in KEYS or action in NUMERIC_KEYS:
            key = KEYS[action] if action in KEYS else NUMERIC_KEYS[action]
            if self.input(self.handle,-1,key)<0:
                raise RuntimeError("Blu-ray rejected the key")
            # Native events, not a directional key, determine whether the hold ended.
        elif action!="bd-refresh":
            raise RuntimeError("Unsupported Blu-ray navigation command")
        self.drain_events()
        return self.advance(probe_held=action in KEYS or action in NUMERIC_KEYS or action in ("bd-click","bd-top"),motion=action=="bd-motion")

def main():
    out = os.fdopen(os.dup(1),"w",encoding="utf-8",buffering=1)
    os.dup2(2,1)
    engine = None
    def reply(value):
        out.write(json.dumps(value,separators=(",",":"))+"\n")
    try:
        engine = Navigator(*sys.argv[1:4])
        for line in sys.stdin:
            if len(line)>4096:
                break
            try:
                reply({"ok":True,"result":engine.command(json.loads(line))})
            except Exception as error:
                reply({"ok":False,"error":str(error)[:240]})
    except Exception as error:
        reply({"ok":False,"error":str(error)[:240]})
    finally:
        if engine and engine.handle:
            engine.close(engine.handle)
if __name__=="__main__":
    main()
