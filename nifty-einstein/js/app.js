/* ============================================================
   BHARATAKASH — APP.JS
   ISRO Mission Intelligence — Router, Loading, Clocks
   ============================================================ */

'use strict';

window.AstroApp = (() => {
  const { el, setText, formatUTC, formatMET, initParticles, chartDefaults } = AstroUtils;

  // Aditya-L1 launch: Sep 2, 2023 — MET from that date
  const missionStartTime = new Date('2023-09-02T11:50:00+05:30').getTime();

  // ─── Active Alerts ────────────────────────────────────────────
  const ALERTS = [
    { level: 'high',   title: 'G2 Geomagnetic Storm — ISTRAC Alert',     desc: 'Moderate geomagnetic storm. Kp index 6.2. INSAT-3DR HF band may be affected over Indian subcontinent. ISTRAC monitoring active.', time: '14 min ago' },
    { level: 'high',   title: 'M2.1 Solar Flare — VELC Observation',      desc: 'M-class solar flare detected from AR3664. Aditya-L1 VELC instrument capturing full-disk corona data. Minor HF radio blackout on sunlit side.', time: '1h 3min ago' },
    { level: 'medium', title: 'NEO Close Approach — ISRO PDI Monitor',    desc: 'Asteroid 2024 YR4 (~53m dia) approaching at 4.2 LD. No impact threat. ISRO Planetary Defence Initiative tracking.', time: '2h 11min ago' },
    { level: 'low',    title: 'NavIC Constellation — Maintenance Window', desc: 'NAVIC-1F scheduled attitude correction maneuver 18:30 IST. Signal interruption <2 min expected. NavIC receivers unaffected.', time: '3h 40min ago' },
    { level: 'low',    title: 'PSLV-C61 — Launch Readiness Review',       desc: 'PSLV-C61 / EOS-09 vehicle integration complete at SDSC SHAR. Launch Readiness Review scheduled. All systems nominal.', time: '5h 22min ago' }
  ];

  // ─── Loading Sequence ─────────────────────────────────────────
  function runLoader() {
    const progress = el('load-progress');
    const sysItems = [el('sys-1'), el('sys-2'), el('sys-3'), el('sys-4')];
    const steps = [
      { pct: 15, delay: 300,  sys: 0 },
      { pct: 40, delay: 700,  sys: 1 },
      { pct: 70, delay: 1100, sys: 2 },
      { pct: 90, delay: 1500, sys: 3 },
      { pct: 100, delay: 1900, sys: -1 }
    ];

    steps.forEach(({ pct, delay, sys }) => {
      setTimeout(() => {
        if (progress) progress.style.width = pct + '%';
        if (sys >= 0 && sysItems[sys]) sysItems[sys].classList.add('visible');
      }, delay);
    });

    setTimeout(() => {
      const screen = el('loading-screen');
      const app = el('app');
      if (screen) {
        screen.style.transition = 'opacity 0.6s ease';
        screen.style.opacity = '0';
        setTimeout(() => {
          screen.style.display = 'none';
          if (app) app.style.display = 'flex';
          onAppReady();
        }, 600);
      }
    }, 2400);
  }

  // ─── App Ready ────────────────────────────────────────────────
  function onAppReady() {
    chartDefaults();
    initClocks();
    initNavigation();
    initAlertPanel();
    initParticles();

    // Initialize all modules
    setTimeout(() => { if (window.AstroGlobe)   AstroGlobe.init(); }, 100);
    setTimeout(() => { if (window.AstroSats)    AstroSats.init(); }, 150);
    setTimeout(() => { if (window.AstroWeather) AstroWeather.init(); }, 200);
    setTimeout(() => { if (window.AstroNEO)     AstroNEO.init(); }, 250);
    setTimeout(() => { if (window.AstroLaunches) AstroLaunches.init(); }, 300);
    setTimeout(() => { if (window.AstroMission) AstroMission.init(); }, 350);
    setTimeout(() => { if (window.AstroExo)     AstroExo.init(); }, 400);
    setTimeout(() => { if (window.AstroAnalytics) AstroAnalytics.init(); }, 450);
  }

  // ─── Navigation ───────────────────────────────────────────────
  let currentSection = 'globe';

  function initNavigation() {
    const navBtns = document.querySelectorAll('.nav-btn');
    navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const section = btn.dataset.section;
        navigateTo(section);
      });
    });

    // Logo click
    const logo = el('logo-home');
    if (logo) logo.addEventListener('click', () => navigateTo('globe'));

    // Keyboard nav
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeAlertPanel();
    });
  }

  function navigateTo(section) {
    if (section === currentSection) return;
    currentSection = section;

    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.section === section);
    });

    // Update sections
    document.querySelectorAll('.content-section').forEach(s => {
      s.classList.remove('active');
    });
    const target = el(`section-${section}`);
    if (target) target.classList.add('active');

    // Trigger section-specific init
    onSectionActivated(section);
  }

  function onSectionActivated(section) {
    switch (section) {
      case 'globe':      if (window.AstroGlobe)    AstroGlobe.onActivate(); break;
      case 'satellites': if (window.AstroSats)     AstroSats.onActivate(); break;
      case 'weather':    if (window.AstroWeather)  AstroWeather.onActivate(); break;
      case 'neo':        if (window.AstroNEO)       AstroNEO.onActivate(); break;
      case 'launches':   if (window.AstroLaunches)  AstroLaunches.onActivate(); break;
      case 'mission':    if (window.AstroMission)   AstroMission.onActivate(); break;
      case 'exoplanets': if (window.AstroExo)       AstroExo.onActivate(); break;
      case 'analytics':  if (window.AstroAnalytics) AstroAnalytics.onActivate(); break;
    }
  }

  // ─── Global Clocks ────────────────────────────────────────────
  function initClocks() {
    function formatIST(d) {
      // IST = UTC+5:30
      const ist = new Date(d.getTime() + (5*60+30)*60000);
      return String(ist.getUTCHours()).padStart(2,'0') + ':'
           + String(ist.getUTCMinutes()).padStart(2,'0') + ':'
           + String(ist.getUTCSeconds()).padStart(2,'0');
    }

    function tick() {
      const now = new Date();
      const istEl  = el('met-clock');
      const metEl  = el('utc-clock');

      if (istEl) istEl.textContent = formatIST(now) + ' IST';
      if (metEl) metEl.textContent = 'MET ' + formatMET(missionStartTime);
    }
    tick();
    setInterval(tick, 1000);
  }

  // ─── Alert Panel ─────────────────────────────────────────────
  function initAlertPanel() {
    const badge = document.querySelector('.alert-badge');
    const panel = el('alert-panel');
    const closeBtn = el('close-alerts');
    const list = el('alert-list');

    // Set count
    const countEl = el('alert-count');
    if (countEl) countEl.textContent = ALERTS.filter(a => a.level === 'high').length;

    // Render alerts
    if (list) {
      list.innerHTML = ALERTS.map(a => `
        <div class="alert-item ${a.level}">
          <div class="alert-item-title">${a.level === 'high' ? '🔴' : a.level === 'medium' ? '🟡' : '🔵'} ${a.title}</div>
          <div class="alert-item-desc">${a.desc}</div>
          <div class="alert-item-time">${a.time}</div>
        </div>
      `).join('');
    }

    if (badge) badge.addEventListener('click', () => {
      if (panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });
    if (closeBtn) closeBtn.addEventListener('click', closeAlertPanel);

    // Click outside to close
    document.addEventListener('click', e => {
      if (panel && panel.style.display !== 'none' &&
          !panel.contains(e.target) && !badge?.contains(e.target)) {
        closeAlertPanel();
      }
    });
  }

  function closeAlertPanel() {
    const panel = el('alert-panel');
    if (panel) panel.style.display = 'none';
  }

  // ─── Start ────────────────────────────────────────────────────
  function start() {
    document.addEventListener('DOMContentLoaded', runLoader);
  }

  return { start, navigateTo, missionStartTime, ALERTS };
})();

AstroApp.start();
