# HXWRT — Feature Catalog

Every feature below is implemented with standard OpenWrt mechanisms (UCI,
netifd, hostapd, dnsmasq, firewall4/nftables, WireGuard, SQM) so settings
remain visible and editable in LuCI and over SSH. Status key:
**Core** = in the base package set · **Optional** = enable/install on demand
· **Planned** = on the roadmap, not shipped yet.

## Dashboard and visibility

| # | Feature | Status | Notes |
|---|---|---|---|
| 1 | At-a-glance health dashboard | Core | Internet, Wi-Fi, CPU, RAM, flash, temperature-class indicators, uptime — one screen, mobile-first |
| 2 | Live client list | Core | Every connected device with band, signal, IP, and current throughput |
| 3 | Traffic totals | Core | Interface counters since boot on the dashboard and QoS views; long-history per-client accounting is planned |
| 4 | WAN speed and latency checks | Core | On-demand test plus latency history; results labelled with method and limits |
| 5 | Port and link status | Core | MT7531AE port roles, negotiated speeds, cable/link state per port |
| 6 | Resource headroom meter | Core | Live RAM/flash budget so optional services show their cost before you enable them |
| 7 | Event timeline | Core | Plain-language log of joins, drops, config changes, and service restarts |
| 8 | Dark / light theme | Core | Ink/teal/mint design system, respects system preference |

## Wi-Fi

| # | Feature | Status | Notes |
|---|---|---|---|
| 9 | Dual-band Wi-Fi setup wizard | Core | 2.4 GHz + 5 GHz names/passwords, WPA2/WPA3 transition guidance for MT7976C |
| 10 | Guest network one-click | Core | Isolated guest SSID with client isolation and optional schedule |
| 11 | Channel and airtime view | Core | Neighbouring networks, channel utilisation, recommended channel |
| 12 | Parental controls | Core | Default allow/block policy plus a bedtime window (HH:MM start/end) |
| 13 | Mesh/AP mode guidance | Planned | Guided dumb-AP / mesh-node setup for a second HX21 |

## Internet, VPN, and policy

| # | Feature | Status | Notes |
|---|---|---|---|
| 14 | VPN preferences | Core | WireGuard (recommended on MT7981B) / OpenVPN preference, kill switch, DNS-leak protection; tunnel itself starts from Network → Interfaces |
| 15 | Wake-on-LAN | Core | Wake known DHCP clients with a magic packet from the Clients view |
| 16 | Per-device VPN policy | Planned | "This TV direct, that laptop via VPN" routing policy on top of the VPN preferences |
| 17 | QoS shaping | Core | CAKE (recommended) / fq_codel, download/upload rates, gaming and call prioritisation |
| 18 | DNS filtering (ads/trackers) | Optional | Blocklist management with allowlist, per-device opt-out, honest RAM cost |
| 19 | Mesh VPN surfacing | Optional | Detects and surfaces Tailscale-class packages when installed from upstream feeds |
| 20 | Port forwarding helper | Core | Plain-language rules with exposure warnings before anything opens to the internet |
| 21 | VLAN / port-role editor | Optional | Tag ports for IoT, work, or guest segments with firewall templates |
| 22 | Dynamic DNS | Core | Common providers, status and last-update view |

## Safety and maintenance

| # | Feature | Status | Notes |
|---|---|---|---|
| 23 | Pre-change snapshots + rollback | Core | Automatic UCI snapshot before risky changes; one-tap restore |
| 24 | Config backup / restore | Core | Standard sysupgrade-compatible archives, scheduled reminders |
| 25 | Update checker | Core | OpenWrt point-release and HXWRT package update notices with changelog links |
| 26 | Pre-flight guards | Core | Blocks actions that would touch the `factory` partition, exceed flash/RAM budget, or use unverified files |
| 27 | First-run security checklist | Core | Root password, HTTPS, Wi-Fi security, remote-access audit |
| 28 | Scheduled reboot / Wi-Fi schedule | Core | Optional, off by default, clearly labelled |

## Platform

| # | Feature | Status | Notes |
|---|---|---|---|
| 29 | LuCI coexistence | Core | LuCI untouched and always available; HXWRT is a layer, not a replacement |
| 30 | Static demo mode | Core | Full UI with mock data at <https://rafixbo.github.io/hxwrt/> — no router needed |
| 31 | Flagship LuCI theme | Core | `luci-theme-hxwrt` brings the ink/teal/mint palette to all of LuCI |
| 33 | Health score + temperature | Core | Dashboard health score, route/client/memory state, MT7981B thermal zone |
| 34 | LED control | Core | LED brightness/triggers plus night-off schedule in the System view |
| 32 | English UI, i18n-ready | Core | All strings externalised for future translation |

## Honest limits

- **No gigabit VPN.** WireGuard on a dual-core Cortex-A53 is fast enough for
  typical home broadband, not for line-rate gigabit tunnelling.
- **No deep packet inspection or "AI security".** DNS filtering and firewall
  policy are real; marketing-grade threat claims are not.
- **256 MB RAM is a budget.** Large DNS blocklists plus mesh VPN plus stats
  history can contend; the headroom meter (feature 6) exists so you see it.
- **First flash risk is real.** HXWRT packages are low-risk; installing
  OpenWrt on the HX21 the first time is not. See [INSTALL.md](INSTALL.md).
- **HXWRT does not manage unrelated services.** For example, a `tseeder`
  service on the router is never stopped, removed, or reconfigured.
