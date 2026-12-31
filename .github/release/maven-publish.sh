#!/bin/sh
set -eu

cd "${1:?usage: maven-publish.sh DIR, the folder maven.sh filled}"
tag="java-v${VERSION:?VERSION is the version decide found}"
[ -f "withruntime-$VERSION.jar" ] || { echo "maven-publish.sh: refused: the jar built is not $VERSION" >&2; exit 1; }
versions=$({ gh api --paginate "repos/$GITHUB_REPOSITORY/releases?per_page=100" --jq '.[] | select(.draft | not) | .tag_name | select(startswith("java-v")) | ltrimstr("java-v")'; echo "$VERSION"; } | sort -uV)
{
  echo '<?xml version="1.0" encoding="UTF-8"?>'
  echo "<metadata><groupId>com.withruntime</groupId><artifactId>withruntime</artifactId><versioning><latest>$VERSION</latest><release>$VERSION</release><versions>"
  printf '%s\n' "$versions" | sed 's|.*|<version>&</version>|'
  echo "</versions><lastUpdated>$(date -u +%Y%m%d%H%M%S)</lastUpdated></versioning></metadata>"
} > maven-metadata.xml
for file in *; do sha1sum "$file" | cut -d' ' -f1 | tr -d '\n' > "$file.sha1"; done
if [ "$(gh release view "$tag" --repo "$GITHUB_REPOSITORY" --json isDraft --jq .isDraft 2> /dev/null || true)" = true ]; then
  gh release delete "$tag" --repo "$GITHUB_REPOSITORY" --yes
fi
gh release create "$tag" --repo "$GITHUB_REPOSITORY" --target "$GITHUB_SHA" --draft --title "Java $VERSION" --notes "com.withruntime:withruntime:$VERSION, from https://withruntime.com/maven" ./*
gh release edit "$tag" --repo "$GITHUB_REPOSITORY" --draft=false --latest
