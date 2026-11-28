// ============================================================
//  SHOCKWAVE AI — 3D Country Satellite Extrusion (country-extrude.js)
//  - UV-mapped satellite top surface (earth-day.jpg)
//  - Dark earthy vertical side walls + soft drop shadow
//  - Warm golden-amber glowing perimeter border
//  - Dimming overlay on surrounding globe
//  - 60fps vertex-morph animation (0 -> raised altitude)
// ============================================================

const COUNTRY_META = {
  'China': {
    flag: '🇨🇳', capital: 'BEIJING', population: '1,411,750,000', area: '9,596,961 km²',
    hubs: [
      { code:'BJ', name:'Beijing',  lat:39.9042, lng:116.4074 },
      { code:'SH', name:'Shanghai', lat:31.2304, lng:121.4737 },
      { code:'WH', name:'Wuhan',    lat:30.5928, lng:114.3055 },
    ]
  },
  'India': {
    flag: '🇮🇳', capital: 'NEW DELHI', population: '1,428,627,663', area: '3,287,263 km²',
    hubs: [
      { code:'DEL', name:'New Delhi', lat:28.6139, lng:77.2090 },
      { code:'BOM', name:'Mumbai',    lat:19.0760, lng:72.8777 },
      { code:'BLR', name:'Bengaluru', lat:12.9716, lng:77.5946 },
    ]
  },
  'United States of America': {
    flag: '🇺🇸', capital: 'WASHINGTON, D.C.', population: '334,914,895', area: '9,833,520 km²',
    hubs: [
      { code:'NYC', name:'New York',      lat:40.7128, lng:-74.0060 },
      { code:'SF',  name:'Silicon Valley',lat:37.3861, lng:-122.0839 },
      { code:'AUS', name:'Austin',        lat:30.2672, lng:-97.7431 },
    ]
  },
  'United Kingdom': {
    flag: '🇬🇧', capital: 'LONDON', population: '67,736,802', area: '242,495 km²',
    hubs: [
      { code:'LON', name:'London',    lat:51.5074, lng:-0.1278 },
      { code:'CAM', name:'Cambridge', lat:52.2053, lng:0.1218 },
    ]
  },
  'Germany': {
    flag: '🇩🇪', capital: 'BERLIN', population: '84,482,267', area: '357,592 km²',
    hubs: [
      { code:'BER', name:'Berlin',  lat:52.5200, lng:13.4050 },
      { code:'MUC', name:'Munich',  lat:48.1351, lng:11.5820 },
      { code:'FRA', name:'Frankfurt',lat:50.1109, lng:8.6821 },
    ]
  },
  'Japan': {
    flag: '🇯🇵', capital: 'TOKYO', population: '124,516,650', area: '377,975 km²',
    hubs: [
      { code:'TYO', name:'Tokyo',  lat:35.6762, lng:139.6503 },
      { code:'KYO', name:'Kyoto',  lat:35.0116, lng:135.7681 },
    ]
  },
  'France': {
    flag: '🇫🇷', capital: 'PARIS', population: '68,170,228', area: '551,695 km²',
    hubs: [
      { code:'PAR', name:'Paris', lat:48.8566, lng:2.3522 },
      { code:'LYO', name:'Lyon',  lat:45.7640, lng:4.8357 },
    ]
  },
  'South Korea': {
    flag: '🇰🇷', capital: 'SEOUL', population: '51,712,619', area: '100,210 km²',
    hubs: [
      { code:'SEL', name:'Seoul', lat:37.5665, lng:126.9780 },
      { code:'BUS', name:'Busan', lat:35.1796, lng:129.0756 },
    ]
  },
  'Canada': {
    flag: '🇨🇦', capital: 'OTTAWA', population: '40,097,761', area: '9,984,670 km²',
    hubs: [
      { code:'TOR', name:'Toronto', lat:43.6532, lng:-79.3832 },
      { code:'CAL', name:'Calgary', lat:51.0447, lng:-114.0719 },
    ]
  },
  'Australia': {
    flag: '🇦🇺', capital: 'CANBERRA', population: '26,638,544', area: '7,692,024 km²',
    hubs: [
      { code:'SYD', name:'Sydney',    lat:-33.8688, lng:151.2093 },
      { code:'MEL', name:'Melbourne', lat:-37.8136, lng:144.9631 },
    ]
  },
  'Switzerland': {
    flag: '🇨🇭', capital: 'BERN', population: '8,849,852', area: '41,285 km²',
    hubs: [
      { code:'BSL', name:'Basel', lat:47.5596, lng:7.5886 },
      { code:'ZRH', name:'Zurich',lat:47.3769, lng:8.5417 },
    ]
  },
};

