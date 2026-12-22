"""Tiny .env loader (standard library only).

Reads KEY=VALUE lines into os.environ without overriding variables that are
already set by the system. Keeps API keys out of source code.
"""

import os


def load_env(path):
    if not path or not os.path.exists(path):
        return
    with open(path, "r", encoding="utf-8") as handle:
        for raw in handle:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value
