#!/usr/bin/env python3
"""Calendar-driven DK Media Window launcher art, with no image dependencies."""
import datetime as dt
import math
import re
from functools import lru_cache
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import zlib

# Retain the historical calendar schedule for separately approved seasonal artwork.
PALETTES = {
    "standard": ("#24262e", "#a855f7", "#24262e"),
    "christmas": ("#b91c2b", "#16834a", "#ffffff"),
    "halloween": ("#ff7917", "#171717", "#ff9b40"),
    "thanksgiving": ("#bd571e", "#efc568", "#713415"),
    "valentine": ("#c51f43", "#ffb4ce", "#94172e"),
    "st-david": ("#167542", "#ffdb30", "#167542"),
    "st-patrick": ("#176a36", "#bcebb7", "#176a36"),
    "easter": ("#a58ad7", "#fff1b0", "#7258a4"),
    "st-andrew": ("#1459a5", "#ffffff", "#1459a5"),
    "new-year": ("#171c30", "#eac25b", "#171c30"),
    "bonfire": ("#542641", "#ff9a35", "#542641"),
    "independence": ("#174784", "#ffffff", "#c52738"),
    "st-george": ("#be2439", "#ffffff", "#be2439"),
    "maslenitsa": ("#bd4825", "#ffdc77", "#803619"),
    "defender": ("#465932", "#d8cda3", "#465932"),
    "women": ("#a03b79", "#f8c8e2", "#8b285e"),
    "labour": ("#c33132", "#ffd377", "#9b2425"),
    "victory": ("#222222", "#f68c25", "#222222"),
    "russia": ("#2054a2", "#ffffff", "#c52738"),
    "unity": ("#b72f3b", "#f3db99", "#9c2831"),
    "remembrance": ("#242429", "#d73b42", "#ffffff"),
}
FIXED = {
    (1,1):"new-year", (1,7):"christmas", (1,14):"new-year",
    (2,14):"valentine", (2,23):"defender", (3,1):"st-david",
    (3,8):"women", (3,17):"st-patrick", (4,23):"st-george",
    (5,1):"labour", (5,9):"victory", (6,12):"russia",
    (7,4):"independence", (10,31):"halloween", (11,4):"unity",
    (11,5):"bonfire", (11,11):"remembrance", (11,30):"st-andrew",
    (12,24):"christmas", (12,25):"christmas", (12,31):"new-year",
}
def easter(year):
    a=year%19
    b,c=divmod(year,100)
    d,e=divmod(b,4)
    f=(b+8)//25
    g=(b-f+1)//3
    h=(19*a+b-d-g+15)%30
    i,k=divmod(c,4)
    l=(32+2*e+2*i-h-k)%7
    m=(a+11*h+22*l)//451
    n=h+l-7*m+114
    return dt.date(year,n//31,n%31+1)

def orthodox_easter(year):
    a,b,c=year%4,year%7,year%19
    d=(19*c+15)%30
    e=(2*a+4*b-d+34)%7
    n=d+e+114
    return dt.date(year,n//31,n%31+1)+dt.timedelta(days=year//100-year//400-2)

def thanksgiving(year):
    first=dt.date(year,11,1)
    return first+dt.timedelta(days=(3-first.weekday())%7+21)

def palette_for(now,enabled=True):
    if not enabled:
        return "standard"
    day=now.date()
    if (day.month,day.day) in FIXED:
        return FIXED[(day.month,day.day)]
    if day==thanksgiving(day.year):
        return "thanksgiving"
    if day in (easter(day.year),orthodox_easter(day.year)):
        return "easter"
    if -55<=(day-orthodox_easter(day.year)).days<=-49:
        return "maslenitsa"
    return "standard"

# Mirrored M/W and tapered mirror line share one filled vector master.
SIG=b"\x89PNG\r\n\x1a\n"
ICON_ROOT=Path(__file__).resolve().parent/"icons"

def approved_icon_path(palette,size):
    if palette not in PALETTES:
        raise ValueError("Unknown calendar palette")
    # Future seasonal Black Glass artwork can be installed separately.
    # Until approved, retain the standard window rather than the retired MW.
    if palette!="standard":
        variant=ICON_ROOT/"seasonal"/("%s-%d.png"%(palette,size))
        if variant.is_file():
            return variant
    return ICON_ROOT/("favicon-32.png" if size==32 else "dk-media-player-%d.png"%size)

def render_png(palette,size=256):
    data=approved_icon_path(palette,size).read_bytes()
    if not data.startswith(SIG) or struct.unpack(">II",data[16:24])!=(size,size):
        raise ValueError("Invalid approved icon dimensions")
    return data

def atomic_write(target,data,mode=0o644):
    target.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=target.parent,prefix=".dk-icon-",delete=False) as out:
        name=Path(out.name)
        try:
            out.write(data);out.close();name.chmod(mode);os.replace(name,target)
        finally:
            name.unlink(missing_ok=True)

def config_path(home):
    return home/".config"/"dk-media-window"/"seasonal-icons.json"

def preference(home):
    try:
        return json.loads(config_path(home).read_text()).get("enabled") is not False
    except (OSError,ValueError,AttributeError):
        return True

def icon_for(home,now=None,enabled=None):
    enabled=preference(home) if enabled is None else enabled
    palette=palette_for(now or dt.datetime.now(),enabled)
    if approved_icon_path(palette,256)==approved_icon_path("standard",256):
        palette="standard"
    target=home/".local"/"share"/"icons"/"hicolor"/"256x256"/"apps"/("dk-media-window-calendar-v10-black-glass-"+palette+".png")
    data=render_png(palette)
    if not target.is_file() or target.read_bytes()!=data:
        atomic_write(target,data)
    return target,palette

def refresh(home,enabled=None):
    if enabled is not None:
        atomic_write(config_path(home),json.dumps({"enabled":enabled}).encode())
    icon,palette=icon_for(home)
    menu=home/".local"/"share"/"applications"/"dk-kinehall-metro-gold.desktop"
    # Preserve the launcher identity, Exec, favourite position and other keys.
    try:
        original=menu.read_text()
        if "StartupWMClass=dk-kinehall" in original and "Name=DK Media Window" in original:
            app_dir=next((Path(s[5:]) for s in original.splitlines() if s.startswith("Path=")),None)
            paths=[menu]
            if app_dir and app_dir.is_absolute():
                paths.append(app_dir/"DK Kinehall.desktop")
            for launcher in paths:
                try:
                    old=launcher.read_text()
                    if "StartupWMClass=dk-kinehall" not in old or "Name=DK Media Window" not in old:
                        continue
                    new="\n".join("Icon="+str(icon) if line.startswith("Icon=") else line for line in old.splitlines())+"\n"
                    if new!=old:
                        atomic_write(launcher,new.encode(),launcher.stat().st_mode&0o777)
                except OSError:
                    pass
    except OSError:
        pass
    return {"path":str(icon),"palette":palette,"enabled":preference(home)}

def self_test():
    for date,expected in (
        ((2026,12,5,18,59),"standard"),((2026,12,5,19,0),"standard"),
        ((2026,12,23,23,59),"standard"),((2026,12,24,0,0),"christmas"),
        ((2026,12,25,23,59),"christmas"),((2026,12,26,0,0),"standard"),
        ((2027,1,7,12,0),"christmas"),((2026,11,26,12,0),"thanksgiving"),
        ((2026,4,5,12,0),"easter"),((2026,4,12,12,0),"easter"),
        ((2026,2,16,12,0),"maslenitsa"),((2026,5,9,12,0),"victory"),
        ((2026,6,12,12,0),"russia"),((2026,10,31,12,0),"halloween"),
        ((2026,12,5,7,0),"standard"),
    ):
        assert palette_for(dt.datetime(*date))==expected,(date,expected)
    assert palette_for(dt.datetime(2026,12,24),False)=="standard"
    for hour in range(24):
        assert palette_for(dt.datetime(2026,12,5,hour))=="standard"
        assert palette_for(dt.datetime(2026,12,24,hour),False)=="standard"
        assert palette_for(dt.datetime(2026,12,24,hour))=="christmas"
    assert approved_icon_path("standard",256).name=="dk-media-player-256.png"
    if not (ICON_ROOT/"seasonal"/"christmas-32.png").is_file():
        assert render_png("christmas",32)==render_png("standard",32)
    for key in PALETTES:
        png=render_png(key,32)
        assert png.startswith(b"\x89PNG\r\n\x1a\n") and struct.unpack(">II",png[16:24])==(32,32)
    print("Calendar and icon rendering checks passed")

if __name__=="__main__":
    if "--self-test" in sys.argv:
        self_test()
    else:
        enabled=True if "--enable" in sys.argv else False if "--disable" in sys.argv else None
        print(json.dumps(refresh(Path.home(),enabled)))
