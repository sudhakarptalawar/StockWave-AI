// ============================================================
//  SHOCKWAVE AI — Dashboard Logic  (dashboard.js)
// ============================================================

// ── Sample News Data ─────────────────────────────────────────
const NEWS_DATA = [
  { id:1, headline:'Apple reports record Q4 earnings, beats analyst expectations', company:'AAPL', sector:'Tech', sentiment:'positive', risk:0.15, time:'2m ago',  source:'Reuters',      impact:'Low Risk',    color:'#00D4B1', summary:'Apple Inc. surpassed Wall Street forecasts with $89.5B in quarterly revenue, driven by strong iPhone 15 Pro sales and services growth.' },
  { id:2, headline:'Tesla faces production halt amid supply chain disruptions', company:'TSLA', sector:'EV',   sentiment:'negative', risk:0.78, time:'8m ago',  source:'Bloomberg',    impact:'High Risk',   color:'#FF4757', summary:'Tesla\'s Gigafactory in Texas paused production for 48 hours due to critical semiconductor shortages, raising concerns about Q4 delivery targets.' },
  { id:3, headline:'NVIDIA unveils H200 GPU, AI chip demand surges 340%', company:'NVDA', sector:'Chips',sentiment:'positive', risk:0.12, time:'15m ago', source:'WSJ',          impact:'Opportunity', color:'#00D4B1', summary:'NVIDIA\'s next-gen H200 Tensor Core GPU shows 90x performance leap for LLM training, with 6-month order backlog already secured.' },
  { id:4, headline:'Meta faces $1.3B EU privacy fine over data transfer violations', company:'META', sector:'Social',sentiment:'negative', risk:0.82, time:'22m ago', source:'FT',    impact:'High Risk',   color:'#FF4757', summary:'European Data Protection Board levied record fine against Meta for transferring EU user data to US servers without adequate safeguards.' },
  { id:5, headline:'JPMorgan upgrades emerging markets outlook to Overweight', company:'JPM', sector:'Finance',sentiment:'positive', risk:0.22, time:'31m ago', source:'CNBC',  impact:'Low Risk',    color:'#00D4B1', summary:'JPMorgan Chase analysts raised emerging market equities to Overweight citing falling US dollar trajectory and improving Chinese economic signals.' },
  { id:6, headline:'BP announces $2B green energy pivot, oil production cuts', company:'BP',   sector:'Energy',sentiment:'neutral',  risk:0.45, time:'45m ago', source:'Reuters',  impact:'Moderate',    color:'#FFB347', summary:'BP plc pledged to reduce oil output by 25% by 2030 while investing in offshore wind and hydrogen infrastructure across Europe.' },
  { id:7, headline:'Samsung semiconductor outlook dims on PC demand weakness', company:'SSNLF',sector:'Tech', sentiment:'negative', risk:0.61, time:'1h ago',  source:'Nikkei',    impact:'Medium Risk', color:'#FF4757', summary:'Samsung Electronics warned of continued memory chip oversupply as global PC shipments fell 14% YoY, dragging DRAM prices to 5-year lows.' },
  { id:8, headline:'Infosys wins $1.5B digital transformation deal with Airbus', company:'INFY', sector:'Tech',sentiment:'positive', risk:0.18, time:'1h ago',  source:'Economic Times',impact:'Opportunity',color:'#00D4B1', summary:'Infosys secured a landmark 7-year contract to digitize Airbus manufacturing operations across 170 facilities in 32 countries.' },
  { id:9, headline:'Alibaba restructuring plan sparks investor confidence', company:'BABA', sector:'Commerce',sentiment:'neutral', risk:0.52, time:'2h ago',  source:'WSJ',      impact:'Watch',       color:'#FFB347', summary:'Alibaba Group\'s six-unit spinoff plan progresses with cloud unit IPO filing, though regulatory uncertainty around overseas listings remains.' },
  { id:10,headline:'Goldman Sachs raises S&P 500 year-end target to 5,100', company:'GS',   sector:'Finance',sentiment:'positive', risk:0.20, time:'2h ago',  source:'Bloomberg',impact:'Opportunity', color:'#00D4B1', summary:'Goldman Sachs revised its S&P 500 price target upward on expectations of three Fed rate cuts in H1 2025 and resilient corporate earnings.' },
  { id:11,headline:'Bayer loses $2.4B Roundup lawsuit appeal', company:'BAYN', sector:'Pharma', sentiment:'negative', risk:0.88, time:'3h ago',  source:'Reuters',  impact:'Critical Risk',color:'#FF4757', summary:'A US appeals court upheld the $2.4B verdict against Bayer AG\'s Roundup weedkiller, with 160,000 additional cases still pending.' },
  { id:12,headline:'Toyota unveils solid-state battery with 1,200km range', company:'TM',   sector:'Auto',  sentiment:'positive', risk:0.15, time:'3h ago',  source:'Nikkei',    impact:'Opportunity', color:'#00D4B1', summary:'Toyota Motor Corp demonstrated its next-gen solid-state EV battery achieving 1,200km range per charge with 10-minute full recharge capability.' },
];

