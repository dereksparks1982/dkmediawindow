#!/usr/bin/env python3
"""Regression for grayscale Black Glass icon staging, including the actual master."""
import sys, struct, zlib, tempfile, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"maintenance"))
from stage_faceted_art import SIG,chunk,read_png,metro_icon

class StageIconTests(unittest.TestCase):
    def test_grayscale_filters(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"test.png"
            for kind,bpp,raw,expected in (
                (0,3,b"\x01\x14\x1e",bytes([20]*3+[50]*3)),
                (4,4,b"\x01\x14\xff\x1e\x81",bytes([20,20,20,255,50,50,50,128])),
                (2,3,b"\x00\x01\x02\x03\x04\x05\x06",bytes(range(1,7))),
                (6,4,b"\x00\x01\x02\x03\x04\x05\x06\x07\x08",bytes(range(1,9))),
            ):
                p.write_bytes(SIG+chunk(b"IHDR",struct.pack(">IIBBBBB",2,1,8,kind,0,0,0))+chunk(b"IDAT",zlib.compress(raw))+chunk(b"IEND",b""))
                w,h,n,rows=read_png(p)
                self.assertEqual((w,h,n,bytes(rows[0])),(2,1,bpp,expected))
    def test_actual_master(self):
        w,h,bpp,rows=read_png(ROOT/"assets/images/dk-media-player-1024.png")
        self.assertEqual((w,h),(1024,1024))
        self.assertIn(bpp,(3,4))
        data=metro_icon(32,ROOT)
        self.assertEqual(struct.unpack(">II",data[16:24]),(32,32))

if __name__=="__main__":
    unittest.main()
