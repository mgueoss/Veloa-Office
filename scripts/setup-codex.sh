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

# SQLite tests run headlessly. The desktop shell targets Windows x64.
if [[ -f "$HOME/.cargo/env" ]]; then
  source "$HOME/.cargo/env"
fi
if ! command -v rustup >/dev/null; then
  installer=$(mktemp)
  trap 'rm -f "$installer"' EXIT
  curl --proto '=https' --tlsv1.2 --fail --silent --show-error https://sh.rustup.rs -o "$installer"
  sh "$installer" -y --profile minimal --default-toolchain none --no-modify-path
  source "$HOME/.cargo/env"
fi
rustup toolchain install 1.94.0 --profile minimal --component rustfmt,clippy
cargo fetch --manifest-path src-tauri/Cargo.toml --locked --target "$(rustc -vV | awk '/^host:/ {print $2}')"
