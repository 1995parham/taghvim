#!/usr/bin/env bash
# Copies the data repository into extension/data/. The extension uses this copy
# when GitHub is not available and it has no saved copy (for example, offline on the first run).
# Everything is copied, also the background photos, so the page never waits for the network.
#
# It also writes extension/data/source.json: the repository, branch, and commit of the data.
# The extension uses this repository as its default data source.
# Set DATA_REPOSITORY (owner/repo) and DATA_BRANCH to override what git reports.
set -euo pipefail
cd "$(dirname "$0")/.."
src=data-repo
dst=extension/data
copied=(hijri.json backgrounds.json iran spain images backgrounds)
# A symlink in the data could put any file of the build machine into the package: refuse it.
# ("$src/" follows data-repo itself, which can be a symlink to a clone.)
links=$(cd "$src/" && find "${copied[@]}" -type l)
if [[ -n "$links" ]]; then
  echo "the data repository has symlinks; the build refuses them:" >&2
  echo "$links" >&2
  exit 1
fi
remote=$(git -C "$src" remote get-url origin 2>/dev/null || true)
repository=${DATA_REPOSITORY:-$(sed -E 's#^(git@github\.com:|https://github\.com/)##; s#\.git$##' <<<"$remote")}
branch=${DATA_BRANCH:-$(git -C "$src" rev-parse --abbrev-ref HEAD 2>/dev/null || echo main)}
commit=$(git -C "$src" rev-parse HEAD 2>/dev/null || echo unknown)
if [[ ! "$repository" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]; then
  echo "cannot find the data repository (set DATA_REPOSITORY=owner/repo)" >&2
  exit 1
fi
# The same rule as isValidSource() in extension/lib/settings.js; it also keeps source.json valid JSON.
if [[ ! "$branch" =~ ^[A-Za-z0-9_./-]+$ || "/$branch/" =~ /\.\.?/ ]]; then
  echo "the data branch is not valid: $branch (set DATA_BRANCH)" >&2
  exit 1
fi
rm -rf "$dst"
mkdir -p "$dst"
cp "$src/hijri.json" "$src/backgrounds.json" "$dst/"
# The event sets: <set>/recurring.json and <set>/years/<year>.json.
for set in iran spain; do
  mkdir -p "$dst/$set/years"
  cp "$src/$set/recurring.json" "$dst/$set/"
  cp "$src/$set"/years/*.json "$dst/$set/years/"
done
cp -R "$src/images" "$dst/images"
cp -R "$src/backgrounds" "$dst/backgrounds"
cat > "$dst/source.json" <<JSON
{
  "repository": "$repository",
  "branch": "$branch",
  "commit": "$commit"
}
JSON

echo "data copied to $dst: $(find "$dst" -type f | wc -l | tr -d ' ') files, from $repository@$branch ($commit)"
