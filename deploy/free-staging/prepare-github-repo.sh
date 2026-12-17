#!/usr/bin/env bash
set -Eeuo pipefail

REPO_NAME="${1:-werewolf-village}"
DESCRIPTION="Werewolf Village multiplayer game — private source, public staging"

command -v git >/dev/null 2>&1 || { echo "Git is required" >&2; exit 1; }
command -v gh >/dev/null 2>&1 || { echo "GitHub CLI is required: https://cli.github.com/" >&2; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "Authenticate first with: gh auth login" >&2; exit 1; }

if [[ ! -d .git ]]; then
  git init --initial-branch=main
fi

if ! git config user.name >/dev/null || ! git config user.email >/dev/null; then
  echo "Set git user.name and user.email before creating the repository." >&2
  exit 1
fi

git add -A
if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  git commit -m "Import Werewolf Village RC47.15"
else
  if ! git diff --cached --quiet; then
    git commit -m "Prepare Werewolf Village free staging deployment"
  fi
fi

if git remote get-url origin >/dev/null 2>&1; then
  echo "An origin remote already exists: $(git remote get-url origin)" >&2
  echo "Refusing to replace it. Review the remote manually." >&2
  exit 1
fi

gh repo create "$REPO_NAME" --private --source . --remote origin --push --description "$DESCRIPTION"
echo "Private GitHub repository created and pushed. Configure the staging environment variables/secrets described in FREE_STAGING.md."
