#!/usr/bin/env python3
import json, pathlib, sys, unittest
ROOT=pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"maintenance"))
from desktop_identity import APP_ID, DESKTOP_ID, CLASS_SWITCH, DESKTOP_NAME, LEGACY_SWITCH, ANCHOR, DOCK_POLICY, patch_main_identity, patch_package_identity
from install_linux_icon import launcher_entry, OLD_DESKTOP_IDS

class IdentityTest(unittest.TestCase):
    def test_main_migration(self):
        original=ANCHOR+b"\n"+LEGACY_SWITCH+b"\napp.whenReady();"
        for _ in range(3):
            original=patch_main_identity(original)
            self.assertEqual(original.count(CLASS_SWITCH),1)
            self.assertEqual(original.count(DESKTOP_NAME),1)
            self.assertEqual(original.count(DOCK_POLICY),1)
            self.assertIn(b'clear(-1)',DOCK_POLICY)
            self.assertIn(b'dkClearBadge(0)',DOCK_POLICY)
            self.assertNotIn(b'gsettings',DOCK_POLICY)
            self.assertNotIn(LEGACY_SWITCH,original)
            self.assertLess(original.index(DESKTOP_NAME),original.index(b"app.whenReady()"))
    def test_package_and_launcher(self):
        package=json.loads(patch_package_identity(b'{"name":"dk-kinehall","productName":"DK Kinehall","version":"1.0.0"}'))
        self.assertEqual(package["name"],"dk-kinehall")
        self.assertEqual(package["desktopName"],DESKTOP_ID)
        entry=launcher_entry("/tmp/DK Kinehall","/tmp/icon.png","/tmp")
        self.assertIn("StartupWMClass="+APP_ID+"\n",entry)
        self.assertIn("--class="+APP_ID+" %F",entry)
        self.assertIn("dk-kinehall-metro-gold.desktop",OLD_DESKTOP_IDS)
        updater=(ROOT/"maintenance/update_existing_linux.sh").read_text()
        self.assertIn("CHROME_DESKTOP="+DESKTOP_ID+" nohup",updater)
        self.assertIn('--class='+APP_ID+' </dev/null',updater)
if __name__=="__main__":
    unittest.main()
