# Werewolf Village — Free Public Staging (RC47.15)

This deployment layer reuses the existing RC47.14 application, Dockerfile, Compose hardening, SQLite storage, readiness endpoint, and acceptance workflows. It does not restart gameplay development.

## Target architecture

- **Compute:** Oracle Cloud Infrastructure Always Free Ampere A1 VM, Ubuntu Server 24.04 LTS ARM64, initially 1 OCPU / 6 GB RAM.
- **Application:** existing Docker image, built natively on the ARM64 VM.
- **Persistence:** existing Compose named volume `game-data` mounted at `/app/data` (SQLite).
- **Reverse proxy / TLS:** Caddy on the VM host, reverse proxying to `127.0.0.1:3000`; it forwards the actual client IP in `X-Real-IP` so the existing per-client rate limits remain effective.
- **DNS:** DuckDNS free subdomain, refreshed every five minutes by a systemd timer.
- **Backups:** daily SQLite online backup, integrity-checked and retained for seven days on the VM.
- **CI/CD:** existing GitHub Actions release candidate workflow; deployment is an explicit manual input and only runs after acceptance, endurance, and evidence gates succeed.
- **Repository:** private GitHub repository by default. Public staging does not require public source code.

Cloudflare Tunnel is intentionally not required: publishing a stable named Tunnel hostname requires a domain, while a DuckDNS subdomain plus Caddy avoids buying one. Cloudflare Tunnel does support WebSockets, but is not needed in this topology.

## Free-tier constraints — read before provisioning

1. OCI Always Free A1 currently includes up to 1,500 OCPU-hours and 9,000 GB-hours monthly (equivalent to 2 OCPU and 12 GB RAM continuously), plus eligible block storage. Use only resources explicitly labelled **Always Free** in the OCI Console. Source: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm
2. A1 Always Free capacity can be unavailable in the selected home region. Oracle documents `out of host capacity` as a temporary capacity issue.
3. OCI may reclaim Always Free compute instances that meet its idle criteria for a seven-day period. This is a staging compromise, not an uptime guarantee. Keep source, backups, and release artifacts outside the VM.
4. OCI account verification may request a payment card. Do not upgrade the account or provision paid resources. Configure budget/cost alerts and check the **Always Free** label before creating resources.
5. GitHub Actions on a private repository consumes the included monthly quota for the account plan. Monitor Settings → Billing and plans → Actions. If the quota is exhausted, do not enable paid overages; wait for the quota reset or run the acceptance workflow locally.
6. Public staging means anyone who knows the URL can visit and create/join game rooms. Do not store personal data or use this staging service for sensitive activity.

## Phase A — create the free VM

1. Create an OCI Free Tier account and select the home region carefully. Always Free compute is provisioned in the home region.
2. Create a VCN with a public subnet and Internet Gateway, or use the OCI wizard's equivalent public-network setup.
3. Create an instance with:
   - Image: Ubuntu 24.04 LTS, ARM64 / aarch64, Always Free eligible.
   - Shape: `VM.Standard.A1.Flex`.
   - Shape size: start at 1 OCPU and 6 GB RAM. Do not exceed the tenancy's 2 OCPU / 12 GB A1 Always Free aggregate.
   - Boot volume: 50 GB, and confirm it is Always Free eligible.
   - Assign a public IPv4 address.
   - Add your SSH public key. Never upload your private SSH key to OCI or ChatGPT.
