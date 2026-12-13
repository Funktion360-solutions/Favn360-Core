#!/usr/bin/env bash
# Generate a reviewable R20a dependency candidate. Run only on a clean disposable checkout.
set -euo pipefail
if [[ -n "$(git status --porcelain --untracked-files=normal)" ]]; then
  echo "Use a clean checkout; this script changes package.json and package-lock.json." >&2
  exit 1
fi
# Explicit candidates from the recorded npm audit; confirm availability/peer metadata through npm.
npm view next@16.5.1 version engines peerDependencies --json
npm view eslint-config-next@16.5.1 version peerDependencies --json
npm view zod@4.6.7 version --json
npm install --package-lock-only --ignore-scripts --save-exact next@16.5.1 zod@4.6.7
npm install --package-lock-only --ignore-scripts --save-dev --save-exact eslint-config-next@16.5.1
# Non-forced transitive repairs only. Do not ignore a nonzero audit result.
npm audit fix --package-lock-only --ignore-scripts --audit-level=high
npm ci
npm run check:release
