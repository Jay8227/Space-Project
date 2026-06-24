/* ============================================================
   BHARATAKASH — MISSION-CONTROL.JS
   ISTRAC Mission Control — Aditya-L1 Solar Observatory
   ============================================================ */

'use strict';

window.AstroMission = (() => {
  const { el, generateTelemetryStream, miniChartConfig, formatMET } = AstroUtils;

  let charts = {};
  let chartsBuilt = false;
  let consoleInterval = null;
  let telData = {
    power: generateTelemetryStream(370, 20, 30),   // Aditya-L1 ~370W solar panels
    temp:  generateTelemetryStream(-10, 15, 30),   // L1 orbit thermal
    comms: generateTelemetryStream(-118, 8, 30),   // Deep space link ~-118 dBm
  };

  // ─── Aditya-L1 Mission Systems ────────────────────────────────
  const SYSTEMS = [
    { id: 'eps',    icon: '⚡', name: 'Power (EPS)',       val: '369.6 W', pct: 96, ok: true  },
    { id: 'adcs',   icon: '🎯', name: 'ADCS (Attitude)',   val: 'NOMINAL',  pct: 100,ok: true  },
    { id: 'thermal',icon: '🌡️', name: 'Thermal',           val: '-12.4 °C', pct: 82, ok: true  },
    { id: 'velc',   icon: '🔭', name: 'VELC (Corona)',     val: 'IMAGING',  pct: 100,ok: true  },
    { id: 'suit',   icon: '☀️', name: 'SUIT (UV Imager)', val: 'ACTIVE',   pct: 95, ok: true  },
    { id: 'comms',  icon: '📡', name: 'ISTRAC S-Band',    val: '-118 dBm', pct: 88, ok: true  },
    { id: 'aspex',  icon: '⚛️', name: 'ASPEX (Particles)', val: 'NOMINAL',  pct: 100,ok: true  },
    { id: 'cpu',    icon: '💻', name: 'OBC (On-board)',    val: '28% load', pct: 28, ok: true  },
  ];

  // ─── ISTRAC Ground Station Network ───────────────────────────
  const GROUND_STATIONS = [
    { name: 'ISTRAC Byalalu',       loc: 'Bengaluru, Karnataka',  lat: 13.02,  lon: 77.57,  active: true,  signal: 92 },
    { name: 'ISTRAC Port Blair',    loc: 'Andaman & Nicobar',     lat: 11.67,  lon: 92.73,  active: true,  signal: 78 },
    { name: 'ISTRAC Lucknow',       loc: 'Lucknow, Uttar Pradesh',lat: 26.85,  lon: 80.95,  active: false, signal: 0  },
    { name: 'ISTRAC Thiruvananthapuram', loc: 'Kerala',           lat: 8.52,   lon: 76.94,  active: true,  signal: 84 },
    { name: 'DSN Goldstone (ISRO)', loc: 'California, USA',       lat: 35.43,  lon: -116.89,active: true,  signal: 71 },
    { name: 'ESA Estrack (Support)',loc: 'Madrid, Spain',         lat: 40.43,  lon: -4.25,  active: false, signal: 0  },
  ];

  // ─── Aditya-L1 Mission Timeline ──────────────────────────────
  const TIMELINE = [
    { time: 'T+00:00', desc: 'PSLV-C57 Liftoff from SDSC SHAR', status: 'done' },
    { time: 'T+00:63', desc: 'Spacecraft separation — orbit injection', status: 'done' },
    { time: 'T+02d',   desc: 'First Earth-bound burn (EBN-1)', status: 'done' },
    { time: 'T+05d',   desc: 'Earth-bound manoeuvres completed', status: 'done' },
    { time: 'T+16d',   desc: 'Trans-Lagrangian Point Injection (TL1I)', status: 'done' },
    { time: 'T+110d',  desc: 'Halo orbit insertion around L1 point', status: 'done' },
    { time: 'T+ONGOING', desc: 'Science phase — VELC daily full-disk imaging', status: 'active' },
    { time: 'T+ONGOING', desc: 'SUIT UV solar disk observation (200–400 nm)', status: 'active' },
    { time: 'T+2027',  desc: 'Extended mission phase review — Year 3', status: 'future' },
    { time: 'T+2029',  desc: 'Mission completion — 5-year design lifetime', status: 'future' },
  ];

  // ─── ISTRAC Aditya-L1 Telemetry Stream ───────────────────────
  const TELEM_MESSAGES = [
    { sys: 'power',   cls: 'ok',   msg: 'Solar array output: 369.6 W | Battery SOC: 96.2%' },
    { sys: 'nav',     cls: 'ok',   msg: 'L1 halo orbit confirmed | Distance from Earth: 1,496,238 km' },
    { sys: 'comms',   cls: 'ok',   msg: 'ISTRAC Byalalu link acquired | Rx: -118.4 dBm | Rate: 512 bps' },
    { sys: 'payload', cls: 'ok',   msg: 'VELC imaging sequence started — full-disk solar corona frame 0412' },
    { sys: 'thermal', cls: 'ok',   msg: 'Bus temperature: -12.4°C | Payload deck: +18.2°C — within spec' },
    { sys: 'nav',     cls: 'ok',   msg: 'Halo orbit maintenance burn DV: 0.32 m/s — scheduled T+14h' },
    { sys: 'payload', cls: 'ok',   msg: 'SUIT UV observation: Active region AR3664 monitored (200-400nm)' },
    { sys: 'power',   cls: 'ok',   msg: 'Solar panel health: Array A: 98.2% | Array B: 97.8%' },
    { sys: 'comms',   cls: 'ok',   msg: 'Uplink: Orbit trim parameters received and verified — ACK' },
    { sys: 'payload', cls: 'ok',   msg: 'ASPEX solar wind proton flux: 4.2 p/cm³ at L1 — nominal' },
    { sys: 'nav',     cls: 'ok',   msg: 'Attitude: Sun-pointing ±0.001° | Star tracker: 3-star solution' },
    { sys: 'payload', cls: 'ok',   msg: 'VELC spectral data downlink: 1440 frames/day archiving to ISSDC' },
    { sys: 'comms',   cls: 'ok',   msg: 'DSN Goldstone handover complete — link margin: +3.1 dB' },
    { sys: 'alert',   cls: 'warn', msg: 'CAUTION: Solar flare C3.2 detected — VELC safing mode initiated' },
    { sys: 'cmd',     cls: 'cmd',  msg: 'Ground command RX: VELC_RESUME_OBS — acknowledged' },
    { sys: 'payload', cls: 'ok',   msg: 'VELC nominal — solar flare observation data captured successfully' },
    { sys: 'nav',     cls: 'ok',   msg: 'L1 halo orbit periapsis: 214,000 km | Apoapsis: 807,000 km' },
    { sys: 'comms',   cls: 'ok',   msg: 'ISTRAC Thiruvananthapuram station: Lock acquired — backup link OK' },
  ];

  let telemIdx = 0;

  // ─── Init ─────────────────────────────────────────────────────
  function init() {
    renderSystems();
    renderTimeline();
    renderGroundStations();
  }

  function onActivate() {
    if (!chartsBuilt) {
      chartsBuilt = true;
      setTimeout(buildCharts, 150);
    }
    if (!consoleInterval) {
      populateInitialConsole();
      consoleInterval = setInterval(addConsoleLine, 3500);
    }
    setTimeout(initGSMap, 200);
    setupConsoleInput();
    updateMCElapsed();
    setInterval(updateMCElapsed, 1000);
  }

  function updateMCElapsed() {
    const metEl = el('mc-elapsed');
    if (metEl && window.AstroApp) {
      metEl.textContent = 'MET: ' + formatMET(AstroApp.missionStartTime);
    }
  }

  // ─── Systems Grid ─────────────────────────────────────────────
  function renderSystems() {
    const grid = el('systems-grid');
    if (!grid) return;
    grid.innerHTML = SYSTEMS.map(s => `
      <div class="system-card" id="sys-card-${s.id}">
        <div style="display:flex;align-items:center;gap:5px;">
          <span class="sys-icon">${s.icon}</span>
          <span class="sys-name">${s.name}</span>
        </div>
        <span class="sys-val ok">${s.val}</span>
        <div class="sys-bar">
          <div class="sys-bar-fill" style="width:${s.pct}%;background:${s.pct>80?'#00ff88':s.pct>50?'#ffd700':'#ff4444'}"></div>
        </div>
      </div>
    `).join('');

    setInterval(() => {
      SYSTEMS.forEach(s => {
        if (Math.random() > 0.8) {
          const bar = document.querySelector(`#sys-card-${s.id} .sys-bar-fill`);
          if (bar) {
            const newPct = Math.min(100, Math.max(0, s.pct + (Math.random()-0.5)*3));
            bar.style.width = newPct + '%';
          }
        }
      });
    }, 4000);
  }

  // ─── Timeline ─────────────────────────────────────────────────
  function renderTimeline() {
    const container = el('timeline-events');
    if (!container) return;
    const icons = { done:'✅', active:'🔵', future:'⭕' };
    container.innerHTML = TIMELINE.map(ev => `
      <div class="timeline-event ${ev.status}">
        <span class="tl-time">${ev.time}</span>
        <span class="tl-status-icon">${icons[ev.status]}</span>
        <span class="tl-desc">${ev.desc}</span>
      </div>
    `).join('');
  }

  // ─── ISTRAC Ground Station List ───────────────────────────────
  function renderGroundStations() {
    const container = el('ground-stations');
    if (!container) return;
    container.innerHTML = GROUND_STATIONS.map(gs => `
      <div class="gs-card">
        <span class="gs-icon">${gs.active ? '📡' : '🔇'}</span>
        <div class="gs-info">
          <div class="gs-name">${gs.name}</div>
          <div class="gs-location">${gs.loc}</div>
        </div>
        ${gs.active ? `<span style="font-family:'Space Mono',monospace;font-size:10px;color:#FF8800;">${gs.signal}%</span>` : ''}
        <span class="gs-status-dot" style="background:${gs.active?'#00ff88':'#4a5568'};${gs.active?'box-shadow:0 0 8px #00ff88':''}"></span>
      </div>
    `).join('');
  }

  // ─── ISTRAC Ground Station Map ────────────────────────────────
  let gsMap = null;
  function initGSMap() {
    const mapDiv = el('gs-map');
    if (!mapDiv || typeof L === 'undefined' || gsMap) return;

    // Ensure container has size
    if (mapDiv.offsetWidth === 0) return;

    gsMap = L.map('gs-map', {
      center: [20, 78], zoom: 2, minZoom: 1, maxZoom: 5,
      zoomControl: false, attributionControl: false,
      preferCanvas: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(gsMap);

    GROUND_STATIONS.forEach(gs => {
      const color = gs.active ? '#FF8800' : '#4a5568';
      const icon = L.divIcon({
        html: `<div style="width:10px;height:10px;border-radius:50%;background:${color};border:2px solid ${color};box-shadow:${gs.active?`0 0 10px ${color}`:'none'};"></div>`,
        iconSize: [10, 10], className: ''
      });
      L.marker([gs.lat, gs.lon], { icon })
        .addTo(gsMap)
        .bindPopup(`<b>${gs.name}</b><br>${gs.loc}<br>${gs.active?`Signal: ${gs.signal}%`:'OFFLINE'}`);

      if (gs.active) {
        L.circle([gs.lat, gs.lon], {
          radius: 1500000, color, fillColor: color, fillOpacity: 0.04, weight: 0.5
        }).addTo(gsMap);
      }
    });

    // India outline highlight
    L.rectangle([[8, 68], [37, 97]], {
      color: 'rgba(255,136,0,0.3)', fillColor: 'rgba(255,136,0,0.03)', weight: 1, fillOpacity: 1
    }).addTo(gsMap);
  }

  // ─── Telemetry Console ────────────────────────────────────────
  function populateInitialConsole() {
    TELEM_MESSAGES.slice(0, 8).forEach((m, i) => {
      setTimeout(() => appendConsoleLine(m), i * 180);
    });
    telemIdx = 8;
  }

  function addConsoleLine() {
    if (telemIdx >= TELEM_MESSAGES.length) telemIdx = 0;
    appendConsoleLine(TELEM_MESSAGES[telemIdx++]);
  }

  function appendConsoleLine(m) {
    const console_ = el('telemetry-console');
    if (!console_) return;
    const now = new Date();
    const ist = new Date(now.getTime() + (5*60+30)*60000);
    const ts = `${String(ist.getUTCHours()).padStart(2,'0')}:${String(ist.getUTCMinutes()).padStart(2,'0')}:${String(ist.getUTCSeconds()).padStart(2,'0')}`;
    const div = document.createElement('div');
    div.className = 'console-line';
    div.innerHTML = `<span class="console-ts">[${ts} IST]</span><span class="console-sys ${m.sys}">${m.sys.toUpperCase().padEnd(8)}</span><span class="console-msg ${m.cls}">${m.msg}</span>`;
    console_.appendChild(div);
    console_.scrollTop = console_.scrollHeight;
    while (console_.children.length > 60) console_.removeChild(console_.firstChild);
  }

  // ─── Console Input ────────────────────────────────────────────
  function setupConsoleInput() {
    const input = el('console-input');
    const sendBtn = el('console-send');
    if (!input || !sendBtn || input._setupDone) return;
    input._setupDone = true;

    function send() {
      const cmd = input.value.trim();
      if (!cmd) return;
      appendConsoleLine({ sys: 'cmd', cls: 'cmd', msg: `> ${cmd}` });
      input.value = '';
      setTimeout(() => {
        const met = window.AstroApp ? formatMET(AstroApp.missionStartTime) : 'T+Unknown';
        const responses = {
          'help':      '> Commands: STATUS, PING, TELEMETRY, VELC, SAFEMODE, RESET, ISRO',
          'status':    `> All systems NOMINAL. MET ${met} | L1 halo orbit stable`,
          'ping':      '> PONG — ISTRAC Byalalu RTT: 9.98s (L1 distance) | Uplink: OK',
          'telemetry': '> Telemetry: 512 bps uplink | 38.4 kbps downlink | Frame: LOCK',
          'velc':      '> VELC: Full-disk corona imaging ACTIVE | Sequence 0412 running | 1440 frames/day',
          'isro':      '> ISRO ISTRAC Command: Aditya-L1 in L1 halo orbit | जय विज्ञान 🇮🇳',
          'safemode':  '⚠️ SAFEMODE requires dual authorization — ISTRAC SOC confirmation needed',
          'reset':     '> OBC watchdog reset — boot sequence nominal | Mission continues',
        };
        const resp = responses[cmd.toLowerCase()] || `> CMD "${cmd}" queued for uplink at next ISTRAC contact`;
        appendConsoleLine({ sys: 'cmd', cls: cmd.toLowerCase() === 'safemode' ? 'warn' : 'ok', msg: resp });
      }, 1200 + Math.random()*600); // simulate L1 round-trip delay
    }

    sendBtn.addEventListener('click', send);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
  }

  // ─── Mini Telemetry Charts ────────────────────────────────────
  function buildCharts() {
    [['power-chart', telData.power, 'rgb(255,136,0)'],
     ['temp-chart',  telData.temp,  'rgb(0,229,255)'],
     ['comms-chart', telData.comms, 'rgb(0,255,136)']].forEach(([id, data, color]) => {
      const canvas = el(id);
      if (canvas && typeof Chart !== 'undefined') {
        charts[id] = new Chart(canvas, miniChartConfig(data, color, id.split('-')[0]));
      }
    });

    // Live updates
    setInterval(() => {
      const cfg = {
        'power-chart': { base:370, var:25 },
        'temp-chart':  { base:-10, var:10 },
        'comms-chart': { base:-118, var:6 },
      };
      Object.entries(cfg).forEach(([id, c]) => {
        if (!charts[id]) return;
        const d = charts[id].data.datasets[0].data;
        d.shift();
        d.push(c.base + (Math.random()-0.5)*c.var*2);
        charts[id].update('none');
      });

      // Update comm link bars
      [['istrac', 'istrac-bar'], ['portblair', 'portblair-bar'], ['dsn', 'dsn-bar']].forEach(([key, barId]) => {
        const bar = el(barId);
        const valEl = el(`${key}-val`);
        if (!bar) return;
        const pct = Math.round(70 + Math.random() * 25);
        bar.style.width = pct + '%';
        if (valEl) valEl.textContent = pct + '%';
      });
    }, 2000);
  }

  return { init, onActivate };
})();