// Map GeoJSON country names to our COMPANIES country field
const GEO_TO_COMPANY_COUNTRY = {
  'United States of America': 'USA',
  'United Kingdom': 'UK',
  'South Korea': 'S.Korea',
};

const COUNTRY_ISO_FALLBACK = {
  'France': 'fr',
  'Norway': 'no',
  'Taiwan': 'tw',
  'Kosovo': 'xk',
  'Somaliland': 'so',
};

function getCountryFlagUrl(geoName, props) {
  let iso = (props?.ISO_A2 || '').toLowerCase();
  if (!iso || iso === '-99') iso = (props?.ISO_A2_EH || '').toLowerCase();
  if (!iso || iso === '-99') iso = COUNTRY_ISO_FALLBACK[geoName] || '';
  if (!iso || iso.length !== 2) return '';
  return `https://flagcdn.com/w80/${iso}.png`;
}

class CountryExtruder {
  constructor(globeInstance) {
    this.globe        = globeInstance;
    this.scene        = globeInstance.scene();
    this.group        = null;
    this.dimSphere    = null;
    this.satTexture   = null;
    this.animId       = null;
    this.progress     = 0;
    this.morphTargets = [];
    this.borderMats   = [];
    this.shadowMat    = null;
    this.targetAlt    = 0.068;
    this.loadTexture();
    this.initDimSphere();
  }

