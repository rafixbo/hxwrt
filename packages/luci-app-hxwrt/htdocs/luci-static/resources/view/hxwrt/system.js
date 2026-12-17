'use strict';
'require view';
'require rpc';
'require ui';

var callStatus = rpc.declare({
	object: 'hxwrt', method: 'status', expect: {}
});
var callLed = rpc.declare({
	object: 'hxwrt', method: 'led',
	params: ['name', 'action', 'brightness'], expect: {}
});
var callSchedule = rpc.declare({
	object: 'hxwrt', method: 'reboot_schedule',
	params: ['enabled', 'time', 'days'], expect: {}
});
var callSpeedtest = rpc.declare({
	object: 'hxwrt', method: 'speedtest_stub', expect: {}
});
var callBackup = rpc.declare({
	object: 'hxwrt', method: 'backup_info', expect: {}
});

function notify(result, successMessage) {
	if (result && result.error)
		ui.addNotification(null, E('p', {}, result.error), 'error');
	else
		ui.addNotification(null, E('p', {}, successMessage), 'success');
}

return view.extend({
	load: function() {
		return Promise.all([
			L.resolveDefault(callStatus(), {}),
			L.resolveDefault(callLed(), {}),
			L.resolveDefault(callSchedule(), {}),
			L.resolveDefault(callBackup(), {})
		]);
	},

	render: function(data) {
		var status = data[0] || {};
		var ledResult = data[1] || {};
		var schedule = data[2] || {};
		var backup = data[3] || {};
		var leds = ledResult.leds || [];

		var ledRows = leds.map(function(led) {
			function setLed(action, brightness) {
				return function() {
					callLed(led.name, action, brightness).then(function(result) {
						notify(result, _('LED ') + led.name + ' ' + _('updated.'));
					});
				};
			}
			return E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td hx-mono' }, led.name),
				E('td', { 'class': 'td' },
					String(led.brightness) + ' / ' + String(led.max_brightness)),
				E('td', { 'class': 'td' }, led.trigger || 'none'),
				E('td', { 'class': 'td' }, [
					E('button', {
						'class': 'btn cbi-button-positive',
						'click': setLed('on', 255)
					}, _('On')),
					' ',
					E('button', {
						'class': 'btn cbi-button-negative',
						'click': setLed('off', 0)
					}, _('Off'))
				])
			]);
		});

		var scheduleTime = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': schedule.time || '04:30',
			'placeholder': '04:30',
			'maxlength': 5
		});

		var scheduleEnabled = E('input', {
			'type': 'checkbox',
			'checked': schedule.enabled ? 'checked' : null
		});

		var scheduleSave = E('button', {
			'class': 'btn cbi-button-apply',
			'click': function() {
				callSchedule(scheduleEnabled.checked, scheduleTime.value, '*')
					.then(function(result) {
						notify(result, _('Reboot schedule saved.'));
					});
			}
		}, _('Save schedule'));

		var speedtestButton = E('button', {
			'class': 'btn cbi-button-action',
			'click': function() {
				callSpeedtest().then(function(result) {
					ui.addNotification(null,
						E('p', {}, (result && result.message) ||
							_('Speed test is not bundled.')), 'info');
				});
			}
		}, _('About speed test'));

		return E('div', {}, [
			E('h1', {}, _('System')),
			E('p', { 'class': 'hx-subtitle' },
				(status.model || 'Imou HX21') + ' · ' +
				(status.target || 'mediatek/filogic') + ' · OpenWrt ' +
				(status.openwrt_release || '') + ' · HXWRT ' +
				(status.version || '')),

			E('h2', {}, _('LEDs')),
			E('table', { 'class': 'table' }, [
				E('thead', {}, E('tr', { 'class': 'tr' }, [
					E('th', { 'class': 'th' }, _('Name')),
					E('th', { 'class': 'th' }, _('Brightness')),
					E('th', { 'class': 'th' }, _('Trigger')),
					E('th', { 'class': 'th' }, _('Action'))
				])),
				E('tbody', {}, ledRows.length ? ledRows : [
					E('tr', { 'class': 'tr' }, [
						E('td', { 'class': 'td', 'colspan': 4 },
							_('No LEDs reported by this device.'))
					])
				])
			]),

			E('h2', {}, _('Scheduled reboot')),
			E('p', {}, _('Rebooting on a schedule is optional and off by default. ' +
				'Saving here writes one marked cron line; it does not reboot now.')),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Enabled')),
				E('div', { 'class': 'cbi-value-field' }, scheduleEnabled)
			]),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Time (HH:MM)')),
				E('div', { 'class': 'cbi-value-field' }, scheduleTime)
			]),
			E('p', {}, scheduleSave),

			E('h2', {}, _('Backup')),
			E('p', {},
				(backup.config_files != null ? backup.config_files : '–') +
				' ' + _('config files') + ' · ' +
				(backup.backup_command || 'sysupgrade -b /tmp/backup.tar.gz')),
			E('p', { 'class': 'hx-card-note' },
				backup.note || _('HXWRT never flashes firmware.')),

			E('h2', {}, _('Speed test')),
			E('p', {}, speedtestButton)
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
