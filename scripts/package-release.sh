#!/bin/sh
# Package an HXWRT release tarball with SHA256 checksums.
#
# Creates dist/hxwrt-<version>.tar.gz containing packages/, scripts/
# and tests/ (plus top-level docs when present), and a SHA256SUMS
# file next to it. Excludes .git, dist/ itself and editor junk.
# Deterministic where the local tar supports it.

set -eu

VERSION="${HXWRT_VERSION:-1.0.0}"
OUT_DIR=""
DRY_RUN=0

usage() {
	cat <<'EOF'
Usage: package-release.sh [--version X.Y.Z] [--out DIR] [--dry-run]

Create dist/hxwrt-<version>.tar.gz and dist/SHA256SUMS.

  --version X.Y.Z   Release version (default: 1.0.0 or $HXWRT_VERSION)
  --out DIR         Output directory (default: ./dist)
  --dry-run         Print commands, change nothing
  -h, --help        This help
EOF
}

die() {
	echo "package-release.sh: $*" >&2
	exit 1
}

while [ $# -gt 0 ]; do
	case "$1" in
		--version) [ $# -ge 2 ] || die "--version needs a value"; VERSION="$2"; shift 2 ;;
		--out) [ $# -ge 2 ] || die "--out needs a directory"; OUT_DIR="$2"; shift 2 ;;
		--dry-run) DRY_RUN=1; shift ;;
		-h|--help) usage; exit 0 ;;
		*) die "unknown option: $1 (try --help)" ;;
	esac
done

case "$VERSION" in
	[0-9]*.[0-9]*.[0-9]*) ;;
	*) die "version must look like X.Y.Z, got: $VERSION" ;;
esac

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
[ -n "$OUT_DIR" ] || OUT_DIR="$ROOT_DIR/dist"

TARBALL="$OUT_DIR/hxwrt-$VERSION.tar.gz"
SUMS="$OUT_DIR/SHA256SUMS"
STAGE_NAME="hxwrt-$VERSION"

# Files to ship: only what exists, so this also works for partial trees.
INCLUDE=""
for item in packages scripts tests README.md LICENSE CHANGELOG.md docs; do
	[ -e "$ROOT_DIR/$item" ] && INCLUDE="$INCLUDE $item"
done
[ -n "$INCLUDE" ] || die "nothing to package under $ROOT_DIR"

echo "package-release.sh: version: $VERSION"
echo "package-release.sh: include:$INCLUDE"
echo "package-release.sh: tarball: $TARBALL"

if [ "$DRY_RUN" = "1" ]; then
	echo "[dry-run] mkdir -p $OUT_DIR"
	echo "[dry-run] tar -czf $TARBALL (from $ROOT_DIR:$INCLUDE, prefix $STAGE_NAME/)"
	echo "[dry-run] sha256sum hxwrt-$VERSION.tar.gz > $SUMS"
	exit 0
fi

mkdir -p "$OUT_DIR"

# Stage under a versioned prefix without copying the tree: GNU tar
# --transform rewrites paths; fall back to plain paths elsewhere.
if tar --help 2>&1 | grep -q -- '--transform'; then
	# shellcheck disable=SC2086
	tar --sort=name --owner=0 --group=0 --numeric-owner \
		--exclude='.git' --exclude='dist' --exclude='*.swp' \
		--exclude='*~' --exclude='node_modules' \
		--transform "s,^,$STAGE_NAME/," \
		-czf "$TARBALL" -C "$ROOT_DIR" $INCLUDE
else
	# shellcheck disable=SC2086
	tar --exclude='.git' --exclude='dist' --exclude='*.swp' \
		--exclude='*~' --exclude='node_modules' \
		-czf "$TARBALL" -C "$ROOT_DIR" $INCLUDE
fi

if command -v sha256sum >/dev/null 2>&1; then
	(cd "$OUT_DIR" && sha256sum "hxwrt-$VERSION.tar.gz" > SHA256SUMS)
elif command -v shasum >/dev/null 2>&1; then
	(cd "$OUT_DIR" && shasum -a 256 "hxwrt-$VERSION.tar.gz" > SHA256SUMS)
else
	die "neither sha256sum nor shasum found; tarball written but no checksum"
fi

echo "package-release.sh: wrote $TARBALL"
cat "$SUMS"
echo "package-release.sh: verify with: (cd $OUT_DIR && sha256sum -c SHA256SUMS)"
