# RC47.12 regression execution note

A fresh six-shard `npm test` run was attempted in the packaging environment. The orchestration did not finish within the execution window, so no aggregate full-suite result is claimed.

Individually captured shard evidence:
- Shard 1: 92/92 passed.
- Shard 2: 79/79 passed (includes the new staging allowlist and DNS tests).

Shards 3–6 were not completed in this run. This is partial evidence only and does not close the full regression gate.
