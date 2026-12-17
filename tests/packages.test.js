'use strict';
// HXWRT package structure tests: Makefiles, LuCI menu/ACL JSON,
// UCI defaults, theme assets and LuCI view syntax.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const VIEWS = ['dashboard', 'clients', 'vpn', 'parental', 'qos', 'system'];
const METHODS = ['status', 'clients', 'traffic', 'health', 'led',
	'reboot_schedule', 'wol', 'speedtest_stub', 'backup_info'];

test('theme Makefile declares luci-theme-hxwrt, arch all, luci.mk', () => {
	const mk = read('packages/luci-theme-hxwrt/Makefile');
	assert.match(mk, /PKG_NAME:=luci-theme-hxwrt/);
	assert.match(mk, /LUCI_PKGARCH:=all/);
	assert.match(mk, /feeds\/luci\/luci\.mk/);
	assert.match(mk, /LUCI_DEPENDS:=.*luci-base/);
});

test('app Makefile depends on hxwrt-core', () => {
	const mk = read('packages/luci-app-hxwrt/Makefile');
	assert.match(mk, /PKG_NAME:=luci-app-hxwrt/);
	assert.match(mk, /LUCI_DEPENDS:=.*\+hxwrt-core/);
	assert.match(mk, /LUCI_PKGARCH:=all/);
});

test('core Makefile installs backend, CLI, init and config', () => {
	const mk = read('packages/hxwrt-core/Makefile');
	assert.match(mk, /PKG_NAME:=hxwrt-core/);
	assert.match(mk, /BuildPackage,hxwrt-core/);
	for (const dest of ['/etc/config/hxwrt', '/etc/init.d/hxwrt',
		'/usr/libexec/rpcd/hxwrt', '/usr/sbin/hxwrt-cli'])
		assert.ok(mk.includes(dest), `missing install dest ${dest}`);
	assert.match(mk, /conffiles[\s\S]*\/etc\/config\/hxwrt/);
});

test('all Makefiles carry a version and Apache-2.0 license', () => {
	for (const pkg of ['luci-theme-hxwrt', 'luci-app-hxwrt', 'hxwrt-core']) {
		const mk = read(`packages/${pkg}/Makefile`);
		assert.match(mk, /PKG_VERSION:=1\.0\.0/, pkg);
		assert.match(mk, /PKG_LICENSE:=Apache-2\.0/, pkg);
		assert.match(mk, /include \$\(TOPDIR\)\/rules\.mk/, pkg);
	}
});

test('menu JSON parses and exposes all six HXWRT views', () => {
	const menu = JSON.parse(read(
		'packages/luci-app-hxwrt/root/usr/share/luci/menu.d/luci-app-hxwrt.json'));
	assert.equal(menu['admin/hxwrt'].action.type, 'alias');
	for (const view of VIEWS) {
		const entry = menu[`admin/hxwrt/${view}`];
		assert.ok(entry, `missing menu entry ${view}`);
		assert.equal(entry.action.type, 'view');
		assert.equal(entry.action.path, `hxwrt/${view}`);
		assert.deepEqual(entry.depends.acl, ['luci-app-hxwrt']);
	}
});

test('menu orders are unique and increasing', () => {
	const menu = JSON.parse(read(
		'packages/luci-app-hxwrt/root/usr/share/luci/menu.d/luci-app-hxwrt.json'));
	const orders = VIEWS.map((v) => menu[`admin/hxwrt/${v}`].order);
	assert.deepEqual(orders, [...orders].sort((a, b) => a - b));
	assert.equal(new Set(orders).size, orders.length);
});

test('ACL JSON parses and grants every rpcd method for read', () => {
	const acl = JSON.parse(read(
		'packages/luci-app-hxwrt/root/usr/share/rpcd/acl.d/luci-app-hxwrt.json'));
	const grant = acl['luci-app-hxwrt'];
	assert.ok(grant, 'missing luci-app-hxwrt ACL group');
	assert.deepEqual(grant.read.uci, ['hxwrt']);
	for (const method of METHODS)
		assert.ok(grant.read.ubus.hxwrt.includes(method), `read ${method}`);
});

test('ACL write access is limited to mutating methods', () => {
	const acl = JSON.parse(read(
		'packages/luci-app-hxwrt/root/usr/share/rpcd/acl.d/luci-app-hxwrt.json'));
	const write = acl['luci-app-hxwrt'].write.ubus.hxwrt;
	assert.deepEqual([...write].sort(), ['led', 'reboot_schedule', 'wol']);
	for (const method of ['status', 'clients', 'traffic', 'health'])
		assert.ok(!write.includes(method), `${method} must stay read-only`);
});

test('UCI defaults define every section the views edit', () => {
	const uci = read('packages/hxwrt-core/files/etc/config/hxwrt');
	for (const section of ['core', 'dashboard', 'led', 'schedule',
		'parental', 'qos', 'vpn'])
		assert.match(uci, new RegExp(`config \\w+ '${section}'`), section);
});