// ── Sector Risk Data ─────────────────────────────────────────
const SECTOR_RISKS = [
  { sector:'Technology',  risk:28, change:'+3.2%', color:'#00D4B1' },
  { sector:'Finance',     risk:42, change:'-1.1%', color:'#FFB347' },
  { sector:'Energy',      risk:67, change:'+8.4%', color:'#FF4757' },
  { sector:'Pharma',      risk:71, change:'+12.3%',color:'#FF4757' },
  { sector:'Auto/EV',     risk:55, change:'+5.7%', color:'#FFB347' },
  { sector:'Commerce',    risk:49, change:'+2.1%', color:'#FFB347' },
  { sector:'Social Media',risk:78, change:'+15.2%',color:'#FF4757' },
  { sector:'Luxury',      risk:22, change:'-0.8%', color:'#00D4B1' },
  { sector:'Mining',      risk:44, change:'+1.9%', color:'#FFB347' },
];

// ── Sentiment Trend (last 7 days) ────────────────────────────
const TREND_DATA = {
  labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
  positive:[62, 58, 71, 65, 73, 69, 76],
  neutral: [24, 28, 18, 22, 16, 20, 14],
  negative:[14, 14, 11, 13, 11, 11, 10],
};

// ── Active alerts ─────────────────────────────────────────────
let ALERTS = [
  { id:'a1', company:'META',  message:'Regulatory risk spike: +82% | EU fine confirmed', severity:'critical', time:'2m ago' },
  { id:'a2', company:'BAYN',  message:'Legal risk: Roundup lawsuit upheld — 160K cases pending', severity:'critical', time:'3h ago' },
  { id:'a3', company:'TSLA',  message:'Production halt detected — supply chain disruption', severity:'high', time:'8m ago' },
  { id:'a4', company:'BABA',  message:'Regulatory watch: restructuring + overseas IPO uncertainty', severity:'medium', time:'2h ago' },
];

// ── Watchlist ─────────────────────────────────────────────────
let WATCHLIST = ['AAPL','TSLA','NVDA','MSFT','GOOGL','META'];

class Dashboard {
  constructor() {
    this.charts     = {};
    this.activeFilter = 'ALL';
    this.activeSentiment = null;
    this.globe      = null;
    this.alertSound = false;
    this.init();
  }

  init() {
    this.renderNews();
    this.renderSectorRisks();
    this.renderWatchlist();
    this.renderAlerts();
    this.buildSentimentGauge();
    this.buildTrendChart();
    this.buildSectorChart();
    this.bindEvents();
    this.startLiveTicker();
    this.startAlertPoller();
  }

