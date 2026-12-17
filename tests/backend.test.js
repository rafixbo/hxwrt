'use strict';
// HXWRT rpcd backend tests: run the real shell backend and parse its
// JSON, validate fixtures, and check input-validation safety.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const BACKEND = path.join(ROOT, 'packages/hxwrt-core/files/usr/libexec/rpcd/hxwrt');
const CLI = path.join(ROOT, 'packages/hxwrt-core/files/usr/sbin/hxwrt-cli');
const METHODS = ['status', 'clients', 'traffic', 'health', 'led',
	'reboot_schedule', 'wol', 'speedtest_stub', 'backup_info'];

function call(method, args = {}, env = {}) {
	const out = execFileSync('sh', [BACKEND, 'call', method], {
		input: JSON.stringify(args),
		encoding: 'utf8',
		env: { ...process.env, ...env }
	});
	return JSON.parse(out);
}

const fixture = (name) =>
	JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8'));

// Pure logic mirrors used by the LuCI views (dashboard/qos).
function formatBytes(bytes) {
	bytes = Number(bytes) || 0;
	const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
	let i = 0;
	while (bytes >= 1024 && i < units.length - 1) { bytes /= 1024; i++; }
	return bytes.toFixed(i ? 1 : 0) + ' ' + units[i];
}
function formatUptime(seconds) {
	seconds = Math.max(0, Math.floor(seconds || 0));
	const days = Math.floor(seconds / 86400);
	const hours = Math.floor((seconds % 86400) / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	if (days > 0) return days + 'd ' + hours + 'h';
	if (hours > 0) return hours + 'h ' + minutes + 'm';
	return minutes + 'm';
}
const isMac = (s) => /^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$/.test(s);
const isTime = (s) => /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(s);

test('backend list advertises exactly the nine HXWRT methods', () => {
	const out = execFileSync('sh', [BACKEND, 'list'], { encoding: 'utf8' });
	const list = JSON.parse(out);
	assert.deepEqual(Object.keys(list).sort(), [...METHODS].sort());
	assert.equal(list.wol.mac, 'str');
	assert.equal(list.led.brightness, 'int');
	assert.equal(list.reboot_schedule.enabled, 'bool');
});

test('status returns parseable JSON with the documented fields', () => {
	const status = call('status');
	assert.equal(status.version, '1.0.0');
	assert.equal(typeof status.hostname, 'string');
	assert.equal(typeof status.uptime_seconds, 'number');
	assert.equal(status.load.length, 3);
	assert.ok(status.memory_total_kb > 0);
	assert.ok(['apk', 'opkg', 'none'].includes(status.package_manager));
	assert.ok('temperature_celsius' in status);
});

test('status fixture matches the backend contract', () => {
	const status = fixture('status.json');
	assert.equal(status.target, 'mediatek/filogic');
	assert.equal(status.package_manager, 'apk');
	assert.equal(formatUptime(status.uptime_seconds), '1d 0h');
	const usedPct = 100 * (status.memory_total_kb - status.memory_available_kb)
		/ status.memory_total_kb;
	assert.equal(usedPct, 50);
});

test('clients returns an array (empty without leases)', () => {
	const result = call('clients', {}, { HXWRT_LEASES_FILE: '/nonexistent/leases' });
	assert.deepEqual(result, { clients: [] });
});

test('clients parses a DHCP leases file and validates MACs', () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hxwrt-leases-'));
	const leases = path.join(dir, 'dhcp.leases');
	fs.writeFileSync(leases, [
		'1893456000 aa:bb:cc:dd:ee:01 192.168.1.101 phone 01:aa',
		'1893456000 not-a-mac 192.168.1.102 bogus *',
		'1893456000 aa:bb:cc:dd:ee:02 192.168.1.103 * *',
		''
	].join('\n'));
	const result = call('clients', {}, { HXWRT_LEASES_FILE: leases });
	assert.equal(result.clients.length, 2);
	assert.equal(result.clients[0].hostname, 'phone');
	assert.equal(result.clients[0].ip, '192.168.1.101');
	assert.equal(result.clients[1].hostname, '');
	assert.ok(result.clients.every((c) => isMac(c.mac)));
	fs.rmSync(dir, { recursive: true, force: true });
});

test('clients fixture: online count logic', () => {
	const { clients } = fixture('clients.json');
	assert.equal(clients.filter((c) => c.online).length, 1);
	assert.ok(clients.every((c) => isMac(c.mac)));
});

