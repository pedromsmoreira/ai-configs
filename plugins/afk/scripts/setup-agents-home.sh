#!/usr/bin/env bash
# Idempotent: ~/.agents/plugins home + optional Cursor / Claude harness links.
# Usage: setup-agents-home.sh [--cursor] [--claude] [--both] [AI_CONFIGS_ROOT]
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
default_root=$(cd "$here/../../.." && pwd)

enable_cursor=false
enable_claude=false
ai_configs_root=""

usage() {
  printf '%s\n' \
    "Usage: $(basename "$0") [--cursor] [--claude] [--both] [AI_CONFIGS_ROOT]" \
    "  Links plugins/afk from the ai-configs clone into ~/.agents/plugins/afk." \
    "  --cursor  Point ~/.cursor/plugins/local at ~/.agents/plugins (migrates existing plugins)." \
    "  --claude  Append claude-afk alias block to ~/.zshrc (macOS/Linux)." \
    "  Default with no harness flags: --both."
  exit "${1:-0}"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --cursor) enable_cursor=true ;;
    --claude) enable_claude=true ;;
    --both) enable_cursor=true; enable_claude=true ;;
    -h | --help) usage 0 ;;
    -*)
      printf 'Unknown option: %s\n' "$1" >&2
      usage 1
      ;;
    *)
      if [[ -n "$ai_configs_root" ]]; then
        printf 'Unexpected argument: %s\n' "$1" >&2
        usage 1
      fi
      ai_configs_root=$1
      ;;
  esac
  shift
done

if [[ -z "$ai_configs_root" ]]; then
  ai_configs_root=$default_root
fi

if ! $enable_cursor && ! $enable_claude; then
  enable_cursor=true
  enable_claude=true
fi

afk_src=$(cd "$ai_configs_root/plugins/afk" && pwd -P)
agents_home="${HOME}/.agents/plugins"
afk_link="${agents_home}/afk"

die() {
  printf '%s\n' "$1" >&2
  exit 1
}

same_path() {
  local a b
  a=$(cd "$1" && pwd -P)
  b=$(cd "$2" && pwd -P)
  [[ "$a" == "$b" ]]
}

link_afk_plugin() {
  mkdir -p "$agents_home"
  if [[ -L "$afk_link" ]]; then
    if same_path "$afk_link" "$afk_src"; then
      printf 'ok: %s already points at ai-configs plugins/afk\n' "$afk_link"
      return
    fi
    rm "$afk_link"
  elif [[ -e "$afk_link" ]]; then
    die "$afk_link exists and is not a symlink — move it aside, then re-run."
  fi
  ln -sfn "$afk_src" "$afk_link"
  printf 'linked %s -> %s\n' "$afk_link" "$afk_src"
}

migrate_into_agents_plugins() {
  local src_dir=$1
  local name entry dest
  shopt -s dotglob nullglob
  for entry in "$src_dir"/*; do
    [[ -e "$entry" ]] || continue
    name=$(basename "$entry")
    dest="${agents_home}/${name}"
    if [[ -e "$dest" ]]; then
      printf 'skip: %s already exists under %s\n' "$name" "$agents_home" >&2
      continue
    fi
    mv "$entry" "$dest"
    printf 'migrated %s -> %s\n' "$name" "$dest"
  done
  shopt -u dotglob nullglob
}

setup_cursor() {
  local cursor_local="${HOME}/.cursor/plugins/local"
  local plugins_parent
  plugins_parent=$(dirname "$cursor_local")
  mkdir -p "$plugins_parent" "$agents_home"

  if [[ -d "$cursor_local" && ! -L "$cursor_local" ]]; then
    migrate_into_agents_plugins "$cursor_local"
    local backup="${cursor_local}.migrated.$(date +%Y%m%d%H%M%S)"
    mv "$cursor_local" "$backup"
    printf 'renamed former %s to %s\n' "$cursor_local" "$backup"
  fi

  if [[ -L "$cursor_local" ]]; then
    if same_path "$cursor_local" "$agents_home"; then
      printf 'ok: %s already points at %s\n' "$cursor_local" "$agents_home"
      return
    fi
    rm "$cursor_local"
  elif [[ -e "$cursor_local" ]]; then
    die "$cursor_local exists and is not a symlink — resolve manually, then re-run."
  fi

  ln -sfn "$agents_home" "$cursor_local"
  printf 'linked %s -> %s\n' "$cursor_local" "$agents_home"
  printf 'Restart Cursor or reload the window, then run /setup-afk once.\n'
}

setup_claude_zsh() {
  local zshrc="${HOME}/.zshrc"
  local begin='# BEGIN setup-agents-home (afk)'
  local end='# END setup-agents-home (afk)'

  if [[ -f "$zshrc" ]] && grep -qF "$begin" "$zshrc"; then
    printf 'ok: Claude alias block already in %s\n' "$zshrc"
    return
  fi

  {
    printf '\n%s\n' "$begin"
    printf '%s\n' '# Launch Claude Code with the AFK plugin from ~/.agents/plugins/afk'
    printf '%s\n' "alias claude-afk='claude --plugin-dir \"\${HOME}/.agents/plugins/afk\"'"
    printf '%s\n' "$end"
  } >>"$zshrc"
  printf 'appended claude-afk alias to %s (open a new shell or run: source %s)\n' "$zshrc" "$zshrc"
}

link_afk_plugin

if $enable_cursor; then
  setup_cursor
fi

if $enable_claude; then
  if [[ "$(uname -s)" == "Darwin" ]] || [[ -n "${ZSH_VERSION:-}" ]] || [[ -f "${HOME}/.zshrc" ]]; then
    setup_claude_zsh
  else
    printf 'note: --claude on this host only links ~/.agents/plugins/afk; add claude --plugin-dir ~/.agents/plugins/afk to your shell profile if needed.\n'
  fi
fi

printf 'done: machine plugins live under %s (git pull in ai-configs updates via the afk link).\n' "$agents_home"