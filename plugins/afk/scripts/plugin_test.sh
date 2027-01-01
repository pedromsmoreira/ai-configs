#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
root=$(cd "$here/../../.." && pwd)
cd "$root"

plugin="plugins/afk"
fail() {
  printf '%s\n' "$1" >&2
  exit 1
}

manifest_string() {
  awk -v key="$2" '
    { sub(/\r$/, "") }
    $0 ~ "^  \"" key "\": \"" {
      line = $0
      sub("^  \"" key "\": \"", "", line)
      sub("\"[[:space:]]*,?[[:space:]]*$", "", line)
      print line
      found = 1
      exit
    }
    END { exit !found }
  ' "$1"
}

plugin_json="$plugin/.cursor-plugin/plugin.json"
name=$(manifest_string "$plugin_json" name) || fail "plugin.json missing name"
[[ "$name" == afk ]] || fail "plugin name is not afk"

for key in description version license logo; do
  value=$(manifest_string "$plugin_json" "$key") || fail "plugin.json missing $key"
  [[ -n "$value" ]] || fail "plugin.json missing $key"
done

[[ -f "$plugin/assets/logo.svg" ]] || fail "missing logo"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

while IFS= read -r skill_md; do
  basename "$(dirname "$skill_md")"
done < <(
  find "$plugin/skills" -mindepth 2 -maxdepth 2 -name SKILL.md | LC_ALL=C sort
) | LC_ALL=C sort >"$tmp/skills"

printf '%s\n' afk-plan afk-proof afk-review afk-run setup-afk | sort >"$tmp/expect-skills"
if ! diff -u "$tmp/expect-skills" "$tmp/skills" >"$tmp/skill-diff"; then
  printf '%s\n' "afk plugin skill directories drifted" >&2
  cat "$tmp/skill-diff" >&2
  exit 1
fi

for skill_name in afk-plan afk-proof afk-review afk-run setup-afk; do
  skill="$plugin/skills/$skill_name/SKILL.md"
  if ! grep -F -q 'disable-model-invocation: true' "$skill"; then
    fail "$skill must set disable-model-invocation: true"
  fi
done

if ! grep -q afk plugins/afk/README.md; then
  fail "afk README missing"
fi

if [[ ! -f plugins/afk/templates/pr-body.md ]]; then
  fail "missing pr-body template"
fi

if ! grep -q '## Summary' plugins/afk/templates/pr-body.md; then
  fail "pr-body template must lead with Summary"
fi

for setup_script in setup-agents-home.sh setup-agents-home.ps1; do
  [[ -f "$plugin/scripts/$setup_script" ]] || fail "missing scripts/$setup_script"
done
bash -n "$plugin/scripts/setup-agents-home.sh"

cd "$plugin/scripts"
npm ci --silent
npm run check --silent

printf '%s\n' "ok"