  /* ── News Feed ────────────────────────────────────────────── */
  renderNews(filter = 'ALL', sentiment = null) {
    const container = document.getElementById('news-feed');
    if (!container) return;

    let news = NEWS_DATA;
    if (filter !== 'ALL') news = news.filter(n => n.sector === filter || n.company === filter);
    if (sentiment) news = news.filter(n => n.sentiment === sentiment);

    container.innerHTML = news.map(n => `
      <div class="news-card sentiment-${n.sentiment}" data-company="${n.company}" onclick="dashboard.openNewsDetail(${n.id})">
        <div class="news-card-header">
          <span class="news-source">${n.source}</span>
          <span class="news-time">${n.time}</span>
          <span class="news-impact" style="background:${n.color}22;color:${n.color};border:1px solid ${n.color}44">${n.impact}</span>
        </div>
        <h4 class="news-headline">${n.headline}</h4>
        <div class="news-meta">
          <span class="news-company" onclick="event.stopPropagation();dashboard.focusCompany('${n.company}')">${n.company}</span>
          <span class="news-sector">${n.sector}</span>
          <div class="news-risk-bar">
            <div class="news-risk-fill" style="width:${n.risk*100}%;background:${n.color}"></div>
          </div>
          <span class="news-risk-val">${Math.round(n.risk*100)}%</span>
        </div>
        <div class="news-sentiment-badge badge-${n.sentiment}">
          ${n.sentiment === 'positive' ? '📈 Positive' : n.sentiment === 'negative' ? '📉 Negative' : '➡️ Neutral'}
        </div>
      </div>
    `).join('');
  }

  /* ── Sector Risk Bars ─────────────────────────────────────── */
  renderSectorRisks() {
    const container = document.getElementById('sector-risks');
    if (!container) return;
    container.innerHTML = SECTOR_RISKS.map(s => `
      <div class="sector-row">
        <span class="sector-name">${s.sector}</span>
        <div class="sector-bar-wrap">
          <div class="sector-bar-fill" style="width:${s.risk}%;background:${s.color}" data-width="${s.risk}%"></div>
        </div>
        <span class="sector-pct" style="color:${s.color}">${s.risk}%</span>
        <span class="sector-change" style="color:${s.change.startsWith('+') ? '#FF4757':'#00D4B1'}">${s.change}</span>
      </div>
    `).join('');
    // Animate bars
    setTimeout(() => {
      document.querySelectorAll('.sector-bar-fill').forEach(el => {
        el.style.width = el.dataset.width;
      });
    }, 200);
  }

  /* ── Watchlist ────────────────────────────────────────────── */
  renderWatchlist() {
    const container = document.getElementById('watchlist');
    if (!container) return;
    container.innerHTML = WATCHLIST.map(id => {
      const c = window.COMPANIES?.find(co => co.id === id);
      if (!c) return '';
      const change = (Math.random() * 6 - 3).toFixed(2);
      const up = change > 0;
      return `
        <div class="watchlist-item" onclick="dashboard.focusCompany('${c.id}')">
          <img src="${c.logo}" alt="${c.name}" onerror="this.src='https://via.placeholder.com/28/7B2FBE/fff?text=${c.id.substring(0,2)}'"/>
          <div class="wl-info">
            <span class="wl-ticker">${c.id}</span>
            <span class="wl-name">${c.name}</span>
          </div>
          <div class="wl-right">
            <span class="wl-change ${up?'up':'down'}">${up?'+':''}${change}%</span>
            <span class="wl-sentiment badge-${c.sentiment}">${c.sentiment}</span>
          </div>
        </div>`;
    }).join('');
  }