test('traffic returns interfaces with numeric counters, no loopback', () => {
	const result = call('traffic');
	assert.ok(Array.isArray(result.interfaces));
	for (const iface of result.interfaces) {
		assert.notEqual(iface.name, 'lo');
		assert.equal(typeof iface.rx_bytes, 'number');
		assert.equal(typeof iface.tx_bytes, 'number');
	}
});

test('traffic fixture totals format like the dashboard', () => {
	const { interfaces } = fixture('traffic.json');
	const rx = interfaces.reduce((sum, i) => sum + i.rx_bytes, 0);
	assert.equal(formatBytes(rx), '3.0 GiB');
	assert.equal(formatBytes(512), '512 B');
	assert.equal(formatBytes(1536), '1.5 KiB');
});

test('health score is 0-100 in steps of 25 with boolean checks', () => {
	const health = call('health', {}, { HXWRT_LEASES_FILE: '/nonexistent/leases' });
	assert.ok(health.score >= 0 && health.score <= 100);
	assert.equal(health.score % 25, 0);
	for (const key of ['dns_configured', 'default_route',
		'dhcp_leases_present', 'clock_sane'])
		assert.equal(typeof health[key], 'boolean', key);
	assert.equal(health.dhcp_leases_present, false);
});

test('health fixture is a perfect score', () => {
	const health = fixture('health.json');
	assert.equal(health.score, 100);
	assert.ok(health.overlay_used_percent < 90);
});

test('led list mode returns an array', () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hxwrt-led-'));
	const ledDir = path.join(dir, 'test:blue:status');
	fs.mkdirSync(ledDir);
	fs.writeFileSync(path.join(ledDir, 'brightness'), '128');
	fs.writeFileSync(path.join(ledDir, 'max_brightness'), '255');
	fs.writeFileSync(path.join(ledDir, 'trigger'), 'none [heartbeat] timer');
	const result = call('led', {}, { HXWRT_LED_DIR: dir });
	assert.equal(result.leds.length, 1);
	assert.equal(result.leds[0].brightness, 128);
	assert.equal(result.leds[0].trigger, 'heartbeat');
	fs.rmSync(dir, { recursive: true, force: true });
});

test('led set mode writes brightness and rejects traversal', () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hxwrt-led-'));
	const ledDir = path.join(dir, 'status');
	fs.mkdirSync(ledDir);
	fs.writeFileSync(path.join(ledDir, 'brightness'), '0');
	const ok = call('led', { name: 'status', action: 'on' }, { HXWRT_LED_DIR: dir });
	assert.equal(ok.ok, true);
	assert.equal(fs.readFileSync(path.join(ledDir, 'brightness'), 'utf8'), '255');
	const traversal = call('led', { name: '../status', action: 'on' },
		{ HXWRT_LED_DIR: dir });
	assert.match(traversal.error, /invalid led name/);
	const tooBright = call('led', { name: 'status', action: 'set', brightness: 999 },
		{ HXWRT_LED_DIR: dir });
	assert.match(tooBright.error, /0-255/);
	const missing = call('led', { name: 'nope', action: 'on' }, { HXWRT_LED_DIR: dir });
	assert.match(missing.error, /not found/);
	fs.rmSync(dir, { recursive: true, force: true });
});

test('reboot_schedule validates time and writes only its cron line', () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hxwrt-cron-'));
	const cron = path.join(dir, 'root');
	fs.writeFileSync(cron, '0 3 * * * /usr/bin/other-job\n');
	const env = { HXWRT_CRON_FILE: cron };
	const bad = call('reboot_schedule', { enabled: true, time: '25:99' }, env);
	assert.match(bad.error, /HH:MM/);
	const ok = call('reboot_schedule', { enabled: true, time: '04:30', days: '0' }, env);
	assert.equal(ok.ok, true);
	let content = fs.readFileSync(cron, 'utf8');
	assert.match(content, /30 4 \* \* 0 \/sbin\/reboot # hxwrt-reboot/);
	assert.match(content, /other-job/, 'unrelated cron lines survive');
	// Re-applying replaces, never duplicates.
	call('reboot_schedule', { enabled: true, time: '05:00', days: '*' }, env);
	content = fs.readFileSync(cron, 'utf8');
	assert.equal((content.match(/hxwrt-reboot/g) || []).length, 1);
	assert.match(content, /0 5 \* \* \* \/sbin\/reboot/);
	// Disabling removes only the HXWRT line.
	call('reboot_schedule', { enabled: false }, env);
	content = fs.readFileSync(cron, 'utf8');
	assert.doesNotMatch(content, /hxwrt-reboot/);
	assert.match(content, /other-job/);
	fs.rmSync(dir, { recursive: true, force: true });
});

