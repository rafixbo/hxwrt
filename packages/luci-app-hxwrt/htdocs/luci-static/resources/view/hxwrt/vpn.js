'use strict';
'require view';
'require form';
'require rpc';
'require ui';

var callHealth = rpc.declare({
	object: 'hxwrt',
	method: 'health',
	expect: {}
});

return view.extend({
	load: function() {
		return L.resolveDefault(callHealth(), {});
	},

	render: function(health) {
		var m, s, o;

		m = new form.Map('hxwrt', _('VPN'),
			_('HXWRT stores your VPN preferences here. The tunnel itself is ' +
			  'provided by the WireGuard or OpenVPN packages you install; ' +
			  'HXWRT never invents a tunnel and never sends traffic ' +
			  'anywhere on its own.'));

		s = m.section(form.TypedSection, 'vpn', _('VPN preferences'));
		s.anonymous = true;
		s.addremove = false;

		o = s.option(form.Flag, 'enabled', _('Enable VPN preference'),
			_('Marks VPN as wanted. Start the tunnel from Network > Interfaces.'));
		o.rmempty = false;

		o = s.option(form.ListValue, 'protocol', _('Protocol'));
		o.value('wireguard', _('WireGuard (recommended on MT7981B)'));
		o.value('openvpn', _('OpenVPN'));
		o.value('none', _('None'));
		o.default = 'wireguard';

		o = s.option(form.Flag, 'kill_switch', _('Kill switch'),
			_('Preference only until a firewall rule enforces it. ' +
			  'Verify with a leak test after enabling.'));
		o.rmempty = false;

		o = s.option(form.Flag, 'dns_leak_protection', _('DNS leak protection'),
			_('Prefer DNS through the tunnel when it is up.'));
		o.rmempty = false;

		var banner = E('div', { 'class': 'alert-message' }, [
			E('strong', {}, _('Current route: ')),
			health && health.default_route
				? _('a default route is present. Check Network > Interfaces ' +
				    'to see whether it points into your tunnel.')
				: _('no default route right now.')
		]);

		return m.render().then(function(mapNode) {
			return E('div', {}, [banner, mapNode]);
		});
	}
});
