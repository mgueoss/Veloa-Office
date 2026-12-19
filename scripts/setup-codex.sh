#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
required_node=$(<.nvmrc)
pnpm_version=$(node -p "require('./package.json').packageManager.split('@')[1]")
if [[ "$(node -p 'process.versions.node.split(".")[0]')" != "$required_node" ]]; then
  echo "Selecione Node.js $required_node no ambiente Codex antes de executar o setup." >&2
  exit 1
fi

if command -v pnpm >/dev/null && [[ "$(pnpm --version)" == "$pnpm_version" ]]; then
  package_manager=(pnpm)
else
  package_manager=(npx --yes "pnpm@$pnpm_version")
fi

"${package_manager[@]}" install --frozen-lockfile
if [[ ! -x /usr/bin/chromium ]]; then
  "${package_manager[@]}" exec playwright install chromium
fi
