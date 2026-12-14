#!/usr/bin/env python3
"""Compatibility entry point for old clients. The flat three-pane icon never changes."""
import json
from pathlib import Path
import sys
def palette_for(now=None,enabled=False):
    return "standard"
def preference(home):
    return False
def refresh(home,enabled=None):
    return {"path":str(home/".local/share/icons/hicolor/512x512/apps/dk-media-window-flat-threepane-v1.png"),"palette":"standard","enabled":False}
if __name__=="__main__":
    if "--self-test" in sys.argv:
        assert palette_for(enabled=True)=="standard"
        print("Fixed flat three-pane icon check passed")
    else:
        print(json.dumps(refresh(Path.home())))
