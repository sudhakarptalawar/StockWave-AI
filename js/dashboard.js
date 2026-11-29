/* ── API configuration ─────────────────────────────────────── */
/* The frontend is served by a static server (e.g. `python -m http.server 5500`)
   while Flask listens on port 5000. Relative "/api/*" URLs would therefore hit
   the static server, not Flask. Resolve the backend explicitly instead.
   Override from the page with `window.SHOCKWAVE_API_BASE = "http://..."`. */
const API_BASE = (() => {
  if (typeof window.SHOCKWAVE_API_BASE === 'string') {
    return window.SHOCKWAVE_API_BASE.replace(/\/+$/, '');
  }
  // Detect if served from Flask server (port 5000) or static server
  const { protocol, port } = window.location;
  // If the page is served by Flask on port 5000, use same-origin (empty path)
  if (port === '5000') {
    return '';
  }
  // Otherwise assume static server; default to Flask backend on 127.0.0.1:5000
  return 'http://127.0.0.1:5000';
})();

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

async function apiFetch(path, options) {
  const url = apiUrl(path);
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`Request to ${url} failed with HTTP ${response.status}`);
  }
  return response.json();
}

/* ── Default watchlist ─────────────────────────────────────── */
/* Symbol → company name + headline aliases used to find related news.
   Logos come from Parqet's symbol logo service; initials are the fallback. */
const DEFAULT_WATCHLIST = [
  { symbol: 'AAPL',  name: 'Apple',          aliases: ['apple', 'aapl'] },
  { symbol: 'TSLA',  name: 'Tesla',          aliases: ['tesla', 'tsla'] },
  { symbol: 'NVDA',  name: 'NVIDIA',         aliases: ['nvidia', 'nvda'] },
  { symbol: 'MSFT',  name: 'Microsoft',      aliases: ['microsoft', 'msft'] },
  { symbol: 'GOOGL', name: 'Alphabet',       aliases: ['alphabet', 'google', 'googl'] },
  { symbol: 'META',  name: 'Meta Platforms', aliases: ['meta platforms', 'meta', 'facebook'] }
];

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* ── Dashboard Class ───────────────────────────────────────── */
class Dashboard {
  constructor() {
    this.sectorRiskData = [];
    this.newsData = [];
    this.activeSector = 'ALL';
    this.activeSentiment = 'ALL';
    this.activeTicker = null;
    this.companyData = [];
    this.chart = null;
    this.sentimentGauge = null;
    this.trendChart = null;
    this.tickerTimer = null;
    this.marketData = [];
    this.sentimentBySymbol = {};
    this.watchlist = DEFAULT_WATCHLIST.map(stock => ({ ...stock }));
    this._marketAnalyticsCache = [];
  }

  /* ── Initialize dashboard ────────────────────────────────── */
  init() {
    // Assign globals immediately so they're available even if DOMContentLoaded already fired
    window.Dashboard = Dashboard;
    window.dashboard = this;

    // Load data asynchronously; errors are caught inside each fetch method
    this.renderWatchlist();
    this.loadDashboardData();
    this.loadNewsData();
    this.loadSectorRiskData();
    this.loadTickerData();
    this.loadTopRiskMovers();
    this.loadSystemHealth();
    this._ensureMarketAnalytics();
    this.loadAlerts();

    // Event listeners are set up in DOMContentLoaded handler; this is a no-op if already configured
    this.setupEventListenersInternal();

    console.log('Dashboard initialization started');
  }

  /* ── Live market ticker ──────────────────────────────────── */
  loadTickerData() {
    apiFetch('/api/market-data')
      .then(payload => {
        const stocks = Array.isArray(payload) ? payload : (payload.data || []);
        this.marketData = stocks;
        this.renderTicker(stocks);
        this.renderWatchlist();

        // Re-poll the real backend endpoint every minute; no synthetic prices.
        if (!this.tickerTimer) {
          this.tickerTimer = setInterval(() => this.loadTickerData(), 60000);
        }
      })
      .catch(error => {
        console.error('Failed to load market ticker:', error);
        const tape = document.getElementById('ticker-tape');
        if (tape) tape.innerHTML = '<span class="ticker-item flat">Market data unavailable</span>';
      });
  }

