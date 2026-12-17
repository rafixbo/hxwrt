# Changelog

All notable changes to HXWRT are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and HXWRT uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned

- Core packages: `hxwrt-core`, `luci-app-hxwrt`, `luci-theme-hxwrt`.
- Signed package feed built in CI against the official OpenWrt SDK for
  `mediatek/filogic` (25.12.x).
- On-device smoke-test checklist run on a real Imou HX21 before the first
  tagged release.

## [0.1.0] - 2026-12-17

### Added

- Project foundation: research, architecture, installation, and feature
  documentation under `docs/`, including hardware profile, upstream
  support status (OpenWrt 25.12.x, `imou_hx21`), competitor analysis, and
  the gap HXWRT fills.
- Installation guide with first-flash brick warnings (BL2/FIP/UBI
  replacement), `factory` partition protection, TFTP recovery outline,
  package/feed installation, and SDK feed-build instructions.
- Original brand assets: `docs/assets/logo.svg`, `docs/assets/banner.svg`,
  and `docs/assets/social-preview.svg` (ink/teal/mint, router/signal motif).
- Static UI demo published at <https://rafixbo.github.io/hxwrt/>.
- README with feature grid, quick start, FAQ, roadmap, and honest limits;
  CONTRIBUTING, SECURITY, MIT LICENSE, and .gitignore.
