'use strict';
'require view';
'require rpc';
'require poll';
'require ui';

var callClients = rpc.declare({
	object: 'hxwrt',
	method: 'clients',
	expect: { clients: [] }
});

var callWol = rpc.declare({
	object: 'hxwrt',
	method: 'wol',
	params: ['mac', 'interface'],
	expect: {}
});

function formatExpiry(epoch) {
	if (!epoch)
		return _('never');
	var date = new Date(epoch * 1000);
	return date.toLocaleString();
}

return view.extend({
	load: function() {
		return L.resolveDefault(callClients(), []);
	},

	render: function(clients) {
		clients = (clients || []).slice().sort(function(a, b) {
			if (a.online !== b.online)
				return a.online ? -1 : 1;
			return String(a.hostname || a.mac).localeCompare(String(b.hostname || b.mac));
		});

		var rows = clients.map(function(client) {
			var wakeButton = E('button', {
				'class': 'btn cbi-button-action',
				'click': function() {
					callWol(client.mac, '').then(function(result) {
						if (result && result.error)
							ui.addNotification(null,
								E('p', {}, result.error), 'error');
						else
							ui.addNotification(null,
								E('p', {}, _('Wake-on-LAN packet sent to ') + client.mac),
								'success');
					});
				}
			}, _('Wake'));

			return E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td' }, client.hostname || _('(unnamed)')),
				E('td', { 'class': 'td hx-mono' }, client.ip || ''),
				E('td', { 'class': 'td hx-mono' }, client.mac || ''),
				E('td', { 'class': 'td' },
					E('span', {
						'class': 'hx-badge ' + (client.online ? 'online' : 'offline')
					}, client.online ? _('Online') : _('Offline'))),
				E('td', { 'class': 'td' }, formatExpiry(client.lease_expiry)),
				E('td', { 'class': 'td' }, wakeButton)
			]);
		});

		if (!rows.length) {
			rows = [E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td', 'colspan': 6 },
					_('No DHCP clients yet. Connect a device to the HX21 Wi-Fi or LAN.'))
			])];
		}

		var online = clients.filter(function(c) { return c.online; }).length;

		return E('div', {}, [
			E('h1', {}, _('Clients')),
			E('p', { 'class': 'hx-subtitle' },
				online + ' ' + _('online of') + ' ' + clients.length + ' ' +
				_('known clients. Wake sends a Wake-on-LAN magic packet.')),
			E('table', { 'class': 'table' }, [
				E('thead', {}, E('tr', { 'class': 'tr' }, [
					E('th', { 'class': 'th' }, _('Hostname')),
					E('th', { 'class': 'th' }, _('IP address')),
					E('th', { 'class': 'th' }, _('MAC address')),
					E('th', { 'class': 'th' }, _('State')),
					E('th', { 'class': 'th' }, _('Lease expires')),
					E('th', { 'class': 'th' }, _('Action'))
				])),
				E('tbody', {}, rows)
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