  loadTexture() {
    if (!window.THREE) return;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    this.satTexture = loader.load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg', tex => {
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      tex.needsUpdate = true;
    });
  }

  initDimSphere() {
    if (!window.THREE) return;
    // High segment count (96x64) and radius 100.45 prevents any Z-fighting / diamond artifacts
    const geo = new THREE.SphereGeometry(100.45, 96, 64);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x040712,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.dimSphere = new THREE.Mesh(geo, mat);
    this.dimSphere.renderOrder = 1;
    this.dimSphere.visible = false;
    this.scene.add(this.dimSphere);
  }

  /* ── Subdivide large triangles so top cap hugs Earth curvature ─ */
  subdivideTriangles(pts2D, indices, maxDeg = 4.2) {
    const outPts = pts2D.slice();
    let tris = indices;

    for (let pass = 0; pass < 2; pass++) {
      const nextTris = [];
      const midCache = new Map();
      const getMid = (i, j) => {
        const key = i < j ? `${i}_${j}` : `${j}_${i}`;
        if (midCache.has(key)) return midCache.get(key);
        const a = outPts[i], b = outPts[j];
        const idx = outPts.length;
        outPts.push({ x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 });
        midCache.set(key, idx);
        return idx;
      };

      for (let t = 0; t < tris.length; t++) {
        const [a, b, c] = tris[t];
        const pa = outPts[a], pb = outPts[b], pc = outPts[c];
        const d1 = Math.hypot(pa.x - pb.x, pa.y - pb.y);
        const d2 = Math.hypot(pb.x - pc.x, pb.y - pc.y);
        const d3 = Math.hypot(pc.x - pa.x, pc.y - pa.y);
        if (Math.max(d1, d2, d3) > maxDeg) {
          const ab = getMid(a, b), bc = getMid(b, c), ca = getMid(c, a);
          nextTris.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
        } else {
          nextTris.push([a, b, c]);
        }
      }
      tris = nextTris;
    }
    return { pts: outPts, tris };
  }

  /* ── Build 3D extruded mesh for a GeoJSON Feature ────────────── */
  extrudeCountry(feature) {
    if (!window.THREE) return;
    this.clearImmediate();

    const THREE = window.THREE;
    this.group = new THREE.Group();
    this.morphTargets = [];
    this.borderMats = [];

    const geom = feature.geometry;
    const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;

    // Top UV-mapped satellite material (unaffected by scene lights so it matches realistic imagery)
    const topMat = new THREE.MeshBasicMaterial({
      map: this.satTexture,
      side: THREE.DoubleSide,
    });

    // Earthy dark terrain side wall material with pre-shaded vertex colors (no extra scene lights!)
    const sideMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });

    // Soft drop shadow material
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Golden-amber border materials
    const rimCoreMat = new THREE.LineBasicMaterial({
      color: 0xFFD27D,
      transparent: true,
      opacity: 0,
    });
    const rimGlowMat = new THREE.LineBasicMaterial({
      color: 0xFF9F1C,
      transparent: true,
      opacity: 0,
    });
    this.borderMats.push(rimCoreMat, rimGlowMat);

    const topPositionsBase = [];
    const topPositionsRaised = [];
    const topUVs = [];
    const shadowPositions = [];
    const sideBase = [];
    const sideRaised = [];
    const sideColors = [];
    const lightDir = new THREE.Vector3(0.55, 0.65, 0.52).normalize();

    polys.forEach(rings => {
      const outer = rings[0];
      if (!outer || outer.length < 3) return;

      // Convert to Vector2(lng, lat)
      const contour = outer.map(([lng, lat]) => new THREE.Vector2(lng, lat));
      const holes = rings.slice(1).map(r => r.map(([lng, lat]) => new THREE.Vector2(lng, lat)));

      // Triangulate
      let faces;
      try {
        faces = THREE.ShapeUtils.triangulateShape(contour, holes);
      } catch {
        return;
      }
      if (!faces || !faces.length) return;

      const flatPts = contour.concat(...holes);
      const { pts, tris } = this.subdivideTriangles(flatPts, faces, 4.0);

      // Top cap + drop shadow vertices (placed above dimSphere at R=100.45)
      tris.forEach(([ia, ib, ic]) => {
        [ia, ib, ic].forEach(idx => {
          const { x: lng, y: lat } = pts[idx];
          const b = this.globe.getCoords(lat, lng, 0.0065);
          const r = this.globe.getCoords(lat, lng, this.targetAlt);
          const s = this.globe.getCoords(lat - 0.6, lng + 0.6, 0.0055);

          topPositionsBase.push(b.x, b.y, b.z);
          topPositionsRaised.push(r.x, r.y, r.z);
          topUVs.push((lng + 180) / 360, (lat + 90) / 180);
          shadowPositions.push(s.x, s.y, s.z);
        });
      });

      // Side walls along outer ring + holes
      rings.forEach(ring => {
        for (let i = 0; i < ring.length - 1; i++) {
          const [lng1, lat1] = ring[i];
          const [lng2, lat2] = ring[i + 1];

          const b1 = this.globe.getCoords(lat1, lng1, 0.0048);
          const b2 = this.globe.getCoords(lat2, lng2, 0.0048);
          const r1 = this.globe.getCoords(lat1, lng1, this.targetAlt);
          const r2 = this.globe.getCoords(lat2, lng2, this.targetAlt);

          // Outward side normal for earthy directional shading
          const vA = new THREE.Vector3(b2.x - b1.x, b2.y - b1.y, b2.z - b1.z);
          const vB = new THREE.Vector3(r1.x - b1.x, r1.y - b1.y, r1.z - b1.z);
          const n  = new THREE.Vector3().crossVectors(vA, vB).normalize();
          const shade = 0.5 + 0.5 * Math.max(0, n.dot(lightDir));

          // Earthy brown-slate gradient: darker at base, warmer at top
          const cTop  = [0.36 * shade, 0.27 * shade, 0.18 * shade];
          const cBase = [0.14 * shade, 0.10 * shade, 0.07 * shade];

          const pushTri = (p1, p2, p3, q1, q2, q3, col1, col2, col3) => {
            sideBase.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
            sideRaised.push(q1.x, q1.y, q1.z, q2.x, q2.y, q2.z, q3.x, q3.y, q3.z);
            sideColors.push(...col1, ...col2, ...col3);
          };
          pushTri(b1, b2, r2, b1, b2, r2, cBase, cBase, cTop);
          pushTri(b1, r2, r1, b1, r2, r1, cBase, cTop, cTop);
        }
      });

      // Golden glowing border lines (core + outer glow)
      const borderBase   = [];
      const borderRaised = [];
      const glowBase     = [];
      const glowRaised   = [];
      outer.forEach(([lng, lat]) => {
        const b  = this.globe.getCoords(lat, lng, 0.007);
        const r  = this.globe.getCoords(lat, lng, this.targetAlt + 0.0025);
        const gb = this.globe.getCoords(lat, lng, 0.007);
        const gr = this.globe.getCoords(lat, lng, this.targetAlt + 0.004);
        borderBase.push(b.x, b.y, b.z);
        borderRaised.push(r.x, r.y, r.z);
        glowBase.push(gb.x, gb.y, gb.z);
        glowRaised.push(gr.x, gr.y, gr.z);
      });

      const mkLine = (bArr, rArr, mat, order) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(bArr.slice(), 3));
        const line = new THREE.Line(geo, mat);
        line.renderOrder = order;
        this.group.add(line);
        this.morphTargets.push({ attr: geo.attributes.position, base: new Float32Array(bArr), raised: new Float32Array(rArr) });
      };
      mkLine(borderBase, borderRaised, rimCoreMat, 4);
      mkLine(glowBase, glowRaised, rimGlowMat, 4);
    });

    // Build top mesh
    if (topPositionsBase.length) {
      const topGeo = new THREE.BufferGeometry();
      topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPositionsBase.slice(), 3));
      topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUVs, 2));
      topGeo.computeVertexNormals();
      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.renderOrder = 3;
      this.group.add(topMesh);
      this.morphTargets.push({
        attr: topGeo.attributes.position,
        base: new Float32Array(topPositionsBase),
        raised: new Float32Array(topPositionsRaised),
      });

      // Drop shadow mesh
      const shGeo = new THREE.BufferGeometry();
      shGeo.setAttribute('position', new THREE.Float32BufferAttribute(shadowPositions, 3));
      const shMesh = new THREE.Mesh(shGeo, this.shadowMat);
      shMesh.renderOrder = 2;
      this.group.add(shMesh);
    }

    // Build side walls mesh
    if (sideBase.length) {
      const sideGeo = new THREE.BufferGeometry();
      sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sideBase.slice(), 3));
      sideGeo.setAttribute('color', new THREE.Float32BufferAttribute(sideColors, 3));
      const sideMesh = new THREE.Mesh(sideGeo, sideMat);
      sideMesh.renderOrder = 3;
      this.group.add(sideMesh);
      this.morphTargets.push({
        attr: sideGeo.attributes.position,
        base: new Float32Array(sideBase),
        raised: new Float32Array(sideRaised),
      });
    }

    this.scene.add(this.group);
    if (this.dimSphere) this.dimSphere.visible = true;
    this.animateTo(1, 750);
  }

  /* ── Smooth 60fps morph animation (0 <-> 1) ───────────────────── */
  animateTo(target, duration = 650, onDone = null) {
    if (this.animId) cancelAnimationFrame(this.animId);
    const startVal = this.progress;
    const startTime = performance.now();

    const step = now => {
      const raw = Math.min((now - startTime) / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - raw, 3);
      const t = startVal + (target - startVal) * eased;
      this.progress = t;

      // Update vertex morphs
      for (let m = 0; m < this.morphTargets.length; m++) {
        const { attr, base, raised } = this.morphTargets[m];
        const arr = attr.array;
        for (let i = 0; i < arr.length; i++) {
          arr[i] = base[i] + (raised[i] - base[i]) * t;
        }
        attr.needsUpdate = true;
      }

      // Update glow, shadow & surrounding dim overlay
      if (this.borderMats[0]) this.borderMats[0].opacity = Math.min(1, t * 1.15);
      if (this.borderMats[1]) this.borderMats[1].opacity = t * 0.55;
      if (this.shadowMat)     this.shadowMat.opacity     = t * 0.48;
      if (this.dimSphere)     this.dimSphere.material.opacity = t * 0.46;

      if (raw < 1) {
        this.animId = requestAnimationFrame(step);
      } else {
        this.animId = null;
        if (onDone) onDone();
      }
    };
    this.animId = requestAnimationFrame(step);
  }

  lowerAndClear(onDone) {
    if (!this.group) { if (onDone) onDone(); return; }
    this.animateTo(0, 480, () => {
      this.clearImmediate();
      if (onDone) onDone();
    });
  }

  clearImmediate() {
    if (this.animId) { cancelAnimationFrame(this.animId); this.animId = null; }
    if (this.group) {
      this.group.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      this.scene.remove(this.group);
      this.group = null;
    }
    this.morphTargets = [];
    this.borderMats = [];
    this.progress = 0;
    if (this.dimSphere) {
      this.dimSphere.material.opacity = 0;
      this.dimSphere.visible = false;
    }
  }
}

window.CountryExtruder         = CountryExtruder;
window.COUNTRY_META            = COUNTRY_META;
window.GEO_TO_COMPANY_COUNTRY  = GEO_TO_COMPANY_COUNTRY;
window.getCountryFlagUrl       = getCountryFlagUrl;
