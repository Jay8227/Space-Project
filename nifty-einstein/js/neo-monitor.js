/* ============================================================
   ASTRONEXUS — NEO-MONITOR.JS
   NASA NeoWS API: Near-Earth Object Tracking & Visualization
   ============================================================ */

'use strict';

window.AstroNEO = (() => {
  const { el, fetchWithFallback, fmt, LD_KM, animateNumber } = AstroUtils;

  const NASA_KEY = 'DEMO_KEY'; // Public demo key
  let neoData = [];
  let vizCanvas = null;
  let distChart = null;
  let initialized = false;

  // ─── Fallback NEO Data ────────────────────────────────────────
  const FALLBACK_NEOS = [
    { name: '2024 YR4',    date: '2026-06-10', dist_ld: 4.21,  diam_min: 40,   diam_max: 90,   vel: 18.3, hazardous: true  },
    { name: '2025 BX3',    date: '2026-06-10', dist_ld: 8.47,  diam_min: 15,   diam_max: 34,   vel: 12.1, hazardous: false },
    { name: '2023 QZ3',    date: '2026-06-10', dist_ld: 12.88, diam_min: 210,  diam_max: 470,  vel: 24.5, hazardous: false },
    { name: '2021 PH27',   date: '2026-06-11', dist_ld: 3.14,  diam_min: 50,   diam_max: 110,  vel: 21.7, hazardous: true  },
    { name: '4660 Nereus', date: '2026-06-11', dist_ld: 9.33,  diam_min: 284,  diam_max: 636,  vel: 8.5,  hazardous: false },
    { name: '2019 OK',     date: '2026-06-12', dist_ld: 0.97,  diam_min: 57,   diam_max: 130,  vel: 24.5, hazardous: true  },
    { name: '2015 HM10',   date: '2026-06-12', dist_ld: 15.4,  diam_min: 8,    diam_max: 18,   vel: 7.3,  hazardous: false },
    { name: '2020 QG',     date: '2026-06-12', dist_ld: 18.2,  diam_min: 3,    diam_max: 7,    vel: 5.1,  hazardous: false },
    { name: '2011 AG5',    date: '2026-06-13', dist_ld: 2.08,  diam_min: 95,   diam_max: 213,  vel: 15.8, hazardous: true  },
    { name: '29075 (1950 DA)', date: '2026-06-13', dist_ld: 22.6, diam_min: 1098, diam_max: 1308, vel: 14.1, hazardous: false },
    { name: '2022 AP7',    date: '2026-06-14', dist_ld: 5.76,  diam_min: 1000, diam_max: 2230, vel: 30.6, hazardous: true  },
    { name: '2024 PT5',    date: '2026-06-14', dist_ld: 11.9,  diam_min: 7,    diam_max: 15,   vel: 3.9,  hazardous: false },
  ];

  // ─── Init ─────────────────────────────────────────────────────
  function init() {
    vizCanvas = el('neo-canvas');
  }

  function onActivate() {
    if (!initialized) {
      initialized = true;
      loadNEOData();
    }
  }

  // ─── Fetch NASA API ───────────────────────────────────────────
  async function loadNEOData() {
    const today = new Date().toISOString().slice(0, 10);
    const url = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${today}&end_date=${today}&api_key=${NASA_KEY}`;

    const data = await fetchWithFallback(url, null, 6000);
    if (data && data.near_earth_objects) {
      try {
        const allNEOs = Object.values(data.near_earth_objects).flat();
        neoData = allNEOs.map(n => ({
          name: n.name.replace(/[()]/g, ''),
          date: today,
          dist_ld: parseFloat(n.close_approach_data[0]?.miss_distance?.lunar || 10),
          diam_min: parseFloat(n.estimated_diameter?.meters?.estimated_diameter_min || 50),
          diam_max: parseFloat(n.estimated_diameter?.meters?.estimated_diameter_max || 100),
          vel: parseFloat(n.close_approach_data[0]?.relative_velocity?.kilometers_per_second || 15),
          hazardous: n.is_potentially_hazardous_asteroid
        })).sort((a, b) => a.dist_ld - b.dist_ld);
      } catch (e) {
        neoData = FALLBACK_NEOS;
      }
    } else {
      neoData = FALLBACK_NEOS;
    }

    renderNEO();
  }

  // ─── Render ───────────────────────────────────────────────────
  function renderNEO() {
    const loading = el('neo-loading');
    const tableContainer = el('neo-table-container');
    if (loading) loading.style.display = 'none';
    if (tableContainer) tableContainer.style.display = 'block';

    const total = neoData.length;
    const hazardous = neoData.filter(n => n.hazardous).length;
    const closest = neoData.reduce((a, b) => a.dist_ld < b.dist_ld ? a : b, neoData[0]);
    const largest = neoData.reduce((a, b) => a.diam_max > b.diam_max ? a : b, neoData[0]);

    // Animate counters
    const totalEl = el('neo-total');
    const hazEl = el('neo-hazardous');
    if (totalEl) animateNumber(totalEl, 0, total, 1000);
    if (hazEl) animateNumber(hazEl, 0, hazardous, 1200);
    if (el('neo-closest-dist')) el('neo-closest-dist').textContent = fmt(closest.dist_ld, 2);
    if (el('neo-max-size')) el('neo-max-size').textContent = Math.round(largest.diam_max).toLocaleString();

    renderTable();
    renderVisualization();
    renderDistanceChart();
  }

  // ─── NEO Table ────────────────────────────────────────────────
  function renderTable() {
    const tbody = el('neo-table-body');
    if (!tbody) return;

    tbody.innerHTML = neoData.map(neo => {
      const risk = neo.hazardous ? 'hazardous' : neo.dist_ld < 5 ? 'watch' : 'safe';
      const riskLabel = neo.hazardous ? '⚠️ PHO' : neo.dist_ld < 5 ? '👁️ Watch' : '✅ Safe';
      return `
        <tr>
          <td style="color:${neo.hazardous ? '#ff4444' : '#e8eaf6'};font-weight:${neo.hazardous ? 700 : 400}">
            ${neo.name}${neo.hazardous ? ' 🔴' : ''}
          </td>
          <td>${new Date(neo.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
          <td style="color:${neo.dist_ld < 3 ? '#ff4444' : neo.dist_ld < 8 ? '#ffd700' : '#8899aa'}">
            ${fmt(neo.dist_ld, 2)} LD
          </td>
          <td>${Math.round(neo.diam_min)}–${Math.round(neo.diam_max)} m</td>
          <td>${fmt(neo.vel, 1)}</td>
          <td><span class="risk-badge ${risk}">${riskLabel}</span></td>
        </tr>
      `;
    }).join('');
  }

  // ─── Solar System Visualization ───────────────────────────────
  function renderVisualization() {
    if (!vizCanvas) return;
    const W = vizCanvas.width  = vizCanvas.parentElement.clientWidth  || 400;
    const H = vizCanvas.height = 280;
    const ctx = vizCanvas.getContext('2d');
    const cx = W / 2, cy = H / 2;

    function drawFrame() {
      const t = Date.now() * 0.001;
      ctx.clearRect(0, 0, W, H);

      // Background
      ctx.fillStyle = '#020812';
      ctx.fillRect(0, 0, W, H);

      // Stars
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.1 + Math.abs(Math.sin(i)) * 0.3})`;
        ctx.beginPath();
        ctx.arc((Math.sin(i * 37.1) * 0.5 + 0.5) * W,
                (Math.cos(i * 53.7) * 0.5 + 0.5) * H, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Earth orbit ring
      ctx.strokeStyle = 'rgba(79,195,247,0.15)';
      ctx.lineWidth = 40;
      ctx.beginPath();
      ctx.arc(cx, cy, 80, 0, Math.PI * 2);
      ctx.stroke();

      // Earth
      const earthGrad = ctx.createRadialGradient(cx - 8, cy - 8, 2, cx, cy, 22);
      earthGrad.addColorStop(0, '#4fc3f7');
      earthGrad.addColorStop(0.5, '#1a5a9a');
      earthGrad.addColorStop(1, '#0a2040');
      ctx.fillStyle = earthGrad;
      ctx.shadowColor = '#4fc3f7';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Moon orbit
      ctx.strokeStyle = 'rgba(136,153,170,0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(cx, cy, 80, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Moon
      const moonA = t * 0.05;
      const moonX = cx + Math.cos(moonA) * 80;
      const moonY = cy + Math.sin(moonA) * 80;
      ctx.fillStyle = '#8899aa';
      ctx.beginPath(); ctx.arc(moonX, moonY, 5, 0, Math.PI * 2); ctx.fill();

      // NEOs
      neoData.slice(0, 10).forEach((neo, i) => {
        const distPx = Math.min(neo.dist_ld * 10 + 30, W * 0.44);
        const speed = 0.03 + (neo.vel / 100);
        const phaseOffset = i * (Math.PI * 2 / 10);
        const a = t * speed + phaseOffset;

        const nx = cx + Math.cos(a) * distPx;
        const ny = cy + Math.sin(a) * distPx * 0.6;

        const size = Math.max(2, Math.min(8, neo.diam_max / 100));
        const color = neo.hazardous ? '#ff4444' : neo.dist_ld < 5 ? '#ffd700' : '#8899aa';

        ctx.shadowColor = color;
        ctx.shadowBlur = neo.hazardous ? 12 : 4;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(nx, ny, size, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;

        // Trajectory tail
        ctx.strokeStyle = `${color}55`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let dt = 0.01; dt < 0.3; dt += 0.02) {
          const ta = a - dt;
          const tx = cx + Math.cos(ta) * distPx;
          const ty = cy + Math.sin(ta) * distPx * 0.6;
          if (dt === 0.01) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
        }
        ctx.stroke();

        // Label for hazardous
        if (neo.hazardous) {
          ctx.fillStyle = '#ff4444';
          ctx.font = '10px "Space Mono", monospace';
          ctx.fillText(neo.name.slice(0, 8), nx + 8, ny);
        }
      });

      // 1 LD ring
      ctx.strokeStyle = 'rgba(255,68,68,0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,68,68,0.6)';
      ctx.font = '9px "Space Mono", monospace';
      ctx.fillText('1 LD', cx + 42, cy);

      requestAnimationFrame(drawFrame);
    }
    drawFrame();
  }

  // ─── Distance Bar Chart ───────────────────────────────────────
  function renderDistanceChart() {
    const canvas = el('neo-distance-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (distChart) distChart.destroy();

    const top8 = neoData.slice(0, 10);
    distChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: top8.map(n => n.name.length > 12 ? n.name.slice(0, 12) + '…' : n.name),
        datasets: [{
          label: 'Distance (Lunar Distances)',
          data: top8.map(n => n.dist_ld),
          backgroundColor: top8.map(n =>
            n.hazardous       ? 'rgba(255,68,68,0.7)'   :
            n.dist_ld < 5     ? 'rgba(255,215,0,0.7)'   :
            'rgba(0,229,255,0.5)'
          ),
          borderColor: top8.map(n =>
            n.hazardous ? '#ff4444' : n.dist_ld < 5 ? '#ffd700' : '#00e5ff'
          ),
          borderWidth: 1,
          borderRadius: 4,
        }, {
          label: '1 LD Threshold',
          data: top8.map(() => 1),
          type: 'line',
          borderColor: 'rgba(255,68,68,0.5)',
          borderDash: [5, 5],
          borderWidth: 1,
          pointRadius: 0,
          fill: false,
        }]
      },
      options: {
        indexAxis: 'y',
        plugins: {
          legend: { display: true, position: 'top' },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.parsed.x.toFixed(2)} Lunar Distances`
            }
          }
        },
        scales: {
          x: { min: 0, title: { display: true, text: 'Lunar Distances (LD)', color: '#8899aa' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { grid: { color: 'rgba(255,255,255,0.04)' } }
        },
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 1000 }
      }
    });
  }

  return { init, onActivate };
})();
