#!/usr/bin/env python3
"""Update a DuckDNS A record without exposing the token in process arguments."""
import os
import sys
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def main() -> int:
    domain = os.environ.get("DUCKDNS_DOMAIN", "").strip().lower()
    token = os.environ.get("DUCKDNS_TOKEN", "").strip()
    if not domain or not token:
        print("DuckDNS domain/token configuration is missing", file=sys.stderr)
        return 2
    if not domain.endswith(".duckdns.org") or len(domain) > 253:
        print("DUCKDNS_DOMAIN must be a DuckDNS hostname", file=sys.stderr)
        return 2
    if any(not (part and len(part) <= 63 and part[0].isalnum() and part[-1].isalnum() and all(c.isalnum() or c == "-" for c in part)) for part in domain[:-len(".duckdns.org")].split(".")):
        print("DUCKDNS_DOMAIN has invalid labels", file=sys.stderr)
        return 2

    params = urlencode({"domains": domain[:-len(".duckdns.org")], "token": token, "ip": "", "verbose": "true"})
    request = Request("https://www.duckdns.org/update?" + params, headers={"User-Agent": "WerewolfVillage-Staging-DDNS/1.0"})
    try:
        with urlopen(request, timeout=15) as response:
            body = response.read(1024).decode("utf-8", "replace").strip()
    except Exception as exc:
        print(f"DuckDNS update request failed: {type(exc).__name__}", file=sys.stderr)
        return 1
    status = body.splitlines()[0].strip() if body else ""
    if status != "OK":
        print("DuckDNS rejected the update", file=sys.stderr)
        return 1
    print("DuckDNS update succeeded")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