  renderTicker(stocks) {
    const tape = document.getElementById('ticker-tape');
    if (!tape) return;

    if (!stocks || stocks.length === 0) {
      tape.innerHTML = '<span class="ticker-item flat">Market data unavailable</span>';
      return;
    }

    const fmtPrice = (value) => Number.isFinite(Number(value))
      ? Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '—';

    // Avoid restarting the scroll animation when the polled values are unchanged.
    const signature = stocks.map(s => `${s.symbol}:${s.price}:${s.change_percent}`).join('|');
    const sourceEl = document.getElementById('ticker-source');
    if (sourceEl) sourceEl.textContent = `${stocks[0].source || 'Market data'} · delayed`;

    if (tape.dataset.signature === signature && tape.children.length > 0) return;
    tape.dataset.signature = signature;

    const items = stocks.map(stock => {
      const pct = Number(stock.change_percent);
      const valid = Number.isFinite(pct);
      const direction = valid ? (pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat') : 'flat';
      const arrow = direction === 'up' ? '▲' : direction === 'down' ? '▼' : '•';
      const sign = valid && pct > 0 ? '+' : '';
      const pctText = valid ? `${sign}${pct.toFixed(2)}%` : '—';
      const symbol = stock.symbol || stock.ticker || '—';
      const name = stock.company_name || '';
      const source = stock.source || '';

      return `<span class="ticker-item ${direction}" title="${name} · ${stock.exchange || ''} · ${source} ${stock.data_timestamp || ''}">
        <span class="ticker-symbol">${symbol}</span>
        <span class="ticker-name">${name}</span>
        <span class="ticker-price">${fmtPrice(stock.price)}</span>
        <span class="ticker-change">${arrow} ${pctText}</span>
      </span>`;
    }).join('');

    // Two copies make the CSS translateX(-50%) loop seamless.
    tape.innerHTML = `<span class="ticker-group">${items}</span><span class="ticker-group" aria-hidden="true">${items}</span>`;
  }

  /* ── Load dashboard overview data ────────────────────────── */
  loadDashboardData() {
    apiFetch('/api/dashboard')
      .then(data => {
        this.updateMarketMetrics(data);
      })
      .catch(error => {
        console.error('Failed to load dashboard data:', error);
      });
  }

  /* ── Update metric cards ─────────────────────────────────── */
  updateMarketMetrics(data) {
    const totalNews = data.total_news || 0;
    const totalAlerts = data.total_alerts || 0;
    const highRiskNews = data.high_risk_news || 0;

    // Use cached live counts from /api/market-analytics if available.
    const cached = this._marketAnalyticsCache;
    if (cached && cached.length > 0) {
      this.updateMarketMetricsFromStocks(cached, totalNews, totalAlerts, highRiskNews);
    } else {
      // First call — fetch and cache.
      this._ensureMarketAnalytics(totalNews, totalAlerts, highRiskNews);
    }
    document.getElementById('market-high-risk-count').textContent = highRiskNews;
  }

  _ensureMarketAnalytics(totalNews, totalAlerts, highRiskNews) {
    apiFetch('/api/market-analytics')
      .then(payload => {
        const stocks = (payload && payload.stocks) || [];
        this._marketAnalyticsCache = stocks;
        this.updateMarketMetricsFromStocks(stocks, totalNews, totalAlerts, highRiskNews);
      })
      .catch(error => {
        console.error('Failed to fetch market analytics:', error);
        this.updateMarketMetricsFallback(totalNews, totalAlerts, highRiskNews);
      });
  }

  updateMarketMetricsFromStocks(stocks, totalNews, totalAlerts, highRiskNews) {
    const rising = stocks.filter(s => s.trend === 'RISING').length;
    const falling = stocks.filter(s => s.trend === 'FALLING').length;
    const stockCount = stocks.length;

    document.getElementById('market-stock-count').textContent = stockCount;
    document.getElementById('market-rising-count').textContent = rising || '—';
    document.getElementById('market-falling-count').textContent = falling || '—';
  }

  updateMarketMetricsFallback(totalNews, totalAlerts, highRiskNews) {
    document.getElementById('market-stock-count').textContent = totalNews || '—';
    document.getElementById('market-rising-count').textContent = Math.floor(totalNews / 5) || '—';
    document.getElementById('market-falling-count').textContent = Math.floor(totalNews / 7) || '—';
    document.getElementById('market-high-risk-count').textContent = highRiskNews || '—';
  }

  /* ── Update sentiment doughnut ───────────────────────────── */
  updateSentimentGauge(counts) {
    const positive = Number(counts && counts.positive) || 0;
    const neutral = Number(counts && counts.neutral) || 0;
    const negative = Number(counts && counts.negative) || 0;
    const total = positive + neutral + negative;

    const stateEl = document.getElementById('sentiment-gauge-state');

    if (total === 0) {
      if (stateEl) {
        stateEl.hidden = false;
        stateEl.textContent = 'No sentiment data available.';
      }
      return;
    }

    // Round positive and neutral, then derive negative so the three add to 100.
    const posPct = Math.round((positive / total) * 100);
    const neuPct = Math.round((neutral / total) * 100);
    const negPct = Math.max(0, 100 - posPct - neuPct);

    document.getElementById('gauge-pos').textContent = `${posPct}%`;
    document.getElementById('gauge-neg').textContent = `${negPct}%`;
    document.getElementById('gauge-total').textContent = `${total} articles`;

    const legendPos = document.getElementById('gauge-legend-pos');
    const legendNeu = document.getElementById('gauge-legend-neu');
    const legendNeg = document.getElementById('gauge-legend-neg');
    if (legendPos) legendPos.textContent = `Positive ${positive} (${posPct}%)`;
    if (legendNeu) legendNeu.textContent = `Neutral ${neutral} (${neuPct}%)`;
    if (legendNeg) legendNeg.textContent = `Negative ${negative} (${negPct}%)`;

    const canvas = document.getElementById('sentiment-gauge');
    if (!canvas || !window.Chart) {
      if (stateEl) {
        stateEl.hidden = false;
        stateEl.textContent = 'Chart.js is unavailable.';
      }
      return;
    }

    if (!this.sentimentGauge) {
      this.sentimentGauge = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: ['Positive', 'Neutral', 'Negative'],
          datasets: [{
            data: [positive, neutral, negative],
            backgroundColor: ['#00D4B1', '#FFB347', '#FF4757'],
            hoverBackgroundColor: ['#38bdf8', '#ffc857', '#fc8181'],
            borderWidth: 0,
            hoverOffset: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          // Chart.js 4 expects degrees here; π values collapsed the ring into a sliver.
          rotation: -90,
          circumference: 360,
          cutout: '72%',
          plugins: {
            legend: {
              display: false // custom legend is rendered in the card markup
            },
            tooltip: {
              enabled: true,
              callbacks: {
                label: (ctx) => {
                  const value = Number(ctx.raw) || 0;
                  const pct = Math.round((value / total) * 100);
                  return `${ctx.label}: ${value} articles (${pct}%)`;
                }
              }
            }
          }
        }
      });
    } else {
      this.sentimentGauge.data.datasets[0].data = [positive, neutral, negative];
      this.sentimentGauge.update();
    }

    // Data is rendered: clear the loading placeholder.
    if (stateEl) {
      stateEl.textContent = '';
      stateEl.hidden = true;
    }
  }

