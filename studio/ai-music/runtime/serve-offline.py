#!/usr/bin/env python3
"""Internal, isolated ACE-Step Unix-socket server; no TCP listener."""
import os
from pathlib import Path
import socket
import sys

def main():
    root = Path(__file__).resolve().parent
    source = root / "source"
    if Path(sys.prefix).resolve() != root / "python":
        raise RuntimeError("Private interpreter required")
    if not (source / "checkpoints").is_dir():
        raise RuntimeError("Bundled checkpoints missing")
    # Confirm a distinct network namespace, not just a failed remote probe.
    host_ns = os.environ.get("DK_MUSIC_HOST_NETNS", "")
    local_ns = os.readlink("/proc/self/ns/net")
    if not host_ns.startswith("net:[") or host_ns == local_ns:
        raise RuntimeError("Private network namespace required")
    # Require no external route as an additional check.
    with socket.socket() as probe:
        probe.settimeout(1)
        try:
            probe.connect(("1.1.1.1", 443))
        except OSError:
            pass
        else:
            raise RuntimeError("External network unexpectedly reachable")
    token = os.environ.get("ACESTEP_API_KEY", "")
    if len(token) != 64 or not all(c in "0123456789abcdef" for c in token):
        raise RuntimeError("Invalid private engine token")
    endpoint = Path(os.environ["DK_MUSIC_SOCKET"])
    if endpoint.name != "api.sock" or not endpoint.is_absolute() or endpoint.exists():
        raise RuntimeError("Invalid private socket")
    os.umask(0o077)
    sys.path.insert(0, str(source))
    import acestep.api_server
    import uvicorn
    if not Path(acestep.api_server.__file__).resolve().is_relative_to(source):
        raise RuntimeError("Upstream import escaped bundled source")
    print("DK offline network namespace verified", flush=True)
    uvicorn.run(acestep.api_server.app, uds=str(endpoint), workers=1, access_log=False)

if __name__ == "__main__":
    main()
