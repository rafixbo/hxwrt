'use strict';
'require view';
'require form';
'require rpc';

var callTraffic = rpc.declare({
	object: 'hxwrt',
	method: 'traffic',
	expect: { interfaces: [] }
});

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

return view.extend({
	load: function() {
		return L.resolveDefault(callTraffic(), []);
	},

	render: function(interfaces) {
		var m, s, o;

		m = new form.Map('hxwrt', _('QoS'),
			_('Bandwidth preferences for SQM / CAKE on the HX21. Set the ' +
			  'rates a little below your measured line speed (about 90%) ' +
			  'so queues stay short under load.'));

		s = m.section(form.TypedSection, 'qos', _('Shaping'));
		s.anonymous = true;
		s.addremove = false;

		o = s.option(form.Flag, 'enabled', _('Enable QoS preference'));
		o.rmempty = false;

		o = s.option(form.ListValue, 'mode', _('Queue discipline'));
		o.value('cake', _('CAKE (recommended)'));
		o.value('fq_codel', _('fq_codel'));
		o.value('none', _('None'));
		o.default = 'cake';
		o.depends('enabled', '1');

		o = s.option(form.Value, 'download_mbps', _('Download (Mbit/s)'));
		o.datatype = 'range(1, 10000)';
		o.placeholder = '100';
		o.depends('enabled', '1');

		o = s.option(form.Value, 'upload_mbps', _('Upload (Mbit/s)'));
		o.datatype = 'range(1, 10000)';
		o.placeholder = '20';
		o.depends('enabled', '1');

		o = s.option(form.Flag, 'prioritize_gaming', _('Prioritize gaming'),
			_('Low-latency traffic first when the link is busy.'));
		o.rmempty = false;
		o.depends('enabled', '1');

		o = s.option(form.Flag, 'prioritize_calls', _('Prioritize calls'),
			_('Voice and video calls first when the link is busy.'));
		o.rmempty = false;
		o.depends('enabled', '1');

		var rows = (interfaces || []).map(function(iface) {
			return E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td hx-mono' }, iface.name),
				E('td', { 'class': 'td' }, formatBytes(iface.rx_bytes)),
				E('td', { 'class': 'td' }, formatBytes(iface.tx_bytes)),
				E('td', { 'class': 'td' }, String(iface.rx_packets)),
				E('td', { 'class': 'td' }, String(iface.tx_packets))
			]);
		});

		var trafficTable = E('div', {}, [
			E('h2', {}, _('Interface counters since boot')),
			E('table', { 'class': 'table' }, [
				E('thead', {}, E('tr', { 'class': 'tr' }, [
					E('th', { 'class': 'th' }, _('Interface')),
					E('th', { 'class': 'th' }, _('Received')),
					E('th', { 'class': 'th' }, _('Sent')),
					E('th', { 'class': 'th' }, _('RX packets')),
					E('th', { 'class': 'th' }, _('TX packets'))
				])),
				E('tbody', {}, rows.length ? rows : [
					E('tr', { 'class': 'tr' }, [
						E('td', { 'class': 'td', 'colspan': 5 },
							_('No interface counters available.'))
					])
				])
			])
		]);

		return m.render().then(function(mapNode) {
			return E('div', {}, [mapNode, trafficTable]);
		});
	}
});
