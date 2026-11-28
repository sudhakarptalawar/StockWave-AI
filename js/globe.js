// ============================================================
//  SHOCKWAVE AI — Interactive 3D Globe  v2  (globe.js)
//  - Logo-only pins (no text labels)
//  - Progressive zoom reveal (priority-based)
//  - Rotation stops on user interaction
//  - Day-side Earth texture
//  - 50+ companies incl. more India
// ============================================================

const COMPANIES = [
  // ── USA  priority 1 = show at any zoom, 2 = mid, 3 = close ──
  { id:'AAPL',  name:'Apple',          city:'Cupertino',     country:'USA', lat:37.3346, lng:-122.0090, sector:'Tech',      logo:'https://logo.clearbit.com/apple.com',                    sentiment:'positive', risk:0.20, priority:1 },
  { id:'MSFT',  name:'Microsoft',      city:'Redmond',       country:'USA', lat:47.6423, lng:-122.1391, sector:'Tech',      logo:'https://logo.clearbit.com/microsoft.com',                sentiment:'positive', risk:0.15, priority:1 },
  { id:'GOOGL', name:'Alphabet',       city:'Mountain View', country:'USA', lat:37.4220, lng:-122.0841, sector:'Tech',      logo:'https://logo.clearbit.com/google.com',                   sentiment:'neutral',  risk:0.30, priority:1 },
  { id:'AMZN',  name:'Amazon',         city:'Seattle',       country:'USA', lat:47.6204, lng:-122.3491, sector:'Commerce',  logo:'https://logo.clearbit.com/amazon.com',                   sentiment:'positive', risk:0.25, priority:1 },
  { id:'TSLA',  name:'Tesla',          city:'Austin',        country:'USA', lat:30.2277, lng:-97.7703,  sector:'Auto',      logo:'https://logo.clearbit.com/tesla.com',                    sentiment:'negative', risk:0.70, priority:1 },
  { id:'NVDA',  name:'NVIDIA',         city:'Santa Clara',   country:'USA', lat:37.3688, lng:-121.9630, sector:'Tech',      logo:'https://logo.clearbit.com/nvidia.com',                   sentiment:'positive', risk:0.20, priority:1 },
  { id:'META',  name:'Meta',           city:'Menlo Park',    country:'USA', lat:37.4847, lng:-122.1477, sector:'Social',    logo:'https://logo.clearbit.com/meta.com',                     sentiment:'negative', risk:0.60, priority:2 },
  { id:'JPM',   name:'JPMorgan',       city:'New York',      country:'USA', lat:40.7549, lng:-73.9840,  sector:'Finance',   logo:'https://logo.clearbit.com/jpmorganchase.com',            sentiment:'neutral',  risk:0.40, priority:2 },
  { id:'BAC',   name:'Bank of America',city:'Charlotte',     country:'USA', lat:35.2271, lng:-80.8431,  sector:'Finance',   logo:'https://logo.clearbit.com/bankofamerica.com',            sentiment:'neutral',  risk:0.45, priority:3 },
  { id:'GS',    name:'Goldman Sachs',  city:'New York',      country:'USA', lat:40.7148, lng:-74.0131,  sector:'Finance',   logo:'https://logo.clearbit.com/goldmansachs.com',             sentiment:'positive', risk:0.35, priority:3 },
  { id:'WMT',   name:'Walmart',        city:'Bentonville',   country:'USA', lat:36.3729, lng:-94.2088,  sector:'Retail',    logo:'https://logo.clearbit.com/walmart.com',                  sentiment:'neutral',  risk:0.30, priority:3 },
  { id:'PFE',   name:'Pfizer',         city:'New York',      country:'USA', lat:40.7580, lng:-73.9855,  sector:'Pharma',    logo:'https://logo.clearbit.com/pfizer.com',                   sentiment:'negative', risk:0.55, priority:2 },
  { id:'XOM',   name:'ExxonMobil',     city:'Irving',        country:'USA', lat:32.9029, lng:-97.0403,  sector:'Energy',    logo:'https://logo.clearbit.com/exxonmobil.com',               sentiment:'neutral',  risk:0.40, priority:2 },
  { id:'V',     name:'Visa',           city:'Foster City',   country:'USA', lat:37.5541, lng:-121.9552, sector:'Finance',   logo:'https://logo.clearbit.com/visa.com',                     sentiment:'positive', risk:0.20, priority:3 },
  { id:'BRK',   name:'Berkshire',      city:'Omaha',         country:'USA', lat:41.2565, lng:-95.9345,  sector:'Finance',   logo:'https://logo.clearbit.com/berkshirehathaway.com',        sentiment:'positive', risk:0.10, priority:3 },

  // ── UK ──────────────────────────────────────────────────────
  { id:'HSBA',  name:'HSBC',           city:'London',        country:'UK',  lat:51.5141, lng:-0.0919,   sector:'Finance',   logo:'https://logo.clearbit.com/hsbc.com',                     sentiment:'neutral',  risk:0.40, priority:1 },
  { id:'BP',    name:'BP',             city:'London',        country:'UK',  lat:51.5074, lng:-0.1278,   sector:'Energy',    logo:'https://logo.clearbit.com/bp.com',                       sentiment:'negative', risk:0.60, priority:1 },
  { id:'SHEL',  name:'Shell',          city:'London',        country:'UK',  lat:51.5033, lng:-0.0754,   sector:'Energy',    logo:'https://logo.clearbit.com/shell.com',                    sentiment:'negative', risk:0.55, priority:2 },
  { id:'AZN',   name:'AstraZeneca',    city:'Cambridge',     country:'UK',  lat:52.2053, lng:0.1218,    sector:'Pharma',    logo:'https://logo.clearbit.com/astrazeneca.com',              sentiment:'positive', risk:0.25, priority:2 },
  { id:'RIO',   name:'Rio Tinto',      city:'London',        country:'UK',  lat:51.5082, lng:-0.1118,   sector:'Mining',    logo:'https://logo.clearbit.com/riotinto.com',                 sentiment:'neutral',  risk:0.45, priority:3 },

  // ── Germany ──────────────────────────────────────────────────
  { id:'SAP',   name:'SAP',            city:'Walldorf',      country:'Germany', lat:49.2933, lng:8.6421, sector:'Tech',     logo:'https://logo.clearbit.com/sap.com',                      sentiment:'positive', risk:0.25, priority:1 },
  { id:'SIE',   name:'Siemens',        city:'Munich',        country:'Germany', lat:48.1351, lng:11.582, sector:'Industrial',logo:'https://logo.clearbit.com/siemens.com',                 sentiment:'neutral',  risk:0.35, priority:2 },
  { id:'BMW',   name:'BMW',            city:'Munich',        country:'Germany', lat:48.1773, lng:11.556, sector:'Auto',     logo:'https://logo.clearbit.com/bmw.com',                      sentiment:'neutral',  risk:0.40, priority:2 },
  { id:'BAYN',  name:'Bayer',          city:'Leverkusen',    country:'Germany', lat:51.0459, lng:6.8788, sector:'Pharma',   logo:'https://logo.clearbit.com/bayer.com',                    sentiment:'negative', risk:0.65, priority:2 },
  { id:'ALV',   name:'Allianz',        city:'Munich',        country:'Germany', lat:48.1548, lng:11.541, sector:'Insurance', logo:'https://logo.clearbit.com/allianz.com',                 sentiment:'neutral',  risk:0.30, priority:3 },

  // ── Japan ────────────────────────────────────────────────────
  { id:'TM',    name:'Toyota',         city:'Toyota City',   country:'Japan', lat:35.0845, lng:137.1544, sector:'Auto',     logo:'https://logo.clearbit.com/toyota.com',                   sentiment:'neutral',  risk:0.35, priority:1 },
  { id:'SNE',   name:'Sony',           city:'Tokyo',         country:'Japan', lat:35.6762, lng:139.6503, sector:'Tech',     logo:'https://logo.clearbit.com/sony.com',                     sentiment:'positive', risk:0.30, priority:2 },
  { id:'NTDOY', name:'Nintendo',       city:'Kyoto',         country:'Japan', lat:35.0116, lng:135.7681, sector:'Gaming',   logo:'https://logo.clearbit.com/nintendo.com',                 sentiment:'positive', risk:0.20, priority:2 },
  { id:'HMC',   name:'Honda',          city:'Tokyo',         country:'Japan', lat:35.6762, lng:139.7071, sector:'Auto',     logo:'https://logo.clearbit.com/honda.com',                    sentiment:'neutral',  risk:0.35, priority:3 },
  { id:'9984',  name:'SoftBank',       city:'Tokyo',         country:'Japan', lat:35.6895, lng:139.7556, sector:'Finance',  logo:'https://logo.clearbit.com/softbank.jp',                  sentiment:'negative', risk:0.60, priority:3 },

  // ── China ────────────────────────────────────────────────────
  { id:'BABA',  name:'Alibaba',        city:'Hangzhou',      country:'China', lat:30.2741, lng:120.1551, sector:'Commerce', logo:'https://logo.clearbit.com/alibaba.com',                  sentiment:'negative', risk:0.75, priority:1 },
  { id:'TCEHY', name:'Tencent',        city:'Shenzhen',      country:'China', lat:22.5431, lng:114.0579, sector:'Tech',     logo:'https://logo.clearbit.com/tencent.com',                  sentiment:'negative', risk:0.70, priority:1 },
  { id:'JD',    name:'JD.com',         city:'Beijing',       country:'China', lat:39.9042, lng:116.4074, sector:'Commerce', logo:'https://logo.clearbit.com/jd.com',                       sentiment:'neutral',  risk:0.55, priority:2 },
  { id:'PDD',   name:'PDD Holdings',   city:'Shanghai',      country:'China', lat:31.2304, lng:121.4737, sector:'Commerce', logo:'https://logo.clearbit.com/pinduoduo.com',                sentiment:'neutral',  risk:0.50, priority:3 },

  // ── India (expanded) ─────────────────────────────────────────
  { id:'TCS',   name:'TCS',            city:'Mumbai',        country:'India', lat:19.1136, lng:72.8697,  sector:'Tech',     logo:'https://logo.clearbit.com/tcs.com',                      sentiment:'positive', risk:0.20, priority:1 },
  { id:'INFY',  name:'Infosys',        city:'Bengaluru',     country:'India', lat:12.9716, lng:77.5946,  sector:'Tech',     logo:'https://logo.clearbit.com/infosys.com',                  sentiment:'positive', risk:0.25, priority:1 },
  { id:'RELIANCE',name:'Reliance',     city:'Mumbai',        country:'India', lat:19.0760, lng:72.8777,  sector:'Energy',   logo:'https://logo.clearbit.com/relianceindustries.com',       sentiment:'positive', risk:0.30, priority:1 },
  { id:'HDB',   name:'HDFC Bank',      city:'Mumbai',        country:'India', lat:19.0650, lng:72.8650,  sector:'Finance',  logo:'https://logo.clearbit.com/hdfcbank.com',                 sentiment:'positive', risk:0.25, priority:2 },
  { id:'BHARTI',name:'Bharti Airtel',  city:'New Delhi',     country:'India', lat:28.6139, lng:77.2090,  sector:'Telecom',  logo:'https://logo.clearbit.com/airtel.in',                    sentiment:'positive', risk:0.28, priority:2 },
  { id:'WIT',   name:'Wipro',          city:'Bengaluru',     country:'India', lat:12.9340, lng:77.6101,  sector:'Tech',     logo:'https://logo.clearbit.com/wipro.com',                    sentiment:'positive', risk:0.30, priority:2 },
  { id:'LT',    name:'L&T',            city:'Mumbai',        country:'India', lat:19.0176, lng:72.8562,  sector:'Industrial',logo:'https://logo.clearbit.com/larsentoubro.com',            sentiment:'positive', risk:0.32, priority:2 },
  { id:'SUNPH', name:'Sun Pharma',     city:'Mumbai',        country:'India', lat:19.1360, lng:72.8300,  sector:'Pharma',   logo:'https://logo.clearbit.com/sunpharma.com',                sentiment:'neutral',  risk:0.38, priority:3 },
  { id:'MARUTI',name:'Maruti Suzuki',  city:'Gurugram',      country:'India', lat:28.4595, lng:77.0266,  sector:'Auto',     logo:'https://logo.clearbit.com/marutisuzuki.com',             sentiment:'positive', risk:0.28, priority:3 },
  { id:'TITAN', name:'Titan Company',  city:'Bengaluru',     country:'India', lat:12.9900, lng:77.6500,  sector:'Luxury',   logo:'https://logo.clearbit.com/titancompany.in',              sentiment:'positive', risk:0.22, priority:3 },
  { id:'ADANI', name:'Adani Group',    city:'Ahmedabad',     country:'India', lat:23.0225, lng:72.5714,  sector:'Energy',   logo:'https://logo.clearbit.com/adani.com',                    sentiment:'negative', risk:0.68, priority:2 },
  { id:'ICICI', name:'ICICI Bank',     city:'Vadodara',      country:'India', lat:22.3072, lng:73.1812,  sector:'Finance',  logo:'https://logo.clearbit.com/icicibank.com',                sentiment:'positive', risk:0.26, priority:3 },
  { id:'BAJAJ', name:'Bajaj Auto',     city:'Pune',          country:'India', lat:18.5204, lng:73.8567,  sector:'Auto',     logo:'https://logo.clearbit.com/bajajauto.com',                sentiment:'positive', risk:0.27, priority:3 },
  { id:'HCLTECH',name:'HCL Tech',      city:'Noida',         country:'India', lat:28.5355, lng:77.3910,  sector:'Tech',     logo:'https://logo.clearbit.com/hcltech.com',                  sentiment:'positive', risk:0.24, priority:3 },
  { id:'ASIAN', name:'Asian Paints',   city:'Mumbai',        country:'India', lat:19.0880, lng:72.8900,  sector:'Consumer', logo:'https://logo.clearbit.com/asianpaints.com',              sentiment:'positive', risk:0.21, priority:3 },

  // ── South Korea ───────────────────────────────────────────────
  { id:'SSNLF', name:'Samsung',        city:'Seoul',         country:'S.Korea', lat:37.5665, lng:126.978, sector:'Tech',    logo:'https://logo.clearbit.com/samsung.com',                  sentiment:'neutral',  risk:0.40, priority:1 },
  { id:'HYMTF', name:'Hyundai',        city:'Seoul',         country:'S.Korea', lat:37.4600, lng:127.030, sector:'Auto',    logo:'https://logo.clearbit.com/hyundai.com',                  sentiment:'neutral',  risk:0.35, priority:2 },

  // ── Switzerland ───────────────────────────────────────────────
  { id:'NESN',  name:'Nestlé',         city:'Vevey',         country:'Switzerland', lat:46.4628, lng:6.8419, sector:'Food', logo:'https://logo.clearbit.com/nestle.com',                   sentiment:'positive', risk:0.20, priority:2 },
  { id:'NOVN',  name:'Novartis',       city:'Basel',         country:'Switzerland', lat:47.5596, lng:7.5886, sector:'Pharma',logo:'https://logo.clearbit.com/novartis.com',                sentiment:'neutral',  risk:0.35, priority:2 },
  { id:'ROG',   name:'Roche',          city:'Basel',         country:'Switzerland', lat:47.5674, lng:7.6013, sector:'Pharma',logo:'https://logo.clearbit.com/roche.com',                   sentiment:'positive', risk:0.25, priority:3 },

  // ── France ────────────────────────────────────────────────────
  { id:'MC',    name:'LVMH',           city:'Paris',         country:'France', lat:48.8566, lng:2.3522, sector:'Luxury',    logo:'https://logo.clearbit.com/lvmh.com',                     sentiment:'positive', risk:0.20, priority:2 },
  { id:'TTE',   name:'TotalEnergies',  city:'Courbevoie',    country:'France', lat:48.8967, lng:2.2567, sector:'Energy',    logo:'https://logo.clearbit.com/totalenergies.com',            sentiment:'neutral',  risk:0.45, priority:2 },

  // ── Australia ─────────────────────────────────────────────────
  { id:'BHP',   name:'BHP Group',      city:'Melbourne',     country:'Australia', lat:-37.8136, lng:144.9631, sector:'Mining', logo:'https://logo.clearbit.com/bhp.com',                    sentiment:'neutral',  risk:0.40, priority:2 },
  { id:'CBA',   name:'CommBank',       city:'Sydney',        country:'Australia', lat:-33.8688, lng:151.2093, sector:'Finance',logo:'https://logo.clearbit.com/commbank.com.au',            sentiment:'positive', risk:0.30, priority:3 },

  // ── Canada ────────────────────────────────────────────────────
  { id:'RY',    name:'Royal Bank',     city:'Toronto',       country:'Canada', lat:43.6532, lng:-79.383, sector:'Finance',   logo:'https://logo.clearbit.com/rbc.com',                      sentiment:'positive', risk:0.25, priority:2 },
  { id:'SU',    name:'Suncor',         city:'Calgary',       country:'Canada', lat:51.0447, lng:-114.07, sector:'Energy',    logo:'https://logo.clearbit.com/suncor.com',                   sentiment:'neutral',  risk:0.45, priority:3 },
];

