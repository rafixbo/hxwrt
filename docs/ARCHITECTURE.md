# HXWRT — Architecture

HXWRT is a **layer on top of unmodified upstream OpenWrt** (25.12.x+,
`mediatek/filogic`, device `imou_hx21`), not a fork. This document describes
how the packages, UI, and services fit together, and the constraints imposed
by the HX21's hardware: dual Cortex-A53, 256 MB RAM, 128 MB SPI-NAND.

## 1. Design principles

1. **Upstream first.** Kernel, drivers, netifd, hostapd, dnsmasq, firewall4
   (nftables), and LuCI stay exactly as OpenWrt ships them. HXWRT adds
   packages; it never patches the base system in ways that block sysupgrade.
2. **UCI is the source of truth.** Every HXWRT setting is stored in standard
   UCI config (`/etc/config/*`). Anything the HXWRT UI can set, LuCI and the
   CLI can see and change — and vice versa. No private database.
3. **Static UI, tiny backend.** The web UI is pre-built static assets served
   by the existing `uhttpd`. Dynamic data comes from `rpcd`/`ubus` calls.
   There is no resident application server eating the 256 MB RAM budget.
4. **Fail safe, never fail silent.** A failed check blocks the action and
   explains why. HXWRT never falls back to a weaker security posture
   quietly.
5. **Everyday questions first.** The home screen answers "is it working,
   who is using it, what changed" before it offers expert controls.
6. **Respect the budget.** Every always-on component declares its RAM/flash
   cost. Features that cannot fit honestly are optional packages, not core.

## 2. System overview

```mermaid
flowchart TB
    subgraph Browser["User device (phone / laptop)"]
        UI["HXWRT Web UI<br/>static assets, mobile-first"]
        LUCI["LuCI<br/>(unchanged, always available)"]
    end

    subgraph Router["Imou HX21 — OpenWrt 25.12.x (mediatek/filogic)"]
        UHTTPD["uhttpd"]
        RPCD["rpcd + ubus<br/>HXWRT ACL-scoped methods"]
        CORE["hxwrt-core<br/>health checks, snapshots,<br/>pre-flight guards"]
        UCI[("UCI config<br/>/etc/config/*")]
        subgraph Services["Standard OpenWrt services"]
            NETIFD["netifd"]
            HOSTAPD["hostapd (Wi-Fi)"]
            DNS["dnsmasq / DNS filter"]
            FW["firewall4 / nftables"]
            WG["WireGuard"]
            SQM["SQM (CAKE)"]
            STATS["traffic accounting"]
        end
        HW["MT7981B SoC · MT7531AE switch · MT7976C Wi-Fi 6"]
    end

    UI -->|HTTPS, ubus JSON-RPC| UHTTPD
    LUCI --> UHTTPD
    UHTTPD --> RPCD
    RPCD --> CORE
    RPCD --> UCI
    CORE --> UCI
    UCI --> Services
    Services --> HW
```

## 3. Package layout

| Package | Role | Always-on cost |
|---|---|---|
| `hxwrt-core` | rpcd/ubus backend (`/usr/libexec/rpcd/hxwrt`), `hxwrt-cli`, UCI config (`/etc/config/hxwrt`), init + uci-defaults; health/status aggregation and guards. HXWRT never flashes firmware | Small scripts, no resident daemon |
| `luci-app-hxwrt` | The HXWRT LuCI application: Dashboard, Clients, VPN, Parental Controls, QoS, and System views, plus menu and rpcd ACL definitions | Static JS views only |
| `luci-theme-hxwrt` | Flagship LuCI theme in the ink/teal/mint palette (header/footer/menu templates + CSS) | Static files only |

Optional integrations (for example Tailscale-class mesh VPN or AdGuard-class
DNS filtering) are **detected and surfaced** by HXWRT when their upstream
OpenWrt packages are installed; HXWRT does not vendor or reimplement them.

## 4. Request and data flow

1. The browser loads static UI assets from `uhttpd` (gzip-compressed,
   cache-busted by package version).
2. The UI authenticates through the standard OpenWrt session mechanism
   (`rpcd` login, same credentials as LuCI). No separate HXWRT account.
