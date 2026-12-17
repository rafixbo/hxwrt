# HXWRT — Research

> Research date: 2026-12-17. Hardware and support facts below were verified
> against the sources listed at the end of this document. HXWRT is an
> independent, original project. It is not affiliated with, endorsed by, or
> derived from Imou, GL.iNet, ASUS, or the OpenWrt project, and it copies no
> vendor logo, artwork, or interface text.

## 1. Logic statement

**Problem.** The Imou HX21 (also sold as the Imou LC-HX3001, global variant)
is capable, inexpensive Wi-Fi 6 hardware, but its stock firmware is a closed,
deliberately simple interface: limited diagnostics, limited VPN and DNS
control, no package ecosystem, and no visibility into what the router is
actually doing. Vanilla OpenWrt — now officially supported on this device —
fixes the power problem but not the usability problem: LuCI is powerful and
plain, assumes networking expertise, and spreads one everyday task ("why is
the internet slow right now?") across many technical pages.

**User.** A technically curious home user, student, or small-office owner who
already owns (or can cheaply buy) an HX21-class router, wants GL.iNet-grade
friendliness with OpenWrt-grade control, and is willing to flash firmware
once — carefully — if the result is a router they can actually understand
and keep.

**Why now.** Three things changed at the same time:

1. **Official support landed.** OpenWrt support for the HX21 was merged
   upstream on 2025-11-20 (PR `openwrt/openwrt#20753`) and ships in the
   25.12.x series under `mediatek/filogic` as device `imou_hx21`. It is
   **not** in 24.10. Before this merge, running OpenWrt on the HX21 meant
   unmaintained community builds; now it means signed, reproducible,
   upgradeable releases.
2. **The hardware is genuinely good for the price.** A dual-core Cortex-A53
   Filogic 820 SoC, 256 MB RAM, 128 MB NAND, four gigabit ports, and
   dual-band Wi-Fi 6 (AX3000) is enough headroom for a modern UI, WireGuard,
   DNS filtering, SQM, and per-client traffic accounting — if the software
   respects the budget.
3. **The friendly-UI gap is unfilled on this device.** GL.iNet proved users
   want one-click VPN/AdGuard/Tailscale over OpenWrt, but that experience is
   tied to GL.iNet hardware. ASUSWRT/Merlin proved polish matters, but it is
   tied to ASUS hardware and closed drivers. Nothing gives HX21 owners that
   layer on top of stock, upstream OpenWrt.

**Therefore:** HXWRT is a set of OpenWrt packages plus an original,
mobile-first web UI that sits *on top of* unmodified upstream OpenWrt for
the HX21 — no forked kernel, no closed drivers, no vendor assets — turning
a cheap AX3000 router into an understandable, observable, controllable
home gateway.

## 2. Hardware profile

| Component | Detail |
|---|---|
| Device | Imou HX21 (global variant: Imou LC-HX3001) |
| SoC | MediaTek MT7981B (Filogic 820) |
| CPU | Dual-core Arm Cortex-A53, ~1.3 GHz |
| RAM | 256 MB DDR3 |
| Flash | 128 MB SPI-NAND |
| Ethernet | MediaTek MT7531AE switch, 4 × Gigabit Ethernet |
| Wireless | MediaTek MT7976C, Wi-Fi 6 (802.11ax), dual-band, AX3000 class |
| Buttons | Reset button, mesh (WPS/pairing) button |
| Power | 12 V / 1 A DC |
| OpenWrt target | `mediatek/filogic` |
| OpenWrt device id | `imou_hx21` |

### What the hardware budget means for software

- **256 MB RAM is comfortable, not generous.** The UI must be static assets
  plus small `rpcd`/`ubus` calls — no resident Node/Python web server, no
  heavy database. Anything always-on must justify its megabytes.
- **128 MB NAND** fits OpenWrt plus a curated package set (WireGuard, SQM,
  AdGuard-class DNS filtering, statistics) with room for overlays, but not
  careless bloat. HXWRT packages are sized and audited against this.
- **Dual Cortex-A53 at ~1.3 GHz** handles WireGuard and SQM at home-broadband
  speeds, but CPU-heavy features (deep packet inspection, large blocklists,
  full-tunnel VPN at gigabit line rate) must be presented with honest
  expectations, not marketing numbers.
- **Four gigabit ports and AX3000 radios** make this a real home gateway,
  not a travel toy: VLANs, guest networks, per-port roles, and band steering
  are all meaningful features here.

## 3. OpenWrt support status

| Item | Status |
|---|---|
| Upstream merge | Merged 2025-11-20, PR `openwrt/openwrt#20753` |
| First release series | 25.12.x (`mediatek/filogic`, `imou_hx21`) |
| In 24.10? | **No** — do not flash a 24.10 image expecting HX21 support |
| Install method | Replaces BL2, FIP, and UBI (bootloader + firmware layout change) |
| Factory partition | **Must stay untouched** — it holds per-device calibration/MAC data |
| Brick risk | Genuine. This is not a web-UI sysupgrade from stock firmware |
| Recovery | TFTP recovery exists; serial (UART) is the last resort |

Key consequences for HXWRT:

- HXWRT targets **25.12.x and newer** only. Documentation, package feeds,
  and the demo all assume that baseline.
- Because flashing replaces the bootloader chain (BL2/FIP) and the UBI
  layout, the install guide ([INSTALL.md](INSTALL.md)) treats first flash
  as a high-risk, wired-connection, read-twice operation — and says so
  plainly instead of burying it.
- The `factory` partition is sacred. HXWRT tooling never writes it, and the
  docs warn against any guide or script that does.

## 4. Competitor landscape

| Option | Strengths | Limits | Lesson for HXWRT |
|---|---|---|---|
| **Imou stock UI** | Simple, friendly, works out of the box, mesh pairing is easy | Closed source, minimal diagnostics, limited VPN/DNS control, no packages, vendor update cadence | Simplicity is the baseline users expect; power must not cost clarity |
| **GL.iNet UI over OpenWrt** | Friendly dashboard, one-click VPN / AdGuard / Tailscale, good mobile UX | Tied to GL.iNet hardware and their fork cadence; not available for HX21 | The one-click service model is proven — replicate the *experience*, originally, on upstream OpenWrt |
| **ASUSWRT / Merlin** | Polished UI, AiProtection, VPN Fusion (per-device VPN routing), mature QoS | Tied to ASUS hardware, closed wireless drivers, heavyweight | Per-device policy (this client via VPN, that one direct) is a killer feature worth doing openly |
| **Vanilla LuCI** | Extremely powerful, complete, upstream-maintained, package ecosystem | Plain, expert-oriented, everyday questions need many pages and vocabulary | Keep LuCI available underneath; HXWRT is a layer, not a replacement or a fork |
| **ImmortalWrt** | Active fork, extra packages and defaults some users prefer | Different defaults and cadence from upstream; another base to track | Stay on upstream OpenWrt so HX21 owners get official images and security fixes first |

## 5. The gap HXWRT fills

Nobody currently offers HX21 owners all four of these at once:

1. **Upstream, unmodified OpenWrt** (official 25.12.x images, official
   security updates) — not a fork, not a vendor build.
2. **A friendly, original, mobile-first UI** that answers everyday questions
   first (Is the internet up? Who is using it? What changed?) and exposes
   expert controls second.
3. **One-click services** in the GL.iNet spirit — WireGuard client/server,
   DNS ad/tracker filtering, SQM, guest network, per-device VPN policy —
   implemented as standard OpenWrt packages and UCI configuration that
   survive sysupgrade and remain editable in LuCI.
4. **Honest safety engineering** for this specific device: factory-partition
   protection, pre-flight checks, config backup/restore, and plain-language
   brick warnings with a tested recovery path.

## 6. Non-goals

- No forked OpenWrt, kernel, or wireless driver. If upstream breaks, HXWRT
  waits for upstream.
- No copied vendor UI, logos, icons, or text. Every screen and asset is
  original.
- No cloud account, telemetry, or phone-home. The router works fully
  offline and locally.
- No promises the hardware cannot keep: no "gigabit VPN", no "AI security",
  no DPI magic on a dual-core A53.
- No management of unrelated services already running on a user's router.
  In particular, HXWRT never stops, removes, or reconfigures a `tseeder`
  service if one is present — it is outside HXWRT's scope, full stop.

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| User bricks the router during first flash | Loud warnings, wired-only procedure, checksum verification, TFTP recovery documented before the flash steps |
| Factory partition overwritten by a bad guide/script | Explicit warning everywhere; HXWRT tooling refuses to touch it |
| UI/package bloat exhausts 256 MB RAM / 128 MB NAND | Static UI, `ubus`-only backend, package size budget, resource meter in the dashboard |
| Upstream changes break packages | Track 25.12.x, CI builds against the official SDK, LuCI remains as fallback |
| Feature creep turns HXWRT into another LuCI | Everyday-question-first design rule; expert depth lives one tap deeper, never on the home screen |

## 8. Sources

- OpenWrt upstream support PR: <https://github.com/openwrt/openwrt/pull/20753>
- OpenWrt forum support thread: <https://forum.openwrt.org/t/request-for-openwrt-support-imou-hx21-router-mediatek-mt7981ba/236092>
- Community installation guide: <https://github.com/itachi-re/imou-hx21-openwrt/blob/HEAD/docs/installation-guide.md>

Facts in this document were verified against these sources on 2026-12-17.
Always re-check the upstream PR and forum thread before flashing: device
support details can change between release series.
