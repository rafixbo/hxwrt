#!/bin/sh
# HXWRT installer for Imou HX21 (MT7981B, mediatek/filogic).
#
# Installs HXWRT packages with apk (OpenWrt 25.12) or opkg (24.10).
# Safety rules, in order:
#   1. Refuse to flash firmware. There is no --flash mode, ever.
#   2. Verify this looks like OpenWrt before touching anything.
#   3. Back up /etc/config first; abort if the backup fails.
#   4. Only install package files that exist on disk.
# --dry-run prints every command and changes nothing.

set -eu

DRY_RUN=0
PKG_DIR=""
ASSUME_YES=0

usage() {
	cat <<'EOF'
Usage: install.sh [--dry-run] [--yes] [--packages DIR] [package files...]

Install HXWRT packages on an Imou HX21 running OpenWrt 25.12 (apk)
or 24.10 (opkg). With no package files, looks in ./dist for
hxwrt-core, luci-app-hxwrt and luci-theme-hxwrt packages.

Options:
  --dry-run        Print commands, change nothing
  --yes            Do not ask for confirmation
  --packages DIR   Directory containing .apk / .ipk files
  -h, --help       This help

This script never flashes firmware and never reboots the router.
A backup of /etc/config is written before any package is installed.
EOF
}

die() {
	echo "install.sh: $*" >&2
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
		--dry-run) DRY_RUN=1; shift ;;
		--yes|-y) ASSUME_YES=1; shift ;;
		--packages)
			[ $# -ge 2 ] || die "--packages needs a directory"
			PKG_DIR="$2"; shift 2 ;;
		--flash|--sysupgrade|--upgrade-firmware)
			die "refusing: HXWRT install never flashes firmware. Use LuCI System > Backup / Flash Firmware yourself if you decide to upgrade."
			;;
		-h|--help) usage; exit 0 ;;
		--) shift; break ;;
		-*) die "unknown option: $1 (try --help)" ;;
		*) break ;;
	esac
done

# --- detect package manager ------------------------------------------------
PKG_MANAGER=""
if command -v apk >/dev/null 2>&1; then
	PKG_MANAGER="apk"
elif command -v opkg >/dev/null 2>&1; then
	PKG_MANAGER="opkg"
fi

# In dry-run on a build machine there may be neither; assume apk so the
# printed plan still shows the OpenWrt 25.12 commands.
if [ -z "$PKG_MANAGER" ]; then
	if [ "$DRY_RUN" = "1" ]; then
		PKG_MANAGER="apk"
		echo "install.sh: no apk/opkg found; dry-run assumes apk (OpenWrt 25.12)"
	else
		die "neither apk nor opkg found. Run this on the HX21 router, not on your PC. Use --dry-run to preview."
	fi
fi

# --- verify OpenWrt (skipped only for dry-run previews off-router) ---------
if [ -r /etc/openwrt_release ]; then
	# shellcheck disable=SC1091
	DISTRIB_TARGET="$(sed -n "s/^DISTRIB_TARGET='\(.*\)'/\1/p" /etc/openwrt_release | head -n 1)"
	DISTRIB_RELEASE="$(sed -n "s/^DISTRIB_RELEASE='\(.*\)'/\1/p" /etc/openwrt_release | head -n 1)"
	echo "install.sh: OpenWrt ${DISTRIB_RELEASE:-unknown} target ${DISTRIB_TARGET:-unknown}"
	case "$DISTRIB_TARGET" in
		mediatek/filogic) ;;
		*) echo "install.sh: warning: HXWRT is built for mediatek/filogic (Imou HX21); this target is '${DISTRIB_TARGET:-unknown}'. Packages are architecture independent, but LED names may differ." >&2 ;;
	esac
elif [ "$DRY_RUN" != "1" ]; then
	die "/etc/openwrt_release not found. This does not look like OpenWrt; refusing to install."
else
	echo "install.sh: dry-run off-router; skipping OpenWrt release check"
fi

# --- collect package files ---------------------------------------------------
EXT="apk"
[ "$PKG_MANAGER" = "opkg" ] && EXT="ipk"

if [ $# -eq 0 ]; then
	SEARCH_DIR="${PKG_DIR:-./dist}"
	# shellcheck disable=SC2086
	set -- "$SEARCH_DIR"/hxwrt-core*."$EXT" \
		"$SEARCH_DIR"/luci-app-hxwrt*."$EXT" \
		"$SEARCH_DIR"/luci-theme-hxwrt*."$EXT"
fi

FOUND=0
for pkg in "$@"; do
	if [ -f "$pkg" ]; then
		FOUND=$((FOUND + 1))
	else
		if [ "$DRY_RUN" = "1" ]; then
			echo "install.sh: [dry-run] package not present yet: $pkg"
		else
			die "package file not found: $pkg"
		fi
	fi
done

echo "install.sh: package manager: $PKG_MANAGER"
echo "install.sh: packages: $*"

# --- confirm -----------------------------------------------------------------
if [ "$ASSUME_YES" != "1" ] && [ "$DRY_RUN" != "1" ]; then
	printf 'Back up /etc/config and install HXWRT packages? [y/N] '
	read -r answer
	case "$answer" in
		y|Y|yes|YES) ;;
		*) die "cancelled by user; nothing changed" ;;
	esac
fi

# --- backup config first -----------------------------------------------------
STAMP="$(date +%Y%m%d-%H%M%S 2>/dev/null || echo backup)"
BACKUP="/tmp/hxwrt-config-backup-$STAMP.tar.gz"
if [ "$DRY_RUN" = "1" ]; then
	echo "[dry-run] tar -czf $BACKUP /etc/config"
else
	[ -d /etc/config ] || die "/etc/config missing; refusing to install without a backup"
	tar -czf "$BACKUP" /etc/config || die "config backup failed; nothing installed"
	echo "install.sh: config backup written to $BACKUP"
	echo "install.sh: keep it. Restore with: tar -xzf $BACKUP -C /"
fi

# --- install -----------------------------------------------------------------
if [ "$PKG_MANAGER" = "apk" ]; then
	# --allow-untrusted: locally built feed packages are unsigned unless
	# the user added the HXWRT signing key. Only files named above.
	run apk add --allow-untrusted "$@"
else
	run opkg install "$@"
fi

# --- finish (no reboot, no service stops) ------------------------------------
if [ "$DRY_RUN" = "1" ]; then
	echo "[dry-run] /etc/init.d/hxwrt enable"
	echo "[dry-run] /etc/init.d/rpcd reload"
else
	/etc/init.d/hxwrt enable 2>/dev/null || true
	/etc/init.d/rpcd reload 2>/dev/null || true
fi

echo "install.sh: done. Open LuCI, pick the HXWRT theme under"
echo "  System > System > Language and Style, then use the HXWRT menu."
echo "install.sh: no firmware was flashed and the router was not rebooted."
