#!/usr/bin/env python3
import ast, math, unittest
from pathlib import Path
source=Path(__file__).resolve().parents[2]/"docs/continuous-disc-vlc.py"
tree=ast.parse(source.read_text())
nodes=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=="disc_adjust" or isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=="ADJUST_RANGES" for t in n.targets)]
env={"math":math}
exec(compile(ast.Module(body=nodes,type_ignores=[]),str(source),"exec"),env)
class Player:
    def __init__(self): self.calls=[]
    def video_set_adjust_float(self,k,v): self.calls.append((k,v))
    def video_set_adjust_int(self,k,v): self.calls.append((k,v))
class AdjustmentTest(unittest.TestCase):
    def test_apply_and_reset(self):
        p=Player();v=dict(enabled=True,contrast=1.2,brightness=1.1,hue=-30,saturation=1.5,gamma=1.2)
        f=env["disc_adjust"]
        self.assertEqual(f(p,{},"adjust",v),v)
        self.assertEqual(p.calls,[(1,1.2),(2,1.1),(3,-30),(4,1.5),(5,1.2),(0,1)])
        self.assertFalse(f(p,v,"adjust-reset",None)["enabled"])
        self.assertEqual(p.calls[-1],(0,0))
    def test_invalid(self):
        p=Player();v=dict(enabled=True,contrast=1,brightness=1,hue=0,saturation=1,gamma=1)
        for bad in [dict(v,gamma=0),dict(v,hue=True),dict(v,brightness=float("nan")),dict(v,extra=1),None]:
            with self.assertRaises(RuntimeError):env["disc_adjust"](p,v,"adjust",bad)
        self.assertEqual(p.calls,[])
if __name__=="__main__":unittest.main()
