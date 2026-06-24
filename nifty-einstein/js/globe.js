/* ============================================================
   BHARATAKASH — GLOBE.JS  (v4 — World Group + Shader Fix)
   • Single worldGroup: Earth + satellites + rings rotate together
   • Fixed atmosphere GLSL (no more solid blue sphere)
   • Drag rotates everything in sync
   ============================================================ */

'use strict';

window.AstroGlobe = (() => {

  /* ─── State ────────────────────────────────────────────────── */
  let scene, camera, renderer;
  let worldGroup   = null;   // ← parent of everything except stars
  let earthMesh, cloudsMesh, atmosphere;
  let starField;
  let satellites3D = [];
  let orbitTrails  = [];
  let groundBeams  = [];
  let showOrbits   = true;
  let autoRotate   = true;
  let isDragging   = false;
  let lastMouse    = { x: 0, y: 0 };
  let rotX = 0.3, rotY = 0.5;
  let sunAngle     = 0;
  let tooltipEl    = null;
  let raycaster, mouse;
  let _startTime   = null;

  // Cached quaternion for satellite lookAt world-space conversion
  const _q    = new (typeof THREE !== 'undefined' ? THREE.Quaternion : Object)();
  const _euler = null; // initialised after THREE loads

  const R = 1.0;

  /* ─── Ground Stations ──────────────────────────────────────── */
  const GROUND_STATIONS = [
    { name: 'ISTRAC Byalalu',         lat: 13.02, lon: 77.57 },
    { name: 'Port Blair',             lat: 11.67, lon: 92.73 },
    { name: 'SDSC SHAR Sriharikota',  lat: 13.73, lon: 80.23 },
    { name: 'ISTRAC Thiruvananthapuram', lat: 8.52, lon: 76.94 },
  ];

  /* ─── Satellite Catalogue ──────────────────────────────────── */
  const SAT_DATA = [
    { name: 'CARTOSAT-3',      agency: 'ISRO', type: 'isro',    alt: 509,   incl: 97.5, color: '#FF8800', model: 'recon',    sz: 1.2 },
    { name: 'RISAT-2BR2',      agency: 'ISRO', type: 'isro',    alt: 556,   incl: 37.0, color: '#FF8800', model: 'recon',    sz: 1.1 },
    { name: 'ASTROSAT',        agency: 'ISRO', type: 'isro',    alt: 650,   incl: 6.0,  color: '#FF6600', model: 'science',  sz: 1.3 },
    { name: 'OCEANSAT-3',      agency: 'ISRO', type: 'isro',    alt: 742,   incl: 98.3, color: '#FF8800', model: 'earth_obs',sz: 1.1 },
    { name: 'RESOURCESAT-2A',  agency: 'ISRO', type: 'isro',    alt: 817,   incl: 98.7, color: '#FF8800', model: 'earth_obs',sz: 1.0 },
    { name: 'EOS-06',          agency: 'ISRO', type: 'isro',    alt: 742,   incl: 98.3, color: '#FF8800', model: 'earth_obs',sz: 1.0 },
    { name: 'INSAT-3DR',       agency: 'ISRO', type: 'weather', alt: 35786, incl: 0.05, color: '#FFD700', model: 'geo',      sz: 1.4 },
    { name: 'GSAT-30',         agency: 'ISRO', type: 'comms',   alt: 35786, incl: 0.1,  color: '#81C784', model: 'geo',      sz: 1.4 },
    { name: 'NAVIC-1 (IRNSS)', agency: 'ISRO', type: 'navic',   alt: 35786, incl: 29.0, color: '#FF6B6B', model: 'navic',    sz: 1.1 },
    { name: 'ISS (ZARYA)',     agency: 'Intl', type: 'iss',     alt: 408,   incl: 51.6, color: '#00FF88', model: 'iss',      sz: 2.2 },
    { name: 'STARLINK-3412',   agency: 'SpX',  type: 'starlink',alt: 550,   incl: 53.0, color: '#4FC3F7', model: 'flatsat',  sz: 0.7 },
    { name: 'STARLINK-3413',   agency: 'SpX',  type: 'starlink',alt: 551,   incl: 53.0, color: '#4FC3F7', model: 'flatsat',  sz: 0.7 },
    { name: 'STARLINK-3415',   agency: 'SpX',  type: 'starlink',alt: 548,   incl: 53.0, color: '#4FC3F7', model: 'flatsat',  sz: 0.7 },
    { name: 'GPS BIIF-1',      agency: 'USAF', type: 'gps',     alt: 20200, incl: 55.0, color: '#FF6B6B', model: 'gps',      sz: 1.1 },
    { name: 'GPS BIIF-2',      agency: 'USAF', type: 'gps',     alt: 20200, incl: 55.0, color: '#FF6B6B', model: 'gps',      sz: 1.1 },
    { name: 'HUBBLE (HST)',    agency: 'NASA', type: 'science',  alt: 537,   incl: 28.5, color: '#CE93D8', model: 'science',  sz: 1.5 },
  ];

  /* ══════════════════════════════════════════════════════════════
     GLSL SHADERS
  ══════════════════════════════════════════════════════════════ */

  // Atmosphere — edge-only Fresnel (clamped to avoid blue solid sphere)
  const ATM_VERT = `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      vNormal  = normalize(normalMatrix * normal);
      vec4 mv  = modelViewMatrix * vec4(position, 1.0);
      vViewDir = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `;
  const ATM_FRAG = `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    uniform vec3  glowColor;
    uniform float edgePow;
    void main() {
      // Edge-only rim: only bright at grazing angles
      float rim = 1.0 - max(0.0, dot(vNormal, vViewDir));
      float intensity = pow(rim, edgePow);
      gl_FragColor = vec4(glowColor, intensity * 0.8);
    }
  `;

  // Earth day/night GLSL
  const EARTH_VERT = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldNormal;
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const EARTH_FRAG = `
    uniform sampler2D dayTex;
    uniform sampler2D nightTex;
    uniform vec3 sunDir;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldNormal;
    void main() {
      vec4 day   = texture2D(dayTex,   vUv);
      vec4 night = texture2D(nightTex, vUv) * 0.85;
      float sun  = dot(vWorldNormal, normalize(sunDir));
      float blend = smoothstep(-0.10, 0.20, sun);
      vec4 col = mix(night, day, blend);
      float rim = pow(1.0 - max(0.0, dot(vNormal, vec3(0.0,0.0,1.0))), 4.0);
      col.rgb += vec3(0.1, 0.28, 0.75) * rim * 0.22;
      gl_FragColor = col;
    }
  `;

  // India pulse glow
  const INDIA_VERT = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `;
  const INDIA_FRAG = `
    varying vec2 vUv;
    uniform float time;
    void main() {
      vec2 center = vec2(0.717, 0.389);
      float dist  = distance(vUv, center);
      float glow  = smoothstep(0.055, 0.0, dist);
      float pulse = 0.72 + 0.28 * sin(time * 1.8);
      gl_FragColor = vec4(1.0, 0.533, 0.0, glow * pulse * 0.58);
    }
  `;

  /* ══════════════════════════════════════════════════════════════
     INIT
  ══════════════════════════════════════════════════════════════ */
  function init() {
    const container = document.getElementById('globe-container');
    const canvas    = document.getElementById('globe-canvas');
    if (!container || !canvas) { setTimeout(init, 300); return; }

    if (typeof THREE === 'undefined') {
      console.warn('[Globe] THREE not ready, retrying…');
      setTimeout(init, 400);
      return;
    }
    if (container.clientWidth < 10 || container.clientHeight < 10) {
      setTimeout(init, 250);
      return;
    }

    setupRenderer(container, canvas);
    setupCamera(container);

    scene      = new THREE.Scene();
    worldGroup = new THREE.Group();   // ← single rotation hub
    scene.add(worldGroup);

    // Lights go in scene (not worldGroup) so they stay fixed relative to camera
    scene.add(new THREE.AmbientLight(0x112244, 0.5));
    const sun = new THREE.DirectionalLight(0xfff8e7, 3.2);
    sun.position.set(5, 2, 5);
    scene.add(sun);

    buildStarField();       // scene (stars stay fixed)
    buildEarth();           // → worldGroup
    buildClouds();          // → worldGroup
    buildAtmosphere();      // → worldGroup
    buildIndiaGlow();       // → worldGroup
    buildSatellites();      // → worldGroup
    buildGroundStations();  // → worldGroup

    setupControls(canvas);
    setupRaycaster();
    createTooltip();
    animate();

    const tc = document.getElementById('tracked-count');
    if (tc) tc.textContent = SAT_DATA.length;
  }

  /* ─── Renderer ─────────────────────────────────────────────── */
  function setupRenderer(container, canvas) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    new ResizeObserver(() => {
      if (!renderer || !camera) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    }).observe(container);
  }

  /* ─── Camera ───────────────────────────────────────────────── */
  function setupCamera(container) {
    camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.01, 5000);
    camera.position.set(0, 0, 2.9);
  }

  /* ─── Stars (in scene — not worldGroup, so they don't drag) ── */
  function buildStarField() {
    const count = 8000;
    const pos   = new Float32Array(count * 3);
    const col   = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 900 + Math.random() * 100;
      const θ = Math.random() * Math.PI * 2;
      const φ = Math.acos(2 * Math.random() - 1);
      pos[i*3]   = r * Math.sin(φ) * Math.cos(θ);
      pos[i*3+1] = r * Math.sin(φ) * Math.sin(θ);
      pos[i*3+2] = r * Math.cos(φ);
      const t    = Math.random();
      col[i*3]   = t > 0.85 ? 0.85 : 1.0;
      col[i*3+1] = t > 0.85 ? 0.90 : 1.0;
      col[i*3+2] = t > 0.85 ? 1.00 : 0.95;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color',    new THREE.BufferAttribute(col, 3));
    starField = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.9, vertexColors: true, transparent: true, opacity: 0.9, sizeAttenuation: false
    }));
    scene.add(starField);  // ← scene, not worldGroup
  }

  /* ─── Earth ────────────────────────────────────────────────── */
  let sunDirection  = new THREE.Vector3(5, 2, 5).normalize();
  let earthUniforms = null;
  let indiaUniforms = null;

  function makeProceduralDay() {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
    const ctx = cv.getContext('2d');
    const ocean = ctx.createLinearGradient(0,0,0,512);
    ocean.addColorStop(0,'#091527'); ocean.addColorStop(.5,'#0c2240'); ocean.addColorStop(1,'#091527');
    ctx.fillStyle = ocean; ctx.fillRect(0,0,1024,512);
    ctx.fillStyle = '#1a4a1a';
    [[235,145,95,75],[310,290,65,80],[468,120,80,65],[462,215,80,140],[560,120,200,130],[695,320,95,80]]
      .forEach(([x,y,rx,ry]) => { ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill(); });
    ctx.fillStyle = '#2a5520';
    ctx.beginPath(); ctx.ellipse(730,205,48,68,0.1,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#c8dde8'; ctx.fillRect(0,0,1024,44); ctx.fillRect(0,472,1024,40);
    return new THREE.CanvasTexture(cv);
  }
  function makeProceduralNight() {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#00000a'; ctx.fillRect(0,0,512,256);
    [[185,82],[195,92],[204,98],[255,88],[325,91],[354,97],[405,102],[422,97],[384,118],[272,102],[263,106]]
      .forEach(([x,y]) => {
        const g = ctx.createRadialGradient(x,y,0,x,y,9);
        g.addColorStop(0,'rgba(255,240,180,0.75)'); g.addColorStop(1,'transparent');
        ctx.fillStyle = g; ctx.fillRect(x-9,y-9,18,18);
      });
    return new THREE.CanvasTexture(cv);
  }

  function buildEarth() {
    const loader = new THREE.TextureLoader();
    loader.crossOrigin = 'anonymous';
    earthUniforms = {
      dayTex:   { value: makeProceduralDay()   },
      nightTex: { value: makeProceduralNight() },
      sunDir:   { value: sunDirection }
    };
    earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(R, 128, 128),
      new THREE.ShaderMaterial({ uniforms: earthUniforms, vertexShader: EARTH_VERT, fragmentShader: EARTH_FRAG })
    );
    worldGroup.add(earthMesh);  // ← worldGroup

    loader.load('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg',
      tex => { if (earthUniforms) { tex.anisotropy = 4; earthUniforms.dayTex.value = tex; } }, undefined, () => {});
    loader.load('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg',
      tex => { if (earthUniforms) { tex.anisotropy = 4; earthUniforms.nightTex.value = tex; } }, undefined, () => {});
    loader.load('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-water.png',
      tex => {
        worldGroup.add(new THREE.Mesh(
          new THREE.SphereGeometry(R+0.001, 64, 64),
          new THREE.MeshPhongMaterial({ map: tex, transparent: true, opacity: 0.05, specular: 0x3377bb, shininess: 90, blending: THREE.AdditiveBlending, depthWrite: false })
        ));
      }, undefined, () => {});
  }

  function buildClouds() {
    const loader = new THREE.TextureLoader(); loader.crossOrigin = 'anonymous';
    const cloudMat = new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.40, depthWrite: false, blending: THREE.NormalBlending });
    cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(R+0.012, 64, 64), cloudMat);
    worldGroup.add(cloudsMesh);  // ← worldGroup
    loader.load('https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-clouds.png',
      tex => { cloudMat.map = tex; cloudMat.needsUpdate = true; }, undefined, () => {});
  }

  function buildAtmosphere() {
    // Inner glow — rim only (FIXED shader, no solid blue sphere)
    atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(R + 0.04, 64, 64),
      new THREE.ShaderMaterial({
        uniforms: {
          glowColor: { value: new THREE.Color(0x3388ff) },
          edgePow:   { value: 5.0 }
        },
        vertexShader: ATM_VERT, fragmentShader: ATM_FRAG,
        side: THREE.FrontSide, blending: THREE.AdditiveBlending,
        transparent: true, depthWrite: false
      })
    );
    worldGroup.add(atmosphere);  // ← worldGroup

    // Saffron equatorial ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(R+0.002, 0.0025, 8, 256),
      new THREE.MeshBasicMaterial({ color: 0xFF8800, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring.rotation.x = Math.PI / 2;
    worldGroup.add(ring);  // ← worldGroup
  }

  function buildIndiaGlow() {
    indiaUniforms = { time: { value: 0.0 } };
    worldGroup.add(new THREE.Mesh(
      new THREE.SphereGeometry(R+0.003, 64, 64),
      new THREE.ShaderMaterial({
        uniforms: indiaUniforms,
        vertexShader: INDIA_VERT, fragmentShader: INDIA_FRAG,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      })
    ));
  }

  /* ─── Satellite 3D Models ──────────────────────────────────── */
  function makeSatModel(type, color, scale) {
    const g   = new THREE.Group();
    const c   = new THREE.Color(color);
    const s   = scale * 0.003;
    const bodyMat  = new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: 0.12, shininess: 55 });
    const panelMat = new THREE.MeshPhongMaterial({ color: 0x1a2a6c, emissive: 0x0011aa, emissiveIntensity: 0.28, shininess: 90 });
    const metalMat = new THREE.MeshPhongMaterial({ color: 0xcccccc, emissive: 0x222222, emissiveIntensity: 0.1,  shininess: 120 });

    if (type === 'iss') {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s*7,s*.38,s*.38), metalMat));
      [-2.7,-1.3,1.3,2.7].forEach(x => [-1,1].forEach(z => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(s*1.1,s*.04,s*1.7), panelMat);
        p.position.set(x*s,0,z*s*1.1); g.add(p);
      }));
      const h = new THREE.Mesh(new THREE.CylinderGeometry(s*.5,s*.5,s*2,12), bodyMat);
      h.rotation.z = Math.PI/2; g.add(h);
    } else if (type === 'geo') {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s*1.3,s*2,s*1.3), bodyMat));
      [-1,1].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(s*3.6,s*.05,s*1.4), panelMat); p.position.x=x*s*2.5; g.add(p); });
      const d = new THREE.Mesh(new THREE.CylinderGeometry(s*.75,s*.08,s*.45,20,1,true), metalMat);
      d.position.set(0,s*1.2,0); d.rotation.x=-Math.PI/7; g.add(d);
    } else if (type === 'flatsat') {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s*1.4,s*.18,s*.75), bodyMat));
      const p = new THREE.Mesh(new THREE.BoxGeometry(s*4,s*.04,s*1.05), panelMat);
      p.position.y=s*.12; g.add(p);
    } else if (type === 'science') {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(s*.55,s*.55,s*2.5,16), bodyMat); g.add(t);
      [-1,1].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(s*2.2,s*.05,s*.65), panelMat); p.position.x=x*s*1.6; g.add(p); });
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(s*.57,s*.28,s*.38,16,1,true), metalMat).translateY(s*1.44));
    } else if (type === 'recon' || type === 'earth_obs') {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s*1.2,s*1.2,s*1.2), bodyMat));
      [-1,1].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(s*2.9,s*.05,s*1), panelMat); p.position.x=x*s*2.05; g.add(p); });
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(s*.28,s*.38,s*.5,16), metalMat).translateY(-s*.85));
    } else if (type === 'navic' || type === 'gps') {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s*1,s*1.8,s*1), bodyMat));
      [-1,1].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(s*3.4,s*.05,s*1.3), panelMat); p.position.x=x*s*2.2; g.add(p); });
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(s*.05,s*.05,s*.9,8), metalMat).translateY(s*1.35));
      g.add(new THREE.Mesh(new THREE.SphereGeometry(s*.12,8,8), metalMat).translateY(s*1.85));
    } else {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s,s,s), bodyMat));
      [-1,1].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(s*2.5,s*.05,s*.9), panelMat); p.position.x=x*s*1.75; g.add(p); });
    }

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending }));
    glow.scale.set(s*11,s*11,1); g.add(glow);
    g.add(new THREE.PointLight(c, 0.35, s*14));
    return g;
  }

  function buildSatellites() {
    SAT_DATA.forEach((sat, i) => {
      const altNorm = (R*6371 + sat.alt) / 6371;
      const incl    = sat.incl * Math.PI / 180;
      const raan    = (i / SAT_DATA.length) * Math.PI*2 + Math.random()*0.9;
      const phase   = Math.random() * Math.PI*2;
      const period  = (2*Math.PI * Math.sqrt(Math.pow(6371+sat.alt, 3) / 398600.4418)) / 60;

      const group = makeSatModel(sat.model, sat.color, sat.sz);
      worldGroup.add(group);  // ← worldGroup: rotates with Earth drag

      if (showOrbits) {
        const trail = buildOrbitRing(altNorm, incl, raan, sat.color, sat.alt > 10000);
        orbitTrails.push(trail);
        worldGroup.add(trail);  // ← worldGroup
      }
      satellites3D.push({ group, altNorm, incl, raan, phase, period, data: sat });
    });
  }

  function buildOrbitRing(altNorm, incl, raan, color, isGEO) {
    const steps = isGEO ? 180 : 360;
    const pts   = [];
    for (let i = 0; i <= steps; i++) {
      const a = (i/steps)*Math.PI*2;
      const x0 = altNorm*Math.cos(a), y0 = altNorm*Math.sin(a);
      const yi = y0*Math.cos(incl), zi = y0*Math.sin(incl);
      const xr = x0*Math.cos(raan) - yi*Math.sin(raan);
      const yr = x0*Math.sin(raan) + yi*Math.cos(raan);
      pts.push(new THREE.Vector3(xr, zi, yr));
    }
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: isGEO ? 0.07 : 0.15, blending: THREE.AdditiveBlending })
    );
  }

  /* ─── Ground Stations ──────────────────────────────────────── */
  function latLonToVec3(lat, lon, r) {
    const phi = (90-lat)*Math.PI/180;
    const the = (lon+180)*Math.PI/180;
    return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(the), r*Math.cos(phi), r*Math.sin(phi)*Math.sin(the));
  }

  function buildGroundStations() {
    GROUND_STATIONS.forEach(gs => {
      const pos = latLonToVec3(gs.lat, gs.lon, R+0.001);
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.006, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xFF8800, blending: THREE.AdditiveBlending })
      );
      dot.position.copy(pos);
      worldGroup.add(dot);  // ← worldGroup

      const dir  = pos.clone().normalize();
      const beam = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([pos.clone(), pos.clone().add(dir.multiplyScalar(0.11))]),
        new THREE.LineBasicMaterial({ color: 0xFF8800, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending })
      );
      worldGroup.add(beam);  // ← worldGroup
      groundBeams.push({ dot, beam });
    });
  }

  /* ══════════════════════════════════════════════════════════════
     ANIMATION LOOP
  ══════════════════════════════════════════════════════════════ */
  function animate() {
    requestAnimationFrame(animate);
    if (!_startTime) _startTime = performance.now();
    const t = (performance.now() - _startTime) * 0.001;

    // ── Rotate the whole world group ──────────────────────────
    if (autoRotate) rotY += 0.0007;
    worldGroup.rotation.set(rotX, rotY, 0);
    worldGroup.updateMatrixWorld(true);  // ensure matrixWorld is current for lookAt

    // Clouds drift slightly faster than Earth
    if (cloudsMesh) cloudsMesh.rotation.y = t * 0.00018;

    // Sun direction (world space — Earth shader uses worldNormal so this stays correct)
    sunAngle += 0.0003;
    sunDirection.set(Math.cos(sunAngle)*5, 2, Math.sin(sunAngle)*5).normalize();
    if (earthUniforms) earthUniforms.sunDir.value.copy(sunDirection);

    // India glow pulse
    if (indiaUniforms) indiaUniforms.time.value = t;

    // Stars slow drift
    if (starField) starField.rotation.y = t * 0.000022;

    // ── Satellite orbital mechanics ───────────────────────────
    satellites3D.forEach(sat => {
      const angle = (t / (sat.period*60)) * Math.PI*2 + sat.phase;
      const x0 = sat.altNorm*Math.cos(angle), y0 = sat.altNorm*Math.sin(angle);
      const yi = y0*Math.cos(sat.incl), zi = y0*Math.sin(sat.incl);
      const xr = x0*Math.cos(sat.raan) - yi*Math.sin(sat.raan);
      const yr = x0*Math.sin(sat.raan) + yi*Math.cos(sat.raan);
      sat.group.position.set(xr, zi, yr);  // local space within worldGroup ✓

      // Orient along velocity — convert next-position to world space for lookAt
      const a2 = angle + 0.01;
      const nx = sat.altNorm*Math.cos(a2)*Math.cos(sat.raan) - sat.altNorm*Math.sin(a2)*Math.cos(sat.incl)*Math.sin(sat.raan);
      const ny = sat.altNorm*Math.sin(a2)*Math.sin(sat.incl);
      const nz = sat.altNorm*Math.cos(a2)*Math.sin(sat.raan) + sat.altNorm*Math.sin(a2)*Math.cos(sat.incl)*Math.cos(sat.raan);
      const nextWorld = new THREE.Vector3(nx, ny, nz).applyMatrix4(worldGroup.matrixWorld);
      sat.group.lookAt(nextWorld);
    });

    // Ground beam pulse
    groundBeams.forEach((gs, i) => {
      if (gs.beam && gs.beam.material) {
        gs.beam.material.opacity = 0.25 + 0.22*Math.sin(t*2 + i*1.4);
      }
    });

    if (renderer && scene && camera) renderer.render(scene, camera);
  }

  /* ══════════════════════════════════════════════════════════════
     CONTROLS — drag rotates worldGroup (so everything moves together)
  ══════════════════════════════════════════════════════════════ */
  function setupControls(canvas) {
    canvas.addEventListener('mousedown', e => {
      isDragging = true; autoRotate = false;
      lastMouse  = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mousemove', e => {
      if (!isDragging) return;
      rotY += (e.clientX - lastMouse.x) * 0.004;
      rotX  = Math.max(-1.3, Math.min(1.3, rotX + (e.clientY - lastMouse.y)*0.004));
      lastMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mouseup', () => {
      isDragging = false; setTimeout(() => { autoRotate = true; }, 4000);
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      camera.position.z = Math.max(1.4, Math.min(6.5, camera.position.z + e.deltaY*0.003));
    }, { passive: false });

    // Touch
    let lt = null;
    canvas.addEventListener('touchstart', e => { lt = e.touches[0]; autoRotate = false; });
    canvas.addEventListener('touchmove',  e => {
      if (!lt) return;
      rotY += (e.touches[0].clientX - lt.clientX)*0.004;
      rotX  = Math.max(-1.3, Math.min(1.3, rotX + (e.touches[0].clientY - lt.clientY)*0.004));
      lt = e.touches[0];
    });
    canvas.addEventListener('touchend', () => { lt = null; setTimeout(() => { autoRotate = true; }, 4000); });

    // Buttons
    document.getElementById('ctrl-reset')?.addEventListener('click', () => {
      rotX = 0.3; rotY = 0.5; camera.position.z = 2.9; autoRotate = true;
    });
    document.getElementById('ctrl-orbits')?.addEventListener('click', function () {
      showOrbits = !showOrbits;
      orbitTrails.forEach(l => { l.visible = showOrbits; });
      this.classList.toggle('active-ctrl', showOrbits);
    });
    document.getElementById('ctrl-iss')?.addEventListener('click', () => {
      camera.position.z = 1.65; autoRotate = false;
      setTimeout(() => { autoRotate = true; }, 8000);
    });
    document.getElementById('ctrl-gps')?.addEventListener('click', () => {
      rotY = -1.37; rotX = -0.36; camera.position.z = 2.2; autoRotate = false;
      setTimeout(() => { autoRotate = true; }, 6000);
    });
    document.getElementById('ctrl-starlink')?.addEventListener('click', () => {
      camera.position.z = 4.2; setTimeout(() => { autoRotate = true; }, 6000);
    });
  }

  /* ─── Hover Tooltips ───────────────────────────────────────── */
  function setupRaycaster() {
    raycaster = new THREE.Raycaster();
    mouse     = new THREE.Vector2();
    document.getElementById('globe-canvas')?.addEventListener('mousemove', e => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x =  (e.clientX - rect.left) / rect.width  * 2 - 1;
      mouse.y = -(e.clientY - rect.top)  / rect.height * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      let best = null, bestD = 0.07;
      satellites3D.forEach(sat => {
        const d = raycaster.ray.distanceToPoint(sat.group.getWorldPosition(new THREE.Vector3()));
        if (d < bestD) { best = sat; bestD = d; }
      });
      if (best && tooltipEl) {
        const d = best.data;
        tooltipEl.innerHTML = `
          <div style="font-family:'Orbitron',monospace;font-size:11px;color:#FF8800;margin-bottom:5px;letter-spacing:1px;">${d.name}</div>
          <div style="font-size:10px;line-height:1.9;color:#9399bb;">
            Agency: <b style="color:#f0eefc;">${d.agency}</b><br>
            Orbit: <b style="color:#00ff88;">${d.alt > 10000 ? 'GEO' : 'LEO'} · ${d.alt.toLocaleString()} km</b><br>
            Incl: <b style="color:#4fc3f7;">${d.incl}°</b><br>
            Type: <b style="color:#ce93d8;">${d.type.toUpperCase()}</b>
          </div>`;
        tooltipEl.style.left = (e.clientX+16)+'px';
        tooltipEl.style.top  = (e.clientY-12)+'px';
        tooltipEl.style.display = 'block';
      } else if (tooltipEl) { tooltipEl.style.display = 'none'; }
    });
    document.getElementById('globe-canvas')?.addEventListener('mouseleave', () => {
      if (tooltipEl) tooltipEl.style.display = 'none';
    });
  }

  function createTooltip() {
    tooltipEl = document.createElement('div');
    tooltipEl.style.cssText = 'position:fixed;display:none;z-index:9999;background:rgba(5,3,16,0.97);border:1px solid rgba(255,136,0,0.45);border-radius:10px;padding:11px 15px;pointer-events:none;backdrop-filter:blur(12px);box-shadow:0 0 24px rgba(255,136,0,0.18),0 8px 32px rgba(0,0,0,0.5);min-width:165px;';
    document.body.appendChild(tooltipEl);
  }

  function onActivate() { /* continuous */ }

  return { init, onActivate, SAT_DATA };
})();
