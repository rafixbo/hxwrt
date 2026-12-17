# Contributing to HXWRT

Thanks for helping make the Imou HX21 friendlier without giving up OpenWrt's
power. HXWRT is an independent project with an original design — please keep
it that way.

## Ground rules

- **English only** in code, comments, UI strings, logs, and docs.
- **Original work only.** Do not copy vendor (Imou, GL.iNet, ASUS, …) logos,
  icons, artwork, interface text, or layouts. Competitor products are
  references for *capabilities*, never for assets or wording.
- **Upstream first.** HXWRT is a layer on unmodified OpenWrt 25.12.x+
  (`mediatek/filogic`, `imou_hx21`). Changes that fork the kernel, drivers,
  or base system belong upstream, not here.
- **UCI is the source of truth.** New settings go in standard UCI config so
  LuCI and SSH stay fully functional. No private databases.
- **Respect the hardware budget.** 256 MB RAM, 128 MB NAND, dual Cortex-A53.
  State the RAM/flash cost of anything always-on.
- **Fail closed.** If a check cannot verify a precondition, block the action
  and explain why. Never silently fall back to a weaker security posture.
- **Never touch the `factory` partition**, and never stop, remove, or
  reconfigure unrelated services on the router (for example `tseeder`).

## Development setup

1. Build packages with the official OpenWrt SDK for `mediatek/filogic`
   matching the current 25.12.x release — see
   [docs/INSTALL.md](docs/INSTALL.md) section 5.
2. Run the UI demo locally from the demo sources; it uses mock data and
   needs no router.
3. Before opening a pull request, run the project's lint/test commands and
   make sure CI is green.

## Pull requests

- One logical change per PR; describe the problem, the change, and how you
  tested it.
- Say plainly what was tested on a real HX21 and what was only built or
  mocked. A passing build is not on-device proof.
- UI changes: include before/after screenshots (desktop and mobile widths),
  dark and light themes.
- Package changes: note size impact and any new dependencies.
- Docs changes: keep warnings loud and accurate — especially anything about
  first flash, the `factory` partition, or recovery.

## Issues

- **Bug reports:** HXWRT version, OpenWrt release, what you did, what you
  expected, what happened, and relevant `logread` output (redact passwords,
  keys, and public IPs).
- **Feature requests:** the everyday problem it solves first, the mechanism
  second. "Everyday questions first" is the design rule.
- **Security issues:** do not open a public issue — see
  [SECURITY.md](SECURITY.md).

## Code of conduct

Be kind, be specific, assume good faith. Maintainers may close issues or PRs
that copy vendor assets, weaken safety guards, or add telemetry/cloud
dependencies.