  /* ── Alert List ───────────────────────────────────────────── */
  renderAlerts() {
    const container = document.getElementById('alert-list');
    if (!container) return;
    const countEl    = document.getElementById('alert-count');
    const navBadgeEl = document.getElementById('nav-alert-count');
    if (countEl)    countEl.textContent = `${ALERTS.length} ACTIVE`;
    if (navBadgeEl) {
      navBadgeEl.textContent   = ALERTS.length;
      navBadgeEl.style.display = ALERTS.length ? 'flex' : 'none';
    }
    container.innerHTML = ALERTS.map(a => `
      <div class="alert-item alert-${a.severity}" id="alert-${a.id}">
        <div class="alert-dot"></div>
        <div class="alert-body">
          <span class="alert-company">${a.company}</span>
          <p class="alert-msg">${a.message}</p>
          <span class="alert-time">${a.time}</span>
        </div>
        <button class="alert-dismiss" onclick="dashboard.dismissAlert('${a.id}')">✕</button>
      </div>
    `).join('');
  }

  /* ── Sentiment Gauge (Chart.js doughnut) ─────────────────── */
  buildSentimentGauge() {
    const canvas = document.getElementById('sentiment-gauge');
    if (!canvas || !window.Chart) return;

    const pos = NEWS_DATA.filter(n => n.sentiment === 'positive').length;
    const neu = NEWS_DATA.filter(n => n.sentiment === 'neutral').length;
    const neg = NEWS_DATA.filter(n => n.sentiment === 'negative').length;

    const total = pos + neu + neg;
    const wrap  = canvas.parentElement;
    let extTip  = wrap.querySelector('.gauge-ext-tooltip');
    if (!extTip) {
      extTip = document.createElement('div');
      extTip.className = 'gauge-ext-tooltip';
      wrap.appendChild(extTip);
    }

    this.charts.gauge = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['Positive', 'Neutral', 'Negative'],
        datasets: [{
          data: [pos, neu, neg],
          backgroundColor: ['rgba(0,212,177,0.85)', 'rgba(255,179,71,0.85)', 'rgba(255,71,87,0.85)'],
          borderColor:     ['#00D4B1', '#FFB347', '#FF4757'],
          borderWidth: 2,
          hoverOffset: 8,
        }]
      },
      options: {
        cutout: '72%',
        rotation: 0,
        layout: { padding: 10 },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
            external: ({ chart, tooltip }) => {
              if (!tooltip || tooltip.opacity === 0 || !tooltip.dataPoints?.length) {
                extTip.classList.remove('visible');
                return;
              }
              const dp = tooltip.dataPoints[0];
              const el = chart.getDatasetMeta(0)?.data?.[dp.dataIndex];
              if (!el) return;

              const color = dp.dataset.borderColor[dp.dataIndex];
              const pct   = Math.round((dp.parsed / total) * 100);
              extTip.innerHTML = `
                <span class="gt-dot" style="background:${color}"></span>
                <div>
                  <strong>${dp.label}</strong>
                  <small>${dp.parsed} articles (${pct}%)</small>
                </div>`;

              // Position radially outside the doughnut outer radius
              const midAngle = (el.startAngle + el.endAngle) / 2;
              const cos = Math.cos(midAngle);
              const sin = Math.sin(midAngle);
              const rOut = el.outerRadius + 10;
              const px = canvas.offsetLeft + el.x + cos * rOut;
              const py = canvas.offsetTop  + el.y + sin * rOut;

              extTip.style.left = px + 'px';
              extTip.style.top  = py + 'px';
              extTip.style.transform = `translate(${cos >= 0 ? '0%' : '-100%'}, ${sin >= 0 ? '-15%' : '-85%'})`;
              extTip.classList.add('visible');
            }
          }
        },
        animation: { animateRotate: true, animateScale: true, duration: 1400, easing: 'easeOutQuart' }
      }
    });

    // Smooth continuous rotation (pauses on hover so tooltips stay steady)
    let gaugeHovered = false;
    canvas.addEventListener('mouseenter', () => { gaugeHovered = true; });
    canvas.addEventListener('mouseleave', () => {
      gaugeHovered = false;
      extTip.classList.remove('visible');
    });

    const spinGauge = () => {
      if (this.charts.gauge && !gaugeHovered) {
        this.charts.gauge.options.rotation = (this.charts.gauge.options.rotation + 0.18) % 360;
        this.charts.gauge.update('none');
      }
      requestAnimationFrame(spinGauge);
    };
    requestAnimationFrame(spinGauge);

    // Update center text
    const posEl = document.getElementById('gauge-pos');
    const negEl = document.getElementById('gauge-neg');
    const totEl = document.getElementById('gauge-total');
    if (posEl) posEl.textContent = Math.round(pos/total*100) + '%';
    if (negEl) negEl.textContent = Math.round(neg/total*100) + '%';
    if (totEl) totEl.textContent = total + ' articles';
  }

  /* ── Trend Line Chart ─────────────────────────────────────── */
  buildTrendChart() {
    const canvas = document.getElementById('trend-chart');
    if (!canvas || !window.Chart) return;

    this.charts.trend = new Chart(canvas, {
      type: 'line',
      data: {
        labels: TREND_DATA.labels,
        datasets: [
          {
            label: 'Positive',
            data: TREND_DATA.positive,
            borderColor: '#00D4B1',
            backgroundColor: 'rgba(0,212,177,0.1)',
            tension: 0.4, fill: true, pointRadius: 4,
            pointBackgroundColor: '#00D4B1',
          },
          {
            label: 'Neutral',
            data: TREND_DATA.neutral,
            borderColor: '#FFB347',
            backgroundColor: 'rgba(255,179,71,0.08)',
            tension: 0.4, fill: false, pointRadius: 3,
            pointBackgroundColor: '#FFB347',
          },
          {
            label: 'Negative',
            data: TREND_DATA.negative,
            borderColor: '#FF4757',
            backgroundColor: 'rgba(255,71,87,0.1)',
            tension: 0.4, fill: true, pointRadius: 4,
            pointBackgroundColor: '#FF4757',
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: 'rgba(255,255,255,0.7)', font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: 'rgba(255,255,255,0.5)' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: 'rgba(255,255,255,0.5)' }, grid: { color: 'rgba(255,255,255,0.05)' }, min:0, max:100 }
        },
        animation: { duration: 1500 }
      }
    });
  }

  /* ── Sector Radar Chart ───────────────────────────────────── */
  buildSectorChart() {
    const canvas = document.getElementById('sector-chart');
    if (!canvas || !window.Chart) return;

    this.charts.sector = new Chart(canvas, {
      type: 'radar',
      data: {
        labels: SECTOR_RISKS.map(s => s.sector),
        datasets: [{
          label: 'Risk Score',
          data: SECTOR_RISKS.map(s => s.risk),
          borderColor: '#7B2FBE',
          backgroundColor: 'rgba(123,47,190,0.25)',
          pointBackgroundColor: '#00D4B1',
          pointRadius: 4,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: 'rgba(255,255,255,0.7)' } } },
        scales: {
          r: {
            ticks: { color: 'rgba(255,255,255,0.4)', backdropColor:'transparent' },
            grid:  { color: 'rgba(255,255,255,0.08)' },
            pointLabels: { color: 'rgba(255,255,255,0.7)', font: { size: 10 } },
            min: 0, max: 100
          }
        }
      }
    });
  }

  /* ── Live ticker tape ─────────────────────────────────────── */
  startLiveTicker() {
    const tickers = window.COMPANIES?.slice(0, 20).map(c => {
      const change = (Math.random() * 8 - 4).toFixed(2);
      const up = change > 0;
      return `<span class="ticker-item ${up?'up':'down'}">${c.id} ${up?'▲':'▼'} ${Math.abs(change)}%</span>`;
    }).join('') || '';

    const tape = document.getElementById('ticker-tape');
    if (tape) tape.innerHTML = tickers + tickers; // doubled for seamless loop

    // Refresh every 15s with slight random change
    setInterval(() => {
      const items = document.querySelectorAll('.ticker-item');
      items.forEach(item => {
        const change = (Math.random() * 8 - 4).toFixed(2);
        const up = change > 0;
        const id = item.textContent.split(' ')[0];
        item.textContent = `${id} ${up?'▲':'▼'} ${Math.abs(change)}%`;
        item.className = `ticker-item ${up?'up':'down'}`;
      });
    }, 15000);
  }

  /* ── Alert poller (simulates live alerts) ────────────────── */
  startAlertPoller() {
    const liveAlerts = [
      { company:'NVDA', message:'Volume spike: 340% above 30-day average — institutional buying detected', severity:'medium' },
      { company:'XOM',  message:'Oil futures up 4.2% — geopolitical tension signal', severity:'high' },
      { company:'AAPL', message:'Positive earnings surprise: Beat EPS by $0.18', severity:'low' },
    ];
    let idx = 0;
    setInterval(() => {
      const a = liveAlerts[idx % liveAlerts.length];
      this.showToast(a.company, a.message, a.severity);
      idx++;
    }, 30000);
  }

  /* ── Toast notification ──────────────────────────────────── */
  showToast(company, message, severity) {
    const toast = document.createElement('div');
    toast.className = `sw-toast toast-${severity}`;
    toast.innerHTML = `
      <div class="toast-icon">🔔</div>
      <div class="toast-body">
        <strong>${company}</strong>
        <p>${message}</p>
      </div>
      <button onclick="this.parentElement.remove()">✕</button>`;
    document.getElementById('toast-container')?.appendChild(toast);
    setTimeout(() => toast.remove(), 8000);
  }

  /* ── Open news detail modal ──────────────────────────────── */
  openNewsDetail(id) {
    const n = NEWS_DATA.find(x => x.id === id);
    if (!n) return;
    const modal = document.getElementById('news-modal');
    document.getElementById('modal-headline').textContent = n.headline;
    document.getElementById('modal-source').textContent   = `${n.source} · ${n.time}`;
    document.getElementById('modal-summary').textContent  = n.summary;
    document.getElementById('modal-company').textContent  = n.company;
    document.getElementById('modal-sector').textContent   = n.sector;
    document.getElementById('modal-sentiment').textContent = n.sentiment.toUpperCase();
    document.getElementById('modal-sentiment').className  = `modal-badge badge-${n.sentiment}`;
    document.getElementById('modal-risk').style.width     = (n.risk * 100) + '%';
    document.getElementById('modal-risk').style.background= n.color;
    modal.classList.add('active');
  }

  /* ── Focus company on globe ───────────────────────────────── */
  focusCompany(id) {
    const c = window.COMPANIES?.find(co => co.id === id);
    if (!c || !window.globeInstance) return;
    window.globeInstance.onMarkerClick(c);
  }

  /* ── Filter news ─────────────────────────────────────────── */
  filterNews(filter) {
    this.activeFilter = filter;
    this.renderNews(filter, this.activeSentiment);
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === filter));
  }

  /* ── Dismiss alert ───────────────────────────────────────── */
  dismissAlert(id) {
    ALERTS = ALERTS.filter(a => a.id !== id);
    this.renderAlerts();
  }

  /* ── Add to watchlist ────────────────────────────────────── */
  addToWatchlist(id) {
    if (!WATCHLIST.includes(id)) {
      WATCHLIST.unshift(id);
      this.renderWatchlist();
      this.showToast(id, `${id} added to your watchlist`, 'low');
    }
  }

  /* ── Company panel from globe click ─────────────────────── */
  handleCompanySelected(company) {
    const panel = document.getElementById('company-panel');
    if (!panel) return;

    const news = NEWS_DATA.filter(n => n.company === company.id);
    panel.innerHTML = `
      <div class="cp-header">
        <img src="${company.logo}" alt="${company.name}" onerror="this.src=''"/>
        <div>
          <h3>${company.name} <span class="cp-ticker">${company.id}</span></h3>
          <p>${company.city ? company.city + ', ' : ''}${company.country} · ${company.sector}</p>
        </div>
        <button class="btn-primary btn-sm" onclick="dashboard.addToWatchlist('${company.id}')">+ Watch</button>
        <button class="cp-close" onclick="document.getElementById('company-panel').classList.remove('active')">✕</button>
      </div>
      <div class="cp-sentiment">
        <span class="badge-${company.sentiment}">${company.sentiment.toUpperCase()}</span>
        <div class="cp-risk-bar">
          <div style="width:${company.risk*100}%;background:${window.SENTIMENT_COLOR?.[company.sentiment]}"></div>
        </div>
        <span>Risk: ${Math.round(company.risk*100)}%</span>
      </div>
      <div class="cp-news">
        <h4>Related News</h4>
        ${news.length ? news.map(n => `
          <div class="cp-news-item sentiment-${n.sentiment}" onclick="dashboard.openNewsDetail(${n.id})">
            <span class="news-impact" style="color:${n.color}">${n.impact}</span>
            <p>${n.headline}</p>
            <small>${n.time} · ${n.source}</small>
          </div>`).join('') : '<p class="no-news">No recent news for this company.</p>'}
      </div>`;

    panel.classList.add('active');
  }

  /* ── Bind all events ─────────────────────────────────────── */
  bindEvents() {
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => this.filterNews(btn.dataset.filter));
    });

    // Sentiment highlight buttons
    document.querySelectorAll('.sentiment-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = btn.dataset.sentiment;
        this.activeSentiment = this.activeSentiment === s ? null : s;
        btn.classList.toggle('active');
        document.querySelectorAll('.sentiment-btn').forEach(b => { if (b !== btn) b.classList.remove('active'); });
        this.renderNews(this.activeFilter, this.activeSentiment);
        window.globeInstance?.highlightSentiment(this.activeSentiment);
      });
    });

    // Globe company select
    window.addEventListener('companySelected', e => this.handleCompanySelected(e.detail));

    // Modal close
    document.getElementById('modal-close')?.addEventListener('click', () => {
      document.getElementById('news-modal').classList.remove('active');
    });
    document.getElementById('news-modal')?.addEventListener('click', e => {
      if (e.target.id === 'news-modal') e.target.classList.remove('active');
    });

    // Nav toggle (mobile)
    document.getElementById('nav-toggle')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    // Alert threshold form
    document.getElementById('alert-threshold-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const company = document.getElementById('alert-company').value;
      const level   = document.getElementById('alert-level').value;
      this.showToast(company, `Alert configured: notify when ${company} risk > ${level}%`, 'low');
    });

    // Watchlist add form
    document.getElementById('add-watchlist-btn')?.addEventListener('click', () => {
      const val = document.getElementById('watchlist-input').value.trim().toUpperCase();
      if (val) this.addToWatchlist(val);
    });

    // Globe reset
    document.getElementById('globe-reset')?.addEventListener('click', () => {
      window.globeInstance?.resetView();
    });

    // Globe filters (only sector filter buttons)
    document.querySelectorAll('.globe-filter-btn[data-sector]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.globe-filter-btn[data-sector]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        window.globeInstance?.filterBySector(btn.dataset.sector);
      });
    });

    // Sentiment highlight on globe
    document.querySelectorAll('.globe-sentiment-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = btn.dataset.sentiment;
        const wasActive = btn.classList.contains('active');
        document.querySelectorAll('.globe-sentiment-btn').forEach(b => b.classList.remove('active'));
        if (!wasActive) {
          btn.classList.add('active');
          window.globeInstance?.highlightSentiment(s);
        } else {
          window.globeInstance?.highlightSentiment(null);
        }
      });
    });

    // Modal "Set Alert" button
    document.getElementById('modal-set-alert')?.addEventListener('click', () => {
      const company = document.getElementById('modal-company')?.textContent;
      if (company) {
        this.showToast(company, `Alert enabled for ${company} risk signals`, 'medium');
        document.getElementById('news-modal')?.classList.remove('active');
      }
    });
  }
}

// Init
window.addEventListener('DOMContentLoaded', () => {
  window.dashboard = new Dashboard();
});
