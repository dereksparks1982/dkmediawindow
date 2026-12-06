from pxr import Usd, UsdGeom, Gf
import pathlib, tempfile
with tempfile.TemporaryDirectory() as directory:
    file=str(pathlib.Path(directory)/"fixture.usda")
    stage=Usd.Stage.CreateNew(file)
    stage.SetTimeCodesPerSecond(24)
    root=UsdGeom.Xform.Define(stage,"/World")
    stage.SetDefaultPrim(root.GetPrim())
    cube=UsdGeom.Cube.Define(stage,"/World/Prop")
    op=cube.AddTranslateOp()
    op.Set(Gf.Vec3d(0,0,0),1)
    op.Set(Gf.Vec3d(3,0,0),24)
    UsdGeom.Camera.Define(stage,"/World/Camera")
    stage.GetRootLayer().Save()
    reopened=Usd.Stage.Open(file)
    assert reopened.GetTimeCodesPerSecond()==24
    assert reopened.GetPrimAtPath("/World/Prop").GetAttribute("xformOp:translate").Get(24)==Gf.Vec3d(3,0,0)
    assert reopened.GetPrimAtPath("/World/Camera").IsValid()
    print("OpenUSD scene round-trip passed")
