# GitHub repository setup

The source is private by default. Public staging is served from the OCI VM and does not require exposing the source repository.

## Automated setup

Install Git and GitHub CLI, authenticate with `gh auth login`, then from this `project` directory run:

```bash
bash deploy/free-staging/prepare-github-repo.sh werewolf-village
```

This creates a private GitHub repository and pushes the current source. It refuses to replace an existing `origin` remote.

## Manual setup

1. Create an empty private repository named `werewolf-village` on GitHub.
2. From this directory:

```bash
git init --initial-branch=main
git add -A
git commit -m "Import Werewolf Village RC47.15"
git remote add origin https://github.com/YOUR_ACCOUNT/werewolf-village.git
git push -u origin main
```

3. Configure the `staging` environment variables and secrets in `FREE_STAGING.md`.
4. Run the consolidated release candidate workflow. Select the manual deployment input only after the VM bootstrap is complete.

Do not commit `.env`, DuckDNS tokens, SSH private keys, SQLite databases, or staging runtime artifacts.
