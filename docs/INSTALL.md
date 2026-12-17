# HXWRT — Installation Guide

HXWRT is a set of packages and a web UI that runs **on top of upstream
OpenWrt** on the Imou HX21 (LC-HX3001 global variant). There are two very
different operations in this guide:

1. **Installing OpenWrt on the HX21 for the first time** — replaces the
   bootloader chain, carries genuine brick risk. Read the warnings.
2. **Installing HXWRT packages on a router already running OpenWrt** —
   routine, reversible, low risk.

If your HX21 already runs OpenWrt 25.12.x, skip to
[section 4](#4-install-hxwrt-packages-on-openwrt).

---

## 1. Brick warnings — read this first

> **⚠️ FIRST FLASH CAN BRICK YOUR ROUTER.**
>
> - Installing OpenWrt on the HX21 replaces **BL2, FIP, and the UBI layout**
>   (bootloader + firmware partitioning). This is **not** a normal web-UI
>   firmware upgrade from stock firmware, and it is not easily reversible
>   back to stock.
> - A power cut, wrong file, or interrupted transfer during this process can
>   leave the router unbootable. Recovery then means TFTP recovery, or
>   opening the case for UART serial access as a last resort.
> - **The `factory` partition must stay untouched.** It contains per-device
>   radio calibration and MAC data unique to your unit. Overwriting it can
>   permanently break Wi-Fi even if the router still boots. Never run a
>   script or follow a guide that writes to `factory`. HXWRT tooling refuses
>   to touch it.
> - HX21 support exists in OpenWrt **25.12.x and newer**
>   (`mediatek/filogic`, device `imou_hx21`). It is **not** in 24.10.
>   Flashing an image for the wrong device or release can brick the router.
> - Use a **wired Ethernet connection** for every flashing step. Never flash
>   over Wi-Fi. Use stable power; a small UPS is cheap insurance.
> - Verify every downloaded file against its published SHA-256 checksum
>   before use.
> - HXWRT manages networking configuration only. It never stops, removes,
>   or reconfigures unrelated services already on your router — in
>   particular, **never touch a `tseeder` service** if one is present; it is
>   outside HXWRT's scope.

If any of that is unacceptable, stop here and keep the stock firmware. That
is a perfectly reasonable choice.

## 2. Before you start

- An Imou HX21 / LC-HX3001 (global variant), its 12 V / 1 A power supply,
  and a computer with a wired Ethernet port (or USB Ethernet adapter).
- A full backup of anything you care about from the stock firmware
  (screenshots of settings, PPPoE credentials from your ISP, Wi-Fi names
  and passwords).
- The upstream references, read end to end before touching the router:
  - Support PR: <https://github.com/openwrt/openwrt/pull/20753>
  - Forum thread: <https://forum.openwrt.org/t/request-for-openwrt-support-imou-hx21-router-mediatek-mt7981ba/236092>
  - Community installation guide: <https://github.com/itachi-re/imou-hx21-openwrt/blob/HEAD/docs/installation-guide.md>

## 3. Install OpenWrt on the HX21 (first flash)

The authoritative procedure is the upstream one linked above; it can change
between releases, so follow it rather than any copy. The shape of the
process is:

1. **Download the correct images.** Use the OpenWrt Firmware Selector with
   the HX21 pre-selected. Link pattern:

   ```text
   https://firmware-selector.openwrt.org/?version=25.12.0&target=mediatek%2Ffilogic&id=imou_hx21
   ```

   Replace `25.12.0` with the current 25.12.x (or newer) release. Download
   exactly the files the device page and installation guide name for the
   first-install procedure (bootloader/FIP and firmware images), plus the
   `sha256sums` file.

2. **Verify checksums.**

   ```sh
   sha256sum -c sha256sums --ignore-missing
   ```

   Every file you are about to use must report `OK`. If anything fails,
   re-download. Do not proceed.

3. **Follow the upstream first-install procedure step by step**, wired,
   without skipping steps or improvising partition commands. In particular:
   - write only the partitions the procedure names (BL2 / FIP / UBI);
   - **never write the `factory` partition**;
   - do not power off the router mid-write, even if a step seems slow.

4. **First boot.** Connect by wire, browse to `http://192.168.1.1`, set a
   strong root password immediately, and confirm in LuCI under
   *Status → Overview* that the model is the Imou HX21 and the release is
   25.12.x or newer.

5. **Back up before going further.**

   ```sh
   sysupgrade -b /tmp/backup-initial.tar.gz
   ```

   Copy that file off the router. Also record your partition layout for
   reference:

   ```sh
   cat /proc/mtd
   ```

### 3.1 If something goes wrong (recovery)

1. **Stay calm and stop writing.** Repeated blind re-flashing makes things
   worse. Note exactly which step failed and what the LEDs do.
2. **TFTP recovery** is the standard path for this device class: the
   bootloader can fetch a recovery image over wired Ethernet from a TFTP
   server on your computer. Follow the recovery section of the upstream /
   community installation guide for the exact filenames, addresses, and
   button timing for the HX21 — these details are device-specific and must
   not be guessed.
3. **UART serial** (opening the case, 3.3 V TTL adapter) is the last
   resort and gives a bootloader console even when network recovery fails.
   This voids any remaining warranty and risks hardware damage if wired
   wrong; treat it as expert territory.
4. **If `factory` was overwritten**, Wi-Fi calibration/MAC data may be lost
   permanently. There is no generic fix; this is why the warning above is
   repeated everywhere.

## 4. Install HXWRT packages on OpenWrt

Prerequisites: HX21 running OpenWrt **25.12.x or newer**, internet access
from the router (or the `.ipk`/`.apk` files copied over by `scp`), and a
config backup:

```sh
sysupgrade -b /tmp/backup-before-hxwrt.tar.gz
```

### 4.1 Add the HXWRT feed (recommended)

OpenWrt 25.12.x uses the `apk` package manager; older/some builds use
`opkg`. Check which one your router has:

```sh
command -v apk || command -v opkg
```

Add the HXWRT feed following the feed URL and signing-key instructions in
the release notes for your HXWRT version, then refresh and install:

```sh
# apk-based releases (25.12.x)
apk update
apk add hxwrt-core luci-app-hxwrt luci-theme-hxwrt

# opkg-based builds
opkg update
opkg install hxwrt-core luci-app-hxwrt luci-theme-hxwrt
```

`luci-theme-hxwrt` is the flagship HXWRT LuCI theme.

### 4.2 Install from local package files

Download the package files and checksums from the HXWRT release page,
verify them, copy to the router, and install:

```sh
sha256sum -c SHA256SUMS --ignore-missing
scp hxwrt-core-*.apk luci-app-hxwrt-*.apk luci-theme-hxwrt-*.apk root@192.168.1.1:/tmp/
ssh root@192.168.1.1 'apk add --allow-untrusted /tmp/hxwrt-core-*.apk /tmp/luci-app-hxwrt-*.apk /tmp/luci-theme-hxwrt-*.apk'
```

(Use `.ipk` files and `opkg install` on opkg-based builds. Prefer the
signed feed in 4.1; `--allow-untrusted` is only for local files you have
checksum-verified yourself.)

### 4.3 First run

1. Browse to `http://192.168.1.1/cgi-bin/luci/` and sign in with your
   existing OpenWrt root credentials (HXWRT has no separate account).
   HXWRT appears as its own LuCI menu: Dashboard, Clients, VPN,
   Parental Controls, QoS, System.
2. Complete the first-run checklist: root password strength, HTTPS
   certificate, Wi-Fi names/passwords, time zone, and a config snapshot.
3. Confirm the rest of LuCI still loads normally — HXWRT adds a menu and
   theme inside LuCI, it does not replace it.

### 4.4 Upgrading and removing HXWRT

```sh
# Upgrade (apk)
apk update && apk upgrade hxwrt-core luci-app-hxwrt luci-theme-hxwrt

# Remove HXWRT completely (config in /etc/config is standard UCI and stays
# valid for LuCI; delete /etc/hxwrt manually if you want snapshots gone)
apk del hxwrt-core luci-app-hxwrt luci-theme-hxwrt
```

After a firmware `sysupgrade`, reinstall the HXWRT packages from the feed;
your configuration is preserved by the standard keep-list.

## 5. Build the feed / packages from source

For developers and for users who prefer building everything themselves,
HXWRT builds with the official OpenWrt SDK for `mediatek/filogic`:

```sh
# 1. Get the SDK matching your router's release (25.12.x, mediatek/filogic)
#    from https://downloads.openwrt.org/ and extract it.
cd openwrt-sdk-*-mediatek-filogic_*

# 2. Add HXWRT as a feed
echo "src-git hxwrt https://github.com/rafixbo/hxwrt.git" >> feeds.conf.default

# 3. Fetch and install feed packages into the build tree
./scripts/feeds update hxwrt
./scripts/feeds install -a -p hxwrt

# 4. Select packages (HXWRT section) and build
make menuconfig
make package/hxwrt-core/compile package/luci-app-hxwrt/compile V=s

# 5. Built packages land in bin/packages/*/hxwrt/
ls bin/packages/*/hxwrt/
```

Publish `bin/packages/*/hxwrt/` plus a package index as your own feed, or
install the files directly as in section 4.2. Full build-from-source
OpenWrt (image builder / full tree) also works: add the feed the same way
and select the HXWRT packages in `menuconfig` before building your image.

## 6. Troubleshooting

| Symptom | Check |
|---|---|
| HXWRT menu missing in LuCI | Packages installed? `apk info \| grep hxwrt`; clear LuCI cache (`rm -rf /tmp/luci-*`) and restart `uhttpd`: `/etc/init.d/uhttpd restart` |
| Login loop | Same credentials as LuCI; clear browser cookies for `192.168.1.1`; check router clock |
| A service toggle fails | HXWRT shows the guard that blocked it; check free RAM/flash on the dashboard and the system log (`logread`) |
| Wi-Fi missing after first flash | Do not re-flash blindly. Check `logread` and `/proc/mtd`; if `factory` was touched, see recovery notes in 3.1 |
| Router unreachable after a change | Wired connection, wait 2 minutes, try `192.168.1.1`; use the pre-change snapshot rollback; LuCI/SSH are independent fallback paths |

## 7. Safety recap

- First flash replaces BL2/FIP/UBI: **genuine brick risk**, wired only,
  verified checksums, stable power.
- **`factory` partition: never write it.**
- 25.12.x+ only for HX21; **not** 24.10.
- TFTP recovery exists; UART is the last resort.
- Back up config before every significant change.
- HXWRT never touches unrelated services such as `tseeder`.
