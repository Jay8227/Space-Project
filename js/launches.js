/* ============================================================
   BHARATAKASH — LAUNCHES.JS
   ISRO-Focused Launch Schedule with Countdown
   ============================================================ */

'use strict';

window.AstroLaunches = (() => {
  const { el } = AstroUtils;

  let countdownInterval = null;

  function formatCountdown(ms) {
    if (ms < 0) return { days:'00', hours:'00', mins:'00', secs:'00' };
    const s = Math.floor(ms/1000);
    return {
      days:  String(Math.floor(s/86400)).padStart(2,'0'),
      hours: String(Math.floor((s%86400)/3600)).padStart(2,'0'),
      mins:  String(Math.floor((s%3600)/60)).padStart(2,'0'),
      secs:  String(s%60).padStart(2,'0'),
    };
  }

  const LAUNCHES = [
    {
      mission: 'PSLV-C61 — EOS-09',
      vehicle: 'PSLV-XL (4 strap-ons)',
      site: 'SLP, SDSC SHAR, Sriharikota, India',
      agency: 'ISRO',
      type: 'EARTH OBS.',
      status: 'go',
      icon: '🇮🇳',
      date: new Date(Date.now() + 3*86400000 + 5*3600000 + 22*60000),
      payload: 'EOS-09 (Synthetic Aperture Radar)',
      orbit: 'SSO (524 km)',
      agencyClass: 'isro',
      confirmed: true
    },
    {
      mission: 'GSLV-F16 — INSAT-3DS',
      vehicle: 'GSLV Mk II',
      site: 'SLP, SDSC SHAR, Sriharikota, India',
      agency: 'ISRO',
      type: 'METEOROLOGY',
      status: 'go',
      icon: '🌧️',
      date: new Date(Date.now() + 11*86400000),
      payload: 'INSAT-3DS weather satellite (3rd-gen)',
      orbit: 'GTO → GEO (74°E)',
      agencyClass: 'isro',
      confirmed: true
    },
    {
      mission: 'LVM3-M5 — OneWeb Batch 4',
      vehicle: 'LVM3 (GSLV Mk III)',
      site: 'SLP, SDSC SHAR, Sriharikota, India',
      agency: 'ISRO / OneWeb',
      type: 'COMMERCIAL',
      status: 'go',
      icon: '🛰️',
      date: new Date(Date.now() + 17*86400000),
      payload: '36× OneWeb Gen 2 broadband satellites',
      orbit: 'LEO (1,200 km)',
      agencyClass: 'isro',
      confirmed: true
    },
    {
      mission: 'PSLV-C62 — NVS-02 (NavIC)',
      vehicle: 'PSLV-XL',
      site: 'SLP, SDSC SHAR, Sriharikota, India',
      agency: 'ISRO',
      type: 'NAVIGATION',
      status: 'tbd',
      icon: '📍',
      date: new Date(Date.now() + 22*86400000),
      payload: 'NVS-02 — NavIC navigation satellite (L1+L5 signals)',
      orbit: 'GTO → GEO (129.5°E)',
      agencyClass: 'isro',
      confirmed: false
    },
    {
      mission: 'Gaganyaan TV-D2 — Abort Test',
      vehicle: 'Test Vehicle (TV-D2)',
      site: 'SLP, SDSC SHAR, Sriharikota, India',
      agency: 'ISRO / HSFC',
      type: 'CREWED PREP',
      status: 'tbd',
      icon: '👨‍🚀',
      date: new Date(Date.now() + 29*86400000),
      payload: 'Crew Module + Crew Escape System (abort test)',
      orbit: 'Suborbital (abort demo)',
      agencyClass: 'isro',
      confirmed: false
    },
    {
      mission: 'Starlink Group 15-2',
      vehicle: 'Falcon 9 Block 5',
      site: 'LC-39A, Kennedy Space Center, FL, USA',
      agency: 'SpaceX',
      type: 'COMMERCIAL',
      status: 'go',
      icon: '🚀',
      date: new Date(Date.now() + 2*86400000 + 4*3600000),
      payload: '23× Starlink v2 Mini',
      orbit: 'LEO (550 km)',
      agencyClass: 'spacex',
      confirmed: true
    },
    {
      mission: 'Artemis III — Lunar Surface',
      vehicle: 'SLS Block 1B',
      site: 'LC-39B, Kennedy Space Center, FL, USA',
      agency: 'NASA',
      type: 'DEEP SPACE',
      status: 'tbd',
      icon: '🌕',
      date: new Date(Date.now() + 35*86400000),
      payload: 'Orion CM — First woman & person of color on Moon',
      orbit: 'Lunar Surface',
      agencyClass: 'nasa',
      confirmed: false
    },
    {
      mission: 'Chandrayaan-4 — Lunar Sample Return',
      vehicle: 'LVM3 (GSLV Mk III)',
      site: 'SLP, SDSC SHAR, Sriharikota, India',
      agency: 'ISRO',
      type: 'LUNAR',
      status: 'tbd',
      icon: '🌙',
      date: new Date(Date.now() + 60*86400000),
      payload: 'Sample Return Lander + Ascent Vehicle',
      orbit: 'Lunar Transfer Trajectory',
      agencyClass: 'isro',
      confirmed: false
    },
  ];

  function init() {
    renderLaunchCards();
    updateNextLaunch();
  }

  function onActivate() {
    if (!countdownInterval) {
      countdownInterval = setInterval(tickCountdown, 1000);
    }
  }

  function updateNextLaunch() {
    const next = LAUNCHES.filter(l => l.confirmed).sort((a,b) => a.date - b.date)[0];
    if (!next) return;
    el('nl-mission').textContent = next.mission;
    el('nl-vehicle').textContent = `${next.vehicle} | ${next.site}`;
  }

  function tickCountdown() {
    const next = LAUNCHES.filter(l => l.confirmed).sort((a,b) => a.date - b.date)[0];
    if (!next) return;
    const cd = formatCountdown(next.date - Date.now());
    ['days','hours','mins','secs'].forEach(k => {
      const elem = el(`cd-${k}`);
      if (!elem) return;
      if (elem.textContent !== cd[k]) {
        elem.textContent = cd[k];
        elem.classList.remove('flip');
        void elem.offsetWidth;
        elem.classList.add('flip');
      }
    });
  }

  function renderLaunchCards() {
    const grid = el('launches-grid');
    if (!grid) return;

    grid.innerHTML = LAUNCHES.map(l => {
      const msLeft = l.date - Date.now();
      const days = Math.floor(msLeft/86400000);
      const hrs  = Math.floor((msLeft % 86400000)/3600000);
      const timeStr = msLeft > 0 ? `T-${days}d ${hrs}h` : 'IMMINENT';
      const statusLabel = l.status==='go' ? '🟢 GO' : l.status==='hold' ? '🔴 HOLD' : '🟡 TBD';
      const isISRO = l.agencyClass === 'isro';

      return `
        <div class="launch-card ${l.confirmed?'confirmed':'tbd'}" style="${isISRO?'border-color:rgba(255,136,0,0.25);':''}">
          <div class="lc-header">
            <span class="lc-vehicle-icon">${l.icon}</span>
            <div class="agency-badges">
              <span class="agency-badge ${l.agencyClass}">${l.agency}</span>
              <span class="agency-badge">${l.type}</span>
            </div>
            <span class="lc-status ${l.status}">${statusLabel}</span>
          </div>
          <div class="lc-mission" style="${isISRO?'color:#FF8800;':''}">${l.mission}</div>
          <div class="lc-vehicle-name">${l.vehicle}</div>
          <div class="lc-site">📍 ${l.site}</div>
          <div style="margin:8px 0;font-size:11px;color:#8899aa;"><strong style="color:#4fc3f7;">Payload:</strong> ${l.payload}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
            <span class="lc-date">⏱️ ${timeStr}</span>
            <span style="font-size:11px;color:#8899aa;">🌐 ${l.orbit}</span>
          </div>
        </div>
      `;
    }).join('');

    el('launch-this-month').textContent = LAUNCHES.filter(l => l.agencyClass==='isro').length;
    el('launch-this-year').textContent  = 267;
    el('launch-success-rate').textContent = '98%';
    el('launch-agencies').textContent = 14;
  }

  return { init, onActivate };
})();
