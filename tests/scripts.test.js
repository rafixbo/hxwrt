'use strict';
// HXWRT script tests: install/build/release dry-run safety.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const INSTALL = path.join(ROOT, 'scripts/install.sh');
const BUILD = path.join(ROOT, 'scripts/build-feed.sh');
const RELEASE = path.join(ROOT, 'scripts/package-release.sh');

const run = (script, args, opts = {}) =>
	spawnSync('sh', [script, ...args], { encoding: 'utf8', cwd: ROOT, ...opts });

test('install.sh --help documents dry-run and no-flash promise', () => {
	const result = run(INSTALL, ['--help']);
	assert.equal(result.status, 0);
	assert.match(result.stdout, /--dry-run/);
	assert.match(result.stdout, /never flashes firmware/);
	assert.match(result.stdout, /OpenWrt 25\.12 \(apk\)/);
	assert.match(result.stdout, /24\.10 \(opkg\)/);
});

test('install.sh --dry-run backs up config before installing', () => {
	const result = run(INSTALL, ['--dry-run', '--yes',
		'dist/hxwrt-core.apk', 'dist/luci-app-hxwrt.apk']);
	assert.equal(result.status, 0, result.stderr);
	const backupAt = result.stdout.indexOf('tar -czf');
	const installAt = result.stdout.search(/apk add|opkg install/);
	assert.ok(backupAt >= 0, 'backup command printed');
	assert.ok(installAt > backupAt, 'backup happens before install');
	assert.match(result.stdout, /\[dry-run\]/);
	assert.match(result.stdout, /no firmware was flashed/);
});

test('install.sh refuses --flash outright', () => {
	for (const flag of ['--flash', '--sysupgrade']) {
		const result = run(INSTALL, [flag]);
		assert.notEqual(result.status, 0, flag);
		assert.match(result.stderr, /refusing.*never flashes/);
	}
});

test('install.sh rejects unknown options', () => {
	const result = run(INSTALL, ['--frobnicate']);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /unknown option/);
});

test('install.sh source has safety checks and no flash commands', () => {
	const code = fs.readFileSync(INSTALL, 'utf8');
	assert.match(code, /\/etc\/openwrt_release/);
	assert.match(code, /mediatek\/filogic/);
	assert.match(code, /command -v apk/);
	assert.match(code, /command -v opkg/);
	assert.doesNotMatch(code, /sysupgrade\s|mtd\s+write/);
	assert.doesNotMatch(code, /tseeder/);
});

test('build-feed.sh --help explains SDK and apk/ipk split', () => {
	const result = run(BUILD, ['--help']);
	assert.equal(result.status, 0);
	assert.match(result.stdout, /--sdk/);
	assert.match(result.stdout, /25\.12 SDK -> \.apk/);
	assert.match(result.stdout, /24\.10 SDK -> \.ipk/);
});

test('build-feed.sh requires --sdk', () => {
	const result = run(BUILD, []);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /--sdk is required/);
});

test('build-feed.sh --dry-run prints feed registration and compiles', () => {
	const result = run(BUILD, ['--sdk', '/tmp/fake-sdk', '--dry-run']);
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /src-link hxwrt/);
	assert.match(result.stdout, /feeds.*update hxwrt/);
	for (const pkg of ['hxwrt-core', 'luci-app-hxwrt', 'luci-theme-hxwrt'])
		assert.match(result.stdout, new RegExp(`package/${pkg}/compile`), pkg);
	assert.match(result.stdout, /\[dry-run\]/);
});

test('build-feed.sh rejects non-numeric --jobs', () => {
	const result = run(BUILD, ['--sdk', '/tmp/fake-sdk', '--jobs', 'lots', '--dry-run']);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /--jobs must be a number/);
});

test('package-release.sh --dry-run prints tarball and checksum plan', () => {
	const result = run(RELEASE, ['--dry-run', '--version', '1.2.3']);
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /hxwrt-1\.2\.3\.tar\.gz/);
	assert.match(result.stdout, /SHA256SUMS/);
	assert.match(result.stdout, /\[dry-run\]/);
});

test('package-release.sh rejects malformed versions', () => {
	const result = run(RELEASE, ['--dry-run', '--version', 'banana']);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /X\.Y\.Z/);
});

test('package-release.sh builds a real tarball with a valid checksum', () => {
	const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hxwrt-release-'));
	const result = run(RELEASE, ['--version', '9.9.9', '--out', out]);
	assert.equal(result.status, 0, result.stderr);
	const tarball = path.join(out, 'hxwrt-9.9.9.tar.gz');
	assert.ok(fs.existsSync(tarball), 'tarball exists');
	assert.ok(fs.statSync(tarball).size > 1000, 'tarball is not empty');
	const sums = fs.readFileSync(path.join(out, 'SHA256SUMS'), 'utf8');
	assert.match(sums, /^[0-9a-f]{64}\s+hxwrt-9\.9\.9\.tar\.gz/m);
	// Verify the checksum for real when sha256sum is available.
	const check = spawnSync('sha256sum', ['-c', 'SHA256SUMS'],
		{ cwd: out, encoding: 'utf8' });
	if (check.error == null)
		assert.equal(check.status, 0, check.stdout + check.stderr);
	// Tarball contains the packages tree and no .git.
	const listing = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' });
	assert.match(listing, /packages\/hxwrt-core\/Makefile/);
	assert.match(listing, /scripts\/install\.sh/);
	assert.doesNotMatch(listing, /\.git\//);
	fs.rmSync(out, { recursive: true, force: true });
});

test('init script is procd, reload-triggered, and stops nothing', () => {
	const code = fs.readFileSync(
		path.join(ROOT, 'packages/hxwrt-core/files/etc/init.d/hxwrt'), 'utf8');
	assert.match(code, /USE_PROCD=1/);
	assert.match(code, /procd_add_reload_trigger "hxwrt"/);
	assert.doesNotMatch(code, /killall|pkill|tseeder/);
});

test('uci-defaults only fills missing values', () => {
	const code = fs.readFileSync(
		path.join(ROOT, 'packages/hxwrt-core/files/etc/uci-defaults/99-hxwrt'), 'utf8');
	assert.match(code, /uci -q get hxwrt\.core\.enabled >\/dev\/null \|\|/);
	assert.doesNotMatch(code, /uci set network|uci set wireless|uci set firewall/);
});