3. Reads (status, clients, traffic, Wi-Fi) are `ubus` calls through
   `rpcd`, restricted by HXWRT ACL files to exactly the objects/methods
   the UI needs.
4. Writes go through `hxwrt-core` guards first (validation, snapshot of
   current UCI, pre-flight checks), then commit to UCI, then trigger the
   relevant service reload (`netifd`, `hostapd`, `firewall4`, …) using
   standard OpenWrt mechanisms.
5. If a service fails to come back healthy after a change, `hxwrt-core`
   reports the failure in plain language and offers one-tap rollback to
   the pre-change snapshot.

## 5. Configuration and persistence

- All configuration lives in `/etc/config/*` and is included in the standard
  sysupgrade backup (`sysupgrade -b`) and keep-list.
- Snapshots taken by `hxwrt-core` before risky changes are stored under
  `/etc/hxwrt/snapshots/` with timestamps and a human-readable summary of
  what changed.
- Statistics history defaults to tmpfs (RAM) to avoid NAND wear; persisting
  it to flash is an explicit opt-in with a wear warning.
- HXWRT never writes to the `factory` partition (per-device calibration/MAC
  data) and its guards refuse operations that would.

## 6. Security model

- **Authentication:** standard OpenWrt root/session auth via `rpcd`; HXWRT
  adds no new credential store. HTTPS with a locally generated certificate
  is offered during first-run setup.
- **Authorization:** rpcd ACLs scope the UI session to named ubus objects.
  The UI cannot execute arbitrary shell commands.
- **No cloud, no telemetry.** All processing is local. The only outbound
  connections are ones the user enables (DNS upstream, VPN endpoints,
  package feeds, optional mesh VPN).
- **Fail closed.** If a guard cannot verify a precondition (checksum,
  partition layout, free space, service health), the action is blocked with
  an explanation — never silently downgraded.
- **Supply chain:** packages are built in CI against the official OpenWrt
  SDK for `mediatek/filogic` and published with checksums; the feed is
  signed where the target release supports package signing.
- **Scope discipline:** HXWRT manages networking configuration only. It does
  not stop, remove, or reconfigure unrelated services on the router — for
  example a `tseeder` service, if present, is never touched.

## 7. Resource budget (HX21: 256 MB RAM, 128 MB NAND)

| Budget | Target |
|---|---|
| UI static assets (compressed) | ≤ 1.5 MB on flash |
| `hxwrt-core` resident memory | ≤ 8 MB |
| Traffic/stats handling | Interface counters via ubus; no resident collector |
| Core package set on flash | ≤ 6 MB, leaving the majority of NAND for user packages |
| Dashboard first paint on LAN | < 1 s on a mid-range phone |
| Status refresh | ubus polling with backoff; no busy loops |

The dashboard shows live RAM/flash headroom so users can see the cost of
optional services before enabling them.

## 8. Failure modes and recovery

| Failure | Behaviour |
|---|---|
| Bad config change breaks networking | Pre-change snapshot + automatic health check + one-tap rollback; LuCI/SSH remain as fallback paths |
| Service fails to start after enabling | Plain-language error, service left disabled, previous config restored on request |
| Power loss during package install | Standard OpenWrt overlay behaviour; HXWRT re-runs health checks on boot and reports state |
| Firmware upgrade | Standard `sysupgrade`; HXWRT config is in the keep-list; packages reinstall from the feed |
| Bootloader-level brick (first flash) | Outside HXWRT's control — TFTP recovery, then UART serial as last resort. See [INSTALL.md](INSTALL.md) |

## 9. Testing strategy

- **CI:** package builds against the official OpenWrt SDK for
  `mediatek/filogic` (25.12.x), shellcheck/lint for scripts, UI build +
  unit tests, asset-size budget checks.
- **On-device:** smoke checklist per release on a real HX21 — first-run
  setup, Wi-Fi change + rollback, WireGuard up/down, DNS filter toggle,
  SQM profile, guest network, sysupgrade with config preserved.
- **Honesty rule:** a passing CI build is not proof. Release notes state
  what was tested on real hardware and what was not.

## 10. Demo

A static, read-only demo of the UI (mock data, no router required) is
published at <https://rafixbo.github.io/hxwrt/>. The demo shares the UI
codebase with the on-router build; data providers are swapped for fixtures.