// Major HQ cities shown on the globe when fully zoomed in
const CITY_LABELS = [
  // India
  { name:'Mumbai',        lat:19.0760, lng:72.8777 },
  { name:'Bengaluru',     lat:12.9716, lng:77.5946 },
  { name:'New Delhi',     lat:28.6139, lng:77.2090 },
  { name:'Gurugram',      lat:28.4595, lng:77.0266 },
  { name:'Noida',         lat:28.5355, lng:77.3910 },
  { name:'Ahmedabad',     lat:23.0225, lng:72.5714 },
  { name:'Pune',          lat:18.5204, lng:73.8567 },
  { name:'Vadodara',      lat:22.3072, lng:73.1812 },
  { name:'Hyderabad',     lat:17.3850, lng:78.4867 },
  { name:'Chennai',       lat:13.0827, lng:80.2707 },
  // Global
  { name:'New York',      lat:40.7128, lng:-74.0060 },
  { name:'Silicon Valley',lat:37.3861, lng:-122.0839 },
  { name:'Seattle',       lat:47.6062, lng:-122.3321 },
  { name:'Austin',        lat:30.2672, lng:-97.7431 },
  { name:'London',        lat:51.5074, lng:-0.1278 },
  { name:'Paris',         lat:48.8566, lng:2.3522 },
  { name:'Munich',        lat:48.1351, lng:11.5820 },
  { name:'Tokyo',         lat:35.6762, lng:139.6503 },
  { name:'Beijing',       lat:39.9042, lng:116.4074 },
  { name:'Shanghai',      lat:31.2304, lng:121.4737 },
  { name:'Shenzhen',      lat:22.5431, lng:114.0579 },
  { name:'Seoul',         lat:37.5665, lng:126.9780 },
  { name:'Toronto',       lat:43.6532, lng:-79.3832 },
  { name:'Sydney',        lat:-33.8688, lng:151.2093 },
];

