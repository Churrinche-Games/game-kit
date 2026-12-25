#!/usr/bin/env python3
"""Offer a folder on the local network, to try a game on a phone.

  python3 tools/try/serve.py ~/src/<game>/build/web 8003          a web build
  python3 tools/try/serve.py --http ~/src/<game>/build/android 8002   APKs to download

Godot's web builds only start over HTTPS, so the script makes its own certificate the first time and
keeps it out of the repo, in ~/.cache/churrinche-try. The phone warns about it once: go on anyway.
Every request is printed.
"""

import argparse
import functools
import http.server
import pathlib
import ssl
import subprocess

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("folder", type=pathlib.Path)
parser.add_argument("port", type=int)
parser.add_argument("--http", action="store_true", help="plain HTTP, enough to download APKs")
args = parser.parse_args()
if not args.folder.is_dir():
    parser.error(f"{args.folder} is not a folder")

context = None
if not args.http:
    keep = pathlib.Path.home() / ".cache" / "churrinche-try"
    keep.mkdir(parents=True, exist_ok=True, mode=0o700)
    cert, key = keep / "cert.pem", keep / "key.pem"
    if not (cert.exists() and key.exists()):
        subprocess.run(
            ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "365",
             "-subj", "/CN=churrinche-try", "-keyout", str(key), "-out", str(cert)],
            check=True, capture_output=True,
        )
        key.chmod(0o600)
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(cert, key)


class Server(http.server.ThreadingHTTPServer):
    def finish_request(self, request, address):
        # The handshake happens here, in the request's own thread: a phone that stalls blocks nobody.
        request.settimeout(30)
        if context:
            try:
                request = context.wrap_socket(request, server_side=True)
            except (ssl.SSLError, OSError):
                return
        super().finish_request(request, address)


ip = subprocess.run(["ipconfig", "getifaddr", "en0"], capture_output=True, text=True).stdout.strip()
print(f"{'http' if args.http else 'https'}://{ip or 'localhost'}:{args.port}", flush=True)
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(args.folder))
Server(("0.0.0.0", args.port), handler).serve_forever()
