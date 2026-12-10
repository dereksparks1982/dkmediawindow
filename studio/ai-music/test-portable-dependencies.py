#!/usr/bin/env python3
"""Cheap regression test for the real portable-dependency startup-file audit."""
import base64
import importlib.util
from pathlib import Path
import pickle
import tempfile

spec = importlib.util.spec_from_file_location("portable_dependencies", Path(__file__).with_name("build-portable-dependencies.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

def main():
    audit = module.audit_startup_paths
    sha = module.sha
    with tempfile.TemporaryDirectory() as td:
        work=Path(td); py=work/"python"; source=work/"source"
        site=py/"lib/python3.12/site-packages"; site.mkdir(parents=True)
        nested=site/"package"/"weights"; nested.mkdir(parents=True)
        binary=nested/"model.pth"; binary.write_bytes(pickle.dumps({"weights":[1,2,3]},protocol=4))
        before=sha(binary)
        (site/"ordinary.pth").write_text("package\n")
        (site/"distutils-precedence.pth").write_text("import _distutils_hack\n")
        hook=site/"_cuda_bindings_redirector.pth"; hook.write_text("import cuda_bindings_redirector\n")
        metadata=site/"cuda_bindings-12.9.4.dist-info"; metadata.mkdir()
        digest=base64.urlsafe_b64encode(bytes.fromhex(sha(hook))).decode().rstrip("=")
        (metadata/"RECORD").write_text(f"{hook.name},sha256={digest},{hook.stat().st_size}\n")
        assert len(audit(py,{site},work,source))==1 and sha(binary)==before
        for filename,contents,expected in [
            ("bad.pth",b"\x80\x04","Invalid Python startup"),
            ("external.pth",b"/tmp/external\n","External Python path"),
            ("escape.pth",b"../escape\n","External Python path"),
            ("unknown.pth",b"import\tunknown\n","Unexpected executable"),
        ]:
            file=site/filename; file.write_bytes(contents)
            try:
                audit(py,{site},work,source)
            except RuntimeError as error:
                assert expected in str(error),str(error)
            else:
                raise AssertionError(filename)
            file.unlink()
        hook.write_text("import tampered\n")
        try:
            audit(py,{site},work,source)
        except RuntimeError as error:
            assert "Unexpected executable" in str(error)
        else:
            raise AssertionError("tampered hook accepted")
    print("PASS: binary asset, verified hook, invalid startup, external path, traversal, unknown executable and tampered hook")
if __name__=="__main__":
    main()
