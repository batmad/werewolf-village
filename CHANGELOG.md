# RC47.15 — Free public staging deployment layer

- Add Oracle Always Free ARM64 VM bootstrap for Docker Engine, Compose, Caddy, DuckDNS, UFW, and root-only secrets.
- Add Caddy HTTPS reverse proxy to the existing loopback-only app; forward verified remote host as `X-Real-IP` to preserve per-client rate limiting.
- Add immutable SHA-addressed remote deployment with archive path validation, ARM64 image build, `/ready` health wait, and automatic rollback.
- Add gated GitHub Actions deployment after acceptance, endurance and evidence-index jobs pass; follow with public HTTPS and 5/15-player staging acceptance.
- Add daily online SQLite backup with integrity check and seven-day local retention.
- Add private GitHub repository bootstrap and operator documentation.
- No gameplay, React, artwork, or application architecture rewrite.

# RC47.14 — Consolidated release hardening

- Pin validated public DNS answers to staging TLS connections.
- Fail closed on incomplete acceptance evidence and failed upstream jobs.
- Run hosted regression as six parallel shards.
