/* HXWRT demo app - seeded in-memory state only. No real router is contacted. */
(function () {
  'use strict';
  var L = window.HXLogic;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var ICONS = {
    dashboard: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    clients: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    wifi: '<path d="M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0M10 17a3.5 3.5 0 0 1 4 0"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/>',
    parental: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9.5 12l2 2 3.5-4"/>',
    vpn: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    dns: '<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/>',
    qos: '<path d="M4 19V10M10 19V5M16 19v-8M21 19H3"/>',
    storage: '<rect x="4" y="7" width="16" height="10" rx="2"/><path d="M8 7V4h8v3M8 13h.01M12 13h4"/>',
    firewall: '<path d="M4 5h16M4 12h16M4 19h16M9 5v7M15 12v7M9 12v7"/>',
    ddns: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    multiwan: '<path d="M7 4v6a4 4 0 0 0 4 4h6M17 20v-6"/><path d="M14 11l3 3-3 3M10 7L7 4 4 7"/>',
    system: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6"/>',
    iot: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3z"/>',
    console: '<rect x="3" y="8" width="18" height="9" rx="4.5"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="11.5" r=".6" fill="currentColor"/><circle cx="18" cy="14" r=".6" fill="currentColor"/>',
    port: '<rect x="5" y="8" width="14" height="9" rx="1.5"/><path d="M9 8V5M12 8V5M15 8V5M9 17v2M15 17v2"/>'
  };
  var icon = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || ICONS.dashboard) + '</svg>'; };

  var NAV = [
    ['dashboard', 'Dashboard', 'Your network at a glance'],
    ['clients', 'Clients', 'Every connected device'],
    ['wifi', 'Wi-Fi', 'Main and guest networks'],
    ['parental', 'Parental controls', 'Schedules and content filtering'],
    ['vpn', 'VPN', 'WireGuard and OpenVPN'],
    ['dns', 'Ad-block & DNS', 'Blocking, upstream and privacy'],
    ['qos', 'QoS / SQM', 'Fair queues, low latency'],
    ['storage', 'Storage / USB', 'Shares and internal flash'],
    ['firewall', 'Firewall', 'Port forwarding and rules'],
    ['ddns', 'DDNS', 'Reach home by name'],
    ['multiwan', 'Multi-WAN', 'Failover and load balancing'],
    ['system', 'System', 'LED, backup, firmware, health']
  ];

  var GB = 1024 * 1024 * 1024, MBPS = 1e6;
  var state = {
    live: true, wanOnline: true, uptime: 6 * 86400 + 7 * 3600 + 24 * 60,
    cpu: 23, ramUsed: 148, ramTotal: 256, temp: 58, ping: 9,
    down: 142 * MBPS, up: 38 * MBPS,
    trafficDown: [], trafficUp: [],
    clients: [
      { id: 'c1', name: 'Rafi Phone', type: 'phone', connection: 'wifi5', ip: '192.168.1.101', mac: '8C:3B:AD:12:44:90', signal: -48, downBps: 46 * MBPS, upBps: 9 * MBPS, rxBytes: 4.2 * GB, txBytes: 0.8 * GB, online: true, blocked: false, group: 'family', weight: 4 },
      { id: 'c2', name: 'Study Laptop', type: 'laptop', connection: 'wifi5', ip: '192.168.1.102', mac: 'A4:83:E7:20:11:5C', signal: -55, downBps: 58 * MBPS, upBps: 14 * MBPS, rxBytes: 9.6 * GB, txBytes: 2.1 * GB, online: true, blocked: false, group: 'family', weight: 5 },
      { id: 'c3', name: 'Living Room TV', type: 'tv', connection: 'wired', ip: '192.168.1.110', mac: '5C:49:7D:88:02:31', signal: null, downBps: 24 * MBPS, upBps: 1.2 * MBPS, rxBytes: 12.4 * GB, txBytes: 0.3 * GB, online: true, blocked: false, group: 'family', weight: 3 },
      { id: 'c4', name: 'Kids Tablet', type: 'phone', connection: 'wifi24', ip: '192.168.1.115', mac: 'D0:37:45:6A:9B:02', signal: -63, downBps: 8 * MBPS, upBps: 2 * MBPS, rxBytes: 1.8 * GB, txBytes: 0.4 * GB, online: true, blocked: false, group: 'kids', weight: 2 },
      { id: 'c5', name: 'Game Console', type: 'console', connection: 'wired', ip: '192.168.1.120', mac: 'B0:7A:DA:44:71:19', signal: null, downBps: 5 * MBPS, upBps: 6 * MBPS, rxBytes: 6.1 * GB, txBytes: 1.4 * GB, online: true, blocked: false, group: 'family', weight: 4 },
      { id: 'c6', name: 'Smart Bulb Hall', type: 'iot', connection: 'wifi24', ip: '192.168.1.131', mac: 'E8:DB:84:03:77:AA', signal: -71, downBps: 0.04 * MBPS, upBps: 0.03 * MBPS, rxBytes: 0.02 * GB, txBytes: 0.01 * GB, online: true, blocked: false, group: 'iot', weight: 1 },
      { id: 'c7', name: 'Guest Phone', type: 'phone', connection: 'guest', ip: '192.168.2.14', mac: 'F2:9C:10:5D:63:8E', signal: -59, downBps: 3 * MBPS, upBps: 1 * MBPS, rxBytes: 0.5 * GB, txBytes: 0.1 * GB, online: true, blocked: false, group: 'guest', weight: 1 },
      { id: 'c8', name: 'Old Laptop', type: 'laptop', connection: 'wifi24', ip: '192.168.1.140', mac: '3C:52:82:1F:90:44', signal: -78, downBps: 0, upBps: 0, rxBytes: 0.9 * GB, txBytes: 0.2 * GB, online: false, blocked: true, group: 'family', weight: 1 }
    ],
    bands: [
      { id: 'b5', label: '5 GHz', ssid: 'HX21-Home-5G', security: 'WPA3', channel: 44, width: '80 MHz', clients: 2, on: true, guest: false },
      { id: 'b24', label: '2.4 GHz', ssid: 'HX21-Home', security: 'WPA2/WPA3', channel: 6, width: '40 MHz', clients: 3, on: true, guest: false },
      { id: 'bg', label: 'Guest (both bands)', ssid: 'HX21-Guest', security: 'WPA2', channel: 44, width: '80 MHz', clients: 1, on: true, guest: true }
    ],
    neighbours: [
      { ssid: 'Neighbour-5G', channel: 36, signal: -72 }, { ssid: 'ShopWiFi', channel: 44, signal: -81 },
      { ssid: 'HomeNet', channel: 1, signal: -68 }, { ssid: 'Flat-4B', channel: 6, signal: -74 },
      { ssid: 'Office', channel: 11, signal: -85 }, { ssid: 'Cafe_Guest', channel: 149, signal: -88 }
    ],
    parental: [
      { id: 'p1', clientId: 'c4', label: 'Kids Tablet — bedtime', days: [0,1,2,3,4,5,6], start: '21:30', end: '07:00', enabled: true },
      { id: 'p2', group: 'kids', label: 'Kids group — school hours', days: [0,1,2,3,4], start: '08:00', end: '13:00', enabled: false }
    ],
    wgPeers: [
      { name: 'Rafi Phone', ip: '10.8.0.2', last: '42s ago', rx: 1.2 * GB, tx: 0.4 * GB },
      { name: 'Travel Laptop', ip: '10.8.0.3', last: '2h ago', rx: 0.3 * GB, tx: 0.1 * GB },
      { name: 'Family Tablet', ip: '10.8.0.4', last: '1d ago', rx: 0.05 * GB, tx: 0.02 * GB }
    ],
    blocklists: [
      { name: 'Ads & trackers (standard)', domains: 68412, on: true },
      { name: 'Malware & phishing', domains: 24108, on: true },
      { name: 'Social media trackers', domains: 8930, on: false },
      { name: 'Adult content', domains: 41277, on: true }
    ],
    allowlist: ['updates.example.com'],
    dns: { queries: 48213, blocked: 7914 },
    portForwards: [
      { id: 'f1', name: 'Home server HTTPS', protocol: 'tcp', externalPort: '8443', internalIp: '192.168.1.50', internalPort: 443, enabled: true },
      { id: 'f2', name: 'Game server', protocol: 'udp', externalPort: '27015', internalIp: '192.168.1.120', internalPort: 27015, enabled: true },
      { id: 'f3', name: 'Camera NVR', protocol: 'tcp', externalPort: '8000-8002', internalIp: '192.168.1.60', internalPort: 8000, enabled: false }
    ],
    wans: [
      { name: 'WAN — Fibre (primary)', detail: 'DHCP · 203.0.113.42 · gateway 203.0.113.1', online: true, down: 300 * MBPS, up: 100 * MBPS, ping: 9 },
      { name: 'WAN2 — LTE backup', detail: 'USB modem · standby', online: false, down: 45 * MBPS, up: 12 * MBPS, ping: 38 }
    ],
    events: [
      ['12:41', 'Kids Tablet joined 2.4 GHz'],
      ['12:18', 'Ad-block list updated — 142,727 domains'],
      ['11:57', 'WireGuard peer Rafi Phone connected'],
      ['10:02', 'QoS applied: CAKE 280 / 95 Mbps'],
      ['08:30', 'WAN DHCP lease renewed']
    ],
    logs: [
      'hxwrt netifd: wan link up, 1000 Mbps full duplex',
      'hxwrt dnsmasq: 142727 blocklist domains loaded',
      'hxwrt hostapd: phy1 (5 GHz) channel 44, 80 MHz',
      'hxwrt sqm: CAKE started on wan, 280/95 Mbps',
      'hxwrt wireguard: peer handshake completed'
    ]
  };
  for (var i = 0; i < 60; i++) {
    state.trafficDown.push((90 + Math.sin(i / 6) * 45 + Math.random() * 35) * MBPS);
    state.trafficUp.push((22 + Math.cos(i / 7) * 10 + Math.random() * 12) * MBPS);
  }

  /* Toasts + modal */
  function toast(title, body, isError) {
    var el = document.createElement('div');
    el.className = 'toast' + (isError ? ' error' : '');
    el.innerHTML = '<div><strong>' + esc(title) + '</strong>' + (body ? '<span>' + esc(body) + '</span>' : '') + '</div>';
    $('#toasts').appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }
  var modalCb = null;
  function confirmModal(title, body, cb) {
    $('#modalTitle').textContent = title; $('#modalBody').textContent = body;
    $('#modalBackdrop').hidden = false; modalCb = cb; $('#modalOk').focus();
  }
  $('#modalCancel').addEventListener('click', function () { $('#modalBackdrop').hidden = true; modalCb = null; });
  $('#modalOk').addEventListener('click', function () { $('#modalBackdrop').hidden = true; if (modalCb) modalCb(); modalCb = null; });

  /* Navigation */
  var navEl = $('#nav');
  navEl.innerHTML = NAV.map(function (n) {
    var badge = n[0] === 'clients' ? '<span class="badge" id="navClientBadge"></span>' : '';
    return '<button type="button" class="nav-btn" data-nav="' + n[0] + '">' + icon(n[0]) + '<span>' + n[1] + '</span>' + badge + '</button>';
  }).join('');
  function goto(view) {
    var meta = NAV.filter(function (n) { return n[0] === view; })[0] || NAV[0];
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.dataset.view === view); });
    $$('.nav-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.nav === view); b.setAttribute('aria-current', b.dataset.nav === view ? 'page' : 'false'); });
    $('#pageTitle').textContent = meta[1]; $('#pageSub').textContent = meta[2];
    closeSidebar();
    if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
    if (view === 'dashboard') drawTraffic();
    $('#main').focus({ preventScroll: true }); window.scrollTo(0, 0);
  }
  navEl.addEventListener('click', function (e) { var b = e.target.closest('[data-nav]'); if (b) goto(b.dataset.nav); });
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (g) { goto(g.dataset.goto); if (g.dataset.action === 'speedtest') setTimeout(runSpeedTest, 350); }
    var tb = e.target.closest('[data-toast-btn]');
    if (tb) toast('Done', tb.dataset.toastBtn);
    var sv = e.target.closest('[data-save]');
    if (sv) toast('Settings saved', sv.dataset.save + ' (demo, in memory)');
  });
  function closeSidebar() { $('#sidebar').classList.remove('open'); $('#scrim').hidden = true; $('#openNav').setAttribute('aria-expanded', 'false'); }
  $('#openNav').addEventListener('click', function () { $('#sidebar').classList.add('open'); $('#scrim').hidden = false; this.setAttribute('aria-expanded', 'true'); });
  $('#closeNav').addEventListener('click', closeSidebar);
  $('#scrim').addEventListener('click', closeSidebar);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeSidebar(); $('#modalBackdrop').hidden = true; } });

  /* Theme */
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    $('#themeBtn').setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
    try { localStorage.setItem('hxwrt-theme', t); } catch (e) {}
    drawTraffic();
  }
  $('#themeBtn').addEventListener('click', function () {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    toast('Appearance', document.documentElement.dataset.theme === 'dark' ? 'Dark mode on' : 'Light mode on');
  });
  try { var saved = localStorage.getItem('hxwrt-theme'); if (saved) setTheme(saved); } catch (e) {}

  $('#pauseBtn').addEventListener('click', function () {
    state.live = !state.live;
    this.textContent = state.live ? 'Pause' : 'Resume';
    $('#liveChip').innerHTML = '<span class="dot ' + (state.live ? 'ok' : '') + '"></span>' + (state.live ? 'Live' : 'Paused');
  });
  $('#reconnectBtn').addEventListener('click', function () {
    state.wanOnline = false; renderDashboard();
    toast('Reconnecting WAN', 'Requesting a new DHCP lease…');
    setTimeout(function () { state.wanOnline = true; pushEvent('WAN reconnected, lease renewed'); renderDashboard(); toast('Internet online', 'WAN reconnected at 203.0.113.42'); }, 1600);
  });
  function pushEvent(text) {
    var d = new Date();
    state.events.unshift([String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), text]);
    state.events = state.events.slice(0, 6);
  }
  $$('[data-toast]').forEach(function (el) {
    el.addEventListener('change', function () { toast(el.dataset.toast, el.checked ? 'Turned on (demo)' : 'Turned off (demo)'); });
  });

  /* Dashboard */
  function gauge(label, pct, text) {
    var r = 34, c = 2 * Math.PI * r, off = c * (1 - L.clamp(pct, 0, 100) / 100);
    return '<div class="gauge"><svg viewBox="0 0 84 84"><circle class="track" cx="42" cy="42" r="' + r + '"/><circle class="val" cx="42" cy="42" r="' + r + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '"/></svg><div class="num">' + esc(text) + '</div><label>' + esc(label) + '</label></div>';
  }
  function connLabel(c) { return { wifi5: '5 GHz', wifi24: '2.4 GHz', wired: 'Wired', guest: 'Guest' }[c] || c; }
  function renderDashboard() {
    var online = state.clients.filter(function (c) { return c.online; }).length;
    $('#heroStatus').textContent = state.wanOnline ? 'Connected to the internet' : 'Internet disconnected';
    $('#heroDetail').textContent = state.wanOnline ? 'WAN · DHCP · 203.0.113.42 · gateway 203.0.113.1' : 'WAN link down — check the fibre modem';
    $('#wanPillText').textContent = state.wanOnline ? 'Internet online' : 'Internet offline';
    $('#wanPill .dot').className = 'dot ' + (state.wanOnline ? 'ok' : 'bad');
    $('#rateDown').textContent = L.formatRate(state.wanOnline ? state.down : 0);
    $('#rateUp').textContent = L.formatRate(state.wanOnline ? state.up : 0);
    $('#ratePing').textContent = state.wanOnline ? state.ping + ' ms' : '—';
    $('#rateClients').textContent = online;
    $('#sideUptime').textContent = L.formatUptime(state.uptime);
    var badge = $('#navClientBadge'); if (badge) badge.textContent = online;
    var ramPct = L.percent(state.ramUsed, state.ramTotal);
    var score = L.healthScore({ cpu: state.cpu, ram: ramPct, temp: state.temp, wanOnline: state.wanOnline, packetLoss: 0 });
    $('#healthChip').textContent = score + ' · ' + L.healthLabel(score);
    $('#gauges').innerHTML = gauge('CPU', state.cpu, Math.round(state.cpu) + '%') + gauge('RAM', ramPct, Math.round(ramPct) + '%') + gauge('Temp', L.percent(state.temp, 100), Math.round(state.temp) + '°C');
    $('#sysKv').innerHTML =
      '<li><span>Model</span><strong>HX21 · MT7981B</strong></li>' +
      '<li><span>Memory</span><strong>' + Math.round(state.ramUsed) + ' / ' + state.ramTotal + ' MB</strong></li>' +
      '<li><span>Uptime</span><strong>' + L.formatUptime(state.uptime) + '</strong></li>' +
      '<li><span>Load average</span><strong>0.42 · 0.38 · 0.31</strong></li>';
    $('#bandList').innerHTML = state.bands.map(function (b) {
      return '<div class="band"><div class="band-head"><strong>' + esc(b.ssid) + '</strong><span class="tag">' + esc(b.label) + '</span></div>' +
        '<small>' + (b.on ? 'Broadcasting' : 'Off') + ' · ' + esc(b.security) + ' · channel ' + b.channel + ' · ' + esc(b.width) + '</small>' +
        '<div class="meta"><span><strong>' + (b.on ? b.clients : 0) + '</strong> clients</span><span>AX3000 class radio</span></div></div>';
    }).join('');
    var top = L.clientSort(state.clients.filter(function (c) { return c.online; }), 'download').slice(0, 5);
    var max = Math.max.apply(null, top.map(function (c) { return c.downBps; }).concat([1]));
    $('#topClients').innerHTML = top.map(function (c) {
      return '<div class="client-row"><div class="dev-ic">' + icon(c.type) + '</div><div class="grow"><strong>' + esc(c.name) + '</strong><span>' + connLabel(c.connection) + ' · ' + esc(c.ip) + '</span><div class="bar"><span style="width:' + L.percent(c.downBps, max) + '%"></span></div></div>' +
        '<div class="rate"><strong>' + L.formatRate(c.downBps) + '</strong><span>up ' + L.formatRate(c.upBps) + '</span></div></div>';
    }).join('');
    var ports = [['WAN', true, '1 Gbps'], ['LAN1', true, '1 Gbps'], ['LAN2', true, '1 Gbps'], ['LAN3', false, 'No link'], ['USB', true, 'USB 2.0']];
    $('#ports').innerHTML = ports.map(function (p) {
      return '<div class="port ' + (p[1] ? 'on' : '') + '">' + icon('port') + '<strong>' + p[0] + '</strong><span>' + p[2] + '</span></div>';
    }).join('');
    var blockedPct = L.percent(state.dns.blocked, state.dns.queries);
    $('#protectKv').innerHTML =
      '<li><span>Ad-block</span><strong>On · ' + state.dns.blocked.toLocaleString() + ' blocked (' + blockedPct.toFixed(1) + '%)</strong></li>' +
      '<li><span>Firewall</span><strong>SPI on · WAN ping blocked</strong></li>' +
      '<li><span>VPN server</span><strong>WireGuard · ' + state.wgPeers.length + ' peers</strong></li>' +
      '<li><span>Parental</span><strong>' + state.parental.filter(function (r) { return r.enabled; }).length + ' active schedule(s)</strong></li>';
    $('#events').innerHTML = state.events.map(function (e) { return '<li><time>' + esc(e[0]) + '</time><span>' + esc(e[1]) + '</span></li>'; }).join('');
    var ds = L.trafficStats(state.trafficDown), us = L.trafficStats(state.trafficUp);
    $('#trafficStats').innerHTML =
      '<div><span>Avg download</span><strong>' + L.formatRate(ds.avg) + '</strong></div>' +
      '<div><span>Peak download</span><strong>' + L.formatRate(ds.max) + '</strong></div>' +
      '<div><span>Avg upload</span><strong>' + L.formatRate(us.avg) + '</strong></div>' +
      '<div><span>Today total</span><strong>' + L.formatBytes(state.clients.reduce(function (a, c) { return a + c.rxBytes + c.txBytes; }, 0)) + '</strong></div>';
  }
  function drawTraffic() {
    var canvas = $('#trafficChart'); if (!canvas || !canvas.offsetParent) return;
    var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = 220;
    canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
    var dark = document.documentElement.dataset.theme === 'dark';
    var max = Math.max.apply(null, state.trafficDown.concat([10 * MBPS])) * 1.15;
    ctx.strokeStyle = dark ? '#263857' : '#d9e2ef'; ctx.fillStyle = dark ? '#a7b8d4' : '#52607a'; ctx.font = '11px system-ui';
    for (var g = 0; g <= 4; g++) {
      var y = 12 + (h - 40) * g / 4;
      ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(w - 8, y); ctx.stroke();
      ctx.fillText(Math.round(max / MBPS * (1 - g / 4)) + '', 8, y + 4);
    }
    ctx.fillText('Mbps', 8, h - 6);
    function line(data, color, fill) {
      ctx.beginPath();
      data.forEach(function (v, idx) {
        var x = 44 + (w - 52) * idx / (data.length - 1), y = 12 + (h - 40) * (1 - v / max);
        idx ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
      if (fill) { ctx.lineTo(w - 8, h - 28); ctx.lineTo(44, h - 28); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    }
    line(state.trafficDown, dark ? '#4d8dff' : '#0b5fff', dark ? 'rgba(77,141,255,.16)' : 'rgba(11,95,255,.12)');
    line(state.trafficUp, dark ? '#2dd4bf' : '#0a9d8f', null);
  }
  $('#trafficRange').addEventListener('change', function () {
    var scale = this.value === 'day' ? 0.55 : this.value === 'hour' ? 0.8 : 1;
    state.trafficDown = state.trafficDown.map(function () { return (60 + Math.random() * 110) * MBPS * scale; });
    state.trafficUp = state.trafficUp.map(function () { return (12 + Math.random() * 34) * MBPS * scale; });
    drawTraffic(); renderDashboard();
    toast('Traffic range', this.options[this.selectedIndex].text);
  });
  window.addEventListener('resize', drawTraffic);

  /* Clients */
  function renderClients() {
    var q = $('#clientSearch').value, f = $('#clientFilter').value, s = $('#clientSort').value;
    var list = L.clientSort(L.filterClients(state.clients, q, f), s, s === 'name' ? 'asc' : 'desc');
    $('#clientCount').textContent = state.clients.filter(function (c) { return c.online; }).length + ' online · ' + state.clients.length + ' known';
    $('#clientEmpty').hidden = list.length > 0;
    $('#clientTable tbody').innerHTML = list.map(function (c) {
      var paused = L.parentalBlocked(c, state.parental, new Date());
      return '<tr><td><div class="client-row" style="border:0;padding:0"><div class="dev-ic">' + icon(c.type) + '</div><div class="grow"><strong>' + esc(c.name) + '</strong><span>' + (c.online ? 'Online' : 'Offline') + (paused ? ' · paused by schedule' : '') + '</span></div></div></td>' +
        '<td><span class="tag">' + connLabel(c.connection) + '</span></td>' +
        '<td>' + esc(c.ip) + '<br><span style="color:var(--muted)">' + esc(c.mac) + '</span></td>' +
        '<td>' + (c.signal == null ? 'Wired' : c.signal + ' dBm<br><span style="color:var(--muted)">' + L.signalLabel(c.signal) + '</span>') + '</td>' +
        '<td>' + L.formatRate(c.downBps) + '</td><td>' + L.formatRate(c.upBps) + '</td>' +
        '<td>' + L.formatBytes(c.rxBytes + c.txBytes) + '</td>' +
        '<td><div class="row-actions"><button type="button" data-client-block="' + c.id + '">' + (c.blocked ? 'Unblock' : 'Block') + '</button>' +
        '<button type="button" data-client-limit="' + c.id + '">Limit</button></div></td></tr>';
    }).join('');
    var shares = L.qosShare(state.clients.filter(function (c) { return c.online && c.downBps > 0; }).map(function (c) { return { id: c.id, name: c.name, weight: c.downBps }; }), state.down);
    $('#shareBars').innerHTML = shares.map(function (sh) {
      return '<div class="client-row"><div class="grow"><strong>' + esc(sh.name) + '</strong><div class="bar"><span style="width:' + (sh.share * 100).toFixed(1) + '%"></span></div></div><div class="rate"><strong>' + (sh.share * 100).toFixed(1) + '%</strong><span>' + L.formatRate(sh.bps) + '</span></div></div>';
    }).join('') || '<p class="hint">No active traffic.</p>';
  }
  ['clientSearch', 'clientFilter', 'clientSort'].forEach(function (id) {
    $('#' + id).addEventListener('input', renderClients);
    $('#' + id).addEventListener('change', renderClients);
  });
  $('#clientTable').addEventListener('click', function (e) {
    var b = e.target.closest('[data-client-block]'), lim = e.target.closest('[data-client-limit]');
    if (b) {
      var c = state.clients.filter(function (x) { return x.id === b.dataset.clientBlock; })[0];
      c.blocked = !c.blocked; if (c.blocked) { c.downBps = 0; c.upBps = 0; }
      toast(c.blocked ? 'Device blocked' : 'Device unblocked', c.name + ' (' + c.mac + ')');
      pushEvent(c.name + (c.blocked ? ' blocked' : ' unblocked'));
      renderClients(); renderDashboard();
    }
    if (lim) {
      var c2 = state.clients.filter(function (x) { return x.id === lim.dataset.clientLimit; })[0];
      c2.downBps = Math.min(c2.downBps, 10 * MBPS);
      toast('Speed limit applied', c2.name + ' capped at 10 Mbps download (demo)');
      renderClients(); renderDashboard();
    }
  });

  /* Wi-Fi */
  function renderWifi() {
    $('#wifiCards').innerHTML = state.bands.map(function (b, idx) {
      var channels = b.label.indexOf('2.4') >= 0 ? [1, 6, 11] : [36, 40, 44, 48, 149, 157];
      return '<article class="card"><div class="card-head"><h2>' + esc(b.label) + (b.guest ? '' : ' network') + '</h2>' +
        '<label class="switch-row inline"><span>' + (b.on ? 'On' : 'Off') + '</span><input type="checkbox" class="switch" data-band-toggle="' + idx + '"' + (b.on ? ' checked' : '') + ' aria-label="Toggle ' + esc(b.label) + '"></label></div>' +
        '<form class="form-grid" data-band-form="' + idx + '">' +
        '<label>Network name (SSID)<input name="ssid" value="' + esc(b.ssid) + '" maxlength="32" required></label>' +
        '<label>Security<select name="security">' + ['WPA3', 'WPA2/WPA3', 'WPA2', 'Open'].map(function (s) { return '<option' + (s === b.security ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
        '<label>Password<input name="password" type="password" value="demo-password" autocomplete="off"></label>' +
        '<label>Channel<select name="channel">' + channels.map(function (ch) { return '<option value="' + ch + '"' + (ch === b.channel ? ' selected' : '') + '>Channel ' + ch + '</option>'; }).join('') + '</select></label>' +
        '<label>Channel width<select name="width">' + ['20 MHz', '40 MHz', '80 MHz', '160 MHz'].map(function (w) { return '<option' + (w === b.width ? ' selected' : '') + '>' + w + '</option>'; }).join('') + '</select></label>' +
        (b.guest ? '<label class="switch-row"><span>Isolate guests from LAN</span><input type="checkbox" class="switch" checked data-guest-isolate></label>' +
                   '<label>Guest speed limit<select><option>No limit</option><option selected>25 Mbps</option><option>10 Mbps</option></select></label>' : '') +
        '<button class="btn primary" type="submit">Save ' + esc(b.label) + '</button></form>' +
        '<p class="hint">' + (b.on ? b.clients + ' client(s) connected' : 'Radio off') + (b.guest ? ' · separate 192.168.2.0/24 subnet' : '') + '</p></article>';
    }).join('');
    renderChannelAdvice();
  }
  function renderChannelAdvice() {
    var best24 = L.bestChannel([1, 6, 11], state.neighbours);
    var best5 = L.bestChannel([36, 40, 44, 48, 149, 157], state.neighbours);
    $('#channelAdvice').innerHTML =
      '<div class="stat-row"><div><span>Best 2.4 GHz</span><strong>Channel ' + best24.channel + ' · score ' + best24.score + '/100</strong></div>' +
      '<div><span>Best 5 GHz</span><strong>Channel ' + best5.channel + ' · score ' + best5.score + '/100</strong></div>' +
      '<div><span>Neighbours seen</span><strong>' + state.neighbours.length + '</strong></div></div>' +
      state.neighbours.map(function (n) {
        return '<div class="client-row"><div class="grow"><strong>' + esc(n.ssid) + '</strong><span>Channel ' + n.channel + ' · ' + n.signal + ' dBm · ' + L.signalLabel(n.signal) + '</span></div><span class="tag">score ' + L.wifiChannelScore(n.channel, state.neighbours.filter(function (x) { return x !== n; })) + '</span></div>';
      }).join('');
  }
  $('#wifiCards').addEventListener('change', function (e) {
    var t = e.target.closest('[data-band-toggle]');
    if (t) {
      var b = state.bands[Number(t.dataset.bandToggle)];
      b.on = t.checked;
      toast(b.label + ' ' + (b.on ? 'on' : 'off'), b.ssid);
      renderWifi(); renderDashboard();
    }
  });
  $('#wifiCards').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target, b = state.bands[Number(form.dataset.bandForm)];
    var ssid = form.ssid.value.trim(), pw = form.password.value, sec = form.security.value;
    if (!L.validateSSID(ssid)) return toast('Invalid SSID', 'Use 1–32 bytes, not blank.', true);
    if (!L.validateWifiPassword(pw, sec.toLowerCase())) return toast('Weak password', 'Wi-Fi passwords need 8–63 characters.', true);
    b.ssid = ssid; b.security = sec; b.channel = Number(form.channel.value); b.width = form.width.value;
    toast('Wi-Fi saved', b.label + ' now broadcasts "' + ssid + '" on channel ' + b.channel);
    pushEvent('Wi-Fi ' + b.label + ' updated');
    renderWifi(); renderDashboard();
  });
  $('#rescanBtn').addEventListener('click', function () {
    state.neighbours.forEach(function (n) { n.signal = Math.max(-92, Math.min(-55, n.signal + Math.round(Math.random() * 8 - 4))); });
    renderChannelAdvice(); toast('Scan complete', state.neighbours.length + ' neighbouring networks found');
  });

  /* Parental */
  function dayLabel(days) {
    if (days.length === 7) return 'Every day';
    if (days.join() === '0,1,2,3,4') return 'Weekdays';
    if (days.join() === '5,6') return 'Weekend';
    return days.map(function (d) { return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d]; }).join(', ');
  }
  function renderParental() {
    $('#pfDevice').innerHTML = state.clients.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    $('#parentalRules').innerHTML = state.parental.map(function (r) {
      var active = r.enabled && L.scheduleActive(r, new Date());
      return '<div class="rule"><div class="grow"><strong>' + esc(r.label) + '</strong><span>' + dayLabel(r.days) + ' · pause ' + r.start + ' – ' + r.end + (active ? ' · active now' : '') + '</span></div>' +
        (active ? '<span class="tag blocked">Paused now</span>' : '') +
        '<label class="switch-row inline"><span>' + (r.enabled ? 'On' : 'Off') + '</span><input type="checkbox" class="switch" data-parental-toggle="' + r.id + '"' + (r.enabled ? ' checked' : '') + ' aria-label="Toggle ' + esc(r.label) + '"></label>' +
        '<button type="button" class="btn small" data-parental-del="' + r.id + '">Delete</button></div>';
    }).join('') || '<p class="hint">No schedules yet.</p>';
  }
  $('#parentalRules').addEventListener('click', function (e) {
    var del = e.target.closest('[data-parental-del]');
    if (del) { state.parental = state.parental.filter(function (r) { return r.id !== del.dataset.parentalDel; }); renderParental(); renderDashboard(); toast('Schedule deleted', ''); }
  });
  $('#parentalRules').addEventListener('change', function (e) {
    var t = e.target.closest('[data-parental-toggle]');
    if (t) {
      var r = state.parental.filter(function (x) { return x.id === t.dataset.parentalToggle; })[0];
      r.enabled = t.checked; renderParental(); renderDashboard();
      toast('Parental schedule ' + (r.enabled ? 'on' : 'off'), r.label);
    }
  });
  $('#parentalMaster').addEventListener('change', function () { toast('Parental controls', this.checked ? 'Enabled' : 'Disabled — all schedules paused'); });
  $('#parentalForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = state.clients.filter(function (x) { return x.id === $('#pfDevice').value; })[0];
    var days = $('#pfDays').value === 'weekdays' ? [0,1,2,3,4] : $('#pfDays').value === 'weekend' ? [5,6] : [0,1,2,3,4,5,6];
    state.parental.push({ id: 'p' + Date.now(), clientId: c.id, label: c.name + ' — custom pause', days: days, start: $('#pfStart').value, end: $('#pfEnd').value, enabled: true });
    renderParental(); renderDashboard();
    toast('Schedule added', c.name + ' pauses ' + $('#pfStart').value + ' – ' + $('#pfEnd').value);
  });

  /* VPN */
  function renderVpn() {
    $('#wgPeers').textContent = state.wgPeers.length;
    $('#wgPeerList').innerHTML = state.wgPeers.map(function (p, idx) {
      return '<div class="rule"><div class="grow"><strong>' + esc(p.name) + '</strong><span>' + esc(p.ip) + ' · handshake ' + esc(p.last) + ' · down ' + L.formatBytes(p.rx) + ' / up ' + L.formatBytes(p.tx) + '</span></div>' +
        '<button type="button" class="btn small" data-wg-config="' + idx + '">Config</button>' +
        '<button type="button" class="btn small" data-wg-del="' + idx + '">Remove</button></div>';
    }).join('');
  }
  $('#wgPeerList').addEventListener('click', function (e) {
    var del = e.target.closest('[data-wg-del]'), cfg = e.target.closest('[data-wg-config]');
    if (del) { var p = state.wgPeers.splice(Number(del.dataset.wgDel), 1)[0]; renderVpn(); renderDashboard(); toast('Peer removed', p.name); }
    if (cfg) toast('Peer config ready', 'On a real router this downloads a .conf and shows a QR code (demo).');
  });
  $('#wgForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#wgName').value.trim(); if (!name) return;
    state.wgPeers.push({ name: name, ip: '10.8.0.' + (state.wgPeers.length + 2), last: 'never', rx: 0, tx: 0 });
    $('#wgName').value = ''; renderVpn(); renderDashboard();
    toast('WireGuard peer added', name + ' — scan the QR code on that device (demo)');
  });
  $$('.vpn-toggle').forEach(function (el) {
    el.addEventListener('change', function () { toast(el.dataset.vpn, el.checked ? 'Server started (demo)' : 'Server stopped (demo)'); });
  });
  var vpnConnected = false;
  $('#vpnConnect').addEventListener('click', function () {
    vpnConnected = !vpnConnected;
    this.textContent = vpnConnected ? 'Disconnect' : 'Connect';
    $('#vpnClientChip').textContent = vpnConnected ? 'Connected · ' + $('#vpnProfile').value : 'Disconnected';
    $('#vpnClientChip').classList.toggle('ok-chip', vpnConnected);
    toast(vpnConnected ? 'VPN connected' : 'VPN disconnected', vpnConnected ? $('#vpnProfile').value + ' · ' + $('#vpnRoute').value : '');
  });

  /* DNS / ad-block */
  function renderDns() {
    var pct = L.percent(state.dns.blocked, state.dns.queries);
    var domains = state.blocklists.filter(function (b) { return b.on; }).reduce(function (a, b) { return a + b.domains; }, 0);
    $('#dnsStats').innerHTML =
      '<article class="card big-stat"><span>Queries today</span><strong>' + state.dns.queries.toLocaleString() + '</strong><small class="hint">All devices</small></article>' +
      '<article class="card big-stat"><span>Blocked</span><strong>' + state.dns.blocked.toLocaleString() + '</strong><small class="hint">' + pct.toFixed(1) + '% of queries</small></article>' +
      '<article class="card big-stat"><span>Blocklist domains</span><strong>' + domains.toLocaleString() + '</strong><small class="hint">Across enabled lists</small></article>';
    $('#blocklists').innerHTML = '<h3>Blocklists</h3>' + state.blocklists.map(function (b, idx) {
      return '<div class="rule"><div class="grow"><strong>' + esc(b.name) + '</strong><span>' + b.domains.toLocaleString() + ' domains</span></div>' +
        '<label class="switch-row inline"><span>' + (b.on ? 'On' : 'Off') + '</span><input type="checkbox" class="switch" data-blocklist="' + idx + '"' + (b.on ? ' checked' : '') + ' aria-label="Toggle ' + esc(b.name) + '"></label></div>';
    }).join('');
    $('#allowChips').innerHTML = state.allowlist.map(function (d, idx) {
      return '<span class="chip">' + esc(d) + '<button type="button" data-allow-del="' + idx + '" aria-label="Remove ' + esc(d) + '">×</button></span>';
    }).join('');
  }
  $('#blocklists').addEventListener('change', function (e) {
    var t = e.target.closest('[data-blocklist]');
    if (t) { var b = state.blocklists[Number(t.dataset.blocklist)]; b.on = t.checked; renderDns(); toast(b.name, b.on ? 'List enabled' : 'List disabled'); }
  });
  $('#allowChips').addEventListener('click', function (e) {
    var d = e.target.closest('[data-allow-del]');
    if (d) { var removed = state.allowlist.splice(Number(d.dataset.allowDel), 1)[0]; renderDns(); toast('Removed from allowlist', removed); }
  });
  $('#allowForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var d = $('#allowDomain').value.trim().toLowerCase();
    if (!L.validateHostname(d)) return toast('Invalid domain', 'Enter a domain like example.com', true);
    if (state.allowlist.indexOf(d) < 0) state.allowlist.push(d);
    $('#allowDomain').value = ''; renderDns(); toast('Domain allowed', d + ' will bypass blocking');
  });
  $('#adblockToggle').addEventListener('change', function () { toast('Ad-blocking', this.checked ? 'Blocking on' : 'Blocking off — ads will load'); renderDashboard(); });
  $('#dnsCustom').addEventListener('change', function () {
    if (this.value && !L.validateIP(this.value.trim())) toast('Invalid DNS IP', 'Enter a valid IPv4 address.', true);
  });

  /* QoS */
  function renderQos() {
    var total = Number($('#qosDown').value || 280) * MBPS;
    var online = state.clients.filter(function (c) { return c.online; });
    var shares = L.qosShare(online, total);
    $('#qosDevices').innerHTML = online.map(function (c, idx) {
      var sh = shares[idx];
      return '<div class="qos-row"><div><strong>' + esc(c.name) + '</strong><br><span class="hint">' + connLabel(c.connection) + '</span></div>' +
        '<label>Weight <select data-qos-weight="' + c.id + '">' + [1,2,3,4,5].map(function (w) { return '<option value="' + w + '"' + (w === c.weight ? ' selected' : '') + '>' + w + (w === 5 ? ' (highest)' : w === 1 ? ' (lowest)' : '') + '</option>'; }).join('') + '</select></label>' +
        '<div><div class="bar"><span style="width:' + (sh.share * 100).toFixed(1) + '%"></span></div><span class="hint">Fair share ' + (sh.share * 100).toFixed(1) + '% · up to ' + L.formatRate(sh.bps) + '</span></div></div>';
    }).join('');
    $('#qosSummary').innerHTML =
      '<div><span>Discipline</span><strong>' + esc($('#qosAlgo').value) + '</strong></div>' +
      '<div><span>Download cap</span><strong>' + esc($('#qosDown').value) + ' Mbps</strong></div>' +
      '<div><span>Upload cap</span><strong>' + esc($('#qosUp').value) + ' Mbps</strong></div>' +
      '<div><span>Bufferbloat grade</span><strong>A (demo)</strong></div>';
  }
  $('#qosDevices').addEventListener('change', function (e) {
    var s = e.target.closest('[data-qos-weight]');
    if (s) { state.clients.filter(function (c) { return c.id === s.dataset.qosWeight; })[0].weight = Number(s.value); renderQos(); }
  });
  ['qosDown', 'qosUp', 'qosAlgo'].forEach(function (id) { $('#' + id).addEventListener('change', renderQos); });
  $('#qosToggle').addEventListener('change', function () { toast('QoS / SQM', this.checked ? 'Enabled — CAKE shaping active' : 'Disabled — raw line speed'); });

  /* Storage */
  function renderStorage() {
    var usbUsed = 412 * GB, usbTotal = 931 * GB, flashUsed = 74, flashTotal = 128;
    $('#usbInfo').innerHTML =
      '<ul class="kv"><li><span>Device</span><strong>USB drive · exFAT</strong></li>' +
      '<li><span>Used</span><strong>' + L.formatBytes(usbUsed) + ' of ' + L.formatBytes(usbTotal) + '</strong></li></ul>' +
      '<div class="bar" style="margin:12px 0"><span style="width:' + L.percent(usbUsed, usbTotal) + '%"></span></div>' +
      '<p class="hint">Share: \\\\HX21\\usb · ' + L.formatBytes(usbTotal - usbUsed) + ' free</p>';
    $('#flashInfo').innerHTML =
      '<ul class="kv"><li><span>Overlay used</span><strong>' + flashUsed + ' / ' + flashTotal + ' MB</strong></li>' +
      '<li><span>Packages</span><strong>186 installed</strong></li><li><span>Free</span><strong>' + (flashTotal - flashUsed) + ' MB</strong></li></ul>' +
      '<div class="bar" style="margin:12px 0"><span style="width:' + L.percent(flashUsed, flashTotal) + '%"></span></div>';
  }
  $('#ejectBtn').addEventListener('click', function () { toast('USB ejected safely', 'You can unplug the drive now (demo).'); });

  /* Firewall */
  function renderFirewall() {
    $('#pfCount').textContent = state.portForwards.filter(function (r) { return r.enabled; }).length + ' active rules';
    $('#pfTable tbody').innerHTML = state.portForwards.map(function (r) {
      return '<tr><td><strong>' + esc(r.name) + '</strong></td><td><span class="tag">' + esc(r.protocol.toUpperCase()) + '</span></td>' +
        '<td>' + esc(r.externalPort) + '</td><td>' + esc(r.internalIp) + ':' + r.internalPort + '</td>' +
        '<td><input type="checkbox" class="switch" data-pf-toggle="' + r.id + '"' + (r.enabled ? ' checked' : '') + ' aria-label="Enable ' + esc(r.name) + '"></td>' +
        '<td><div class="row-actions"><button type="button" data-pf-del="' + r.id + '">Delete</button></div></td></tr>';
    }).join('');
  }
  $('#pfTable').addEventListener('click', function (e) {
    var del = e.target.closest('[data-pf-del]');
    if (del) { state.portForwards = state.portForwards.filter(function (r) { return r.id !== del.dataset.pfDel; }); renderFirewall(); toast('Rule deleted', ''); }
  });
  $('#pfTable').addEventListener('change', function (e) {
    var t = e.target.closest('[data-pf-toggle]');
    if (t) { var r = state.portForwards.filter(function (x) { return x.id === t.dataset.pfToggle; })[0]; r.enabled = t.checked; renderFirewall(); toast(r.name, r.enabled ? 'Rule enabled' : 'Rule disabled'); }
  });
  $('#pfForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var rule = { name: $('#pfName').value.trim(), protocol: $('#pfProto').value, externalPort: $('#pfExt').value.trim(), internalIp: $('#pfIp').value.trim(), internalPort: Number($('#pfInt').value), enabled: true };
    var v = L.portForwardValid(rule);
    if (!rule.name) v = { ok: false, error: 'Give the rule a name' };
    if (!v.ok) { $('#pfError').textContent = v.error; return toast('Check the rule', v.error, true); }
    $('#pfError').textContent = '';
    rule.id = 'f' + Date.now(); state.portForwards.push(rule); renderFirewall();
    toast('Port forward added', rule.name + ': ' + rule.externalPort + ' → ' + rule.internalIp + ':' + rule.internalPort);
    e.target.reset();
  });

  /* DDNS */
  $('#ddnsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var host = $('#ddnsHost').value.trim();
    if (!L.validateHostname(host)) return toast('Invalid hostname', 'Enter a full hostname like home.example.net', true);
    $('#ddnsChip').textContent = 'Updated just now';
    $('#ddnsResult').textContent = 'Success — ' + host + ' → 203.0.113.42';
    toast('DDNS updated', host + ' points to 203.0.113.42 (demo)');
  });

  /* Multi-WAN */
  function renderWans() {
    $('#wanCards').innerHTML = state.wans.map(function (w) {
      return '<article class="card"><div class="card-head"><h2>' + esc(w.name) + '</h2><span class="chip ' + (w.online ? 'ok-chip' : '') + '">' + (w.online ? 'Active' : 'Standby') + '</span></div>' +
        '<ul class="kv"><li><span>Link</span><strong>' + esc(w.detail) + '</strong></li>' +
        '<li><span>Capacity</span><strong>' + L.formatRate(w.down) + ' down · ' + L.formatRate(w.up) + ' up</strong></li>' +
        '<li><span>Latency</span><strong>' + w.ping + ' ms</strong></li></ul></article>';
    }).join('');
  }
  $('#failoverTest').addEventListener('click', function () {
    state.wans[0].online = false; state.wans[1].online = true; renderWans();
    toast('Failover simulated', 'Traffic moved to the LTE backup (demo)');
    setTimeout(function () { state.wans[0].online = true; state.wans[1].online = false; renderWans(); toast('Failback complete', 'Fibre is primary again'); }, 3500);
  });

  /* System */
  var speedRunning = false;
  function runSpeedTest() {
    if (speedRunning) return; speedRunning = true;
    var btn = $('#speedBtn'); btn.disabled = true; btn.textContent = 'Testing…';
    var samples = [], step = 0;
    $('#stStatus').textContent = 'Measuring download from the router…';
    var iv = setInterval(function () {
      step++;
      var down = (240 + Math.random() * 55) * MBPS;
      samples.push(down);
      $('#stDown').textContent = L.formatRate(down);
      $('#stPing').textContent = Math.round(7 + Math.random() * 6) + ' ms';
      $('#stBar').style.width = Math.min(100, step * 10) + '%';
      if (step >= 6) $('#stStatus').textContent = 'Measuring upload…';
      if (step >= 7) $('#stUp').textContent = L.formatRate((82 + Math.random() * 16) * MBPS);
      if (step >= 10) {
        clearInterval(iv); speedRunning = false; btn.disabled = false; btn.textContent = 'Run again';
        var est = L.estimateSpeedTest(samples);
        $('#stDown').textContent = L.formatRate(est.avgBps);
        $('#stStatus').textContent = 'Done (demo). Average download ' + L.formatRate(est.avgBps) + ', peak ' + L.formatRate(est.peakBps) + '.';
        toast('Speed test complete', L.formatRate(est.avgBps) + ' down · ' + $('#stUp').textContent + ' up');
      }
    }, 320);
  }
  $('#speedBtn').addEventListener('click', runSpeedTest);
  function rebootNextText() {
    var days = $('#rebootDays').value === 'weekdays' ? [0,1,2,3,4] : $('#rebootDays').value === 'weekend' ? [5,6] : $('#rebootDays').value === 'weekly' ? [0] : [0,1,2,3,4,5,6];
    var next = L.nextRun({ start: $('#rebootTime').value, days: days }, new Date());
    $('#rebootNext').textContent = $('#rebootToggle').checked && next
      ? 'Next automatic reboot: ' + next.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) + '.'
      : 'Automatic reboot is off.';
  }
  ['rebootTime', 'rebootDays', 'rebootToggle'].forEach(function (id) { $('#' + id).addEventListener('change', rebootNextText); });
  $('#rebootSave').addEventListener('click', function () { rebootNextText(); toast('Reboot schedule saved', $('#rebootNext').textContent); });
  $('#rebootNow').addEventListener('click', function () {
    confirmModal('Reboot router?', 'All devices will disconnect for about a minute. This demo only simulates it.', function () {
      state.uptime = 0; state.wanOnline = false; renderDashboard();
      toast('Rebooting…', 'HX21 will be back in about a minute (demo)');
      setTimeout(function () { state.wanOnline = true; pushEvent('Router rebooted'); renderDashboard(); toast('Router is back', 'Internet online again'); }, 3000);
    });
  });
  $('#factoryBtn').addEventListener('click', function () {
    confirmModal('Factory reset?', 'Every setting returns to defaults. This demo does not change anything.', function () { toast('Factory reset cancelled by demo guard', 'Nothing was changed.'); });
  });
  $('#backupBtn').addEventListener('click', function () {
    var payload = JSON.stringify({ product: 'HXWRT demo backup', exportedAt: new Date().toISOString(), bands: state.bands.map(function (b) { return { label: b.label, ssid: b.ssid, channel: b.channel }; }), portForwards: state.portForwards.length }, null, 2);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    a.download = 'hxwrt-backup-demo.json'; a.click(); URL.revokeObjectURL(a.href);
    $('#backupInfo').textContent = 'Last backup: just now (demo file downloaded)';
    toast('Backup downloaded', 'hxwrt-backup-demo.json');
  });
  $('#restoreFile').addEventListener('change', function () { if (this.files[0]) toast('Restore ready', this.files[0].name + ' selected — demo does not apply it.'); });
  $('#fwFile').addEventListener('change', function () { if (this.files[0]) toast('Firmware image selected', this.files[0].name + ' — demo does not flash anything.'); });
  $('#fwCheck').addEventListener('click', function () { toast('Firmware check', 'HXWRT 1.0.0 is the latest demo build.'); });
  function renderWol() {
    $('#wolList').innerHTML = state.clients.filter(function (c) { return c.connection === 'wired'; }).map(function (c) {
      return '<div class="rule"><div class="grow"><strong>' + esc(c.name) + '</strong><span>' + esc(c.mac) + ' · ' + (c.online ? 'online' : 'offline') + '</span></div>' +
        '<button type="button" class="btn small" data-wol="' + esc(c.mac) + '">Wake</button></div>';
    }).join('');
  }
  $('#wolList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-wol]');
    if (b) toast('Magic packet sent', 'Wake-on-LAN sent to ' + b.dataset.wol + ' (demo)');
  });
  $('#wolForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var mac = $('#wolMac').value.trim();
    if (!L.validateMAC(mac)) return toast('Invalid MAC address', 'Use the form AA:BB:CC:DD:EE:FF', true);
    toast('Magic packet sent', 'Wake-on-LAN sent to ' + mac.toUpperCase() + ' (demo)');
  });
  function renderHealth() {
    var ramPct = L.percent(state.ramUsed, state.ramTotal);
    var score = L.healthScore({ cpu: state.cpu, ram: ramPct, temp: state.temp, wanOnline: state.wanOnline });
    $('#healthCards').innerHTML =
      '<article class="card big-stat"><span>Health score</span><strong>' + score + '/100</strong><small class="hint">' + L.healthLabel(score) + '</small></article>' +
      '<article class="card big-stat"><span>CPU / RAM</span><strong>' + Math.round(state.cpu) + '% · ' + Math.round(ramPct) + '%</strong><small class="hint">' + Math.round(state.ramUsed) + ' of ' + state.ramTotal + ' MB used</small></article>' +
      '<article class="card big-stat"><span>Temperature</span><strong>' + Math.round(state.temp) + '°C</strong><small class="hint">MT7981B SoC, passive cooling</small></article>';
    $('#sysLog').textContent = state.logs.map(function (l, idx) { return '[+' + L.formatUptime(state.uptime - idx * 613) + '] ' + l; }).join('\n');
  }
  $('#logRefresh').addEventListener('click', function () {
    state.logs.unshift('hxwrt ui: log refreshed by admin');
    renderHealth(); toast('Logs refreshed', '');
  });
  $('#adminForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var pw = $('#adminPass').value;
    if (pw && pw.length < 8) return toast('Password too short', 'Use at least 8 characters.', true);
    toast('Administration saved', 'Router name: ' + $('#routerName').value + (pw ? ' · password updated (demo)' : ''));
    $('#adminPass').value = '';
  });
  $('#ledBright').addEventListener('change', function () { toast('LED brightness', this.value + '%'); });

  /* Live tick */
  function tick() {
    if (!state.live) return;
    state.uptime += 2;
    var drift = function (v, base, spread) { return Math.max(0, v + (Math.random() - 0.5) * spread + (base - v) * 0.08); };
    state.down = drift(state.down, 135 * MBPS, 38 * MBPS);
    state.up = drift(state.up, 36 * MBPS, 14 * MBPS);
    state.cpu = L.clamp(drift(state.cpu, 24, 9), 3, 92);
    state.ramUsed = L.clamp(drift(state.ramUsed, 148, 7), 90, 238);
    state.temp = L.clamp(drift(state.temp, 58, 1.6), 42, 88);
    state.ping = Math.max(4, Math.round(drift(state.ping, 9, 4)));
    state.trafficDown.push(state.down); state.trafficDown.shift();
    state.trafficUp.push(state.up); state.trafficUp.shift();
    state.clients.forEach(function (c) {
      if (!c.online || c.blocked) return;
      c.downBps = Math.max(0, c.downBps * (0.82 + Math.random() * 0.4));
      c.upBps = Math.max(0, c.upBps * (0.82 + Math.random() * 0.4));
      c.rxBytes += c.downBps / 8 * 2; c.txBytes += c.upBps / 8 * 2;
      if (c.signal != null) c.signal = Math.round(L.clamp(c.signal + (Math.random() * 4 - 2), -88, -35));
    });
    state.dns.queries += Math.round(18 + Math.random() * 30);
    state.dns.blocked += Math.round(Math.random() * 7);
    renderDashboard(); drawTraffic();
    if ($('.view[data-view="clients"]').classList.contains('active')) renderClients();
    if ($('.view[data-view="system"]').classList.contains('active')) renderHealth();
    if ($('.view[data-view="dns"]').classList.contains('active')) renderDns();
  }

  /* Init */
  renderDashboard(); renderClients(); renderWifi(); renderParental(); renderVpn();
  renderDns(); renderQos(); renderStorage(); renderFirewall(); renderWans(); renderWol(); renderHealth(); rebootNextText();
  var start = (location.hash || '#dashboard').slice(1);
  goto(NAV.some(function (n) { return n[0] === start; }) ? start : 'dashboard');
  setInterval(tick, 2000);
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js?v=1').catch(function () {});
  }
})();
