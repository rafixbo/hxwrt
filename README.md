<div align="center">

<img src="docs/assets/banner.svg" alt="HXWRT — an advanced OpenWrt UI for the Imou HX21" width="100%">

<br>

[![License: MIT](https://img.shields.io/badge/license-MIT-0F766E.svg)](LICENSE)
[![OpenWrt](https://img.shields.io/badge/OpenWrt-25.12.x%2B-14B8A6.svg)](https://openwrt.org/)
[![Target](https://img.shields.io/badge/target-mediatek%2Ffilogic-0B1220.svg)](https://firmware-selector.openwrt.org/?version=25.12.0&target=mediatek%2Ffilogic&id=imou_hx21)
[![Device](https://img.shields.io/badge/device-imou__hx21-134E4A.svg)](docs/RESEARCH.md)
[![Demo](https://img.shields.io/badge/live%20demo-rafixbo.github.io%2Fhxwrt-6EE7B7.svg)](https://rafixbo.github.io/hxwrt/)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2DD4BF.svg)](CONTRIBUTING.md)

### Your HX21, finally understandable.

**HXWRT** is an original, mobile-first web UI and package set that sits on
top of **unmodified upstream OpenWrt** on the Imou HX21 (LC-HX3001) —
GL.iNet-grade friendliness, LuCI-grade power underneath, honest safety
engineering for this exact router.

[**▶ Live demo**](https://rafixbo.github.io/hxwrt/) ·
[Install guide](docs/INSTALL.md) · [Device identification](docs/DEVICE.md) · [Flashing guide](docs/FLASHING.md) ·
[Features](docs/FEATURES.md) ·
[Research](docs/RESEARCH.md) ·
[Architecture](docs/ARCHITECTURE.md)

</div>

> **⚠️ Read before flashing.** Installing OpenWrt on the HX21 the first time
> replaces BL2/FIP/UBI and carries **genuine brick risk**. The `factory`
> partition must **never** be overwritten. HX21 support is in OpenWrt
> **25.12.x+**, not 24.10. Full warnings and TFTP recovery:
> [docs/INSTALL.md](docs/INSTALL.md).

---

## Why HXWRT?

The HX21 is great hardware trapped behind a simple, closed stock UI:
MediaTek MT7981B (Filogic 820) dual Cortex-A53, 256 MB RAM, 128 MB NAND,
4× Gigabit Ethernet, Wi-Fi 6 AX3000. Since OpenWrt support merged upstream
(2025-11-20, PR [#20753](https://github.com/openwrt/openwrt/pull/20753)),
that hardware can run official OpenWrt — but vanilla LuCI is powerful and
plain, and everyday questions ("why is it slow? who is using it?") take
expert vocabulary and many pages to answer.

HXWRT fills the gap: a friendly dashboard and one-click services, built as
standard OpenWrt packages and UCI config, with LuCI always available
underneath. No fork, no closed drivers, no cloud, no copied vendor design.
The full reasoning is in [docs/RESEARCH.md](docs/RESEARCH.md).

## Feature grid

| | | |
|---|---|---|
| 📊 **Health dashboard** — internet, Wi-Fi, CPU, RAM, flash at a glance | 👥 **Live client list** — band, signal, IP, live throughput | 📈 **Traffic totals** — interface counters since boot |
| 🚀 **Speed-test guidance** — honest, not bundled bloat | 🔌 **Port status** — link speed and role per gigabit port | 🧭 **Event timeline** — joins, drops, changes in plain language |
| 📶 **Wi-Fi wizard** — dual-band setup, WPA2/WPA3 guidance | 🏠 **Guest network** — one click, isolated, schedulable | 📡 **Channel view** — neighbours, utilisation, recommendation |
| 👨‍👩‍👧 **Parental controls** — default policy + bedtime window | 🔐 **VPN preferences** — WireGuard/OpenVPN, kill switch, DNS-leak guard | 🛡️ **Health score** — route, clients, memory, MT7981B temperature |
| 🎯 **Wake-on-LAN** — wake known clients from the client list | 🌊 **QoS shaping** — CAKE/fq_codel, gaming & call priority | 🚫 **DNS filtering** — ads/trackers, allowlist, honest RAM cost |
| 🕸️ **Mesh VPN surfacing** — detects Tailscale-class packages | 💡 **LED control** — brightness, triggers, night-off schedule | 🧩 **VLAN / port roles** — IoT, work, guest segments |
| 🌐 **Dynamic DNS** — status and last-update view | ↩️ **Snapshots & rollback** — undo a bad change in one tap | 💾 **Backup / restore** — sysupgrade-compatible archives |
| 🔔 **Update checker** — OpenWrt + HXWRT releases | 🧱 **Pre-flight guards** — factory-partition and budget protection | ✅ **First-run checklist** — password, HTTPS, Wi-Fi security |
| 🌙 **Dark / light theme** — ink, teal, mint design system | 🖥️ **LuCI coexistence** — untouched, always available | 🎨 **Flagship LuCI theme** — `luci-theme-hxwrt` |
| 🧪 **Static demo mode** — full UI, mock data, no router needed | ⏰ **Schedules** — Wi-Fi and reboot, off by default | 🌍 **i18n-ready** — English UI, strings externalised |

Full catalog with status (core / optional / planned):
[docs/FEATURES.md](docs/FEATURES.md).

## Screenshots

| Dashboard | Clients & traffic |
|---|---|
| ![HXWRT dashboard](docs/assets/dashboard.png) | ![HXWRT clients](docs/assets/clients.png) |

| WireGuard & policy | Wi-Fi & guest network |
|---|---|
| ![HXWRT VPN](docs/assets/vpn.png) | ![HXWRT Wi-Fi](docs/assets/wifi.png) |

No router handy? The [live demo](https://rafixbo.github.io/hxwrt/) runs the
same UI with mock data.

## Quick start

**Already running OpenWrt 25.12.x on your HX21?** Back up, then install:

```sh
sysupgrade -b /tmp/backup-before-hxwrt.tar.gz

# apk-based releases (25.12.x) — after adding the HXWRT feed,
# see docs/INSTALL.md section 4 for the feed URL and signing key
apk update
apk add hxwrt-core luci-app-hxwrt luci-theme-hxwrt
```

Then open **`http://192.168.1.1/cgi-bin/luci/`**, sign in with your
 existing OpenWrt root credentials, and use the **HXWRT** menu
(Dashboard · Clients · VPN · Parental Controls · QoS · System).

**Still on stock firmware?** Start with the warnings and the upstream
first-flash procedure in [docs/INSTALL.md](docs/INSTALL.md). Get the correct
images from the Firmware Selector:

```text
https://firmware-selector.openwrt.org/?version=25.12.0&target=mediatek%2Ffilogic&id=imou_hx21
```

(Replace `25.12.0` with the current 25.12.x or newer release.)

## How it works

```text
Browser ──HTTPS/ubus──▶ uhttpd + rpcd ──▶ hxwrt-core guards ──▶ UCI config
                                                              │
                              netifd · hostapd · dnsmasq · firewall4 · WireGuard · SQM
```

- **Static UI, tiny backend** — pre-built assets plus `ubus` calls; no
  resident app server eating the 256 MB RAM budget.
- **UCI is the source of truth** — everything HXWRT sets is visible and
  editable in LuCI and over SSH, and survives `sysupgrade`.
- **Fail closed** — a guard that cannot verify a precondition blocks the
  action and explains why; nothing silently downgrades security.
- **Scope discipline** — HXWRT manages networking only and never touches
  unrelated services on the router (for example, a `tseeder` service).

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Hardware

| | |
|---|---|
| Device | Imou HX21 (global variant LC-HX3001) |
| SoC / CPU | MediaTek MT7981B Filogic 820, dual Cortex-A53 ~1.3 GHz |
| RAM / flash | 256 MB DDR3 / 128 MB SPI-NAND |
| Ethernet | MT7531AE, 4× Gigabit |
| Wi-Fi | MT7976C, Wi-Fi 6 dual-band AX3000 |
| OpenWrt | 25.12.x+, `mediatek/filogic`, device `imou_hx21` |

## Honest limits

- **First flash can brick the router.** BL2/FIP/UBI replacement, genuine
  risk, TFTP recovery exists, UART is the last resort. The `factory`
  partition must stay untouched.
- **No gigabit VPN, no DPI, no "AI security".** WireGuard on this SoC suits
  typical home broadband; DNS filtering and firewall policy are real,
  marketing claims are not.
- **256 MB RAM is a budget.** Big blocklists + mesh VPN + long stats
  history contend; the dashboard headroom meter shows the cost first.
- **HXWRT is not OpenWrt and not Imou.** Independent project, original
  design, no vendor logos/assets/text. Upstream OpenWrt does the heavy
  lifting; HXWRT is the friendly layer.
- **A passing build is not proof.** Release notes state what was tested on
  a real HX21 and what was not.

## FAQ

**Does HXWRT replace LuCI?**
No. HXWRT lives inside LuCI as its own menu (Dashboard, Clients, VPN,
Parental Controls, QoS, System) plus a flagship theme; every other LuCI
page stays fully functional, and all of them edit the same UCI config.

**Does it work on OpenWrt 24.10?**
No — the HX21 itself is not supported in 24.10. HXWRT targets 25.12.x and
newer, where `imou_hx21` support exists upstream.

**Can I go back to stock firmware?**
First flash replaces the bootloader chain and partition layout, so returning
to stock is not a simple web-UI upgrade and may not be practical. Treat the
move to OpenWrt as one-way unless you have verified a restore path for your
exact unit first.

**What if I brick it?**
Follow the TFTP recovery section in [docs/INSTALL.md](docs/INSTALL.md)
before re-flashing anything. UART serial is the last resort. If the
`factory` partition was overwritten, Wi-Fi calibration data may be lost
permanently — which is why every guide here repeats that warning.

**Does HXWRT phone home or need an account?**
No cloud, no telemetry, no account. Authentication is your existing OpenWrt
root/session login, and everything works locally and offline.

**Will it manage other services on my router?**
No. HXWRT only manages networking configuration. Unrelated services — for
example `tseeder` — are never stopped, removed, or reconfigured.

**Can I build the packages myself?**
Yes — with the official OpenWrt SDK for `mediatek/filogic`. See
[docs/INSTALL.md](docs/INSTALL.md) section 5.

## Roadmap

- [x] Research, architecture, and safety model ([docs/](docs/))
- [x] Static UI demo with mock data
- [x] Core packages: `hxwrt-core`, `luci-app-hxwrt`, `luci-theme-hxwrt`
- [ ] Signed package feed + CI against the official SDK
- [ ] On-device release testing on a real HX21 (smoke checklist)
- [ ] Guided mesh / dumb-AP mode for a second HX21
- [ ] Additional UI languages

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Security reports: [SECURITY.md](SECURITY.md). Changes:
[CHANGELOG.md](CHANGELOG.md).

## Sources

- OpenWrt support PR: <https://github.com/openwrt/openwrt/pull/20753>
- OpenWrt forum thread: <https://forum.openwrt.org/t/request-for-openwrt-support-imou-hx21-router-mediatek-mt7981ba/236092>
- Community installation guide: <https://github.com/itachi-re/imou-hx21-openwrt/blob/HEAD/docs/installation-guide.md>

## License

[MIT](LICENSE) © Nohin Tafsir Rafi. OpenWrt, LuCI, and other upstream
components remain under their own licenses. Imou and HX21 are trademarks of
their respective owners; HXWRT is not affiliated with or endorsed by them.

<div align="center">
<img src="docs/assets/logo.svg" alt="HXWRT logo" width="72">
</div>
