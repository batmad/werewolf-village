#!/usr/bin/env bash
set -Eeuo pipefail

VOLUME=werewolf-staging_game-data
BACKUP_DIR=/var/backups/werewolf-staging
install -d -m 0700 "$BACKUP_DIR"
MOUNTPOINT="$(docker volume inspect --format '{{.Mountpoint}}' "$VOLUME")"
DB="$MOUNTPOINT/sessions.sqlite"
[[ -f "$DB" ]] || { echo "SQLite database not found in persistent Docker volume" >&2; exit 1; }
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="$BACKUP_DIR/sessions-$STAMP.sqlite"
TEMP="$DEST.tmp"
umask 077
trap 'rm -f "$TEMP"' EXIT

# sqlite3 .backup uses SQLite's online backup API; it is safe while the app is running.
sqlite3 "$DB" ".backup '$TEMP'"
chmod 0600 "$TEMP"
CHECK="$(sqlite3 "$TEMP" 'PRAGMA integrity_check;')"
[[ "$CHECK" == "ok" ]] || { echo "SQLite backup integrity check failed" >&2; exit 1; }
mv "$TEMP" "$DEST"
trap - EXIT
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'sessions-*.sqlite' -mtime +7 -delete
echo "BACKUP_SUCCESS file=$DEST integrity=ok"
