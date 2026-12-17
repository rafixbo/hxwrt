'use strict';
'require view';
'require form';

return view.extend({
	render: function() {
		var m, s, o;

		m = new form.Map('hxwrt', _('Parental Controls'),
			_('Bedtime and default policy preferences for family devices. ' +
			  'Rules are stored in UCI (hxwrt.parental); combine them with ' +
			  'firewall schedules for hard enforcement.'));

		s = m.section(form.TypedSection, 'parental', _('Policy'));
		s.anonymous = true;
		s.addremove = false;

		o = s.option(form.Flag, 'enabled', _('Enable parental controls'));
		o.rmempty = false;

		o = s.option(form.ListValue, 'default_policy', _('Default policy'),
			_('What happens to a device with no specific rule.'));
		o.value('allow', _('Allow internet'));
		o.value('block', _('Block internet'));
		o.default = 'allow';
		o.depends('enabled', '1');

		o = s.option(form.Flag, 'bedtime_enabled', _('Enable bedtime window'));
		o.rmempty = false;
		o.depends('enabled', '1');

		o = s.option(form.Value, 'bedtime_start', _('Bedtime starts'),
			_('24-hour HH:MM, for example 22:00.'));
		o.datatype = 'string';
		o.placeholder = '22:00';
		o.validate = function(sectionId, value) {
			if (/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value))
				return true;
			return _('Use 24-hour HH:MM, for example 22:00.');
		};
		o.depends('bedtime_enabled', '1');

		o = s.option(form.Value, 'bedtime_end', _('Bedtime ends'),
			_('24-hour HH:MM, for example 07:00.'));
		o.datatype = 'string';
		o.placeholder = '07:00';
		o.validate = function(sectionId, value) {
			if (/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value))
				return true;
			return _('Use 24-hour HH:MM, for example 07:00.');
		};
		o.depends('bedtime_enabled', '1');

		return m.render();
	}
});
