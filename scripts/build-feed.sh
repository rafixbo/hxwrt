#!/bin/sh
# Build the HXWRT feed with an OpenWrt SDK.
#
# Target: Imou HX21, mediatek/filogic. Use the SDK matching your
# firmware: OpenWrt 25.12 SDK produces .apk packages, 24.10 SDK
# produces .ipk packages. Packages are architecture independent,
# but building with the matching SDK keeps dependencies honest.
#
# This script only builds packages. It never flashes a router.

set -eu

SDK_DIR=""
FEED_DIR=""
JOBS=""
DRY_RUN=0

usage() {
	cat <<'EOF'
Usage: build-feed.sh --sdk DIR [--feed DIR] [--jobs N] [--dry-run]

Build hxwrt-core, luci-app-hxwrt and luci-theme-hxwrt with an
OpenWrt SDK for mediatek/filogic (Imou HX21).

  --sdk DIR    Extracted OpenWrt SDK directory (required)
  --feed DIR   HXWRT feed checkout (default: parent of this script)
  --jobs N     Parallel make jobs (default: nproc)
  --dry-run    Print commands, change nothing
  -h, --help   This help

Get an SDK from downloads.openwrt.org for your release, e.g.
  targets/mediatek/filogic/openwrt-sdk-*-mediatek-filogic_*.tar.zst
OpenWrt 25.12 SDK -> .apk packages; 24.10 SDK -> .ipk packages.
EOF
}

die() {
	echo "build-feed.sh: $*" >&2
	exit 1
}

run() {
	if [ "$DRY_RUN" = "1" ]; then
		printf '[dry-run] %s\n' "$*"
	else
		printf '+ %s\n' "$*"
		"$@"
	fi
}

while [ $# -gt 0 ]; do
	case "$1" in
		--sdk) [ $# -ge 2 ] || die "--sdk needs a directory"; SDK_DIR="$2"; shift 2 ;;
		--feed) [ $# -ge 2 ] || die "--feed needs a directory"; FEED_DIR="$2"; shift 2 ;;
		--jobs) [ $# -ge 2 ] || die "--jobs needs a number"; JOBS="$2"; shift 2 ;;
		--dry-run) DRY_RUN=1; shift ;;
		-h|--help) usage; exit 0 ;;
		*) die "unknown option: $1 (try --help)" ;;
	esac
done

[ -n "$SDK_DIR" ] || { usage >&2; die "--sdk is required"; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
[ -n "$FEED_DIR" ] || FEED_DIR="$(dirname "$SCRIPT_DIR")"

if [ "$DRY_RUN" != "1" ]; then
	[ -d "$SDK_DIR" ] || die "SDK directory not found: $SDK_DIR"
	[ -x "$SDK_DIR/scripts/feeds" ] || die "$SDK_DIR does not look like an OpenWrt SDK (scripts/feeds missing)"
	[ -d "$FEED_DIR/packages/hxwrt-core" ] || die "HXWRT feed not found at $FEED_DIR (packages/hxwrt-core missing)"
fi

case "$JOBS" in
	'') JOBS="$(nproc 2>/dev/null || echo 4)" ;;
	*[!0-9]*) die "--jobs must be a number" ;;
esac

# Absolute paths: feeds.conf src-link entries must not be relative.
case "$FEED_DIR" in
	/*) ;;
	*) FEED_DIR="$(cd "$FEED_DIR" 2>/dev/null && pwd || echo "$FEED_DIR")" ;;
esac

echo "build-feed.sh: SDK:  $SDK_DIR"
echo "build-feed.sh: feed: $FEED_DIR"
echo "build-feed.sh: jobs: $JOBS"

# 1. Register the feed (idempotent: replace any old hxwrt line).
if [ "$DRY_RUN" = "1" ]; then
	echo "[dry-run] add 'src-link hxwrt $FEED_DIR/packages' to $SDK_DIR/feeds.conf"
else
	FEEDS_CONF="$SDK_DIR/feeds.conf"
	[ -f "$FEEDS_CONF" ] || cp "$SDK_DIR/feeds.conf.default" "$FEEDS_CONF"
	grep -v '^src-link hxwrt ' "$FEEDS_CONF" > "$FEEDS_CONF.tmp" || true
	printf 'src-link hxwrt %s/packages\n' "$FEED_DIR" >> "$FEEDS_CONF.tmp"
	mv "$FEEDS_CONF.tmp" "$FEEDS_CONF"
fi

# 2. Update and install the feed packages into the SDK.
run "$SDK_DIR/scripts/feeds" update hxwrt
run "$SDK_DIR/scripts/feeds" install -p hxwrt hxwrt-core luci-app-hxwrt luci-theme-hxwrt

# 3. Default config, then compile only HXWRT packages.
if [ "$DRY_RUN" = "1" ]; then
	echo "[dry-run] make -C $SDK_DIR defconfig"
else
	make -C "$SDK_DIR" defconfig
fi

for pkg in hxwrt-core luci-app-hxwrt luci-theme-hxwrt; do
	run make -C "$SDK_DIR" "package/$pkg/compile" "V=s" "-j$JOBS"
done

# 4. Report where the packages landed.
echo "build-feed.sh: built packages:"
if [ "$DRY_RUN" = "1" ]; then
	echo "[dry-run] find $SDK_DIR/bin/packages -name '*hxwrt*'"
else
	find "$SDK_DIR/bin/packages" \( -name '*hxwrt*.apk' -o -name '*hxwrt*.ipk' \) 2>/dev/null | sort
	echo "build-feed.sh: copy them to the router and run scripts/install.sh there."
	echo "build-feed.sh: nothing was flashed; this script only builds packages."
fi
