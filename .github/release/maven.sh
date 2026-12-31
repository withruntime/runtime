#!/bin/sh
set -eu

to=${1:?usage: maven.sh DIR, run at the top of the tree}
mkdir -p "$to"
to=$(cd "$to" && pwd)
java_home=${JAVA_HOME_17_X64:-${JAVA_HOME:-}}
bin=${java_home:+$java_home/bin/}
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
cd sdks/java
version=$(sed -n 's|^  <version>\(.*\)</version>$|\1|p' pom.xml | head -1)

odd=$(find src/main/java \( -name '*[!A-Za-z0-9_.-]*' -o -name '-*' \) -print | head -1)
[ -z "$odd" ] || { echo "maven.sh: refused: a source name that is not plain under src/main/java" >&2; exit 1; }
find src/main/java -type f -name '*.java' | sort > "$out/sources"
"${bin}javac" --release 17 -encoding UTF-8 -proc:none -cp "" -Xlint:all -Werror -d "$out/classes" @"$out/sources"
base="$to/withruntime-$version"
"${bin}jar" --create --file "$base.jar" -C "$out/classes" .
"${bin}jar" --create --file "$base-sources.jar" -C src/main/java .
"${bin}javadoc" -quiet --release 17 -encoding UTF-8 -cp "" -Xdoclint:all,-missing -d "$out/javadoc" @"$out/sources"
"${bin}jar" --create --file "$base-javadoc.jar" -C "$out/javadoc" .
cp pom.xml "$base.pom"
