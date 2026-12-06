"""Native-worker state fixtures; no optical drive needed."""
import ctypes as C
import importlib.util
from pathlib import Path
import time
import unittest
ROOT=Path(__file__).resolve().parents[1]
def load(name, filename):
    spec=importlib.util.spec_from_file_location(name, ROOT/filename)
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
dvd=load("dvd_worker","dvdnav-session.py")
bd=load("bd_worker","bluray-hdmv-session.py")
class Optical(unittest.TestCase):
    def test_buttonless_still(self):
        n=dvd.Navigator.__new__(dvd.Navigator)
        n.handle=None
        n.pci=None
        n.picture=""
        n.highlight_area=lambda: None
        n.display_aspect=lambda: "4:3"
        n.still=False
        n.still_deadline=None
        n.current_title=lambda: None
        n.nav=lambda _: None
        n.snapshot=lambda _: ""
        n.still_skip=lambda _: self.fail("Authored still was skipped")
        def read(_,buf,event,length):
            C.cast(event,C.POINTER(dvd.I))[0]=dvd.STILL
            C.cast(length,C.POINTER(dvd.I))[0]=C.sizeof(dvd.I)
            C.memmove(buf,C.byref(dvd.I(255)),C.sizeof(dvd.I))
            return dvd.OK
        n.next=read
        r=n.advance()
        self.assertTrue(r["still"])
        self.assertIsNone(r["highlight"])
        self.assertIsNone(r["stillRemainingMs"])
        self.assertEqual(n.command({"action":"still-tick"}),r)
        n.still_skip=lambda _: dvd.OK
        n.advance=lambda: {"kind":"end"}
        self.assertEqual(n.command({"action":"skip-still"}),{"kind":"end"})
    def test_buttonless_motion(self):
        n=dvd.Navigator.__new__(dvd.Navigator)
        n.pci=None
        n.picture="frame"
        n.still=False
        n.still_deadline=None
        n.highlight_area=lambda: None
        n.menu_domain=lambda: True
        n.display_aspect=lambda: "4:3"
        r=n.state()
        self.assertTrue(r["moving"])
        self.assertIsNone(r["highlight"])
        n.advance=lambda motion=False: {"kind":"menu","motion":motion}
        self.assertTrue(n.command({"action":"motion"})["motion"])
        n.menu_domain=lambda: False
        with self.assertRaises(RuntimeError):
            n.state()
        with self.assertRaises(RuntimeError):
            n.command({"action":"motion"})
    def test_dvd_authored_go_up(self):
        n=dvd.Navigator.__new__(dvd.Navigator)
        n.handle=None
        n.picture="old"
        n.pci=1
        n.go_up=lambda _: 0
        with self.assertRaises(RuntimeError):
            n.command({"action":"go-up"})
        self.assertEqual(n.picture,"old")
        self.assertEqual(n.pci,1)
        n.go_up=lambda _: dvd.OK
        n.advance=lambda: {"kind":"title","title":1,"chapter":1}
        self.assertEqual(n.command({"action":"go-up"})["kind"],"title")
        self.assertEqual(n.picture,"")
        self.assertIsNone(n.pci)
    def test_bd_end_clears_overlay(self):
        n=bd.Navigator.__new__(bd.Navigator)
        n.graphics=bd.Graphics()
        n.graphics.width=n.graphics.height=1
        n.graphics.visible=bytes(4)
        n.menu_visible=True
        n.picture="old"
        n.playlist=1
        n.chapter=n.angle=1
        n.still=n.releasable=True
        n.deadline=time.monotonic()+10
        self.assertTrue(n.apply_event(22,0))
        r=n.result()
        self.assertFalse(r["menuVisible"])
        self.assertFalse(r["pointer"])
        self.assertIsNone(r["playlist"])
    def test_bd_numeric_keys(self):
        self.assertEqual(bd.NUMERIC_KEYS,{"bd-digit-"+str(n):n for n in range(10)})
if __name__=="__main__":
    unittest.main()
