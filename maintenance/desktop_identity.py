"""Single desktop identity for GNOME X11 and Wayland. No user-data rename."""
import json

APP_ID = "org.dksoftworks.dkmediawindow"
DESKTOP_ID = APP_ID + ".desktop"
CLASS_SWITCH = ('app.commandLine.appendSwitch("class", "'+APP_ID+'");').encode()
DESKTOP_NAME = ('if (process.platform === "linux" && typeof app.setDesktopName === "function") app.setDesktopName("'+DESKTOP_ID+'");').encode()
DOCK_POLICY = "// DK Linux dock: keep running indicator, suppress app-owned badges/progress.\nif (process.platform === \"linux\") {\n  const dkClearBadge = typeof app.setBadgeCount === \"function\" ? app.setBadgeCount.bind(app) : null;\n  if (dkClearBadge) {\n    app.setBadgeCount = () => dkClearBadge(0);\n    app.whenReady().then(() => dkClearBadge(0)).catch(() => {});\n  }\n  app.on(\"browser-window-created\", (_event, win) => {\n    if (typeof win.setProgressBar !== \"function\") return;\n    const clear = win.setProgressBar.bind(win);\n    win.setProgressBar = () => clear(-1);\n    try { clear(-1); } catch (_) {}\n  });\n}".encode()
LEGACY_SWITCH = b'app.commandLine.appendSwitch("class", "dk-kinehall");'
ANCHOR = b'app.setAppUserModelId("org.dksoftworks.dk-kinehall");'

def patch_main_identity(host):
    if host.count(ANCHOR)!=1:
        raise RuntimeError("Original Chromium window identity marker not found")
    host=host.replace(LEGACY_SWITCH,b"").replace(CLASS_SWITCH,b"").replace(DESKTOP_NAME,b"").replace(DOCK_POLICY,b"")
    return host.replace(ANCHOR,ANCHOR+b"\n"+DESKTOP_NAME+b"\n"+CLASS_SWITCH+b"\n"+DOCK_POLICY,1)

def patch_package_identity(data):
    package=json.loads(data)
    if not isinstance(package,dict):
        raise RuntimeError("Invalid Electron package metadata")
    package["desktopName"]=DESKTOP_ID
    return (json.dumps(package,ensure_ascii=False,indent=2)+"\n").encode()
