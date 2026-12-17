# RC47.15 Public GitHub Staging Environment Patch

Apply this patch to the root of the existing `batmad/werewolf-village` checkout.

This version is specifically for a PUBLIC repository on GitHub Free:
- The `deploy-staging` job references `environment: staging`.
- The post-deploy `staging` acceptance job also references `environment: staging`.
- Variables and secrets are therefore read from the `staging` environment.
- Deployment remains restricted to `main` and gated on acceptance, endurance, and evidence success.

## Apply on Windows
1. Extract this ZIP.
2. Copy the extracted `.github`, `tests`, and `FREE_STAGING.md` into your repository root, allowing overwrite.
3. In CMD at repository root run:

```cmd
node --test tests/ci-pipeline.test.js tests/free-staging-deployment.test.js
npm run check
npm run preflight
git status
git add .github/workflows/release-candidate.yml FREE_STAGING.md tests/ci-pipeline.test.js tests/free-staging-deployment.test.js
git commit -m "Configure public GitHub staging environment"
git push origin main
```

## Configure the GitHub environment
Open Settings -> Environments -> New environment. Create exactly `staging`.
Set deployment branches to `main`.

Environment variables:
- `STAGING_HOST` = DuckDNS hostname, without `https://`
- `STAGING_USER` = `ubuntu` or your dedicated VM deployment user
- `STAGING_ORIGIN` = `https://<your-duckdns-hostname>`

Environment secrets:
- `STAGING_SSH_PRIVATE_KEY` = full private SSH key text
- `STAGING_KNOWN_HOSTS` = known_hosts entry whose SSH host-key fingerprint has been verified independently

No credentials are included in this patch. Never commit private keys, DuckDNS tokens, `.env` files, or database files.

Do not trigger `deploy_free_staging=true` until the Oracle VM is provisioned, the SSH deploy key is installed, the host key is verified, DuckDNS resolves correctly, and ports 80/443 are reachable.
