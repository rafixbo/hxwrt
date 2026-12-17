'use strict';
'require view';
'require rpc';
'require poll';
'require dom';

var callStatus = rpc.declare({
	object: 'hxwrt',
	method: 'status',
	expect: {}
});

var callHealth = rpc.declare({
	object: 'hxwrt',
	method: 'health',
	expect: {}
});

var callClients = rpc.declare({
	object: 'hxwrt',
	method: 'clients',
	expect: { clients: [] }
});

var callTraffic = rpc.declare({
	object: 'hxwrt',
	method: 'traffic',
	expect: { interfaces: [] }
});

function formatUptime(seconds) {
	seconds = Math.max(0, Math.floor(seconds || 0));
	var days = Math.floor(seconds / 86400);
	var hours = Math.floor((seconds % 86400) / 3600);
	var minutes = Math.floor((seconds % 3600) / 60);
	if (days > 0)
		return days + 'd ' + hours + 'h';
	if (hours > 0)
		return hours + 'h ' + minutes + 'm';
	return minutes + 'm';
}

function formatBytes(bytes) {
	bytes = Number(bytes) || 0;
	var units = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
	var i = 0;
	while (bytes >= 1024 && i < units.length - 1) {
		bytes /= 1024;
		i++;
	}
	return bytes.toFixed(i ? 1 : 0) + ' ' + units[i];
}

function card(label, value, note, meterPercent) {
	var children = [
		E('div', { 'class': 'hx-card-label' }, label),
		E('div', { 'class': 'hx-card-value' }, value),
		E('div', { 'class': 'hx-card-note' }, note || '')
	];
	if (meterPercent != null) {
		var pct = Math.min(100, Math.max(0, meterPercent));
		children.push(E('div', { 'class': 'hx-meter' },
			E('span', { 'style': 'width:' + pct.toFixed(1) + '%' })));
	}
	return E('div', { 'class': 'hx-card' }, children);
}

return view.extend({
	load: function() {
		return Promise.all([
			L.resolveDefault(callStatus(), {}),
			L.resolveDefault(callHealth(), {}),
			L.resolveDefault(callClients(), []),
			L.resolveDefault(callTraffic(), [])
		]);
	},

	render: function(data) {
		var status = data[0] || {};
		var health = data[1] || {};
		var clients = data[2] || [];
		var interfaces = data[3] || [];
		var online = clients.filter(function(c) { return c.online; }).length;

		var memTotal = status.memory_total_kb || 0;
		var memAvail = status.memory_available_kb || 0;
		var memUsedPct = memTotal > 0
			? (100 * (memTotal - memAvail) / memTotal) : null;

		var rx = 0, tx = 0;
		interfaces.forEach(function(iface) {
			rx += Number(iface.rx_bytes) || 0;
			tx += Number(iface.tx_bytes) || 0;
		});

		var temp = (status.temperature_celsius == null)
			? _('n/a')
			: status.temperature_celsius.toFixed(1) + ' °C';

		var grid = E('div', { 'class': 'hx-grid', 'id': 'hxwrt-dashboard-grid' }, [
			card(_('Health score'), (health.score != null ? health.score : '–') + ' / 100',
				health.default_route ? _('Internet route present') : _('No default route'),
				health.score),
			card(_('Clients online'), String(online),
				clients.length + ' ' + _('known DHCP clients')),
			card(_('Uptime'), formatUptime(status.uptime_seconds),
				(status.model || 'Imou HX21') + ' · ' + (status.openwrt_release || '')),
			card(_('Memory used'),
				memUsedPct == null ? '–' : memUsedPct.toFixed(0) + ' %',
				formatBytes((memTotal - memAvail) * 1024) + ' / ' +
					formatBytes(memTotal * 1024),
				memUsedPct),
			card(_('Temperature'), temp,
				_('MT7981B thermal zone')),
			card(_('Traffic total'), formatBytes(rx + tx),
				'↓ ' + formatBytes(rx) + ' · ↑ ' + formatBytes(tx))
		]);

		var viewNode = E('div', {}, [
			E('h1', {}, _('HXWRT Dashboard')),
			E('p', { 'class': 'hx-subtitle' },
				_('Imou HX21 · mediatek/filogic · package manager: ') +
				(status.package_manager || 'unknown')),
			grid,
			E('p', { 'class': 'hx-card-note' },
				_('Refreshes automatically. HXWRT never flashes firmware.'))
		]);

		if (!this._hxwrtPolling) {
			this._hxwrtPolling = true;
			poll.add(L.bind(function() {
				return this.load().then(L.bind(function(fresh) {
					var freshView = this.render(fresh);
					dom.content(viewNode, freshView.childNodes);
				}, this));
			}, this), 10);
		}

		return viewNode;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
