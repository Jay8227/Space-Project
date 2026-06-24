/* ============================================================
   BHARATAKASH — ANALYTICS.JS
   ISRO Space Analytics — Fixed Chart Heights
   ============================================================ */

'use strict';

window.AstroAnalytics = (() => {
  const { el } = AstroUtils;

  let charts = {};
  let built = false;

  function init() {}

  function onActivate() {
    if (!built) {
      built = true;
      setTimeout(buildAllCharts, 150);
    }
  }

  function buildAllCharts() {
    buildLaunchHistoryChart();
    buildAgencyChart();
    buildDebrisChart();
    buildConstellationChart();
    buildIsroBudgetChart();
    buildSuccessChart();
  }

  // Shared Chart.js defaults for dark theme
  const DARK_DEFAULTS = {
    color: '#9399bb',
    font: { family: "'Space Mono', monospace", size: 10 },
  };

  // ─── 1. Global Launch Activity ────────────────────────────────
  function buildLaunchHistoryChart() {
    const canvas = el('launch-history-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (charts.history) charts.history.destroy();

    const years = Array.from({length:27},(_,i)=>2000+i);
    const launches = [85,59,65,61,54,57,66,68,69,79,74,84,78,81,92,86,85,90,114,102,114,146,186,214,223,248,267];
    const isroLaunches = [0,1,1,1,1,1,2,2,2,2,3,3,4,3,4,5,6,5,7,6,10,6,9,7,8,8,8];

    charts.history = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: years,
        datasets: [
          {
            label: 'Global Launches',
            data: launches,
            backgroundColor: 'rgba(79,195,247,0.45)',
            borderColor: 'rgba(79,195,247,0.7)',
            borderWidth: 1, borderRadius: 3,
          },
          {
            label: 'ISRO Launches 🇮🇳',
            data: isroLaunches,
            backgroundColor: 'rgba(255,136,0,0.75)',
            borderColor: 'rgba(255,136,0,0.9)',
            borderWidth: 1, borderRadius: 3,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position:'top', labels: DARK_DEFAULTS }, tooltip: { mode:'index', intersect:false } },
        scales: {
          x: { stacked:false, grid:{color:'rgba(255,255,255,0.04)'}, ticks:{maxTicksLimit:14, ...DARK_DEFAULTS} },
          y: { min:0, grid:{color:'rgba(255,255,255,0.04)'}, ticks:DARK_DEFAULTS, title:{display:true,text:'Launch Count',color:'#8899aa'} }
        },
        animation: { duration: 1200 }
      }
    });
  }

  // ─── 2. Launches by Agency ────────────────────────────────────
  function buildAgencyChart() {
    const canvas = el('agency-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (charts.agency) charts.agency.destroy();

    charts.agency = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['SpaceX', 'ISRO 🇮🇳', 'CNSA (China)', 'Roscosmos', 'Arianespace', 'ULA', 'Blue Origin', 'Others'],
        datasets: [{
          data: [97, 8, 48, 23, 12, 8, 5, 15],
          backgroundColor: ['rgba(0,229,255,0.8)', 'rgba(255,136,0,0.9)', 'rgba(255,68,68,0.8)', 'rgba(206,147,216,0.8)', 'rgba(0,255,136,0.7)', 'rgba(79,195,247,0.7)', 'rgba(255,215,0,0.8)', 'rgba(136,153,170,0.6)'],
          borderColor: 'rgba(5,13,26,0.7)',
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position:'right', labels:{ font:{size:10}, padding:8, color:'#9399bb' } },
          tooltip: { callbacks: { label: ctx=>`${ctx.label}: ${ctx.parsed} launches` } }
        },
        animation: { duration:1200, animateRotate:true }
      }
    });
  }

  // ─── 3. Orbital Debris ────────────────────────────────────────
  function buildDebrisChart() {
    const canvas = el('debris-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (charts.debris) charts.debris.destroy();

    const years = [1960,1970,1980,1990,2000,2010,2015,2020,2025,2026];
    const debris  = [10,400,3800,8100,13000,20000,22000,25000,27000,27500];
    const payloads= [5,120,500,1200,2800,4500,5500,7000,9800,10200];

    charts.debris = new Chart(canvas, {
      type: 'line',
      data: {
        labels: years,
        datasets: [
          { label:'Tracked Objects', data:debris, borderColor:'#ff4444', backgroundColor:'rgba(255,68,68,0.07)', borderWidth:2, tension:0.3, fill:true, pointRadius:3 },
          { label:'Active Payloads', data:payloads, borderColor:'#00ff88', backgroundColor:'rgba(0,255,136,0.06)', borderWidth:2, tension:0.3, fill:true, pointRadius:3 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend:{ position:'top', labels:{ color:'#9399bb', font:{size:10} } }, tooltip:{ mode:'index', intersect:false } },
        scales: {
          x:{ grid:{color:'rgba(255,255,255,0.04)'}, ticks:DARK_DEFAULTS },
          y:{ grid:{color:'rgba(255,255,255,0.04)'}, ticks:DARK_DEFAULTS, title:{display:true,text:'Objects in Orbit',color:'#8899aa'} }
        },
        animation:{ duration:1200 }
      }
    });
  }

  // ─── 4. Constellation Growth ──────────────────────────────────
  function buildConstellationChart() {
    const canvas = el('constellation-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (charts.constellation) charts.constellation.destroy();

    const years = Array.from({length:12},(_,i)=>2015+i);
    charts.constellation = new Chart(canvas, {
      type: 'line',
      data: {
        labels: years,
        datasets: [
          { label:'Starlink (SpaceX)',  data:[0,0,0,0,2,122,953,1800,2700,3850,4800,6200], borderColor:'#00e5ff', backgroundColor:'rgba(0,229,255,0.06)', borderWidth:2, tension:0.3, fill:true },
          { label:'OneWeb',            data:[0,0,0,6,74,74,110,322,394,462,510,558],   borderColor:'#00ff88', backgroundColor:'rgba(0,255,136,0.05)', borderWidth:2, tension:0.3, fill:true },
          { label:'Planet Labs',       data:[0,29,55,87,90,130,139,150,180,200,208,214], borderColor:'#ffd700', backgroundColor:'rgba(255,215,0,0.05)', borderWidth:2, tension:0.3, fill:true },
          { label:'Amazon Kuiper',     data:[0,0,0,0,0,0,0,0,3,75,200,450],        borderColor:'#ce93d8', backgroundColor:'rgba(206,147,216,0.05)', borderWidth:2, tension:0.3, fill:true }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend:{position:'top', labels:{color:'#9399bb', font:{size:10}}}, tooltip:{mode:'index', intersect:false} },
        scales: {
          x:{ grid:{color:'rgba(255,255,255,0.04)'}, ticks:DARK_DEFAULTS },
          y:{ grid:{color:'rgba(255,255,255,0.04)'}, ticks:DARK_DEFAULTS, title:{display:true,text:'Satellites in Orbit',color:'#8899aa'} }
        },
        animation:{ duration:1500 }
      }
    });
  }

  // ─── 5. ISRO Budget Growth (₹ Crore) ─────────────────────────
  function buildIsroBudgetChart() {
    const canvas = el('budget-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (charts.budget) charts.budget.destroy();

    const years = ['FY18','FY19','FY20','FY21','FY22','FY23','FY24','FY25','FY26'];
    const budgets= [9093, 10783, 12473, 13949, 13703, 12543, 12544, 13042, 16000];

    charts.budget = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: years,
        datasets: [{
          label: 'ISRO Annual Budget (₹ Crore)',
          data: budgets,
          backgroundColor: budgets.map((v,i) => i===budgets.length-1 ? 'rgba(255,136,0,0.9)' : 'rgba(255,136,0,0.55)'),
          borderColor: 'rgba(255,136,0,0.8)',
          borderWidth: 1, borderRadius: 5,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend:{ display:false },
          tooltip:{ callbacks:{ label: ctx=>`₹${ctx.parsed.y.toLocaleString()} Crore` } }
        },
        scales: {
          x:{ grid:{color:'rgba(255,255,255,0.04)'}, ticks:DARK_DEFAULTS },
          y:{ grid:{color:'rgba(255,255,255,0.04)'}, ticks:{...DARK_DEFAULTS, callback: v=>`₹${(v/1000).toFixed(0)}k`}, title:{display:true,text:'Budget (₹ Crore)',color:'#8899aa'} }
        },
        animation:{ duration:1000 }
      }
    });
  }

  // ─── 6. Mission Success Radar ─────────────────────────────────
  function buildSuccessChart() {
    const canvas = el('success-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (charts.success) charts.success.destroy();

    charts.success = new Chart(canvas, {
      type: 'radar',
      data: {
        labels: ['Earth Orbit','Lunar','Mars','Navigation','Commercial','Deep Space','Science'],
        datasets: [
          {
            label: 'ISRO 🇮🇳',
            data: [98, 94, 100, 96, 95, 72, 88],
            borderColor: '#FF8800', backgroundColor: 'rgba(255,136,0,0.1)',
            borderWidth: 2, pointBackgroundColor: '#FF8800', pointRadius: 4,
          },
          {
            label: 'NASA',
            data: [98, 94, 72, 90, 88, 92, 96],
            borderColor: '#4fc3f7', backgroundColor: 'rgba(79,195,247,0.07)',
            borderWidth: 2, pointBackgroundColor: '#4fc3f7', pointRadius: 4,
          },
          {
            label: 'ESA',
            data: [97, 86, 82, 88, 90, 90, 93],
            borderColor: '#00ff88', backgroundColor: 'rgba(0,255,136,0.06)',
            borderWidth: 2, pointBackgroundColor: '#00ff88', pointRadius: 4,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend:{ position:'top', labels:{color:'#9399bb', font:{size:10}} } },
        scales: {
          r: {
            min:0, max:100,
            grid:{ color:'rgba(255,255,255,0.08)' },
            ticks:{ backdropColor:'transparent', stepSize:20, font:{size:9}, color:'#4a4f6a' },
            angleLines:{ color:'rgba(255,255,255,0.08)' },
            pointLabels:{ font:{size:10}, color:'#9399bb' }
          }
        },
        animation:{ duration:1200 }
      }
    });
  }

  return { init, onActivate };
})();
