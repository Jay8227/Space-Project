/* ============================================================
   BHARATAKASH — SATELLITES.JS
   ISRO + International Satellite Registry & Tracker
   ============================================================ */

'use strict';

window.AstroSats = (() => {
  const { el, satColor, fmt, animateNumber } = AstroUtils;

  let map = null;
  let issMarker = null;
  let groundTrackLine = null;
  let mapInitialized = false;
  let currentFilter = 'all';
  let updateInterval = null;

  // ─── Satellite Registry (ISRO-first) ─────────────────────────
  const SATELLITES = [
    // ISRO Satellites
    { name: 'CARTOSAT-3',      norad: 44877, type: 'isro',    agency:'ISRO', orbit: 'LEO', alt: 509,   vel: 7.61, incl: 97.5,  period: 94.8,  status: 'operational' },
    { name: 'RISAT-2BR2',      norad: 44547, type: 'isro',    agency:'ISRO', orbit: 'LEO', alt: 556,   vel: 7.58, incl: 37.0,  period: 95.7,  status: 'operational' },
    { name: 'GSAT-30',         norad: 44932, type: 'isro',    agency:'ISRO', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 0.1,   period: 1436,  status: 'operational' },
    { name: 'INSAT-3DR',       norad: 41752, type: 'isro',    agency:'ISRO', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 0.05,  period: 1436,  status: 'operational' },
    { name: 'OCEANSAT-3',      norad: 54362, type: 'isro',    agency:'ISRO', orbit: 'LEO', alt: 742,   vel: 7.45, incl: 98.3,  period: 99.7,  status: 'operational' },
    { name: 'ASTROSAT',        norad: 40930, type: 'isro',    agency:'ISRO', orbit: 'LEO', alt: 650,   vel: 7.51, incl: 6.0,   period: 97.3,  status: 'operational' },
    { name: 'RESOURCESAT-2A',  norad: 41877, type: 'isro',    agency:'ISRO', orbit: 'LEO', alt: 817,   vel: 7.41, incl: 98.7,  period: 101.4, status: 'operational' },
    { name: 'EMISAT',          norad: 44078, type: 'isro',    agency:'ISRO', orbit: 'LEO', alt: 748,   vel: 7.44, incl: 98.4,  period: 99.8,  status: 'operational' },
    { name: 'EOS-06 (OcSAT-3)',norad: 54361, type: 'isro',    agency:'ISRO', orbit: 'LEO', alt: 742,   vel: 7.45, incl: 98.3,  period: 99.7,  status: 'operational' },
    { name: 'NAVIC-1 (IRNSS)', norad: 40269, type: 'isro',    agency:'ISRO', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 5.0,   period: 1436,  status: 'operational' },
    { name: 'NAVIC-1F',        norad: 52228, type: 'isro',    agency:'ISRO', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 5.0,   period: 1436,  status: 'operational' },
    { name: 'GISAT-1 (EOS-3)', norad: 49026, type: 'isro',    agency:'ISRO', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 0.2,   period: 1436,  status: 'degraded' },
    // ISS
    { name: 'ISS (ZARYA)',     norad: 25544, type: 'iss',     agency:'Intl', orbit: 'LEO', alt: 408,   vel: 7.66, incl: 51.6,  period: 92.9,  status: 'operational' },
    // Starlink
    { name: 'STARLINK-3412',   norad: 70001, type: 'starlink',agency:'SpX',  orbit: 'LEO', alt: 550,   vel: 7.59, incl: 53.0,  period: 95.6,  status: 'operational' },
    { name: 'STARLINK-3413',   norad: 70002, type: 'starlink',agency:'SpX',  orbit: 'LEO', alt: 550,   vel: 7.59, incl: 53.0,  period: 95.6,  status: 'operational' },
    { name: 'STARLINK-3414',   norad: 70003, type: 'starlink',agency:'SpX',  orbit: 'LEO', alt: 553,   vel: 7.58, incl: 53.0,  period: 95.8,  status: 'operational' },
    // GPS / NavIC
    { name: 'GPS BIIF-1',      norad: 37753, type: 'gps',     agency:'USAF', orbit: 'MEO', alt: 20200, vel: 3.87, incl: 55.0,  period: 717.9, status: 'operational' },
    { name: 'GPS BIIF-2',      norad: 35752, type: 'gps',     agency:'USAF', orbit: 'MEO', alt: 20200, vel: 3.87, incl: 55.0,  period: 717.9, status: 'operational' },
    // Weather
    { name: 'INSAT-3D',        norad: 39216, type: 'weather', agency:'ISRO', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 0.05,  period: 1436,  status: 'operational' },
    { name: 'NOAA-19',         norad: 33591, type: 'weather', agency:'NOAA', orbit: 'LEO', alt: 870,   vel: 7.40, incl: 99.0,  period: 102.3, status: 'operational' },
    { name: 'GOES-16',         norad: 41866, type: 'weather', agency:'NOAA', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 0.01,  period: 1436.1,status: 'operational' },
    // Science
    { name: 'HUBBLE (HST)',    norad: 20580, type: 'science', agency:'NASA', orbit: 'LEO', alt: 537,   vel: 7.55, incl: 28.5,  period: 95.4,  status: 'operational' },
    { name: 'SENTINEL-2A',     norad: 40697, type: 'science', agency:'ESA',  orbit: 'LEO', alt: 786,   vel: 7.43, incl: 98.6,  period: 100.6, status: 'operational' },
    { name: 'LANDSAT-9',       norad: 49260, type: 'science', agency:'USGS', orbit: 'LEO', alt: 705,   vel: 7.47, incl: 98.2,  period: 98.9,  status: 'operational' },
    // Comms
    { name: 'GSAT-19',         norad: 42600, type: 'comms',   agency:'ISRO', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 0.03,  period: 1436,  status: 'operational' },
    { name: 'GSAT-11',         norad: 43720, type: 'comms',   agency:'ISRO', orbit: 'GEO', alt: 35786, vel: 3.07, incl: 0.03,  period: 1436,  status: 'operational' },
    { name: 'IRIDIUM-117',     norad: 41918, type: 'comms',   agency:'Irid', orbit: 'LEO', alt: 781,   vel: 7.46, incl: 86.4,  period: 100.4, status: 'operational' },
  ];

  function satTypeColor(type) {
    const colors = {
      isro: '#FF8800', iss: '#00ff88', starlink: '#4fc3f7',
      gps: '#ff6b6b', weather: '#ffd700', science: '#ce93d8',
      comms: '#81c784',
    };
    return colors[type] || '#8899aa';
  }

  // ─── ISS Position ─────────────────────────────────────────────
  function getISSPosition() {
    const t = Date.now() / 1000;
    const periodSec = 92.9 * 60;
    const angle = (t % periodSec) / periodSec * 2 * Math.PI;
    const inclRad = 51.6 * Math.PI / 180;
    const lat = Math.asin(Math.sin(inclRad) * Math.sin(angle)) * 180 / Math.PI;
    const lon = ((t * 0.004) % 360) - 180;
    return { lat, lon, alt: 408 };
  }

  // ─── Init ─────────────────────────────────────────────────────
  function init() {
    renderSatList(SATELLITES);
    renderSatTable(SATELLITES);
    setupFilters();
    setupSearch();
  }

  function onActivate() {
    if (!mapInitialized) initMap();
    if (!updateInterval) {
      updateInterval = setInterval(updateLiveData, 3000);
    }
  }

  // ─── Leaflet Map ──────────────────────────────────────────────
  function initMap() {
    if (typeof L === 'undefined' || mapInitialized) return;
    mapInitialized = true;

    map = L.map('sat-map', {
      center: [20, 78], zoom: 2, minZoom: 1, maxZoom: 6,
      zoomControl: true, attributionControl: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      className: 'map-tiles'
    }).addTo(map);

    // ISS marker
    const issIcon = L.divIcon({
      html: `<div style="width:20px;height:20px;background:rgba(0,255,136,0.9);border:2px solid #00ff88;border-radius:50%;box-shadow:0 0 15px rgba(0,255,136,0.8);display:flex;align-items:center;justify-content:center;font-size:12px;">🛰️</div>`,
      iconSize: [20, 20], className: ''
    });
    const { lat, lon } = getISSPosition();
    issMarker = L.marker([lat, lon], { icon: issIcon })
      .addTo(map)
      .bindPopup(`<b>ISS (ZARYA)</b><br>NORAD: 25544<br>Alt: 408 km | Vel: 7.66 km/s`);

    drawISSGroundTrack();

    // India highlight
    L.rectangle([[8, 68], [37, 97]], {
      color: 'rgba(255,136,0,0.5)', fillColor: 'rgba(255,136,0,0.04)', weight: 1.5, fillOpacity: 1
    }).addTo(map).bindPopup('🇮🇳 India — ISRO Launch Sites & Ground Stations');

    // Sriharikota
    const shrhar = L.divIcon({
      html: `<div style="width:12px;height:12px;background:#FF8800;border-radius:50%;box-shadow:0 0 10px #FF8800;border:2px solid #FF8800;"></div>`,
      iconSize:[12,12], className:''
    });
    L.marker([13.73, 80.23], { icon: shrhar }).addTo(map).bindPopup('🚀 <b>SDSC SHAR</b><br>Sriharikota, India<br>PSLV & GSLV launch site');

    // ISRO satellite markers
    SATELLITES.filter(s => s.type === 'isro' && s.orbit === 'LEO').slice(0, 6).forEach(sat => {
      const t = Date.now()/1000 + sat.norad * 31.7;
      const pS = sat.period * 60;
      const angle = (t % pS) / pS * 2 * Math.PI;
      const inclRad = sat.incl * Math.PI / 180;
      const lat2 = Math.asin(Math.sin(inclRad)*Math.sin(angle)) * 180/Math.PI;
      const lon2 = ((t*0.004 + sat.norad*0.01) % 360) - 180;
      const icon = L.divIcon({
        html: `<div style="width:10px;height:10px;background:#FF8800;border-radius:50%;box-shadow:0 0 8px #FF8800;"></div>`,
        iconSize:[10,10], className:''
      });
      L.marker([lat2, lon2], { icon }).addTo(map)
        .bindPopup(`<b>${sat.name}</b><br>Agency: ${sat.agency}<br>Alt: ${sat.alt} km`);
    });

    document.getElementById('map-track-iss')?.addEventListener('click', () => {
      const pos = getISSPosition();
      map.setView([pos.lat, pos.lon], 3);
    });
    document.getElementById('map-show-path')?.addEventListener('click', drawISSGroundTrack);

    setInterval(() => {
      if (issMarker) issMarker.setLatLng([getISSPosition().lat, getISSPosition().lon]);
    }, 5000);
  }

  function drawISSGroundTrack() {
    if (!map) return;
    if (groundTrackLine) map.removeLayer(groundTrackLine);
    const pts = [];
    const t = Date.now() / 1000;
    for (let dt = -1800; dt <= 1800; dt += 60) {
      const t2 = t + dt;
      const angle = (t2 % (92.9*60)) / (92.9*60) * 2*Math.PI;
      const inclRad = 51.6 * Math.PI / 180;
      pts.push([Math.asin(Math.sin(inclRad)*Math.sin(angle))*180/Math.PI, ((t2*0.004)%360)-180]);
    }
    groundTrackLine = L.polyline(pts, { color:'#00ff88', weight:1.5, opacity:0.5, dashArray:'5,5' }).addTo(map);
  }

  // ─── Satellite List ───────────────────────────────────────────
  function renderSatList(sats) {
    const list = el('sat-list');
    if (!list) return;
    list.innerHTML = sats.map(sat => `
      <div class="sat-list-item" data-norad="${sat.norad}" role="listitem" tabindex="0">
        <span class="sat-dot-indicator" style="background:${satTypeColor(sat.type)};box-shadow:0 0 6px ${satTypeColor(sat.type)};"></span>
        <div style="flex:1;min-width:0;">
          <div class="sat-item-name">${sat.name}</div>
          <div class="sat-item-type">${sat.orbit} · ${sat.agency}</div>
        </div>
        <span class="sat-item-alt">${sat.alt<1000?sat.alt+' km':(sat.alt/1000).toFixed(0)+'k km'}</span>
      </div>
    `).join('');

    list.querySelectorAll('.sat-list-item').forEach(item => {
      item.addEventListener('click', () => {
        const sat = SATELLITES.find(s => s.norad === parseInt(item.dataset.norad));
        if (sat) selectSatellite(sat);
        list.querySelectorAll('.sat-list-item').forEach(i => i.classList.remove('selected'));
        item.classList.add('selected');
      });
    });
  }

  function selectSatellite(sat) {
    const panel = el('selected-sat-panel');
    if (!panel) return;
    panel.style.display = 'block';
    el('sel-sat-name').textContent = sat.name;
    el('sel-altitude').textContent = sat.alt.toLocaleString() + ' km';
    el('sel-velocity').textContent = sat.vel + ' km/s';
    el('sel-incl').textContent = sat.incl + '°';
    el('sel-period').textContent = sat.period + ' min';
    const pos = sat.type==='iss' ? getISSPosition() : {
      lat: (Math.random()-0.5)*sat.incl*2,
      lon: (Math.random()-0.5)*360
    };
    el('sel-lat').textContent = fmt(pos.lat, 2) + '°';
    el('sel-lon').textContent = fmt(pos.lon, 2) + '°';
  }

  // ─── Satellite Table ──────────────────────────────────────────
  function renderSatTable(sats) {
    const tbody = el('sat-table-body');
    if (!tbody) return;
    tbody.innerHTML = sats.map(sat => `
      <tr>
        <td style="color:${satTypeColor(sat.type)};font-weight:600;">${sat.name}</td>
        <td>${sat.norad}</td>
        <td><span style="padding:2px 8px;border-radius:4px;background:${sat.agency==='ISRO'?'rgba(255,136,0,0.12)':'rgba(255,255,255,0.06)'};color:${sat.agency==='ISRO'?'#FF8800':'#8899aa'};font-size:10px;font-weight:${sat.agency==='ISRO'?700:400};">${sat.agency}</span></td>
        <td><span style="padding:2px 8px;border-radius:4px;background:rgba(255,255,255,0.05);font-size:10px;">${sat.orbit}</span></td>
        <td>${sat.alt.toLocaleString()}</td>
        <td>${sat.vel}</td>
        <td>${sat.incl}°</td>
        <td><span class="sat-status ${sat.status}">${sat.status.toUpperCase()}</span></td>
      </tr>
    `).join('');

    const isroCount = sats.filter(s => s.agency==='ISRO').length;
    el('total-sats').textContent = sats.length;
    el('leo-count').textContent  = isroCount;
    el('geo-count').textContent  = sats.filter(s => s.orbit==='GEO').length;
  }

  // ─── Filters & Search ─────────────────────────────────────────
  function setupFilters() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        const filtered = currentFilter==='all' ? SATELLITES : SATELLITES.filter(s=>s.type===currentFilter);
        renderSatList(filtered);
      });
    });
  }

  function setupSearch() {
    const input = el('sat-search');
    if (!input) return;
    input.addEventListener('input', () => {
      const q = input.value.toLowerCase();
      renderSatList(SATELLITES.filter(s => s.name.toLowerCase().includes(q) || String(s.norad).includes(q)));
    });
  }

  function updateLiveData() {
    if (issMarker) {
      const pos = getISSPosition();
      issMarker.setLatLng([pos.lat, pos.lon]);
    }
  }

  return { init, onActivate, SATELLITES, getISSPosition };
})();