4. In the VCN Security List or Network Security Group, add ingress rules:
   - TCP 22 from **your administrator IP only**.
   - TCP 80 from `0.0.0.0/0` (Let's Encrypt HTTP challenge and HTTP→HTTPS redirect).
   - TCP 443 from `0.0.0.0/0` (public HTTPS/WebSocket traffic).
   - Do **not** expose TCP 3000 publicly.
5. SSH into the VM as the Ubuntu image's default user, usually `ubuntu`.

## Phase B — prepare DNS, Docker and HTTPS

1. Create a free subdomain at https://www.duckdns.org/ and copy the DuckDNS token.
2. Copy the folder `project/deploy/free-staging/` from this package to the VM, preserving all files. For example, from your workstation:

   ```bash
   scp -r project/deploy/free-staging ubuntu@YOUR_VM_PUBLIC_IP:/tmp/werewolf-free-staging
   ```

3. On the VM, run:

   ```bash
   sudo bash /tmp/werewolf-free-staging/bootstrap-ubuntu.sh YOUR-SUBDOMAIN.duckdns.org
   ```

   Enter the DuckDNS token when prompted. The input is hidden. The token is stored in a root-only file at `/etc/werewolf-staging/duckdns.env` and is not part of the repository or deployment archive.
4. The bootstrap installs Docker Engine + Compose, Caddy, a DuckDNS updater and timer, creates the root-only application environment file, and configures UFW for SSH/HTTP/HTTPS. It adds the Ubuntu deployment user to the Docker group; disconnect and reconnect SSH before deploying.
5. Confirm DNS resolves to the VM's public IP. Confirm Caddy is active:

   ```bash
   systemctl status duckdns-update.timer --no-pager
   systemctl status caddy --no-pager
   docker version
   docker compose version
   getent ahostsv4 YOUR-SUBDOMAIN.duckdns.org
   ```
6. Caddy will automatically request and renew a publicly trusted certificate once DNS points to the VM and OCI ingress allows ports 80/443. Caddy's automatic HTTPS requirements: https://caddyserver.com/docs/automatic-https

## Phase C — create a private GitHub repository

Prerequisites on the workstation: Git and GitHub CLI (`gh`). Authenticate using `gh auth login`.

From the `project` directory, run:

```bash
bash deploy/free-staging/prepare-github-repo.sh werewolf-village
```

The script creates a **private** repository, commits the current release candidate, configures `origin`, and pushes `main`. It refuses to overwrite an existing origin. If you prefer the GitHub website, create a new empty private repository, then add it as `origin` and push the branch manually.

The repository does not need to be public for public game access. Do not switch it to public merely to get free Actions minutes; source visibility is a separate decision.

## Phase D — configure GitHub Actions deployment credentials

**This repository is public. GitHub Free supports deployment Environments, environment variables, and environment secrets for public repositories.** Use an environment named `staging`; the deployment and post-deployment acceptance jobs both reference it. Sources:
- https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments
- https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments

1. Open GitHub → `batmad/werewolf-village` → **Settings** → **Environments** → **New environment**.
2. Create the environment named exactly `staging`.
3. Under deployment branches, restrict deployments to `main`. Do not add required reviewers unless you intentionally want a manual approval pause.
4. Open the `staging` environment's **Variables** and add:

   | Name | Value |
   |---|---|
   | `STAGING_HOST` | Your DuckDNS hostname, without `https://` |
   | `STAGING_USER` | `ubuntu` (or the dedicated deployment user on the VM) |
   | `STAGING_ORIGIN` | `https://your-subdomain.duckdns.org` |

5. Under the `staging` environment's **Secrets**, add:

   | Name | Value |
   |---|---|
   | `STAGING_SSH_PRIVATE_KEY` | Full contents of the deployment private SSH key |
   | `STAGING_KNOWN_HOSTS` | Verified SSH known_hosts line(s) for the DuckDNS hostname |

6. Create a dedicated SSH key pair on your workstation and install only its `.pub` key in the VM deployment user's `~/.ssh/authorized_keys`:

   ```bash
   ssh-keygen -t ed25519 -N "" -C werewolf-staging-deploy -f werewolf-staging-deploy
   ```

7. Verify the VM SSH host-key fingerprint against the Oracle console or another trusted channel before storing its known_hosts entry. Do not trust an unverified `ssh-keyscan` result.
8. Never commit the private key, DuckDNS token, `.env` files, or credentials. Public repository source is visible to everyone.

The deployment job is restricted to `main` and remains gated on successful acceptance, endurance, and evidence jobs. Environment secrets are only exposed to jobs that explicitly reference `staging`.

## Phase E — deploy and verify

1. Open GitHub → Actions → **Consolidated release candidate** → Run workflow.
2. Select the `main` branch.
3. Set `Deploy this exact commit to the prepared Oracle Always Free staging VM` to `true`.
4. Leave `staging_origin` blank to use the `STAGING_ORIGIN` environment variable.
5. The workflow runs acceptance, endurance, and the commit-bound evidence gate first. Only if all pass does it transfer the exact commit archive over pinned SSH and run the remote deployment script.
6. The remote script validates the archive paths, builds the ARM64 Docker image, deploys with the existing persistent SQLite volume, waits up to 120 seconds for `/ready`, and rolls back to the previously active image if readiness fails.
7. The staging job then checks the public HTTPS origin, release identity, security headers, method restrictions, and authenticated 5-player / 15-player gameplay.
8. Review `release-candidate-evidence`, `free-staging-deployment-evidence`, and `staging-acceptance-evidence` before announcing the URL.

## Operations

- Current release: `/var/lib/werewolf-staging/active-release`.
- Release archives: `/opt/werewolf-staging/incoming/`.
- Immutable release directories: `/opt/werewolf-staging/releases/<commit-sha>/`.
- SQLite volume: Docker Compose volume `werewolf-staging_game-data`.
- App env: `/etc/werewolf-staging/app.env` (root-only).
- DuckDNS token: `/etc/werewolf-staging/duckdns.env` (root-only).
- Caddy config: `/etc/caddy/Caddyfile`.
- App logs: `docker compose --project-name werewolf-staging --file /opt/werewolf-staging/releases/$(cat /var/lib/werewolf-staging/active-release)/compose.yaml logs --tail=200 werewolf`.
- Caddy logs: `journalctl -u caddy -n 200 --no-pager`.
- DuckDNS timer logs: `journalctl -u duckdns-update.service -n 50 --no-pager`.
- Backup timer: `systemctl status werewolf-staging-backup.timer --no-pager`.
- Backup files: `/var/backups/werewolf-staging/` (root-only; local to this VM). The online SQLite `.backup` command is verified with `PRAGMA integrity_check`; this protects against ordinary application deploy failures, but a VM deletion/reclaim also deletes these local backups. Download important backups off the VM if they must survive VM loss.

Never delete the Compose volume during a routine deploy. `docker compose down -v` deletes persistent game data and is not part of the deployment script.

## Rollback

The deploy script records the active commit only after `/ready` succeeds. If a new image fails readiness, it attempts to restart the previous immutable image. To manually roll back, SSH to the VM and run the prior release's Compose configuration with its recorded commit SHA. Preserve the SQLite volume.

## Public staging limitations

- One Node.js process and one VM: no horizontal scaling or high availability.
- The application currently keeps room/session state in one process with SQLite snapshots; do not add multiple app replicas without a shared-state redesign.
- Oracle Always Free is best-effort staging infrastructure. It is not a production SLA.
- No email, payment, analytics, or third-party paid service is introduced.