test('UCI defaults are safe: reboot schedule and VPN off by default', () => {
	const uci = read('packages/hxwrt-core/files/etc/config/hxwrt');
	assert.match(uci, /option reboot_enabled '0'/);
	assert.match(uci, /option enabled '1'/); // core on
	const vpnBlock = uci.split("config vpn 'vpn'")[1];
	assert.match(vpnBlock, /option enabled '0'/);
	const parentalBlock = uci.split("config parental 'parental'")[1];
	assert.match(parentalBlock, /option enabled '0'/);
});

test('UCI option lines are well formed', () => {
	const uci = read('packages/hxwrt-core/files/etc/config/hxwrt');
	for (const line of uci.split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		assert.match(trimmed, /^(config \w+ '\w+'|option \w+ '[^']*')$/,
			`bad UCI line: ${line}`);
	}
});

test('theme cascade.css is flagship-sized with dark mode and responsive rules', () => {
	const css = read('packages/luci-theme-hxwrt/htdocs/luci-static/hxwrt/cascade.css');
	assert.ok(css.length > 8000, `cascade.css too small: ${css.length}`);
	assert.match(css, /prefers-color-scheme: dark/);
	assert.match(css, /prefers-reduced-motion/);
	assert.match(css, /@media \(max-width: 860px\)/);
	assert.match(css, /--hx-accent:/);
	assert.match(css, /\.hx-card/);
	assert.match(css, /:focus-visible/);
});

test('theme CSS has balanced braces', () => {
	const css = read('packages/luci-theme-hxwrt/htdocs/luci-static/hxwrt/cascade.css');
	const open = (css.match(/\{/g) || []).length;
	const close = (css.match(/\}/g) || []).length;
	assert.equal(open, close);
});

test('theme ships ucode and lua header/footer templates', () => {
	for (const rel of [
		'packages/luci-theme-hxwrt/ucode/template/themes/hxwrt/header.ut',
		'packages/luci-theme-hxwrt/ucode/template/themes/hxwrt/footer.ut',
		'packages/luci-theme-hxwrt/ucode/template/themes/hxwrt/menu.ut',
		'packages/luci-theme-hxwrt/luasrc/view/themes/hxwrt/header.htm',
		'packages/luci-theme-hxwrt/luasrc/view/themes/hxwrt/footer.htm',
		'packages/luci-theme-hxwrt/htdocs/luci-static/hxwrt/logo.svg'])
		assert.ok(exists(rel), `missing ${rel}`);
	const header = read('packages/luci-theme-hxwrt/ucode/template/themes/hxwrt/header.ut');
	assert.match(header, /cascade\.css/);
	assert.match(header, /HXWRT/);
});

for (const view of VIEWS) {
	test(`LuCI view ${view}.js exists, parses, and returns a view`, () => {
		const code = read(
			`packages/luci-app-hxwrt/htdocs/luci-static/resources/view/hxwrt/${view}.js`);
		assert.match(code, /'use strict';/);
		assert.match(code, /'require view';/);
		assert.match(code, /return view\.extend\(/);
		// LuCI views use a top-level return; wrap to syntax-check.
		assert.doesNotThrow(() => new Function(code), `${view}.js syntax`);
	});
}

test('dashboard view polls status/health/clients/traffic via rpc.declare', () => {
	const code = read('packages/luci-app-hxwrt/htdocs/luci-static/resources/view/hxwrt/dashboard.js');
	for (const method of ['status', 'health', 'clients', 'traffic'])
		assert.match(code, new RegExp(`method: '${method}'`), method);
	assert.match(code, /poll\.add/);
	assert.match(code, /object: 'hxwrt'/);
});

test('form views bind to the hxwrt UCI config', () => {
	for (const view of ['vpn', 'parental', 'qos']) {
		const code = read(
			`packages/luci-app-hxwrt/htdocs/luci-static/resources/view/hxwrt/${view}.js`);
		assert.match(code, /new form\.Map\('hxwrt'/, view);
		assert.match(code, /'require form';/, view);
	}
});

test('system view wires LED, schedule, speedtest stub and backup', () => {
	const code = read('packages/luci-app-hxwrt/htdocs/luci-static/resources/view/hxwrt/system.js');
	for (const method of ['led', 'reboot_schedule', 'speedtest_stub', 'backup_info'])
		assert.match(code, new RegExp(`method: '${method}'`), method);
});

test('clients view offers Wake-on-LAN per client', () => {
	const code = read('packages/luci-app-hxwrt/htdocs/luci-static/resources/view/hxwrt/clients.js');
	assert.match(code, /method: 'wol'/);
	assert.match(code, /client\.mac/);
});

test('no view contains firmware flashing calls', () => {
	for (const view of VIEWS) {
		const code = read(
			`packages/luci-app-hxwrt/htdocs/luci-static/resources/view/hxwrt/${view}.js`);
		assert.doesNotMatch(code, /mtd\s+write|method:\s*'(flash|sysupgrade|upgrade)'/i, view);
	}
});
