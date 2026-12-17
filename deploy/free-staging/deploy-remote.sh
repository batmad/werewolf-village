#!/usr/bin/env bash
set -Eeuo pipefail

SHA="${1:-}"
if [[ ! "$SHA" =~ ^[a-f0-9]{40}$ ]]; then
  echo "Usage: werewolf-staging-deploy <40-character-lowercase-commit-sha>" >&2
  exit 2
fi

ROOT=/opt/werewolf-staging
INCOMING="$ROOT/incoming/$SHA.tar.gz"
RELEASES="$ROOT/releases"
RELEASE="$RELEASES/$SHA"
ENV_FILE=/etc/werewolf-staging/app.env
PROJECT=werewolf-staging
ACTIVE_FILE=/var/lib/werewolf-staging/active-release

[[ -f "$INCOMING" ]] || { echo "Release archive not found: $INCOMING" >&2; exit 1; }
[[ -f "$ENV_FILE" ]] || { echo "Missing $ENV_FILE; run bootstrap first" >&2; exit 1; }

install -d -m 0755 "$RELEASES" /var/lib/werewolf-staging
TMP="$(mktemp -d "$RELEASES/.extract-$SHA.XXXXXX")"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT

# Reject archive path traversal and links before extraction.
python3 - "$INCOMING" <<'PY'
import sys, tarfile
from pathlib import PurePosixPath
archive=sys.argv[1]
with tarfile.open(archive, 'r:gz') as tf:
    for member in tf.getmembers():
        p=PurePosixPath(member.name)
        if p.is_absolute() or '..' in p.parts or member.issym() or member.islnk() or not (member.isfile() or member.isdir()):
            raise SystemExit(f"Unsafe release archive member: {member.name}")
PY

tar --extract --gzip --file "$INCOMING" --directory "$TMP" --no-same-owner --no-same-permissions
[[ -f "$TMP/Dockerfile" && -f "$TMP/compose.yaml" && -f "$TMP/package.json" ]] || {
  echo "Release archive is missing required project files" >&2
  exit 1
}
if [[ -e "$RELEASE" ]]; then
  echo "Release already exists: $RELEASE" >&2
  exit 1
fi
mv "$TMP" "$RELEASE"
trap - EXIT

PREVIOUS=""
if [[ -f "$ACTIVE_FILE" ]]; then PREVIOUS="$(cat "$ACTIVE_FILE")"; fi
compose() {
  local tag="$1"
  shift
  RELEASE_TAG="$tag" docker compose --project-name "$PROJECT" --env-file "$ENV_FILE" \
    --file "$RELEASE/compose.yaml" \
    --file "$RELEASE/deploy/free-staging/compose.staging.yaml" "$@"
}

rollback() {
  local status=$?
  if [[ "$status" -ne 0 ]]; then
    echo "Deployment failed; attempting rollback" >&2
    if [[ "$PREVIOUS" =~ ^[a-f0-9]{40}$ && -f "$RELEASES/$PREVIOUS/compose.yaml" ]]; then
      RELEASE_TAG="$PREVIOUS" docker compose --project-name "$PROJECT" --env-file "$ENV_FILE" \
        --file "$RELEASES/$PREVIOUS/compose.yaml" \
        --file "$RELEASES/$PREVIOUS/deploy/free-staging/compose.staging.yaml" up -d --no-build werewolf || true
    else
      RELEASE_TAG="$SHA" docker compose --project-name "$PROJECT" --env-file "$ENV_FILE" \
        --file "$RELEASE/compose.yaml" \
        --file "$RELEASE/deploy/free-staging/compose.staging.yaml" stop werewolf || true
    fi
  fi
  exit "$status"
}
trap rollback EXIT

export RELEASE_TAG="$SHA"
docker compose --project-name "$PROJECT" --env-file "$ENV_FILE" \
  --file "$RELEASE/compose.yaml" \
  --file "$RELEASE/deploy/free-staging/compose.staging.yaml" config --quiet
compose "$SHA" build --pull werewolf
compose "$SHA" up -d --no-build --remove-orphans werewolf

READY=false
for attempt in $(seq 1 60); do
  if curl --fail --silent --show-error http://127.0.0.1:3000/ready >/dev/null 2>&1; then
    READY=true
    break
  fi
  sleep 2
done
if [[ "$READY" != true ]]; then
  echo "New release did not become ready within 120 seconds" >&2
  docker compose --project-name "$PROJECT" --env-file "$ENV_FILE" \
    --file "$RELEASE/compose.yaml" \
    --file "$RELEASE/deploy/free-staging/compose.staging.yaml" logs --no-color werewolf >&2 || true
  exit 1
fi

printf '%s\n' "$SHA" > "$ACTIVE_FILE.tmp"
chmod 0644 "$ACTIVE_FILE.tmp"
mv "$ACTIVE_FILE.tmp" "$ACTIVE_FILE"
rm -f "$INCOMING"
trap - EXIT
echo "DEPLOYMENT_SUCCESS release=$SHA previous=${PREVIOUS:-none}"
