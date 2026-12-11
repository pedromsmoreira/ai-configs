#!/usr/bin/env bash
# Project config is written only under the given project root.
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
src="$here/project_config.sh"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

fail() {
  printf '%s\n' "$1" >&2
  exit 1
}

if [[ ! -f "$src" ]]; then
  fail "missing $src"
fi

project="$tmp/project"
mkdir -p "$project"
profile="$tmp/profile"
mkdir -p "$profile/rules"
printf '%s\n' 'existing rule' >"$profile/rules/keep.mdc"

bash "$src" .cursor/rules gitlab "$project" >"$tmp/project-out.txt"

if [[ ! -f "$project/.cursor/rules/devmode.mdc" ]]; then
  fail "project config is not at .cursor/rules/devmode.mdc"
fi
grep -q '^rules: .cursor/rules$' "$project/.cursor/rules/devmode.mdc" || fail "project config lost the rules path"
grep -q '^forge: gitlab$' "$project/.cursor/rules/devmode.mdc" || fail "project config lost the forge"
grep -q '^alwaysApply: true$' "$project/.cursor/rules/devmode.mdc" || fail "project config is not always applied"
if [[ -e "$profile/rules/devmode.mdc" || -e "$profile/.cursor" ]]; then
  fail "project config was written into the user profile"
fi
if [[ "$(cat "$profile/rules/keep.mdc")" != "existing rule" ]]; then
  fail "project config changed the user profile rules folder"
fi

set +e
bash "$src" ../secrets github "$project" >"$tmp/bad.txt" 2>&1
bad=$?
set -e
if [[ "$bad" -eq 0 ]]; then
  fail "rules path with .. was accepted"
fi

set +e
bash "$src" $'rules\nINJECTED' github "$project" >"$tmp/newline.txt" 2>&1
newline=$?
set -e
if [[ "$newline" -eq 0 ]]; then
  fail "rules path with a newline was accepted"
fi
if grep -q 'INJECTED' "$project/.cursor/rules/devmode.mdc"; then
  fail "rejected newline path was still written"
fi

cursor_dir="$tmp/cursor-home/.cursor"
mkdir -p "$cursor_dir"
set +e
bash "$src" rules github "$cursor_dir" >"$tmp/nested.txt" 2>&1
nested=$?
set -e
if [[ "$nested" -eq 0 ]]; then
  fail "writing .cursor/rules inside a .cursor directory was accepted"
fi
if [[ -e "$cursor_dir/.cursor" ]]; then
  fail "rejected nested write still created .cursor inside the profile"
fi

set +e
bash "$src" rules github >"$tmp/noroot.txt" 2>&1
noroot=$?
set -e
if [[ "$noroot" -eq 0 ]]; then
  fail "missing project root was accepted"
fi

bash "$src" 'docs\standards' github "$project" >"$tmp/slash-out.txt"
grep -q '^rules: docs/standards$' "$project/.cursor/rules/devmode.mdc" || fail "backslash rules path was not stored with slashes"

set +e
bash "$src" 'docs\..\secrets' github "$project" >"$tmp/dotdot.txt" 2>&1
dotdot=$?
set -e
if [[ "$dotdot" -eq 0 ]]; then
  fail "backslash rules path with .. was accepted"
fi
if grep -q 'secrets' "$project/.cursor/rules/devmode.mdc"; then
  fail "rejected backslash path was still written"
fi

nested_app="$tmp/cursor-home/.cursor/plugins/local/app"
mkdir -p "$nested_app"
set +e
bash "$src" rules github "$nested_app" >"$tmp/nested-app.txt" 2>&1
nested_app_code=$?
set -e
if [[ "$nested_app_code" -eq 0 ]]; then
  fail "a project root inside .cursor was accepted"
fi
if [[ -e "$nested_app/.cursor" ]]; then
  fail "rejected nested root still created .cursor"
fi

real="$tmp/real-project"
mkdir -p "$real"
link="$tmp/link-into-cursor"
if ln -s "$cursor_dir" "$link" && [[ -L "$link" ]]; then
  set +e
  bash "$src" rules github "$link" >"$tmp/link.txt" 2>&1
  link_code=$?
  set -e
  if [[ "$link_code" -eq 0 ]]; then
    fail "a symlink that resolves inside .cursor was accepted"
  fi
  if [[ -e "$cursor_dir/.cursor" ]]; then
    fail "rejected symlink still created .cursor inside the profile"
  fi

  mkdir -p "$cursor_dir/plugins/local"
  ln -s "$real" "$cursor_dir/plugins/local/devmode"
  bash "$src" .cursor/rules github "$cursor_dir/plugins/local/devmode" >"$tmp/real-out.txt"
  if [[ ! -f "$real/.cursor/rules/devmode.mdc" ]]; then
    fail "symlink to a real project did not write into that project"
  fi
  grep -q '^rules: .cursor/rules$' "$real/.cursor/rules/devmode.mdc" || fail "real project lost the rules path"
else
  rm -rf "$link"
fi

printf '%s\n' "ok"
