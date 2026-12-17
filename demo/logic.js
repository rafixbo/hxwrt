/* HXWRT core logic - pure functions, UMD for browser and Node. English only. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HXLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var clamp = function (v, lo, hi) { v = Number(v); if (!isFinite(v)) return lo; return Math.min(hi, Math.max(lo, v)); };
  var percent = function (used, total) { if (!total || total <= 0) return 0; return clamp((used / total) * 100, 0, 100); };

  function formatBytes(bytes, decimals) {
    bytes = Number(bytes); if (!isFinite(bytes) || bytes < 0) return '0 B';
    if (bytes === 0) return '0 B';
    var units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    var i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    var v = bytes / Math.pow(1024, i);
    var d = decimals == null ? (i === 0 ? 0 : v >= 100 ? 0 : v >= 10 ? 1 : 2) : decimals;
    return v.toFixed(d) + ' ' + units[i];
  }
  function formatRate(bitsPerSecond) {
    var bps = Number(bitsPerSecond); if (!isFinite(bps) || bps < 0) return '0 bps';
    var units = ['bps', 'Kbps', 'Mbps', 'Gbps'];
    var i = bps === 0 ? 0 : Math.min(units.length - 1, Math.floor(Math.log(bps) / Math.log(1000)));
    var v = bps / Math.pow(1000, i);
    return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' ' + units[i];
  }
  function formatUptime(seconds) {
    seconds = Math.max(0, Math.floor(Number(seconds) || 0));
    var d = Math.floor(seconds / 86400), h = Math.floor(seconds % 86400 / 3600), m = Math.floor(seconds % 3600 / 60);
    if (d) return d + 'd ' + h + 'h ' + m + 'm';
    if (h) return h + 'h ' + m + 'm';
    return m + 'm ' + (seconds % 60) + 's';
  }
  function validateIP(ip) {
    if (typeof ip !== 'string') return false;
    var p = ip.trim().split('.'); if (p.length !== 4) return false;
    return p.every(function (o) { return /^(0|[1-9]\d{0,2})$/.test(o) && Number(o) <= 255; });
  }
  function isPrivateIP(ip) {
    if (!validateIP(ip)) return false;
    var p = ip.split('.').map(Number);
    return p[0] === 10 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || p[0] === 127;
  }
  function validatePort(port) {
    var n = Number(port);
    return Number.isInteger(n) && n >= 1 && n <= 65535 && String(port).trim() !== '';
  }
  function validatePortRange(range) {
    if (typeof range !== 'string') return false;
    var p = range.trim().split('-');
    if (p.length === 1) return validatePort(p[0]);
    return p.length === 2 && validatePort(p[0]) && validatePort(p[1]) && Number(p[0]) <= Number(p[1]);
  }
  function validateSSID(ssid) {
    if (typeof ssid !== 'string') return false;
    var len = new TextEncoder().encode(ssid).length;
    return len >= 1 && len <= 32 && ssid.trim().length > 0;
  }
  function validateWifiPassword(pw, security) {
    if (security === 'open' || security === 'none') return true;
    return typeof pw === 'string' && pw.length >= 8 && pw.length <= 63;
  }
  function validateMAC(mac) {
    return typeof mac === 'string' && /^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$/.test(mac.trim());
  }
  function validateHostname(h) {
    return typeof h === 'string' && /^(?=.{1,253}$)([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)(\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/.test(h.trim());
  }
  function parseTime(t) {
    var m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(t || '').trim());
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }
  /* schedule: {days:[0..6] (0=Sunday), start:'HH:MM', end:'HH:MM', enabled} ; overnight wraps */
  function scheduleActive(schedule, date) {
    if (!schedule || schedule.enabled === false) return false;
    date = date instanceof Date ? date : new Date(date || Date.now());
    var start = parseTime(schedule.start), end = parseTime(schedule.end);
    if (start == null || end == null) return false;
    var days = Array.isArray(schedule.days) && schedule.days.length ? schedule.days : [0,1,2,3,4,5,6];
    var mins = date.getHours() * 60 + date.getMinutes(), day = date.getDay();
    if (start === end) return days.indexOf(day) >= 0;
    if (start < end) return days.indexOf(day) >= 0 && mins >= start && mins < end;
    // overnight: active late on a listed day, or early after a listed day
    if (mins >= start) return days.indexOf(day) >= 0;
    if (mins < end) return days.indexOf((day + 6) % 7) >= 0;
    return false;
  }
  function parentalBlocked(client, rules, date) {
    if (!client || !Array.isArray(rules)) return false;
    return rules.some(function (r) {
      if (!r || r.enabled === false) return false;
      var match = (r.mac && client.mac && r.mac.toLowerCase() === client.mac.toLowerCase()) ||
                  (r.clientId && r.clientId === client.id) ||
                  (r.group && client.group && r.group === client.group);
      return match && scheduleActive(r, date);
    });
  }
  function qosShare(clients, totalBps) {
    var list = Array.isArray(clients) ? clients : [];
    var weights = list.map(function (c) { return Math.max(0, Number(c && (c.weight != null ? c.weight : c.priority)) || 1); });
    var sum = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
    var total = Math.max(0, Number(totalBps) || 0);
    return list.map(function (c, i) {
      return { id: c && c.id, name: c && c.name, weight: weights[i], share: weights[i] / sum, bps: Math.round(total * weights[i] / sum) };
    });
  }
  function trafficStats(samples) {
    var s = (Array.isArray(samples) ? samples : []).map(Number).filter(isFinite);
    if (!s.length) return { count: 0, min: 0, max: 0, avg: 0, total: 0, p95: 0, last: 0 };
    var sorted = s.slice().sort(function (a, b) { return a - b; });
    var total = s.reduce(function (a, b) { return a + b; }, 0);
    var idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
    return { count: s.length, min: sorted[0], max: sorted[sorted.length - 1], avg: total / s.length, total: total, p95: sorted[Math.max(0, idx)], last: s[s.length - 1] };
  }
  function clientSort(clients, key, dir) {
    var mul = dir === 'asc' ? 1 : -1;
    var get = function (c) {
      if (key === 'name') return String(c.name || '').toLowerCase();
      if (key === 'download') return Number(c.downBps) || 0;
      if (key === 'upload') return Number(c.upBps) || 0;
      if (key === 'usage') return (Number(c.rxBytes) || 0) + (Number(c.txBytes) || 0);
      if (key === 'signal') return Number(c.signal) || -999;
      return Number(c.downBps) || 0;
    };
    return (Array.isArray(clients) ? clients.slice() : []).sort(function (a, b) {
      var x = get(a), y = get(b);
      if (x < y) return -1 * mul; if (x > y) return 1 * mul;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }
  function filterClients(clients, query, filter) {
    var q = String(query || '').trim().toLowerCase();
    return (Array.isArray(clients) ? clients : []).filter(function (c) {
      if (filter && filter !== 'all') {
        if (filter === 'online' && !c.online) return false;
        if (filter === 'blocked' && !c.blocked) return false;
        if (['wifi5','wifi24','wired','guest'].indexOf(filter) >= 0 && c.connection !== filter) return false;
      }
      if (!q) return true;
      return [c.name, c.ip, c.mac, c.type].some(function (v) { return String(v || '').toLowerCase().indexOf(q) >= 0; });
    });
  }
  function healthScore(m) {
    m = m || {};
    var score = 100;
    score -= Math.max(0, (Number(m.cpu) || 0) - 70) * 0.8;
    score -= Math.max(0, (Number(m.ram) || 0) - 75) * 0.8;
    score -= Math.max(0, (Number(m.temp) || 0) - 75) * 1.2;
    if (m.wanOnline === false) score -= 40;
    score -= Math.min(20, (Number(m.packetLoss) || 0) * 2);
    return Math.round(clamp(score, 0, 100));
  }
  function healthLabel(score) { return score >= 85 ? 'Excellent' : score >= 65 ? 'Good' : score >= 40 ? 'Fair' : 'Needs attention'; }
  function signalLabel(dbm) {
    dbm = Number(dbm);
    if (!isFinite(dbm)) return 'Wired';
    return dbm >= -50 ? 'Excellent' : dbm >= -60 ? 'Good' : dbm >= -70 ? 'Fair' : 'Weak';
  }
  function wifiChannelScore(channel, neighbours) {
    var list = Array.isArray(neighbours) ? neighbours : [];
    var penalty = list.reduce(function (acc, n) {
      var dist = Math.abs(Number(n.channel) - Number(channel));
      var strength = clamp((Number(n.signal) + 95) / 55, 0, 1);
      return acc + (dist === 0 ? 30 : dist <= 2 ? 14 : dist <= 4 ? 5 : 0) * strength;
    }, 0);
    return Math.round(clamp(100 - penalty, 0, 100));
  }
  function bestChannel(channels, neighbours) {
    var best = null;
    (channels || []).forEach(function (ch) {
      var s = wifiChannelScore(ch, neighbours);
      if (!best || s > best.score) best = { channel: ch, score: s };
    });
    return best;
  }
  function portForwardValid(rule) {
    if (!rule) return { ok: false, error: 'Missing rule' };
    if (!validatePortRange(String(rule.externalPort || ''))) return { ok: false, error: 'Invalid external port' };
    if (!validateIP(rule.internalIp || '')) return { ok: false, error: 'Invalid internal IP address' };
    if (!validatePort(rule.internalPort)) return { ok: false, error: 'Invalid internal port' };
    if (['tcp','udp','both'].indexOf(String(rule.protocol || '').toLowerCase()) < 0) return { ok: false, error: 'Invalid protocol' };
    return { ok: true, error: null };
  }
  function estimateSpeedTest(samples) {
    var st = trafficStats(samples);
    return { avgBps: st.avg, peakBps: st.max, p95Bps: st.p95, samples: st.count };
  }
  function nextRun(schedule, from) {
    // Next Date a daily HH:MM schedule fires (days honoured), or null.
    if (!schedule || parseTime(schedule.start) == null) return null;
    var base = from instanceof Date ? new Date(from) : new Date(from || Date.now());
    var days = Array.isArray(schedule.days) && schedule.days.length ? schedule.days : [0,1,2,3,4,5,6];
    for (var i = 0; i < 8; i++) {
      var d = new Date(base); d.setDate(base.getDate() + i);
      var mins = parseTime(schedule.start);
      d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
      if (d > base && days.indexOf(d.getDay()) >= 0) return d;
    }
    return null;
  }
  return {
    clamp: clamp, percent: percent, formatBytes: formatBytes, formatRate: formatRate,
    formatUptime: formatUptime, validateIP: validateIP, isPrivateIP: isPrivateIP,
    validatePort: validatePort, validatePortRange: validatePortRange, validateSSID: validateSSID,
    validateWifiPassword: validateWifiPassword, validateMAC: validateMAC, validateHostname: validateHostname,
    parseTime: parseTime, scheduleActive: scheduleActive, parentalBlocked: parentalBlocked,
    qosShare: qosShare, trafficStats: trafficStats, clientSort: clientSort, filterClients: filterClients,
    healthScore: healthScore, healthLabel: healthLabel, signalLabel: signalLabel,
    wifiChannelScore: wifiChannelScore, bestChannel: bestChannel, portForwardValid: portForwardValid,
    estimateSpeedTest: estimateSpeedTest, nextRun: nextRun
  };
});
