/* ============================================================
   BHARATAKASH — SPACE-WEATHER.JS
   Solar Weather via NOAA SWPC + MOSDAC/ISRO Context
   ============================================================ */

'use strict';

window.AstroWeather = (() => {
  const { el, setText, fetchWithFallback, generateSpaceWeatherHistory,
          generateKpHistory, miniChartConfig, pad2 } = AstroUtils;

  let charts = {};
  let state = {
    solarWind: 425, density: 4.2, temp: 85000, bz: -3.2,
    kp: 3.7,
    xrayFlux: 3.2e-6,
    auroraN: 62, auroraS: 58,
    proton: 0.4,
  };

  // ─── NOAA API endpoints ───────────────────────────────────────
  const NOAA_SW_URL  = 'https://services.swpc.noaa.gov/products/solar-wind/plasma-7-day.json';
  const NOAA_KP_URL  = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';
  const NOAA_FLR_URL = 'https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json';

  // ─── Init ─────────────────────────────────────────────────────
  function init() {
    // Charts need visible canvas — defer to onActivate
  }

  function onActivate() {
    if (!charts.sw) buildCharts();
    fetchSpaceWeather();
    setInterval(tickSimulation, 10000);
  }

  // ─── Fetch Real Data ──────────────────────────────────────────
  async function fetchSpaceWeather() {
    // Solar wind
    const swData = await fetchWithFallback(NOAA_SW_URL, null);
    if (swData && Array.isArray(swData) && swData.length > 10) {
      try {
        const recent = swData.slice(-24);
        const speeds = recent.map(r => parseFloat(r[2]) || state.solarWind);
        const density = parseFloat(swData[swData.length - 1][1]) || state.density;
        const temp    = parseFloat(swData[swData.length - 1][3]) || state.temp;
        state.solarWind = Math.round(speeds[speeds.length - 1]);
        state.density = density;
        state.temp = Math.round(temp);
        updateSolarWind(speeds);
      } catch(e) { updateSolarWindFallback(); }
    } else {
      updateSolarWindFallback();
    }

    // Kp index
    const kpData = await fetchWithFallback(NOAA_KP_URL, null);
    if (kpData && Array.isArray(kpData) && kpData.length > 5) {
      try {
        const vals = kpData.slice(1).slice(-24).map(r => parseFloat(r[1]) || 2);
        state.kp = vals[vals.length - 1];
        updateKpGauge(state.kp, vals);
      } catch(e) { updateKpFallback(); }
    } else {
      updateKpFallback();
    }

    // X-ray
    const xrayData = await fetchWithFallback(NOAA_FLR_URL, null);
    if (xrayData && Array.isArray(xrayData) && xrayData.length > 0) {
      try {
        const vals = xrayData.slice(-72).map(r => r.flux || 1e-8).filter(v => !isNaN(v));
        const latest = vals[vals.length - 1];
        state.xrayFlux = latest;
        updateXray(latest, vals);
      } catch(e) { updateXrayFallback(); }
    } else {
      updateXrayFallback();
    }

    updateAurora();
    updateProton();
    renderOutlookChart();
  }

  // ─── Solar Wind ───────────────────────────────────────────────
  function updateSolarWind(speeds) {
    const val = el('sw-speed');
    if (val) val.innerHTML = `${state.solarWind} <span class="wcard-unit">km/s</span>`;
    el('sw-density').textContent = `${state.density.toFixed(1)} p/cm³`;
    el('sw-temp').textContent    = `${(state.temp / 1000).toFixed(0)}k K`;
    el('sw-bz').textContent      = `${state.bz.toFixed(1)} nT`;

    const status = el('sw-status');
    if (status) {
      if (state.solarWind > 600) {
        status.textContent = 'ELEVATED'; status.className = 'wcard-badge elevated';
      } else if (state.solarWind > 500) {
        status.textContent = 'MODERATE'; status.className = 'wcard-badge moderate';
      } else {
        status.textContent = 'NOMINAL';  status.className = 'wcard-badge nominal';
      }
    }

    if (charts.sw) {
      charts.sw.data.datasets[0].data = speeds.slice(-24);
      charts.sw.update('none');
    }
  }

  function updateSolarWindFallback() {
    const speeds = generateSpaceWeatherHistory(24, 425, 60);
    updateSolarWind(speeds);
  }

  // ─── Kp Gauge ─────────────────────────────────────────────────
  function updateKpGauge(kp, history) {
    el('kp-value').textContent = kp.toFixed(1);
    const status = el('kp-status');
    if (status) {
      if (kp >= 5)      { status.textContent = 'STORM';    status.className = 'wcard-badge severe'; }
      else if (kp >= 4) { status.textContent = 'ACTIVE';   status.className = 'wcard-badge elevated'; }
      else if (kp >= 3) { status.textContent = 'MODERATE'; status.className = 'wcard-badge moderate'; }
      else              { status.textContent = 'QUIET';    status.className = 'wcard-badge nominal'; }
    }

    // Draw gauge
    const canvas = el('kp-gauge');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cx = 100, cy = 100, R = 75;
    ctx.clearRect(0, 0, 200, 120);

    // Arc background
    for (let i = 0; i <= 9; i++) {
      const a = Math.PI + (i / 9) * Math.PI;
      const a2 = Math.PI + ((i + 1) / 9) * Math.PI;
      const color = i <= 2 ? '#00ff88' : i <= 4 ? '#ffd700' : i <= 6 ? '#ff9800' : '#ff4444';
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 12;
      ctx.globalAlpha = 0.25;
      ctx.arc(cx, cy, R, a, a2);
      ctx.stroke();
    }

    // Filled arc
    const fillAngle = Math.PI + (kp / 9) * Math.PI;
    const grad = ctx.createLinearGradient(cx - R, cy, cx + R, cy);
    grad.addColorStop(0, '#00ff88');
    grad.addColorStop(0.4, '#ffd700');
    grad.addColorStop(0.7, '#ff9800');
    grad.addColorStop(1, '#ff4444');
    ctx.beginPath();
    ctx.strokeStyle = grad;
    ctx.lineWidth = 12;
    ctx.globalAlpha = 0.9;
    ctx.arc(cx, cy, R, Math.PI, fillAngle);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Needle
    const needleAngle = Math.PI + (kp / 9) * Math.PI;
    ctx.beginPath();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAngle) * (R - 12), cy + Math.sin(needleAngle) * (R - 12));
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();

    // Status bar
    el('sb-kp').textContent = kp.toFixed(1);
  }

  function updateKpFallback() {
    const hist = generateKpHistory(24);
    state.kp = hist[hist.length - 1];
    updateKpGauge(state.kp, hist);
  }

  // ─── X-Ray / Solar Flares ─────────────────────────────────────
  function updateXray(flux, history) {
    const xrayEl = el('xray-flux');
    if (xrayEl) xrayEl.innerHTML = `${flux.toExponential(1)} <span class="wcard-unit">W/m²</span>`;

    const cls = el('flare-class');
    if (cls) {
      let flareClass = 'A', color = 'nominal';
      if (flux >= 1e-4) { flareClass = 'X'; color = 'severe'; }
      else if (flux >= 1e-5) { flareClass = 'M'; color = 'elevated'; }
      else if (flux >= 1e-6) { flareClass = 'C'; color = 'moderate'; }
      else if (flux >= 1e-7) { flareClass = 'B'; color = 'none'; }
      cls.textContent = `${flareClass}-CLASS`;
      cls.className = `wcard-badge ${color}`;
    }

    // Recent flares history chips
    const hist2 = el('flare-history');
    if (hist2) {
      const flares = [
        { cls: 'C', num: '3.2' },
        { cls: 'B', num: '8.1' },
        { cls: 'M', num: '1.1' },
        { cls: 'C', num: '6.5' },
        { cls: 'B', num: '4.3' },
      ];
      hist2.innerHTML = flares.map(f =>
        `<span class="flare-chip ${f.cls}">${f.cls}${f.num}</span>`
      ).join('');
    }

    if (charts.xray && history) {
      charts.xray.data.datasets[0].data = history.slice(-48).map(v => Math.log10(Math.max(v, 1e-9)) + 9);
      charts.xray.update('none');
    }
  }

  function updateXrayFallback() {
    const vals = generateSpaceWeatherHistory(48, -6, 1).map(v => Math.pow(10, v / 10000000));
    updateXray(3.2e-6, vals);
  }

  // ─── Aurora ───────────────────────────────────────────────────
  function updateAurora() {
    const kp = state.kp;
    const northPct = Math.min(95, Math.round(kp * 10 + 5));
    const southPct = Math.min(95, Math.round(kp * 9 + 3));
    const latLimit  = Math.round(67 - kp * 3);

    el('aurora-n-pct').textContent = northPct + '%';
    el('aurora-s-pct').textContent = southPct + '%';
    el('aurora-lat').textContent   = `≥${latLimit}°`;
    const nb = el('aurora-n-bar'); if (nb) nb.style.width = northPct + '%';
    const sb = el('aurora-s-bar'); if (sb) sb.style.width = southPct + '%';

    const aStatus = el('aurora-status');
    if (aStatus) {
      if (northPct > 70) { aStatus.textContent = 'ACTIVE';   aStatus.className = 'wcard-badge severe'; }
      else if (northPct > 45) { aStatus.textContent = 'ELEVATED'; aStatus.className = 'wcard-badge elevated'; }
      else               { aStatus.textContent = 'QUIET';    aStatus.className = 'wcard-badge nominal'; }
    }
  }

  // ─── Proton Event ─────────────────────────────────────────────
  function updateProton() {
    const pEl = el('proton-flux');
    if (pEl) pEl.innerHTML = `${state.proton.toFixed(1)} <span class="wcard-unit">pfu</span>`;
    const pStat = el('proton-status');
    if (pStat) {
      if (state.proton >= 10) { pStat.textContent = 'EVENT (INSAT-3DR ALERT)'; pStat.className = 'wcard-badge severe'; }
      else { pStat.textContent = 'NONE'; pStat.className = 'wcard-badge none'; }
    }
  }

  // ─── Build Charts ─────────────────────────────────────────────
  function buildCharts() {
    const swCanvas = el('sw-chart');
    if (swCanvas && typeof Chart !== 'undefined') {
      charts.sw = new Chart(swCanvas, miniChartConfig(
        generateSpaceWeatherHistory(24, 425, 60), 'rgb(255,136,0)', 'Solar Wind Speed'
      ));
    }
    const xrCanvas = el('xray-chart');
    if (xrCanvas && typeof Chart !== 'undefined') {
      charts.xray = new Chart(xrCanvas, miniChartConfig(
        Array.from({length:48}, (_,i) => 3+Math.sin(i*0.3)*1.5+Math.random()),
        'rgb(255,152,0)', 'X-Ray Flux'
      ));
    }
    renderOutlookChart();
  }

  function renderOutlookChart() {
    const canvas = el('outlook-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (charts.outlook) { charts.outlook.destroy(); }

    const labels = Array.from({ length: 27 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() + i);
      return `${d.getMonth() + 1}/${d.getDate()}`;
    });
    const kpVals = Array.from({ length: 27 }, (_, i) => {
      return Math.max(0, Math.min(9, 2 + Math.sin(i * 0.7) * 2 + Math.random() * 1.5));
    });

    charts.outlook = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Kp Forecast',
          data: kpVals,
          backgroundColor: kpVals.map(v =>
            v >= 5 ? 'rgba(255,68,68,0.7)'   :
            v >= 4 ? 'rgba(255,152,0,0.7)'   :
            v >= 3 ? 'rgba(255,215,0,0.7)'   : 'rgba(0,255,136,0.5)'
          ),
          borderWidth: 0,
          borderRadius: 3,
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { maxRotation: 0, font: { size: 9 }, maxTicksLimit: 8 } },
          y: { min: 0, max: 9, grid: { color: 'rgba(255,255,255,0.04)' } }
        },
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 600 }
      }
    });
  }

  // ─── Live Simulation Tick ─────────────────────────────────────
  function tickSimulation() {
    state.solarWind += (Math.random() - 0.5) * 20;
    state.solarWind = Math.max(300, Math.min(700, state.solarWind));
    state.density   += (Math.random() - 0.5) * 0.5;
    state.density   = Math.max(1, Math.min(20, state.density));
    state.bz        += (Math.random() - 0.5) * 1.5;
    state.bz        = Math.max(-20, Math.min(15, state.bz));
    state.kp        += (Math.random() - 0.5) * 0.4;
    state.kp        = Math.max(0, Math.min(9, state.kp));
    state.proton    += (Math.random() - 0.5) * 0.1;
    state.proton    = Math.max(0.1, Math.min(2, state.proton));

    updateSolarWind([]);
    updateKpGauge(state.kp, []);
    updateAurora();
    updateProton();

    // Update status bar
    const sbSolar = el('sb-solar');
    if (sbSolar) sbSolar.textContent = `${Math.round(100 + state.solarWind / 10)} sfu`;
    const sbKp = el('sb-kp');
    if (sbKp) sbKp.textContent = state.kp.toFixed(1);
  }

  return { init, onActivate };
})();
