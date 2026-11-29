import feedparser
import re
import html
from urllib.parse import quote_plus
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime


# ==========================================
# SHOCKWAVE AI - FINANCIAL NEWS FETCHER
# ==========================================

COMPANIES = {
    "RELIANCE": {
        "aliases": [
            "Reliance Industries",
            "Reliance Industries Limited"
        ],
        "queries": [
            '"Reliance Industries" financial news',
            '"Reliance Industries" stock market',
            '"Reliance Jio" business news',
            '"Reliance Retail" business news'
        ]
    },

    "HDFCBANK": {
        "aliases": [
            "HDFC Bank",
            "HDFC Bank Limited"
        ],
        "queries": [
            '"HDFC Bank" financial news',
            '"HDFC Bank" stock market',
            '"HDFC Bank" quarterly results',
            '"HDFC Bank" banking news'
        ]
    },

    "INFY": {
        "aliases": [
            "Infosys",
            "Infosys Limited"
        ],
        "queries": [
            '"Infosys" financial news',
            '"Infosys" stock market',
            '"Infosys" business updates',
            '"Infosys" quarterly results'
        ]
    },

    "TATAMOTORS": {
        "aliases": [
            "Tata Motors",
            "Tata Motors Limited"
        ],
        "queries": [
            '"Tata Motors" financial news',
            '"Tata Motors" stock market',
            '"Tata Motors" business updates',
            '"Tata Motors" quarterly results'
        ]
    },

    "ICICIBANK": {
        "aliases": [
            "ICICI Bank",
            "ICICI Bank Limited"
        ],
        "queries": [
            '"ICICI Bank" financial news',
            '"ICICI Bank" stock market',
            '"ICICI Bank" quarterly results',
            '"ICICI Bank" banking news'
        ]
    },

    "WIPRO": {
        "aliases": [
            "Wipro",
            "Wipro Limited"
        ],
        "queries": [
            '"Wipro" financial news',
            '"Wipro" stock market',
            '"Wipro" business updates',
            '"Wipro" quarterly results'
        ]
    },

    # Phase 3 — extended coverage (Google News RSS may return 0 results
    # until relevant articles are published, but the pipeline must support them).
    "AAPL": {
        "aliases": [
            "Apple",
            "Apple Inc.",
            "AAPL"
        ],
        "queries": [
            '"Apple" financial news',
            '"Apple" stock market',
            '"Apple" earnings',
            '"Apple" product launch'
        ]
    },

    "TSLA": {
        "aliases": [
            "Tesla",
            "Tesla Inc.",
            "TSLA"
        ],
        "queries": [
            '"Tesla" financial news',
            '"Tesla" stock market',
            '"Tesla" deliveries',
            '"Tesla" earnings'
        ]
    },

    "NVDA": {
        "aliases": [
            "NVIDIA",
            "NVIDIA Corporation",
            "NVDA"
        ],
        "queries": [
            '"NVIDIA" financial news',
            '"NVIDIA" stock market',
            '"NVIDIA" GPUs',
            '"NVIDIA" earnings'
        ]
    },

    "MSFT": {
        "aliases": [
            "Microsoft",
            "Microsoft Corporation",
            "MSFT"
        ],
        "queries": [
            '"Microsoft" financial news',
            '"Microsoft" stock market',
            '"Microsoft" earnings',
            '"Microsoft" AI'
        ]
    },

    "GOOGL": {
        "aliases": [
            "Alphabet",
            "Alphabet Inc.",
            "GOOGL",
            "Google"
        ],
        "queries": [
            '"Alphabet" financial news',
            '"Google" financial news',
            '"Alphabet" earnings',
            '"Google" earnings'
        ]
    },

    "META": {
        "aliases": [
            "Meta",
            "Meta Platforms",
            "META",
            "Facebook"
        ],
        "queries": [
            '"Meta" financial news',
            '"Facebook" financial news',
            '"Meta" earnings',
            '"Facebook" earnings'
        ]
    }
}

def fetch_company_news():
    """
    Fetch financial news from Google News RSS for all configured companies.
    Returns a list of unique article dictionaries.
    """

    articles = []
    seen_urls = set()

    print("\nStarting Google News RSS collection...")

    for symbol, details in COMPANIES.items():

        print(f"\nFetching news for {symbol}...")

        for query in details["queries"]:

            try:
                rss_url = (
                    "https://news.google.com/rss/search?q="
                    + quote_plus(query)
                    + "&hl=en-US&gl=US&ceid=US:en"
                )

                feed = feedparser.parse(rss_url)

                for entry in feed.entries:

                    title = html.unescape(
                        re.sub(r"<[^>]+>", "", entry.get("title", ""))
                    ).strip()

                    url = entry.get("link", "").strip()

                    if not title or not url or url in seen_urls:
                        continue

                    published = None
                    published_text = entry.get("published")

                    if published_text:
                        try:
                            published = parsedate_to_datetime(
                                published_text
                            ).isoformat()
                        except (TypeError, ValueError, OverflowError):
                            published = None

                    source = "Google News RSS"

                    if entry.get("source"):
                        source = entry.source.get("title", source)

                    articles.append({
                        "title": title,
                        "url": url,
                        "source": source,
                        "published": published,
                        "symbol": symbol
                    })

                    seen_urls.add(url)

            except Exception as error:
                print(
                    f"RSS error for {symbol}, query '{query}': {error}"
                )

    print("\nRSS collection completed.")
    print("Unique articles collected:", len(articles))

    return articles