test('reboot_schedule rejects bad day lists', () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hxwrt-cron-'));
	const env = { HXWRT_CRON_FILE: path.join(dir, 'root') };
	const bad = call('reboot_schedule',
		{ enabled: true, time: '04:30', days: '9; rm -rf /' }, env);
	assert.match(bad.error, /days/);
	fs.rmSync(dir, { recursive: true, force: true });
});

test('wol rejects invalid MAC and interface injection', () => {
	assert.match(call('wol', { mac: 'not-a-mac' }).error, /aa:bb/);
	assert.match(call('wol', { mac: 'aa:bb:cc:dd:ee:ff; reboot' }).error, /aa:bb/);
	assert.match(
		call('wol', { mac: 'aa:bb:cc:dd:ee:ff', interface: 'eth0; reboot' }).error,
		/invalid interface/);
});

test('wol with a valid MAC reports missing etherwake honestly', () => {
	const result = call('wol', { mac: 'aa:bb:cc:dd:ee:ff' });
	// On a router with etherwake this succeeds; in CI it must not fake it.
	if (result.error)
		assert.match(result.error, /etherwake|wake-on-lan failed/);
	else
		assert.equal(result.ok, true);
});

test('speedtest_stub never invents throughput numbers', () => {
	const result = call('speedtest_stub');
	assert.equal(result.stub, true);
	assert.equal(result.available, false);
	assert.match(result.message, /never reports invented/);
	assert.ok(!('download_mbps' in result));
	assert.ok(!('upload_mbps' in result));
});

test('backup_info reports config counts and a backup command', () => {
	const result = call('backup_info');
	assert.equal(typeof result.config_files, 'number');
	assert.equal(typeof result.config_bytes, 'number');
	assert.match(result.backup_command, /sysupgrade -b/);
	assert.match(result.note, /never flashes/);
});

test('unknown method returns a JSON error, not a crash', () => {
	const result = call('definitely_not_a_method');
	assert.match(result.error, /unknown method/);
});

test('backend has no firmware flashing or service-stop commands', () => {
	const code = fs.readFileSync(BACKEND, 'utf8');
	assert.doesNotMatch(code, /sysupgrade\s+-[a-z]*[fn]|mtd\s+write/);
	assert.doesNotMatch(code, /tseeder/);
});

test('all shell files pass sh -n', () => {
	const shellFiles = [
		BACKEND, CLI,
		path.join(ROOT, 'packages/hxwrt-core/files/etc/init.d/hxwrt'),
		path.join(ROOT, 'packages/hxwrt-core/files/etc/uci-defaults/99-hxwrt'),
		path.join(ROOT, 'scripts/install.sh'),
		path.join(ROOT, 'scripts/build-feed.sh'),
		path.join(ROOT, 'scripts/package-release.sh')
	];
	for (const file of shellFiles) {
		const result = spawnSync('sh', ['-n', file], { encoding: 'utf8' });
		assert.equal(result.status, 0, `${file}: ${result.stderr}`);
	}
});

test('CLI help, version and status work against the backend', () => {
	const env = { ...process.env, HXWRT_BACKEND: BACKEND, HXWRT_NO_UBUS: '1' };
	const help = execFileSync('sh', [CLI, 'help'], { encoding: 'utf8', env });
	assert.match(help, /hxwrt-cli <command>/);
	assert.match(help, /never flashes/);
	const version = execFileSync('sh', [CLI, 'version'], { encoding: 'utf8', env });
	assert.match(version, /1\.0\.0/);
	const status = JSON.parse(
		execFileSync('sh', [CLI, 'status'], { encoding: 'utf8', env }));
	assert.equal(status.version, '1.0.0');
});

test('CLI rejects unknown commands with exit code 2', () => {
	const result = spawnSync('sh', [CLI, 'frobnicate'], { encoding: 'utf8' });
	assert.equal(result.status, 2);
	assert.match(result.stderr, /unknown command/);
});

test('time and MAC validators agree with the backend rules', () => {
	assert.ok(isTime('04:30') && isTime('23:59') && isTime('00:00'));
	assert.ok(!isTime('24:00') && !isTime('4:30') && !isTime('04:60'));
	assert.ok(isMac('AA:BB:CC:DD:EE:FF'));
	assert.ok(!isMac('aa-bb-cc-dd-ee-ff') && !isMac('aa:bb:cc:dd:ee'));
	assert.equal(formatUptime(3600), '1h 0m');
	assert.equal(formatUptime(0), '0m');
});