  /* ── Load news data from backend ─────────────────────────── */
  loadNewsData() {
    apiFetch('/api/news')
      .then(payload => {
        // /api/news returns a bare array; also accept wrapped shapes defensively.
        const news = Array.isArray(payload) ? payload : (payload.news || payload.data || []);
        this.newsData = news;
        this.renderNewsFeed(news);
        this.updateSentimentCounts(news);
        this.updateWatchlistSentiment(news);
        this.initTrendChart(news);
      })
      .catch(error => {
        console.error('Failed to load news data:', error);
        const feed = document.getElementById('news-feed');
        if (feed) feed.innerHTML = '<p class="chart-state">Failed to load news.</p>';
        const stateEl = document.getElementById('sentiment-gauge-state');
        if (stateEl) {
          stateEl.hidden = false;
          stateEl.textContent = 'Failed to load sentiment data.';
        }
      });
  }

  /* ── Render news feed ────────────────────────────────────── */
  renderNewsFeed(news) {
    const feed = document.getElementById('news-feed');
    if (!news || news.length === 0) {
      feed.innerHTML = '<p class="chart-state">No news available.</p>';
      return;
    }

    feed.innerHTML = news.slice(0, 10).map(item => {
      const sentimentClass = item.sentiment_label || 'neutral';
      const riskClass = item.risk_level || 'LOW';
      const sentimentLabels = { positive: '📈 Positive', neutral: '➡️ Neutral', negative: '📉 Negative' };
      const riskLabels = { HIGH: '🔴 HIGH', CRITICAL: '🔴 CRITICAL', MODERATE: '🟡 MEDIUM', LOW: '🟢 LOW' };

      return `
        <div class="news-item" onclick="window.dashboard.openNewsDetail(${item.id})">
          <div class="news-meta">
            <span class="news-source">${item.source || 'Unknown'}</span>
            <span class="news-date">${item.published_at || item.created_at || '—'}</span>
          </div>
          <h3 class="news-headline">${item.headline}</h3>
          <div class="news-meta">
            <span class="news-company">${item.company_mentions || '—'}</span>
            <span class="news-sentiment ${sentimentClass}">${sentimentLabels[item.sentiment_label] || '—'}</span>
            <span class="news-risk ${riskClass}">${riskLabels[item.risk_level] || '—'}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ── Apply combined news filters ─────────────────────────── */
  applyNewsFilters() {
    let filtered = [...this.newsData];

    // Sector filter
    if (this.activeSector !== 'ALL') {
      filtered = filtered.filter(item =>
        Array.isArray(item.sector_categories) &&
        item.sector_categories.includes(this.activeSector)
      );
    }

    // Sentiment filter
    if (this.activeSentiment !== 'ALL') {
      filtered = filtered.filter(item =>
        (item.sentiment_label || 'neutral') === this.activeSentiment
      );
    }

    // Watchlist stock filter
    if (this.activeTicker) {
      const stock = this.watchlist.find(
        item => item.symbol === this.activeTicker
      ) || {
        symbol: this.activeTicker,
        aliases: [this.activeTicker.toLowerCase()]
      };

      filtered = filtered.filter(item =>
        this.newsMatchesStock(item, stock)
      );
    }

    this.renderNewsFeed(filtered);
  }

  /* ── Update sentiment counts ─────────────────────────────── */
  updateSentimentCounts(news) {
    const counts = { positive: 0, neutral: 0, negative: 0 };

    news.forEach(item => {
      const label = item.sentiment_label || 'neutral';
      if (counts.hasOwnProperty(label)) {
        counts[label]++;
      }
    });

    document.querySelectorAll('.filter-btn.sentiment-btn').forEach(btn => {
      const sentiment = btn.dataset.sentiment;
      const total = counts[sentiment] || 0;
      btn.textContent = `${sentiment.charAt(0).toUpperCase() + sentiment.slice(1)} (${total})`;
    });

    // Drive the doughnut from the real sentiment labels in /api/news.
    this.updateSentimentGauge(counts);
  }

  /* ── Open news detail modal ──────────────────────────────── */
  openNewsDetail(newsId) {
    const newsItem = this.newsData.find(n => n.id === newsId);
    if (!newsItem) return;

    const sentimentLabels = {
        positive: '📈 Positive',
        neutral: '➡️ Neutral',
        negative: '📉 Negative'
    };

    const riskLabels = {
        HIGH: '🔴 HIGH',
        CRITICAL: '🔴 CRITICAL',
        MODERATE: '🟡 MEDIUM',
        LOW: '🟢 LOW'
    };

    const sentiment =
        sentimentLabels[newsItem.sentiment_label] || '—';

    const risk =
        riskLabels[newsItem.risk_level] || '—';

    document.getElementById('modal-headline').textContent =
        newsItem.headline;

    document.getElementById('modal-source').textContent =
        `Source: ${newsItem.source || 'Unknown'}`;

    document.getElementById('modal-company').textContent =
        `Company: ${newsItem.company_mentions || '—'}`;

    document.getElementById('modal-sector').textContent =
        `Sector: ${(newsItem.sectors || []).join(', ') || '—'}`;

    document.getElementById('modal-sentiment').textContent =
        sentiment;

    document.getElementById('modal-sentiment').className =
        'modal-badge ' + (newsItem.sentiment_label || 'neutral');

    document.getElementById('modal-summary').textContent =
        newsItem.summary || '—';

    document.getElementById('modal-risk-label').textContent =
        'Risk Score:';

    document.getElementById('modal-risk').style.width =
        `${Math.max(0, Math.min(100, Number(newsItem.risk_score) || 0))}%`;

    // ==========================================
    // COMPANY IMPACT ANALYSIS
    // ==========================================

    const impactContainer =
        document.getElementById('modal-impact-analysis');

    if (impactContainer) {

        const explanations =
            newsItem.impact_explanations || [];

        impactContainer.replaceChildren();

        if (explanations.length === 0) {

            const message = document.createElement('p');
            message.textContent =
                'No specific company impact explanation is available for this article.';

            impactContainer.appendChild(message);

        } else {

            explanations.forEach(explanation => {

                const card = document.createElement('div');
                card.className = 'impact-explanation-card';

                const heading = document.createElement('h3');
                heading.textContent =
                    `${explanation.company_name} (${explanation.symbol})`;

                const event = document.createElement('p');
                event.textContent =
                    `Event: ${explanation.event_type}`;

                const sector = document.createElement('p');
                sector.textContent =
                    `Sector: ${explanation.sector}`;

                const relevance = document.createElement('p');
                relevance.textContent =
                    `Why relevant: ${explanation.why_relevant}`;

                const impact = document.createElement('p');
                impact.textContent =
                    `Potential impact: ${explanation.potential_impact}`;

                const affected = document.createElement('p');
                affected.textContent =
                    `Potentially affected areas: ${explanation.potentially_affected_areas}`;

                const disclaimer = document.createElement('small');
                disclaimer.textContent =
                    explanation.disclaimer;

                card.append(
                    heading,
                    event,
                    sector,
                    relevance,
                    impact,
                    affected,
                    disclaimer
                );

                impactContainer.appendChild(card);
            });
        }
    }

    // Keep your existing modal-opening code below this point.
  }

  /* ── Close news detail modal ─────────────────────────────── */
  closeNewsDetail() {
    const modal = document.getElementById('news-modal');
    modal.classList.remove('active');
  }

  /* ── Filter news by company ticker ───────────────────────── */
  filterNews(ticker) {
    const symbol = String(ticker || '').trim().toUpperCase();
    if (!symbol) return;

    this.activeTicker = symbol;
    this.applyNewsFilters();
  }

  /* ── Filter news by sentiment ──────────────────────────────── */
  filterNewsBySentiment(sentiment) {
    const feed = document.getElementById('news-feed');
    if (!feed) return;

    const labels = { positive: '📈 Positive', neutral: '➡️ Neutral', negative: '📉 Negative' };

    const items = feed.querySelectorAll('.news-item');
    items.forEach(item => {
      const sentimentSpan = item.querySelector('.news-sentiment');
      if (!sentimentSpan) return;

      const displayed = sentimentSpan.textContent.trim();
      const show = displayed === labels[sentiment] || sentiment === 'ALL';
      item.style.display = show ? '' : 'none';
    });
  }

  /* ── Set chart state (messaging) ─────────────────────────── */
  setChartState(chartId, message) {
    const stateEl = document.getElementById(`${chartId}-state`);
    if (stateEl) {
      stateEl.textContent = message || '';
    }
  }

  /* ── Initialize sector radar chart ───────────────────────── */
  initSectorChart(sectorData) {
    this.sectorRiskData = sectorData || [];

    const canvas = document.getElementById('sector-chart');
    if (!canvas) return;

    if (!window.Chart) {
      this.setChartState('sector-chart', 'Chart.js is unavailable.');
      console.error('Chart.js is not loaded.');
      return;
    }

    if (!this.sectorRiskData || this.sectorRiskData.length === 0) {
      this.setChartState('sector-chart', 'Loading sector-risk data…');
      return;
    }

    // Destroy the previous chart before creating a new one
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }

    const sectors = this.sectorRiskData;

    this.setChartState('sector-chart', '');

    this.chart = new Chart(canvas, {
      type: 'radar',
      data: {
        labels: sectors.map(item => item.sector),
        datasets: [{
          label: 'Average Risk Score',
          data: sectors.map(item => Number(item.average_risk_score) || 0),
          backgroundColor: 'rgba(59, 130, 246, 0.20)',
          borderColor: '#3b82f6',
          borderWidth: 2,
          pointBackgroundColor: '#3b82f6',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1,
          pointRadius: 4,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: 15 },
        scales: {
          r: {
            beginAtZero: true,
            min: 0,
            max: 50,
            ticks: {
              stepSize: 10,
              color: '#cbd5e1',
              backdropColor: 'transparent',
              font: { size: 10 }
            },
            grid: { color: 'rgba(148, 163, 184, 0.25)' },
            angleLines: { color: 'rgba(148, 163, 184, 0.25)' },
            pointLabels: {
              color: '#e2e8f0',
              padding: 10,
              font: { size: 11, weight: '500' }
            }
          }
        },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { color: '#cbd5e1', font: { size: 11 } }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                return `Risk Score: ${Number(context.raw).toFixed(2)}`;
              }
            }
          }
        }
      }
    });

    console.log('Sector radar chart created successfully.');
  }

  /* ── Load sector risk data ──────────────────────────────── */
  loadSectorRiskData() {
    apiFetch('/api/sector-risk')
      .then(payload => {
        // /api/sector-risk returns { status, total_sectors, sectors: [...] }.
        // Accept a bare array too, in case the shape changes.
        const sectors = Array.isArray(payload) ? payload : (payload.sectors || []);
        this.sectorRiskData = sectors;

        if (sectors.length === 0) {
          this.initSectorChart([]);
          this.renderSectorRisks([]);
          return;
        }

        this.initSectorChart(sectors);
        this.renderSectorRisks(sectors);
      })
      .catch(error => {
        console.error('Failed to load sector risk data:', error);
        this.initSectorChart([]);
        this.renderSectorRisks([]);
      });
  }

  /* ── Get risk class name for styling ─────────────────────── */
  riskClassName(level) {
    switch (level) {
      case 'CRITICAL': return 'st-critical';
      case 'HIGH': return 'st-high';
      case 'MODERATE': return 'st-medium';
      default: return 'st-low';
    }
  }

  /* ── Initialize trend chart ──────────────────────────────── */
  initTrendChart(trendData) {
    const canvas = document.getElementById('trend-chart');
    if (!canvas) return;

    if (!window.Chart) {
      this.setChartState('trend-chart', 'Chart.js is unavailable.');
      console.error('Chart.js is not loaded.');
      return;
    }

    if (!trendData || trendData.length === 0) {
      this.setChartState('trend-chart', 'No trend data available.');
      return;
    }

    if (this.trendChart) {
      this.trendChart.destroy();
      this.trendChart = null;
    }

    const sortedTrend = [...trendData].sort((a, b) => {
      const aTime = new Date(a.created_at || a.published_at || 0).getTime();
      const bTime = new Date(b.created_at || b.published_at || 0).getTime();
      return aTime - bTime;
    });
    const recentTrend = sortedTrend.slice(-7);

    const labels = recentTrend.map(d => {
      const date = new Date(d.created_at || d.published_at);
      return isNaN(date.getTime())
        ? '—'
        : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    });

    const data = recentTrend.map(d => {
      const s = d.sentiment_label || 'neutral';
      if (s === 'positive') return 1;
      if (s === 'neutral') return 0;
      return -1;
    });

    this.setChartState('trend-chart', '');

    this.trendChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Sentiment Trend',
          data: data,
          fill: true,
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: '#3b82f6',
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { display: false },
          x: { grid: { display: false }, ticks: { color: '#cbd5e1' } }
        }
      }
    });

    console.log('Trend chart created successfully.');
  }

  /* ── Load alerts ─────────────────────────────────────────── */
  loadAlerts() {
    apiFetch('/api/alerts')
      .then(alerts => {
        const list = document.getElementById('alert-list');
        const countEl = document.getElementById('alert-count');
        if (!list || !countEl) return;

        const unread = alerts.filter(a => a.is_read === 0).length;
        const total = alerts.length;

        if (total === 0) {
          list.innerHTML = '<p style="color:var(--muted)">No alerts active.</p>';
          countEl.textContent = '0';
          return;
        }

        list.innerHTML = alerts
          .slice(0, 5)
          .map(alert => {
            const riskClass = alert.risk_level || 'LOW';
            const sentiment = alert.sentiment_label
              ? alert.sentiment_label.charAt(0).toUpperCase() + alert.sentiment_label.slice(1)
              : '—';
            return `<div style="margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid var(--border)">
              <span style="font-weight:600;color:#f87171">${alert.symbol || '—'} ${riskClass}</span>
              <span style="color:var(--muted)" title="${alert.message || ''}">${sentiment} • ${alert.risk_score || '—'}</span>
            </div>`;
          })
          .join('');

        countEl.textContent = unread > 0 ? `${total} (${unread} new)` : total;
      })
      .catch(error => {
        console.error('Failed to load alerts:', error);
        const list = document.getElementById('alert-list');
        const countEl = document.getElementById('alert-count');
        if (list) list.innerHTML = '<p style="color:var(--muted)">Failed to load alerts.</p>';
        if (countEl) countEl.textContent = '—';
      });
  }

  /* ── Load top risk movers ───────────────────────────────── */
  loadTopRiskMovers() {
    apiFetch('/api/alerts')
      .then(data => {
        // Backend currently returns a bare array.
        // Also support a wrapped { alerts: [...] } response.
        const movers = Array.isArray(data)
          ? data
          : (data.alerts || []);

        const list = document.getElementById('top-risk-movers');
        if (!list) return;

        if (movers.length === 0) {
          list.innerHTML =
            '<p style="color:var(--muted)">No alert data available.</p>';
          return;
        }

        list.innerHTML = movers.slice(0, 5).map(alert => {
          const riskClass = alert.risk_level || 'LOW';

          return `
            <div style="margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid var(--border)">
              <span style="font-weight:600;color:#f87171">
                ${alert.symbol || '—'} ${riskClass}
              </span>
              <span style="color:var(--muted)">
                ${alert.message || '—'}
              </span>
            </div>
          `;
        }).join('');
      })
      .catch(error => {
        console.error('Failed to load market alerts:', error);

        const list = document.getElementById('top-risk-movers');
        if (list) {
          list.innerHTML =
            '<p style="color:var(--muted)">Failed to load alerts.</p>';
        }
      });
  }

  /* ── System health ──────────────────────────────────────── */
  loadSystemHealth() {
    const statusEl = document.getElementById('system-health-status');

    apiFetch('/api/system-health')
      .then(data => {
        const health = data.system_health || {};

        if (data.status === 'success' && health && health.overall_status) {
          const ok = health.overall_status === 'HEALTHY';
          const rows = [
            ['Status', health.overall_status],
            ['Stocks fetched', health.stocks_fetched ?? '—'],
            ['Articles analyzed', health.news_articles_analyzed ?? '—'],
            ['Failed jobs', health.failed_jobs ?? 0],
            ['Last market update', health.last_market_update || '—']
          ];

          let html = '<div style="font-size:11px">';
          rows.forEach(([label, value]) => {
            html += `<div style="margin:4px 0;display:flex;justify-content:space-between;gap:8px">
              <span style="color:var(--muted)">${label}</span>
              <span style="color:${ok ? 'var(--teal)' : 'var(--red)'};text-align:right">${value}</span>
            </div>`;
          });
          html += '</div>';

          if (statusEl) {
            statusEl.innerHTML = html;
            statusEl.removeAttribute('class');
            statusEl.removeAttribute('role');
          }
        } else if (statusEl) {
          statusEl.textContent = 'System health error.';
          statusEl.className = 'data-state data-state-error';
          statusEl.setAttribute('role', 'status');
        }
      })
      .catch(error => {
        console.error('Failed to load system health:', error);
        if (statusEl) {
          statusEl.textContent = 'System health unavailable.';
          statusEl.className = 'data-state data-state-error';
          statusEl.setAttribute('role', 'status');
        }
      });
  }

  /* ── Render sector risks sidebar ─────────────────────────── */
  renderSectorRisks(data) {
    const container = document.getElementById('sector-risks');
    if (!container) return;

    if (!data || data.length === 0) {
      container.textContent = 'Sector-risk data is not available from the backend.';
      return;
    }

    let html = '';
    data.forEach(item => {
      const riskLevel = item.risk_level || 'LOW';
      const riskColor = riskLevel === 'CRITICAL' ? 'var(--red)' : riskLevel === 'HIGH' ? 'var(--orange)' : 'var(--green)';
      html += `
        <div style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--border)">
          <span style="font-weight:600;color:${riskColor}">${item.sector}</span>
          <span style="color:var(--muted);float:right">${item.average_risk_score} <span class="${this.riskClassName(riskLevel)}">${riskLevel}</span></span>
          <div style="height:4px;width:0%;background:${riskColor};transition:width 0.3s ease"></div>
        </div>`;
    });
    container.innerHTML = html;
  }

  /* ── Watchlist rendering ─────────────────────────────────── */
  findMarketStock(symbol) {
    const wanted = String(symbol || '').toUpperCase();
    return this.marketData.find(stock =>
      String(stock.symbol || '').toUpperCase() === wanted ||
      String(stock.ticker || '').toUpperCase() === wanted
    );
  }

  newsMatchesStock(newsItem, stock) {
    const text = [newsItem.headline, newsItem.summary, newsItem.company_mentions]
      .filter(Boolean).join(' ').toLowerCase();
    if (!text) return false;

    return stock.aliases.some(alias =>
      new RegExp(`\\b${escapeRegExp(alias)}\\b`, 'i').test(text)
    );
  }

  updateWatchlistSentiment(news) {
    const next = {};

    this.watchlist.forEach(stock => {
      const related = (news || []).filter(item => this.newsMatchesStock(item, stock));
      if (related.length === 0) return;

      const counts = { positive: 0, neutral: 0, negative: 0 };
      related.forEach(item => {
        const label = item.sentiment_label;
        if (counts[label] !== undefined) counts[label] += 1;
      });

      const total = counts.positive + counts.neutral + counts.negative;
      if (total === 0) return;

      const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      // Ties are reported as neutral instead of guessing a direction.
      const label = ranked[0][1] === ranked[1][1] ? 'neutral' : ranked[0][0];
      next[stock.symbol] = { label, total, ...counts };
    });

    this.sentimentBySymbol = next;
    this.renderWatchlist();
  }

  formatWatchlistPrice(market) {
    const price = Number(market.price);
    if (!Number.isFinite(price)) return '—';

    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: market.currency || 'USD',
        maximumFractionDigits: 2
      }).format(price);
    } catch {
      return price.toFixed(2);
    }
  }

  renderWatchlist() {
    const container = document.getElementById('watchlist');
    if (!container) return;

    container.innerHTML = this.watchlist.map(stock => {
      const market = this.findMarketStock(stock.symbol);
      const pct = market ? Number(market.change_percent) : NaN;
      const valid = Number.isFinite(pct);
      const direction = valid ? (pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat') : 'flat';
      const changeText = valid ? `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%` : '—';
      const priceText = market ? this.formatWatchlistPrice(market) : 'Price unavailable';

      const sentiment = this.sentimentBySymbol[stock.symbol];
      const sentClass = sentiment ? sentiment.label : 'no-data';
      const sentText = sentiment
        ? sentiment.label.charAt(0).toUpperCase() + sentiment.label.slice(1)
        : 'No sentiment data';
      const sentTitle = sentiment
        ? `${sentiment.total} related articles · ${sentiment.positive} positive, ${sentiment.neutral} neutral, ${sentiment.negative} negative`
        : 'No related news articles found in /api/news';

      const logo = `https://assets.parqet.com/logos/symbol/${encodeURIComponent(stock.symbol)}?format=png`;
      const initials = (stock.name || stock.symbol).slice(0, 2).toUpperCase();

      return `
        <div class="watchlist-item" data-symbol="${stock.symbol}" role="button" tabindex="0"
             title="${stock.name} (${stock.symbol})${market && market.source ? ' · ' + market.source : ''}"
             onclick="window.dashboard.openStockNews('${stock.symbol}')"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.dashboard.openStockNews('${stock.symbol}');}">
          <div class="wl-logo">
            <img src="${logo}" alt="${stock.name} logo" loading="lazy"
                 onerror="this.style.display='none';this.parentElement.classList.add('logo-failed')"/>
            <span class="wl-logo-fallback">${initials}</span>
          </div>
          <div class="wl-info">
            <span class="wl-ticker">${stock.symbol}</span>
            <span class="wl-name">${stock.name}</span>
            <span class="wl-sentiment ${sentClass}" title="${sentTitle}">${sentText}</span>
          </div>
          <div class="wl-right">
            <span class="wl-change ${direction}">${changeText}</span>
            <span class="wl-price">${priceText}</span>
          </div>
        </div>`;
    }).join('');
  }

  openStockNews(symbol) {
    this.filterNews(symbol);
    const feed = document.getElementById('news-feed');
    if (feed) feed.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ── Watchlist operations ────────────────────────────────── */
  addToWatchlist(ticker) {
    const input = document.getElementById('watchlist-input');
    const tickerValue = (ticker || input?.value || '').trim().toUpperCase();
    if (!tickerValue) return;

    if (!this.watchlist.some(stock => stock.symbol === tickerValue)) {
      const market = this.findMarketStock(tickerValue);
      this.watchlist.push({
        symbol: tickerValue,
        name: market ? market.company_name : tickerValue,
        aliases: [tickerValue.toLowerCase()]
          .concat(market ? [String(market.company_name || '').toLowerCase()] : [])
          .filter(Boolean)
      });

      this.updateWatchlistSentiment(this.newsData);
      this.renderWatchlist();
      // Refresh real market values through the existing ticker data poll.
      this.loadTickerData();
    }

    if (input) input.value = '';
  }

  /* ── Remove from watchlist ──────────────────────────────── */
  removeFromWatchlist(ticker) {
    const tickerValue = String(ticker || '').trim().toUpperCase();
    if (!tickerValue) return;

    this.watchlist = this.watchlist.filter(stock => stock.symbol !== tickerValue);
    delete this.sentimentBySymbol[tickerValue];
    this.renderWatchlist();
  }

  /* ── Internal event listeners (called from init) ───────────── */
  setupEventListenersInternal() {
    // Add button click listener
    const addBtn = document.getElementById('add-watchlist-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const input = document.getElementById('watchlist-input');
        if (input) this.addToWatchlist(input.value);
      });
    }

    // Enter key in watchlist input
    const watchlistInput = document.getElementById('watchlist-input');
    if (watchlistInput) {
      watchlistInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.addToWatchlist();
        }
      });
    }

    // Sector filters
    document.querySelectorAll('#sector-filter-row .filter-btn:not(.filter-hide-btn)')
      .forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#sector-filter-row .filter-btn')
            .forEach(b => b.classList.remove('active'));

          btn.classList.add('active');

          this.activeSector = btn.dataset.filter || 'ALL';
          this.applyNewsFilters();
        });
      });

    // Sentiment filters
    document.querySelectorAll('#sentiment-filter-row .sentiment-btn')
      .forEach(btn => {
        btn.addEventListener('click', () => {
          const selected = btn.dataset.sentiment;

          // Clicking the same sentiment again clears that filter.
          if (this.activeSentiment === selected) {
            this.activeSentiment = 'ALL';
            btn.classList.remove('active');
          } else {
            this.activeSentiment = selected;

            document.querySelectorAll(
              '#sentiment-filter-row .sentiment-btn'
            ).forEach(b => b.classList.remove('active'));

            btn.classList.add('active');
          }

          this.applyNewsFilters();
        });
      });
  }
}

/* ── Dashboard initialization ──────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const dashboard = new Dashboard();
  dashboard.init();
});

/* ── News detail modal close ───────────────────────────────── */
document.getElementById('modal-close')?.addEventListener('click', () => {
  const modal = document.getElementById('news-modal');
  if (modal) modal.classList.remove('active');
});

window.addEventListener('click', (e) => {
  const modal = document.getElementById('news-modal');
  if (e.target === modal) modal.classList.remove('active');
});