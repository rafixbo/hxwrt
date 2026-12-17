# Security Policy

HXWRT runs on a home gateway, so security reports are taken seriously and
handled before feature work.

## Supported versions

| Version | Supported |
|---|---|
| Latest release on OpenWrt 25.12.x | ✅ |
| Older HXWRT releases | ❌ — upgrade first |
| OpenWrt 24.10 (no HX21 support) | ❌ |

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

1. Use GitHub's private vulnerability reporting for this repository
   (Security tab → "Report a vulnerability"), if enabled.
2. Include: affected HXWRT and OpenWrt versions, a clear description, steps
   to reproduce, and the impact you believe it has.
3. Redact passwords, private keys, tokens, and public IPs from logs.

You can expect an acknowledgement, a fix or mitigation plan, and credit in
the release notes if you want it. Please allow reasonable time for a fix
before public disclosure.

## Security model (summary)

- Authentication is the standard OpenWrt `rpcd` session (same credentials
  as LuCI); HXWRT adds no separate account or credential store.
- The UI is scoped by rpcd ACLs to named ubus objects; it cannot execute
  arbitrary shell commands.
- No cloud account, telemetry, or phone-home. Outbound connections happen
  only for user-enabled services (DNS upstream, VPN, package feeds).
- Guards fail closed: unverifiable preconditions (checksums, partition
  layout, free space, service health) block the action with an explanation.
- HXWRT never writes the `factory` partition and never manages unrelated
  services on the router (for example `tseeder`).

Full detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) section 6.

## Out of scope

- Vulnerabilities in upstream OpenWrt, LuCI, or third-party packages —
  report those to their projects (a heads-up here is still appreciated if
  HXWRT surfaces them).
- Physical-access attacks and first-flash bricking: real risks, documented
  in [docs/INSTALL.md](docs/INSTALL.md), but not vulnerabilities in HXWRT.
- Stock Imou firmware issues: HXWRT does not ship or modify it.
