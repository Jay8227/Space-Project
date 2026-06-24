/* ============================================================
   BHARATAKASH — UTILS.JS
   Shared Helper Functions, Constants, ISRO Math Utilities
   ============================================================ */

'use strict';

window.AstroUtils = (() => {

  // ─── Constants ───────────────────────────────────────────────
  const EARTH_RADIUS_KM = 6371;
  const GM = 398600.4418; // km³/s²
  const AU_KM = 149597870.7;
  const LD_KM = 384400; // Lunar Distance

  // ─── Time Utilities ──────────────────────────────────────────
  function utcNow() {
    return new Date();
  }

  function formatUTC(date) {
    return date.toISOString().substr(11, 8);
  }

  function formatMET(startTime) {
    const elapsed = (Date.now() - startTime) / 1000;
    const h = Math.floor(elapsed / 3600);
    const m = Math.floor((elapsed % 3600) / 60);
    const s = Math.floor(elapsed % 60);
    return `T+${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }

  function pad2(n) {
    return String(Math.floor(n)).padStart(2, '0');
  }

  function formatCountdown(ms) {
    if (ms <= 0) return { days: '00', hours: '00', mins: '00', secs: '00' };
    const s = Math.floor(ms / 1000);
    return {
      days:  pad2(Math.floor(s / 86400)),
      hours: pad2(Math.floor((s % 86400) / 3600)),
      mins:  pad2(Math.floor((s % 3600) / 60)),
      secs:  pad2(s % 60)
    };
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  // ─── Number Formatting ───────────────────────────────────────
  function fmt(n, decimals = 2) {
    return Number(n).toFixed(decimals);
  }

  function fmtLarge(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return String(n);
  }

  // ─── Orbital Mechanics ───────────────────────────────────────
  function altitudeFromTLE(satrec, date) {
    try {
      if (typeof satellite === 'undefined') return 400 + Math.random() * 200;
      const posVel = satellite.propagate(satrec, date);
      if (!posVel.position) return null;
      const gmst = satellite.gstime(date);
      const geo = satellite.eciToGeodetic(posVel.position, gmst);
      return geo.height;
    } catch (e) {
      return null;
    }
  }

  function latLonFromTLE(satrec, date) {
    try {
      if (typeof satellite === 'undefined') return { lat: 0, lon: 0, alt: 400 };
      const posVel = satellite.propagate(satrec, date);
      if (!posVel.position) return null;
      const gmst = satellite.gstime(date);
      const geo = satellite.eciToGeodetic(posVel.position, gmst);
      return {
        lat: satellite.radiansToDegrees(geo.latitude),
        lon: satellite.radiansToDegrees(geo.longitude),
        alt: geo.height
      };
    } catch (e) {
      return null;
    }
  }

  function velocityFromTLE(satrec, date) {
    try {
      if (typeof satellite === 'undefined') return 7.66;
      const posVel = satellite.propagate(satrec, date);
      if (!posVel.velocity) return null;
      const v = posVel.velocity;
      return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
    } catch (e) {
      return null;
    }
  }

  function orbitalPeriodFromMeanMotion(meanMotionRevPerDay) {
    return 1440 / meanMotionRevPerDay; // minutes
  }

  // ─── Color Utilities ─────────────────────────────────────────
  function lerpColor(c1, c2, t) {
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r},${g},${b})`;
  }

  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b];
  }

  const SAT_COLORS = {
    isro:     '#FF8800',   // ISRO Saffron
    iss:      '#00ff88',
    starlink: '#4fc3f7',
    gps:      '#ff6b6b',
    weather:  '#ffd700',
    science:  '#ce93d8',
    comms:    '#81c784',
    default:  '#8899aa'
  };

  function satColor(type) {
    return SAT_COLORS[type?.toLowerCase()] || SAT_COLORS.default;
  }

  // ─── DOM Utilities ────────────────────────────────────────────
  function el(id) { return document.getElementById(id); }
  function qs(selector, root = document) { return root.querySelector(selector); }
  function qsa(selector, root = document) { return [...root.querySelectorAll(selector)]; }

  function setHTML(id, html) {
    const elem = el(id);
    if (elem) elem.innerHTML = html;
  }

  function setText(id, text) {
    const elem = el(id);
    if (elem) elem.textContent = text;
  }

  function animateNumber(element, from, to, duration = 1500, suffix = '') {
    const start = performance.now();
    function update(now) {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (to - from) * ease);
      element.textContent = val + suffix;
      if (t < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }

  // ─── Data Generation (Realistic Simulations) ─────────────────
  function generateSpaceWeatherHistory(points = 24, base = 400, variance = 80) {
    const data = [];
    let val = base;
    for (let i = 0; i < points; i++) {
      val += (Math.random() - 0.5) * variance;
      val = Math.max(base * 0.6, Math.min(base * 1.6, val));
      data.push(Math.round(val));
    }
    return data;
  }

  function generateKpHistory(points = 24) {
    const data = [];
    let kp = 2 + Math.random() * 3;
    for (let i = 0; i < points; i++) {
      kp += (Math.random() - 0.5) * 1.5;
      kp = Math.max(0, Math.min(9, kp));
      data.push(Math.round(kp * 10) / 10);
    }
    return data;
  }

  function generateTelemetryStream(base, variance, points = 30) {
    const data = [];
    let val = base;
    for (let i = 0; i < points; i++) {
      val += (Math.random() - 0.5) * variance * 2;
      val = Math.max(base - variance * 3, Math.min(base + variance * 3, val));
      data.push(Math.round(val * 10) / 10);
    }
    return data;
  }

  // ─── API Fetch with Fallback ──────────────────────────────────
  async function fetchWithFallback(url, fallbackData, timeout = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      clearTimeout(timer);
      console.warn(`[BharatAkash] API call failed (${url}), using fallback data:`, e.message);
      return fallbackData;
    }
  }

  // ─── Particle System (Background Stars) ──────────────────────
  function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, stars = [], shootingStars = [];

    function resize() {
      W = canvas.width  = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }

    function makeStar() {
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.5 + 0.3,
        opacity: Math.random() * 0.7 + 0.1,
        twinkleSpeed: 0.005 + Math.random() * 0.02,
        twinklePhase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.8 ? '#4fc3f7' :
               Math.random() > 0.6 ? '#ffd700' : '#ffffff'
      };
    }

    function initStars() {
      stars = Array.from({ length: 200 }, makeStar);
    }

    function addShootingStar() {
      if (shootingStars.length > 3) return;
      shootingStars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.5,
        vx: -4 - Math.random() * 6,
        vy: 3 + Math.random() * 5,
        len: 80 + Math.random() * 120,
        opacity: 1,
        life: 1
      });
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);

      // Nebula background gradients
      const g1 = ctx.createRadialGradient(W * 0.2, H * 0.3, 0, W * 0.2, H * 0.3, W * 0.4);
      g1.addColorStop(0, 'rgba(0,50,100,0.08)');
      g1.addColorStop(1, 'transparent');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);

      const g2 = ctx.createRadialGradient(W * 0.8, H * 0.7, 0, W * 0.8, H * 0.7, W * 0.35);
      g2.addColorStop(0, 'rgba(60,0,80,0.06)');
      g2.addColorStop(1, 'transparent');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);

      // Stars
      stars.forEach(s => {
        const twinkle = 0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.twinklePhase);
        ctx.globalAlpha = s.opacity * twinkle;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Shooting stars
      shootingStars = shootingStars.filter(ss => ss.life > 0);
      shootingStars.forEach(ss => {
        ctx.globalAlpha = ss.opacity * ss.life;
        const grad = ctx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 10, ss.y - ss.vy * 10);
        grad.addColorStop(0, 'rgba(255,255,255,0.9)');
        grad.addColorStop(1, 'transparent');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(ss.x + ss.len * (ss.vx / Math.abs(ss.vx || 1)) * -1,
                   ss.y + ss.len * (ss.vy / Math.abs(ss.vy || 1)) * -1);
        ctx.stroke();
        ss.x += ss.vx;
        ss.y += ss.vy;
        ss.life -= 0.02;
      });

      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }

    resize();
    initStars();
    window.addEventListener('resize', () => { resize(); initStars(); });
    setInterval(addShootingStar, 4000);
    requestAnimationFrame(draw);
  }

  // ─── Chart.js Default Config ─────────────────────────────────
  function chartDefaults() {
    if (typeof Chart === 'undefined') return;
    Chart.defaults.color = '#8899aa';
    Chart.defaults.font.family = "'Space Mono', monospace";
    Chart.defaults.font.size = 10;
    Chart.defaults.borderColor = 'rgba(255,255,255,0.07)';
    Chart.defaults.plugins.legend.labels.boxWidth = 10;
    Chart.defaults.plugins.legend.labels.padding = 14;
  }

  function miniChartConfig(data, color, label) {
    return {
      type: 'line',
      data: {
        labels: data.map((_, i) => ''),
        datasets: [{
          data,
          borderColor: color,
          borderWidth: 1.5,
          backgroundColor: color.replace(')', ',0.08)').replace('rgb', 'rgba'),
          tension: 0.4,
          pointRadius: 0,
          fill: true
        }]
      },
      options: {
        animation: { duration: 800 },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: { display: false },
          y: { display: false }
        },
        responsive: true,
        maintainAspectRatio: false
      }
    };
  }

  // ─── Public API ───────────────────────────────────────────────
  return {
    EARTH_RADIUS_KM, GM, AU_KM, LD_KM,
    utcNow, formatUTC, formatMET, pad2, formatCountdown, formatDate,
    fmt, fmtLarge,
    altitudeFromTLE, latLonFromTLE, velocityFromTLE, orbitalPeriodFromMeanMotion,
    lerpColor, hexToRgb, satColor, SAT_COLORS,
    el, qs, qsa, setHTML, setText, animateNumber,
    generateSpaceWeatherHistory, generateKpHistory, generateTelemetryStream,
    fetchWithFallback,
    initParticles,
    chartDefaults, miniChartConfig
  };
})();
