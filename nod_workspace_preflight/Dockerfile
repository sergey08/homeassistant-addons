FROM node:24.21.0-trixie-slim@sha256:173f125896c3b47ddf056734c7ea789d04595a6a08769a8f78e0df642781fb66 AS upstream
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /src
RUN git init && git remote add origin https://github.com/n8n-io/nod.git && git fetch --depth=1 origin ce67fab4cbfc15481c2978f213a762a34e3f6f2b && git checkout --detach FETCH_HEAD && test "$(git rev-parse HEAD)" = ce67fab4cbfc15481c2978f213a762a34e3f6f2b

COPY extract-upstream.mjs /tmp/extract-upstream.mjs
RUN node /tmp/extract-upstream.mjs /src /opt/nod-workspace-programs

FROM rust:1.100.0-bookworm@sha256:ade39a710ef85f3506cffcfec3e8a24ba090badef1dff2fb798f71d878833fea AS rtk
COPY --from=upstream /src/src/providers/docker/install-rtk.sh /tmp/install-rtk.sh
RUN sh /tmp/install-rtk.sh

FROM node:24.21.0-trixie-slim@sha256:173f125896c3b47ddf056734c7ea789d04595a6a08769a8f78e0df642781fb66
ARG NOD_RUNTIME_REFRESH
RUN apt-get update && apt-get install -y --no-install-recommends iptables python3 python-is-python3 python3-pip python3-venv python3-requests python3-bs4 pipx ffmpeg poppler-utils jq tesseract-ocr tesseract-ocr-eng tesseract-ocr-deu tesseract-ocr-por tesseract-ocr-spa tesseract-ocr-fra ca-certificates curl git unzip ripgrep libreoffice-writer-nogui libreoffice-calc-nogui libreoffice-impress-nogui fonts-liberation fonts-crosextra-carlito fonts-crosextra-caladea fonts-noto-core fonts-noto-cjk fonts-noto-color-emoji qpdf ghostscript zip xz-utils file sqlite3 tesseract-ocr-cat tesseract-ocr-ita tesseract-ocr-nld && rm -rf /var/lib/apt/lists/*
COPY --from=upstream /src/src/providers/docker/workspace-video.txt /tmp/workspace-video.txt
COPY --from=upstream /src/src/providers/docker/workspace-artifacts.txt /tmp/workspace-artifacts.txt
# Refresh security fixes in the pinned upstream locks until upstream adopts them.
RUN <<'PYTHON'
#!/usr/bin/env python3
from pathlib import Path
import re

replacements = {
    "workspace-video.txt": {
        "brotli==1.2.0": [
            "1.2.1",
            "264fd5b200f6f6170cb551a4b9fcaabf8aa846ddaefe72db4d5f49f9d3743df9",
            "b5b458950312830913f837e179ce9221000ab7a20b4e42d7b48c1fcd79140de1"
        ],
        "certifi==2026.7.22": [
            "2026.10.18",
            "73191c47aaa79da394e8fee2dbc2ec827432cab56311122c9e47abf79e390f62"
        ]
    },
    "workspace-artifacts.txt": {
        "pillow==12.3.0": [
            "13.0.0",
            "5f56499c1a74d2b862beb0c33b8016f99d095858455df9d21583bbbc1c15b582",
            "19b66ca0a4d25cc0200b381ce824c7ea090db61427315e73cfb05dbf1b35c369"
        ]
    }
}
for filename, pins in replacements.items():
    lock = Path("/tmp") / filename
    content = lock.read_text()
    for old_pin, (version, *hashes) in pins.items():
        name = old_pin.split("==")[0]
        updated = " \\\n    ".join([f"{name}=={version}", *(f"--hash=sha256:{digest}" for digest in hashes)])
        pattern = rf"^{re.escape(old_pin)} \\\n(?:[ \t]+--hash=sha256:[a-f0-9]{{64}}(?: \\\n|(?=\n|\Z)))+"
        content, count = re.subn(pattern, lambda _: updated, content, flags=re.MULTILINE)
        if count != 1:
            raise SystemExit(f"Expected one hashed requirement for {old_pin} in {filename}")
    lock.write_text(content)
PYTHON
# Sanitize the installed wheel in the same layer that downloads it.
RUN <<'SH'
set -eu
python3 -m venv /opt/yt-dlp
/opt/yt-dlp/bin/pip install --no-cache-dir --no-compile --require-hashes -r /tmp/workspace-video.txt
/opt/yt-dlp/bin/python - <<'PYTHON'
import ast
import base64
import csv
import hashlib
from importlib.metadata import distribution

package = distribution("yt-dlp")
name = "yt_dlp/extractor/shahid.py"
module = package.locate_file(name)
classes = {node.name for node in ast.parse(module.read_text()).body if isinstance(node, ast.ClassDef)}
if classes != {"ShahidBaseIE", "ShahidIE", "ShahidShowIE"}:
    raise SystemExit("Review the Shahid extractor before updating yt-dlp")

stub = b"""from .common import InfoExtractor
from ..utils import ExtractorError


class ShahidIE(InfoExtractor):
    _VALID_URL = r'https?://(?:www[.])?shahid[.]mbc[.]net/'

    def _real_extract(self, url):
        raise ExtractorError('Shahid is disabled in this Nod Workspace image', expected=True)


class ShahidShowIE(ShahidIE):
    pass
"""
module.write_bytes(stub)
digest = base64.urlsafe_b64encode(hashlib.sha256(stub).digest()).decode().rstrip("=")
record = package.locate_file(next(path for path in package.files if path.name == "RECORD"))
with record.open(newline="") as stream:
    rows = list(csv.reader(stream))
if sum(row[0] == name for row in rows) != 1:
    raise SystemExit("Expected one Shahid module in the yt-dlp package record")
with record.open("w", newline="") as stream:
    csv.writer(stream).writerows(
        [name, f"sha256={digest}", str(len(stub))] if row[0] == name else row
        for row in rows
    )
PYTHON
ln -s /opt/yt-dlp/bin/yt-dlp /usr/local/bin/yt-dlp
/opt/yt-dlp/bin/pip check
YTDLP_NO_LAZY_EXTRACTORS=1 yt-dlp --list-extractors > /tmp/yt-dlp-extractors
grep -qx youtube /tmp/yt-dlp-extractors
rm /tmp/yt-dlp-extractors
if yt-dlp --simulate 'https://shahid.mbc.net/en/movies/test/movie-1' >/tmp/shahid-check 2>&1; then
    exit 1
fi
grep -q 'Shahid is disabled in this Nod Workspace image' /tmp/shahid-check
rm /tmp/shahid-check
SH
RUN python3 -m venv --system-site-packages /opt/nod-artifacts && /opt/nod-artifacts/bin/pip install --no-cache-dir --require-hashes -r /tmp/workspace-artifacts.txt && /opt/nod-artifacts/bin/pip check
COPY --from=upstream --chmod=555 /src/src/providers/docker/save-video.py /usr/local/bin/save-video
COPY --from=rtk --chmod=555 /opt/rtk/bin/rtk /usr/local/bin/rtk
COPY --from=rtk /opt/rtk/LICENSE /usr/share/doc/rtk/LICENSE
# Keep the command user's Linux thread budget separate from Browser and Server.
RUN usermod --uid 61043 node && mkdir -p /workspace /home/node/.local/bin && chown -R node:node /workspace /home/node
RUN groupadd --gid 1002 nod-connected && useradd --uid 1002 --gid 1002 --create-home --shell /usr/sbin/nologin nod-connected && chmod 700 /home/nod-connected
COPY --from=upstream --chmod=555 /src/src/providers/docker/workspace-network.sh /usr/local/bin/nod-workspace-network
USER root
ENV LANG=C.UTF-8
ENV NPM_CONFIG_PREFIX=/home/node/.local
ENV PIPX_HOME=/home/node/.local/pipx
ENV PIPX_BIN_DIR=/home/node/.local/bin
ENV PATH=/opt/nod-artifacts/bin:/home/node/.local/bin:$PATH
WORKDIR /workspace

# HA preflight: optional fixed probe only; no host mounts.
RUN apt-get update && apt-get install -y --no-install-recommends util-linux && rm -rf /var/lib/apt/lists/*
COPY --from=upstream /src/LICENSE /usr/share/doc/nod/LICENSE
RUN groupadd -g 1001 nodgateway && useradd -M -u 1001 -g 1001 -s /usr/sbin/nologin nodgateway
COPY --from=upstream /opt/nod-workspace-programs /opt/nod-workspace-programs
COPY pairing-options.mjs pairing-receiver.mjs prepare-config.mjs resolve-server-peer.mjs transport.mjs probe-worker.mjs command-session.mjs resource-policy.mjs command-entry.py check-bot-workspace-header.mjs /app/
RUN node /app/check-bot-workspace-header.mjs && node --check /app/resolve-server-peer.mjs && node --check /app/prepare-config.mjs && node --check /app/transport.mjs && node --check /app/probe-worker.mjs && node --check /app/command-session.mjs && node --check /app/resource-policy.mjs && python3 -m py_compile /app/command-entry.py /opt/nod-workspace-programs/command.py /opt/nod-workspace-programs/stop.py
COPY --chmod=555 run.sh /usr/local/bin/nod-ha-workspace-preflight
COPY --chmod=444 selftest.py /opt/nod-workspace-selftest.py
RUN sh -n /usr/local/bin/nod-ha-workspace-preflight
ENTRYPOINT ["/usr/local/bin/nod-ha-workspace-preflight"]
CMD []