const SENTIMENT_COLOR = { positive:'#00D4B1', neutral:'#FFB347', negative:'#FF4757' };
const RISK_ARC_COLOR  = { positive:'rgba(0,212,177,0.5)', neutral:'rgba(255,179,71,0.5)', negative:'rgba(255,71,87,0.6)' };

// Priority thresholds by camera altitude
//  altitude > 2.8  → show priority 1 only  (≈8–10 companies globally)
//  altitude 1.4–2.8→ show priority 1+2     (≈25 companies)
//  altitude < 1.4  → show all              (all 65+)
function getVisibleCompanies(alt) {
  if (alt > 2.8) return COMPANIES.filter(c => c.priority === 1);
  if (alt > 1.4) return COMPANIES.filter(c => c.priority <= 2);
  return COMPANIES;
}

class ShockwaveGlobe {
  constructor(containerId) {
    this.container        = document.getElementById(containerId);
    this.currentAlt       = 2.5;
    this.selectedCompany  = null;
    this.selectedCountry  = null;
    this.countriesGeo     = [];
    this.userInteracting  = false;
    this.interactTimer    = null;
    this.extruder         = null;
    this.init();
  }

  init() {
    this.globe = Globe()(this.container)
      // Realistic Blue Marble satellite Earth texture
      .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
      .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
      .atmosphereColor('#4a90d9')
      .atmosphereAltitude(0.16)
      .backgroundColor('rgba(0,0,0,0)')

      // GeoJSON country polygons (click detection)
      .polygonsData([])
      .polygonCapColor(() => 'rgba(0,0,0,0)')
      .polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor(() => 'rgba(255,255,255,0.08)')
      .polygonAltitude(0.001)
      .onPolygonClick(feat => this.onCountryClick(feat))
      .onGlobeClick(() => this.clearCountrySelection())

      // Fixed stick pins (company logos + elevated regional hub pins)
      .htmlElementsData(getVisibleCompanies(this.currentAlt))
      .htmlLat(d => d.lat)
      .htmlLng(d => d.lng)
      .htmlAltitude(d => d.altitude || 0)
      .htmlElement(d => d.isHub ? this.buildHubMarker(d) : this.buildMarker(d))
      .htmlTransitionDuration(400)

      // Risk arcs
      .arcsData(this.buildArcs())
      .arcColor('arcColor')
      .arcDashLength(0.4)
      .arcDashGap(0.3)
      .arcDashAnimateTime(3500)
      .arcStroke(0.4)

      // Glow points
      .pointsData(COMPANIES)
      .pointColor(d => SENTIMENT_COLOR[d.sentiment])
      .pointAltitude(0.004)
      .pointRadius(d => 0.16 + d.risk * 0.2)
      .pointsMerge(false)

      // City labels (revealed only when fully zoomed in)
      .labelsData([])
      .labelLat(d => d.lat)
      .labelLng(d => d.lng)
      .labelText(d => d.name)
      .labelSize(0.32)
      .labelDotRadius(0.15)
      .labelColor(() => 'rgba(255,255,255,0.92)')
      .labelResolution(2)
      .labelAltitude(0.012);

    // ── Initialize 3D country extruder ────────────────────────────
    if (window.CountryExtruder) {
      this.extruder = new CountryExtruder(this.globe);
    }

    // ── Load GeoJSON country boundaries ──────────────────────────
    this.loadCountriesGeoJSON();

    // ── Controls ─────────────────────────────────────────────────
    const ctrl = this.globe.controls();
    ctrl.autoRotate      = true;
    ctrl.autoRotateSpeed = 0.35;
    ctrl.enableDamping   = true;
    ctrl.dampingFactor   = 0.08;
    ctrl.minDistance     = 105;
    ctrl.maxDistance     = 700;

    // ── Camera change → update visible companies ──────────────────
    ctrl.addEventListener('change', () => this.onCameraChange());

    // ── Escape key → close country pop-up ─────────────────────────
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && this.selectedCountry) {
        this.clearCountrySelection();
      }
    });

    // ── Stop rotation on user touch / drag ────────────────────────
    this.container.addEventListener('mousedown',  () => this.startInteraction());
    this.container.addEventListener('touchstart', () => this.startInteraction(), { passive: true });
    this.container.addEventListener('mouseup',    () => this.endInteraction());
    this.container.addEventListener('touchend',   () => this.endInteraction());
    this.container.addEventListener('mouseleave', () => this.endInteraction());
    this.container.addEventListener('wheel',      () => { this.startInteraction(); clearTimeout(this.interactTimer); this.interactTimer = setTimeout(() => this.endInteraction(), 1200); }, { passive: true });

    window.addEventListener('resize', () => {
      this.globe.width(this.container.clientWidth).height(this.container.clientHeight);
    });
  }

  async loadCountriesGeoJSON() {
    const urls = [
      'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson',
      'https://unpkg.com/globe.gl/example/datasets/ne_110m_admin_0_countries.geojson',
    ];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();
        this.countriesGeo = (data.features || []).filter(f => f.properties?.ISO_A2 !== 'AQ');
        this.globe.polygonsData(this.countriesGeo);
        break;
      } catch {
        // try fallback URL
      }
    }
  }

  /* ── Build fixed stick marker for company (non-floating) ─────── */
  buildMarker(d) {
    const color = SENTIMENT_COLOR[d.sentiment];
    const wrap  = document.createElement('div');
    wrap.className  = 'globe-marker gm-stick';
    wrap.dataset.id = d.id;

    let domain = '';
    try { domain = new URL(d.logo).pathname.replace(/^\/+/, ''); } catch {}
    const faviconUrl = domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64` : d.logo;

    wrap.innerHTML = `
      <div class="gm-stick-head" style="border-color:${color}">
        <img src="${faviconUrl}" alt="${d.id}"
          onerror="this.src='https://ui-avatars.com/api/?name=${d.id}&background=0a0f24&color=${color.replace('#','')}&size=36&bold=true&length=4&font-size=0.35'"/>
      </div>
      <div class="gm-stem" style="background:${color}"></div>
      <div class="gm-base" style="background:${color}"></div>
      <div class="gm-tooltip">
        <strong>${d.id}</strong><span>${d.name} · ${d.city}</span>
        <em class="gm-sent-${d.sentiment}">${d.sentiment}</em>
      </div>`;

    wrap.style.cursor = 'pointer';

    wrap.addEventListener('click', e => { e.stopPropagation(); this.onMarkerClick(d); });
    wrap.addEventListener('mouseenter', () => {
      this.globe.controls().autoRotate = false;
      wrap.classList.add('gm-hovered');
    });
    wrap.addEventListener('mouseleave', () => {
      if (!this.userInteracting && !this.selectedCountry) this.globe.controls().autoRotate = true;
      wrap.classList.remove('gm-hovered');
    });

    return wrap;
  }

  /* ── Build elevated regional hub pin (BJ, SH, WH, etc.) ─────── */
  buildHubMarker(d) {
    const wrap = document.createElement('div');
    wrap.className = 'globe-marker gm-hub';
    wrap.innerHTML = `
      <div class="gm-hub-head">${d.code}</div>
      <div class="gm-hub-stem"></div>
      <div class="gm-hub-base"></div>
      <div class="gm-tooltip">
        <strong>${d.code}</strong><span>${d.name}</span>
      </div>`;
    return wrap;
  }

  /* ── Country click → 3D satellite extrusion + panel + hubs ───── */
  onCountryClick(feature) {
    if (!feature) return;
    const props = feature.properties || {};
    const name  = props.ADMIN || props.NAME || 'Country';
    this.selectedCountry = name;

    // Close company panel if open
    document.getElementById('company-panel')?.classList.remove('active');

    // Stop auto-rotate
    this.startInteraction();

    // Compute bounding box center & camera altitude
    const { lat, lng, span } = this.getFeatureCenter(feature);
    const camAlt = Math.max(0.75, Math.min(2.1, span * 0.032));
    // Slight south offset tilts view upward so 3D extrusion wall is clearly visible
    this.globe.pointOfView({ lat: Math.max(-75, lat - 5), lng, altitude: camAlt }, 1050);

    // Extrude 3D satellite landmass
    this.extruder?.extrudeCountry(feature);

    // Show elevated regional hubs + key non-overlapping company stick pins
    const companyCountry = window.GEO_TO_COMPANY_COUNTRY?.[name] || name;
    const meta = window.COUNTRY_META?.[name];
    const hubs = (meta?.hubs || []).map(h => ({ ...h, isHub: true, altitude: 0.068 }));

    // Spread out companies that share nearly identical coordinates (e.g. Mumbai / Silicon Valley)
    const placed = hubs.map(h => ({ lat: h.lat, lng: h.lng }));
    const cos = COMPANIES.filter(c => c.country === companyCountry && c.priority <= 2)
      .slice(0, 6)
      .map(c => {
        let { lat, lng } = c;
        let angle = 0;
        while (placed.some(p => Math.hypot(p.lat - lat, p.lng - lng) < 1.3) && angle < Math.PI * 2) {
          angle += Math.PI / 3;
          lat = c.lat + Math.sin(angle) * 1.45;
          lng = c.lng + Math.cos(angle) * 1.45;
        }
        placed.push({ lat, lng });
        return { ...c, lat, lng, altitude: 0.068 };
      });

    this.globe.htmlElementsData([...hubs, ...cos]);

    // Render left-side Country Details Pop-up Panel
    this.renderCountryPanel(name, props, companyCountry);
  }

  getFeatureCenter(feature) {
    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    const geom = feature.geometry;
    const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
    polys.forEach(rings => {
      (rings[0] || []).forEach(([lng, lat]) => {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      });
    });
    return {
      lat: (minLat + maxLat) / 2,
      lng: (minLng + maxLng) / 2,
      span: Math.max(maxLat - minLat, maxLng - minLng),
    };
  }

  renderCountryPanel(geoName, props, companyCountry) {
    const panel = document.getElementById('country-panel');
    if (!panel) return;

    const meta = window.COUNTRY_META?.[geoName] || {};
    const flagUrl = window.getCountryFlagUrl?.(geoName, props) || '';
    const flagHtml = flagUrl
      ? `<img src="${flagUrl}" alt="${geoName} flag" class="country-flag-img"/>`
      : `<span class="country-flag">🌐</span>`;
    const pop  = meta.population || (props.POP_EST ? Number(props.POP_EST).toLocaleString() : 'N/A');
    const cap  = meta.capital || 'NATIONAL CAPITAL';
    const area = meta.area || '—';

    // Sector statuses derived from companies in that country
    const cos = COMPANIES.filter(c => c.country === companyCountry);
    const getStatus = (sector, fallbackLabel, fallbackCls) => {
      const list = cos.filter(c => c.sector === sector);
      if (!list.length) return { label: fallbackLabel, cls: fallbackCls };
      const avgRisk = list.reduce((s, c) => s + c.risk, 0) / list.length;
      if (avgRisk >= 0.6) return { label: 'High Risk', cls: 'st-red' };
      if (avgRisk >= 0.4) return { label: 'Stable',    cls: 'st-neutral' };
      if (list.some(c => c.sentiment === 'positive')) return { label: 'Positive', cls: 'st-teal' };
      return { label: 'Active', cls: 'st-teal' };
    };

    const sFin = getStatus('Finance', 'Active',   'st-teal');
    const sEng = getStatus('Energy',  'High',     'st-teal');
    const sPha = getStatus('Pharma',  'Stable',   'st-neutral');
    const sAut = getStatus('Auto',    'Positive', 'st-teal');

    panel.innerHTML = `
      <button class="cp-close country-close" onclick="window.globeInstance?.clearCountrySelection()">✕</button>
      <div class="country-header">
        ${flagHtml}
        <h2>${geoName.toUpperCase()}</h2>
      </div>
      <div class="country-stats">
        <div class="c-stat-row"><span class="c-stat-ico">⚑</span><span class="c-stat-lbl">Capital</span><strong>${cap}</strong></div>
        <div class="c-stat-row"><span class="c-stat-ico">👤</span><span class="c-stat-lbl">Population</span><strong>${pop}</strong></div>
        <div class="c-stat-row"><span class="c-stat-ico">🗺️</span><span class="c-stat-lbl">Area</span><strong>${area}</strong></div>
      </div>
      <div class="country-summary-title">STATUS SUMMARY</div>
      <div class="country-status-list">
        <div class="c-status-row"><span>🏦 Finance</span><strong class="${sFin.cls}">${sFin.label}</strong></div>
        <div class="c-status-row"><span>⛽ Energy</span><strong class="${sEng.cls}">${sEng.label}</strong></div>
        <div class="c-status-row"><span>💊 Pharma</span><strong class="${sPha.cls}">${sPha.label}</strong></div>
        <div class="c-status-row"><span>🚗 Auto</span><strong class="${sAut.cls}">${sAut.label}</strong></div>
      </div>`;

    panel.classList.add('active');
  }

  clearCountrySelection() {
    if (!this.selectedCountry) return;
    this.selectedCountry = null;
    document.getElementById('country-panel')?.classList.remove('active');
    this.extruder?.lowerAndClear(() => {
      const alt = this.globe.camera().position.length() / 100;
      this.globe.htmlElementsData(getVisibleCompanies(alt));
    });
    this.globe.pointOfView({ lat: 20, lng: 10, altitude: 2.5 }, 1100);
    setTimeout(() => {
      this.userInteracting = false;
      this.globe.controls().autoRotate = true;
    }, 1200);
  }

  /* ── Camera altitude → progressive company & city reveal ──────── */
  onCameraChange() {
    const dist    = this.globe.camera().position.length();
    const alt     = dist / 100; // rough altitude

    // Recalculate visible set when altitude band changes (only when no country is extruded)
    if (!this.selectedCountry) {
      const newBand = alt > 2.8 ? 1 : alt > 1.4 ? 2 : 3;
      if (newBand !== this._lastBand) {
        this._lastBand = newBand;
        this.globe.htmlElementsData(getVisibleCompanies(alt));
      }
    }

    // Show city labels (Mumbai, Bengaluru, Delhi, etc.) only when fully zoomed in
    const isFullZoom = dist < 175 && !this.selectedCountry;
    if (isFullZoom !== this._lastFullZoom) {
      this._lastFullZoom = isFullZoom;
      this.globe.labelsData(isFullZoom ? CITY_LABELS : []);
    }

    // Zoom hint
    const hint = document.getElementById('globe-zoom-hint');
    if (hint) {
      if (this.selectedCountry) hint.textContent = `⛰️ ${this.selectedCountry} — Click outside or press Esc to reset`;
      else if (dist < 175)      hint.textContent = '📍 HQ & City Level — Click any country or logo';
      else if (dist < 280)      hint.textContent = '🌍 Region Level — Zoom in or click a country';
      else if (dist < 420)      hint.textContent = '🌐 Continental — Click any country to pop up';
      else                      hint.textContent = '🛸 Global View — Click any country or scroll to zoom';
    }
  }

  /* ── User interaction: stop rotation ─────────────────────────── */
  startInteraction() {
    this.userInteracting = true;
    this.globe.controls().autoRotate = false;
  }
  endInteraction() {
    this.userInteracting = false;
    clearTimeout(this.interactTimer);
    this.interactTimer = setTimeout(() => {
      if (!this.userInteracting && !this.selectedCountry) this.globe.controls().autoRotate = true;
    }, 2000);
  }

  /* ── Marker click → open company panel + filter news ─────────── */
  onMarkerClick(company) {
    this.selectedCompany = company;
    document.querySelectorAll('.globe-marker').forEach(el => el.classList.remove('gm-selected'));
    document.querySelector(`.globe-marker[data-id="${company.id}"]`)?.classList.add('gm-selected');

    this.startInteraction();
    this.globe.pointOfView({ lat: company.lat, lng: company.lng, altitude: 0.9 }, 1200);

    // Ensure globe view is visible so #company-panel is not hidden
    const globeBtn = document.querySelector('.dash-nav-link[data-view="globe"]');
    if (globeBtn && !globeBtn.classList.contains('active')) globeBtn.click();

    // Slide in company panel
    window.dispatchEvent(new CustomEvent('companySelected', { detail: company }));

    // Filter news feed below to this company
    if (window.dashboard) {
      window.dashboard.filterNews(company.id);
    }
  }

  /* ── Build risk arcs ──────────────────────────────────────────── */
  buildArcs() {
    const pairs = [
      ['AAPL','MSFT'],['AAPL','GOOGL'],['TSLA','NVDA'],
      ['JPM','GS'],['BP','XOM'],['BABA','TCEHY'],
      ['SAP','SIE'],['TM','HMC'],['SNE','NTDOY'],
      ['INFY','TCS'],['TCS','INFY'],['NESN','NOVN'],
      ['RIO','BHP'],['RELIANCE','ADANI'],['HDB','ICICI'],
    ];
    return pairs.flatMap(([a, b]) => {
      const ca = COMPANIES.find(c => c.id === a);
      const cb = COMPANIES.find(c => c.id === b);
      if (!ca || !cb) return [];
      const avg = (ca.risk + cb.risk) / 2;
      return [{ startLat:ca.lat, startLng:ca.lng, endLat:cb.lat, endLng:cb.lng,
                arcColor: avg > 0.5 ? RISK_ARC_COLOR.negative : avg > 0.3 ? RISK_ARC_COLOR.neutral : RISK_ARC_COLOR.positive }];
    });
  }

  /* ── Country ring anchors ─────────────────────────────────────── */
  buildCountryRings() {
    return [
      { lat:37.09,  lng:-95.71 }, { lat:51.51,  lng:-0.13   },
      { lat:51.16,  lng:10.45  }, { lat:36.20,  lng:138.25  },
      { lat:35.86,  lng:104.19 }, { lat:20.59,  lng:78.96   },
      { lat:37.56,  lng:126.98 }, { lat:46.86,  lng:8.23    },
      { lat:46.23,  lng:2.21   }, { lat:-25.27, lng:133.78  },
      { lat:56.13,  lng:-106.35},
    ];
  }

  /* ── External API: fly to country ───────────────────────────── */
  flyToCountry(countryName) {
    const geoMap = { 'USA': 'United States of America', 'UK': 'United Kingdom', 'S.Korea': 'South Korea' };
    const geoName = geoMap[countryName] || countryName;
    const feat = this.countriesGeo.find(f => (f.properties?.ADMIN || f.properties?.NAME) === geoName);
    if (feat) {
      this.onCountryClick(feat);
      return;
    }
    const c = COMPANIES.find(co => co.country === countryName);
    if (c) { this.startInteraction(); this.globe.pointOfView({ lat:c.lat, lng:c.lng, altitude:1.3 }, 1500); }
  }

  /* ── External API: filter by sector ─────────────────────────── */
  filterBySector(sector) {
    const base = sector === 'ALL' ? COMPANIES : COMPANIES.filter(c => c.sector === sector);
    this.globe.htmlElementsData(base).pointsData(base);
  }

  /* ── External API: highlight sentiment ──────────────────────── */
  highlightSentiment(sentiment) {
    document.querySelectorAll('.globe-marker').forEach(el => {
      const c = COMPANIES.find(co => co.id === el.dataset.id);
      el.style.opacity = (!sentiment || c?.sentiment === sentiment) ? '1' : '0.15';
    });
  }

  /* ── Reset ───────────────────────────────────────────────────── */
  resetView() {
    this.selectedCountry = null;
    document.getElementById('country-panel')?.classList.remove('active');
    this.extruder?.clearImmediate();
    this.globe.pointOfView({ lat:20, lng:10, altitude:2.5 }, 1200);
    setTimeout(() => { this.globe.controls().autoRotate = true; this.userInteracting = false; }, 1300);
    this.highlightSentiment(null);
    this.globe.htmlElementsData(getVisibleCompanies(2.5)).pointsData(COMPANIES);
    document.querySelectorAll('.globe-filter-btn').forEach(b => b.classList.toggle('active', b.dataset.sector === 'ALL'));
  }
}

window.ShockwaveGlobe  = ShockwaveGlobe;
window.COMPANIES        = COMPANIES;
window.SENTIMENT_COLOR  = SENTIMENT_COLOR;
