/* ============================================================
   ASTRONEXUS — EXOPLANETS.JS
   Exoplanet Explorer with Habitable Zone & Charts
   ============================================================ */

'use strict';

window.AstroExo = (() => {
  const { el } = AstroUtils;

  let charts = {};
  let chartsBuilt = false;
  let hzCanvas = null;
  let currentStarType = 'G';

  // ─── Stellar Properties ───────────────────────────────────────
  const STAR_TYPES = {
    M: { name: 'M-Dwarf', color: '#ff4444', radius: 0.3, luminosity: 0.003, hz_inner: 0.08, hz_outer: 0.16, temp: 3000 },
    K: { name: 'K-Type',  color: '#ff8c00', radius: 0.7, luminosity: 0.1,   hz_inner: 0.37, hz_outer: 0.65, temp: 4500 },
    G: { name: 'G-Type',  color: '#ffd700', radius: 1.0, luminosity: 1.0,   hz_inner: 0.95, hz_outer: 1.67, temp: 5778 },
    F: { name: 'F-Type',  color: '#fffacd', radius: 1.3, luminosity: 3.0,   hz_inner: 1.62, hz_outer: 2.93, temp: 6900 },
    A: { name: 'A-Type',  color: '#ffffff', radius: 1.8, luminosity: 15.0,  hz_inner: 3.87, hz_outer: 6.61, temp: 8500 },
  };

  // ─── Notable Exoplanets ───────────────────────────────────────
  const EXOPLANETS = [
    { name: 'Proxima Centauri b', host: 'Proxima Centauri', dist: 4.2,   type: 'Super-Earth',  hab: true,  radius: 1.07, period: 11.2,  color: '#4fc3f7' },
    { name: 'TRAPPIST-1e',       host: 'TRAPPIST-1',       dist: 39,    type: 'Earth-size',    hab: true,  radius: 0.92, period: 6.1,   color: '#00ff88' },
    { name: 'TRAPPIST-1d',       host: 'TRAPPIST-1',       dist: 39,    type: 'Earth-size',    hab: true,  radius: 0.77, period: 4.05,  color: '#00e5ff' },
    { name: 'Kepler-452b',       host: 'Kepler-452',       dist: 1402,  type: 'Super-Earth',   hab: true,  radius: 1.63, period: 384.8, color: '#ffd700' },
    { name: 'K2-18b',            host: 'K2-18',            dist: 124,   type: 'Sub-Neptune',   hab: true,  radius: 2.37, period: 33.0,  color: '#ce93d8' },
    { name: 'Kepler-22b',        host: 'Kepler-22',        dist: 638,   type: 'Super-Earth',   hab: true,  radius: 2.4,  period: 289.9, color: '#81c784' },
    { name: 'HD 209458 b',       host: 'HD 209458',        dist: 159,   type: 'Hot Jupiter',   hab: false, radius: 14.0, period: 3.5,   color: '#ff6b6b' },
    { name: 'Wasp-39b',          host: 'WASP-39',          dist: 700,   type: 'Hot Jupiter',   hab: false, radius: 14.2, period: 4.1,   color: '#ff9800' },
    { name: '55 Cancri e',       host: '55 Cancri',        dist: 41,    type: 'Super-Earth',   hab: false, radius: 1.88, period: 0.74,  color: '#ff4444' },
    { name: 'GJ 1002 b',         host: 'GJ 1002',          dist: 16,    type: 'Earth-size',    hab: true,  radius: 1.03, period: 10.3,  color: '#4fc3f7' },
  ];

  // ─── Init ─────────────────────────────────────────────────────
  function init() {
    hzCanvas = el('habitable-zone-canvas');
    renderPlanetList();
  }

  function onActivate() {
    drawHabitableZone(currentStarType);
    if (!chartsBuilt) {
      chartsBuilt = true;
      setTimeout(buildCharts, 100);
    }

    const starSelect = el('star-type-select');
    if (starSelect) {
      starSelect.addEventListener('change', () => {
        currentStarType = starSelect.value;
        drawHabitableZone(currentStarType);
      });
    }
  }

  // ─── Habitable Zone Diagram ───────────────────────────────────
  function drawHabitableZone(type) {
    if (!hzCanvas) return;
    const star = STAR_TYPES[type];
    const W = hzCanvas.width  = hzCanvas.parentElement.clientWidth  || 480;
    const H = hzCanvas.height = 360;
    const ctx = hzCanvas.getContext('2d');

    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = '#020510';
    ctx.fillRect(0, 0, W, H);

    // Stars in background
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.1 + Math.random() * 0.25})`;
      ctx.beginPath();
      ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = 80, cy = H / 2;
    const scale = 60; // px per AU

    // Zone background bands
    // Venus zone (too hot)
    const g1 = ctx.createLinearGradient(cx, 0, cx + star.hz_inner * scale, 0);
    g1.addColorStop(0, 'rgba(255,100,0,0.08)');
    g1.addColorStop(1, 'rgba(255,100,0,0.02)');
    ctx.fillStyle = g1;
    ctx.fillRect(cx, 0, star.hz_inner * scale, H);

    // Habitable zone (green)
    const hzW = (star.hz_outer - star.hz_inner) * scale;
    const hzX = cx + star.hz_inner * scale;
    const g2 = ctx.createLinearGradient(hzX, 0, hzX + hzW, 0);
    g2.addColorStop(0, 'rgba(0,255,136,0.12)');
    g2.addColorStop(0.5, 'rgba(0,255,136,0.18)');
    g2.addColorStop(1, 'rgba(0,200,100,0.08)');
    ctx.fillStyle = g2;
    ctx.fillRect(hzX, 0, hzW, H);

    // Beyond HZ (frozen)
    const g3 = ctx.createLinearGradient(hzX + hzW, 0, W, 0);
    g3.addColorStop(0, 'rgba(100,150,255,0.04)');
    g3.addColorStop(1, 'rgba(100,150,255,0.10)');
    ctx.fillStyle = g3;
    ctx.fillRect(hzX + hzW, 0, W - hzX - hzW, H);

    // Zone labels
    ctx.font = '10px "Space Mono",monospace';
    ctx.fillStyle = 'rgba(255,100,0,0.7)';
    ctx.fillText('TOO HOT', cx + 4, 20);
    ctx.fillStyle = 'rgba(0,255,136,0.7)';
    ctx.fillText('HABITABLE ZONE', hzX + 4, 20);
    ctx.fillStyle = 'rgba(100,150,255,0.7)';
    ctx.fillText('TOO COLD', hzX + hzW + 4, 20);

    // HZ boundary lines
    ctx.strokeStyle = 'rgba(0,255,136,0.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(hzX, 30); ctx.lineTo(hzX, H - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hzX + hzW, 30); ctx.lineTo(hzX + hzW, H - 30); ctx.stroke();
    ctx.setLineDash([]);

    // Orbital distance ruler
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    for (let au = 0; au < (W - cx) / scale + 0.5; au += 0.5) {
      const x = cx + au * scale;
      if (x >= W) break;
      ctx.beginPath();
      ctx.moveTo(x, H - 20);
      ctx.lineTo(x, H - (au % 1 === 0 ? 12 : 16));
      ctx.stroke();
      if (au % 1 === 0 && au > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '9px "Space Mono",monospace';
        ctx.fillText(`${au}AU`, x - 8, H - 4);
      }
    }

    // Star
    const starR = Math.max(12, Math.min(35, star.radius * 20));
    const starGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, starR * 2);
    starGrad.addColorStop(0, star.color);
    starGrad.addColorStop(0.3, star.color + 'cc');
    starGrad.addColorStop(0.7, star.color + '44');
    starGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = starGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, starR * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = star.color;
    ctx.shadowColor = star.color;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(cx, cy, starR, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Star label
    ctx.fillStyle = star.color;
    ctx.font = 'bold 11px "Orbitron",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(star.name, cx, cy + starR + 14);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '9px "Space Mono",monospace';
    ctx.fillText(`${star.temp.toLocaleString()} K`, cx, cy + starR + 26);
    ctx.textAlign = 'left';

    // Earth in G-type (reference)
    if (type === 'G') {
      const earthX = cx + 1.0 * scale;
      ctx.fillStyle = '#4fc3f7';
      ctx.shadowColor = '#4fc3f7';
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(earthX, cy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#4fc3f7';
      ctx.font = '10px "Space Mono",monospace';
      ctx.fillText('Earth', earthX + 10, cy + 4);
    }

    // Solar system reference orbits
    if (type === 'G') {
      const planets = [
        { name: 'Venus', au: 0.72, color: '#ff9800', r: 7 },
        { name: 'Mars',  au: 1.52, color: '#ff6b6b', r: 5 },
      ];
      planets.forEach(p => {
        const px = cx + p.au * scale;
        if (px < W) {
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(px, cy, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.font = '9px "Space Mono",monospace';
          ctx.fillStyle = p.color;
          ctx.fillText(p.name, px + 8, cy + 3);
        }
      });
    }

    // Orbital path line
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(W, cy);
    ctx.stroke();

    // Legend
    ctx.font = '10px "Space Mono",monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(`Habitable Zone: ${star.hz_inner.toFixed(2)}–${star.hz_outer.toFixed(2)} AU`, cx, H - 30);
    ctx.fillText(`Luminosity: ${star.luminosity}× Sun`, cx, H - 16);
  }

  // ─── Planet List ─────────────────────────────────────────────
  function renderPlanetList() {
    const list = el('exo-planet-list');
    if (!list) return;
    list.innerHTML = EXOPLANETS.map(p => `
      <div class="exo-planet-card">
        <span class="exo-planet-dot" style="background:${p.color};color:${p.color};"></span>
        <div style="flex:1;">
          <div class="exo-planet-name">${p.name}</div>
          <div class="exo-planet-info">
            ${p.host} · ${p.dist.toLocaleString()} ly · ${p.period} days · ${p.radius}× Earth
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;">
          <span class="exo-planet-type">${p.type}</span>
          ${p.hab ? `<span style="font-size:10px;color:#00ff88;">🌿 Habitable</span>` : ''}
        </div>
      </div>
    `).join('');
  }

  // ─── Discovery Charts ─────────────────────────────────────────
  function buildCharts() {
    // Discovery methods
    const methodsCanvas = el('exo-methods-chart');
    if (methodsCanvas && typeof Chart !== 'undefined') {
      charts.methods = new Chart(methodsCanvas, {
        type: 'doughnut',
        data: {
          labels: ['Transit', 'Radial Velocity', 'Direct Imaging', 'Microlensing', 'Other'],
          datasets: [{
            data: [4082, 1055, 78, 227, 252],
            backgroundColor: ['rgba(0,229,255,0.8)', 'rgba(0,255,136,0.8)', 'rgba(255,215,0,0.8)', 'rgba(206,147,216,0.8)', 'rgba(255,152,0,0.8)'],
            borderColor: 'rgba(5,13,26,0.5)',
            borderWidth: 2,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right', labels: { font: { size: 9 } } }
          },
          animation: { duration: 1200 }
        }
      });
    }

    // Planet types
    const typesCanvas = el('exo-types-chart');
    if (typesCanvas && typeof Chart !== 'undefined') {
      charts.types = new Chart(typesCanvas, {
        type: 'polarArea',
        data: {
          labels: ['Super-Earths', 'Hot Jupiters', 'Neptune-like', 'Earth-size', 'Gas Giants'],
          datasets: [{
            data: [1779, 1125, 1701, 689, 400],
            backgroundColor: ['rgba(0,255,136,0.7)', 'rgba(255,68,68,0.7)', 'rgba(79,195,247,0.7)', 'rgba(255,215,0,0.7)', 'rgba(206,147,216,0.7)'],
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'right', labels: { font: { size: 9 } } } },
          animation: { duration: 1200 }
        }
      });
    }

    // Discoveries over time
    const timelineCanvas = el('exo-timeline-chart');
    if (timelineCanvas && typeof Chart !== 'undefined') {
      const years = Array.from({ length: 27 }, (_, i) => 1995 + i + 4);
      const discoveries = [1, 6, 5, 7, 14, 28, 13, 25, 38, 75, 122, 105, 859, 254, 715, 1284, 1004, 1512, 316, 162, 366, 437, 343, 177, 200, 321, 156];
      charts.timeline = new Chart(timelineCanvas, {
        type: 'line',
        data: {
          labels: years,
          datasets: [{
            label: 'Exoplanets Confirmed',
            data: discoveries,
            borderColor: '#00e5ff',
            backgroundColor: 'rgba(0,229,255,0.08)',
            borderWidth: 2,
            tension: 0.4,
            pointRadius: 2,
            fill: true,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { maxTicksLimit: 8, font: { size: 9 } } },
            y: { grid: { color: 'rgba(255,255,255,0.04)' } }
          },
          animation: { duration: 1000 }
        }
      });
    }
  }

  return { init, onActivate };
})();
