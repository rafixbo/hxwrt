# Device identification — Imou HX21

Do not guess. Identify your exact router before downloading anything.

## Verified hardware (upstream OpenWrt)

Source: OpenWrt upstream commit adding HX21 support, PR
https://github.com/openwrt/openwrt/pull/20753 (merged 2025-11-21), and the
OpenWrt forum thread
https://forum.openwrt.org/t/request-for-openwrt-support-imou-hx21-router-mediatek-mt7981ba/236092

| Part | Value |
|---|---|
| Brand / model | Imou HX21 (also known as Imou LC-HX3001, the Chinese-market name) |
| SoC | MediaTek MT7981B "Filogic 820", 2x ARM Cortex-A53 |
| RAM | 256 MB DDR3 |
| Flash | 128 MB SPI-NAND (Foresee F35SQA001G) |
| Ethernet | 4x 10/100/1000 Mbps, switch MediaTek MT7531AE |
| Wi-Fi | MediaTek MT7976C, Wi-Fi 6 dual-band, AX3000 class |
| Buttons | Reset, Mesh |
| Power | DC 12V / 1A |
| OpenWrt target | `mediatek/filogic` |
| OpenWrt device id | `imou_hx21` |
| First OpenWrt series | 25.12.x (not in 24.10 or earlier) |

## Variants — which one do you have?

- **Imou HX21** is the global-market name. **Imou LC-HX3001** is the
  Chinese-market name for the same board. Stock firmware is region-locked,
  so the stock UI language/region differs, but the board is the same.
- Always use the **`imou_hx21`** OpenWrt profile for an HX21 unit. Do not
  flash `imou_lc-hx3001` or ImmortalWrt LC-HX3001 images onto an HX21 just
  because guides mention them — use the native profile for your label.
- If your label says anything else (different model number, different
  brand), stop: this project and the `imou_hx21` images are not for it.

## How to identify your unit

1. Read the sticker on the bottom: model must say **HX21** (or LC-HX3001),
   power **12V/1A**, and note the MAC address and serial.
2. Count ports: **4 gigabit Ethernet ports**, Reset and Mesh buttons.
3. Stock web UI: the device info page should name the HX21 model.
4. If you already have shell access, `cat /proc/cpuinfo` should show a
   MediaTek MT7981 / Cortex-A53 and `cat /proc/meminfo` about 256 MB RAM.
   If either disagrees, stop and re-identify before flashing.

## What HXWRT ships (and does not ship)

- HXWRT ships **packages, a LuCI theme/app, scripts and a demo UI only**.
  All packages are `PKGARCH:=all` (architecture-independent shell/JS/CSS),
  so there is no wrong-architecture binary to flash.
- HXWRT ships **no firmware image**. Firmware comes only from the official
  OpenWrt firmware selector for `imou_hx21` (see FLASHING.md).
- `scripts/install.sh` refuses `--flash`/`--sysupgrade` by design and backs
  up `/etc/config` before installing packages.
