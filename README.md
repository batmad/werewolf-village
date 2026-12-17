<!-- Current release candidate: RC47.15 (1.0.0-rc.47.15) -->
# Werewolf Village — RC47.15

Release `1.0.0-rc.47.15`. Gameplay feature scope remains frozen. This consolidated deployment batch adds an Oracle Always Free ARM64 staging bootstrap, free DuckDNS + Caddy HTTPS, secure SSH-based immutable deployments with readiness rollback, daily verified SQLite backups, and a gated deployment job integrated into the existing release-candidate workflow. It reuses the existing Node.js, React bundle build, Dockerfile, Compose hardening, SQLite storage and multiplayer acceptance. See `FREE_STAGING.md`, `GITHUB_REPOSITORY_SETUP.md`, `CHECKPOINT.md`, and `RELEASE_ACCEPTANCE.md`.

Public staging does not require public source code; the repository bootstrap defaults to private. Live deployment remains pending until the owner provisions the VM, configures the GitHub environment, and authorizes the first hosted run.
