
# ==========================================
# SHOCKWAVE AI - SQLITE DATABASE
# ==========================================

import sqlite3
import os

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
configured_database_path = os.environ.get("SHOCKWAVE_DB")

if configured_database_path:
    if not os.path.isabs(configured_database_path):
        configured_database_path = os.path.join(
            BACKEND_DIR,
            configured_database_path
        )
    DATABASE_PATH = os.path.abspath(configured_database_path)
else:
    DATABASE_PATH = os.path.join(
        BACKEND_DIR,
        "data",
        "shockwave.db"
    )

DEFAULT_WATCHLIST = [
    ("AAPL", "Apple"),
    ("TSLA", "Tesla"),
    ("NVDA", "NVIDIA"),
    ("MSFT", "Microsoft"),
    ("GOOGL", "Alphabet"),
    ("META", "Meta Platforms"),
]


def get_connection():
    database_dir = os.path.dirname(DATABASE_PATH)

    if database_dir:
        os.makedirs(database_dir, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    return connection


# ==========================================
# INITIALIZE DATABASE
# ==========================================

def initialize_database():

    connection = get_connection()
    cursor = connection.cursor()

    # Financial news storage
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS news (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            headline TEXT NOT NULL,
            source TEXT,
            url TEXT,
            published_at TEXT,
            description TEXT,
            processing_status TEXT DEFAULT 'processed',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Detected companies
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS companies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            news_id INTEGER NOT NULL,
            symbol TEXT NOT NULL,
            company_name TEXT NOT NULL,
            FOREIGN KEY (news_id) REFERENCES news(id)
        )
    """)

    # Sentiment analysis
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sentiment (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            news_id INTEGER NOT NULL UNIQUE,
            sentiment_label TEXT,
            positive_score REAL,
            negative_score REAL,
            neutral_score REAL,
            confidence REAL,
            FOREIGN KEY (news_id) REFERENCES news(id)
        )
    """)

    # Risk analysis
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS risk (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            news_id INTEGER NOT NULL UNIQUE,
            risk_score REAL,
            risk_level TEXT,
            severity REAL,
            relevance REAL,
            recency REAL,
            FOREIGN KEY (news_id) REFERENCES news(id)
        )
    """)

    # Alert storage
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            news_id INTEGER NOT NULL,
            symbol TEXT,
            risk_level TEXT,
            risk_score REAL,
            message TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (news_id) REFERENCES news(id)
        )
    """)

    # Market Alert Storage
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS market_alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            symbol TEXT NOT NULL,
            company_name TEXT,
            country TEXT,
            alert_type TEXT NOT NULL,
            risk_level TEXT,
            risk_score REAL,
            change_percent REAL,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Persistent watchlist (Phase 7). Seeded with the six default symbols,
    # but kept in the database so add/remove survives a page reload.
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS watchlist (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            symbol TEXT NOT NULL UNIQUE,
            company_name TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # User-configurable news alert rules (Phase 7).
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS alert_rules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            symbol TEXT NOT NULL UNIQUE,
            negative_threshold REAL NOT NULL DEFAULT 60,
            min_confidence REAL NOT NULL DEFAULT 0,
            enabled INTEGER NOT NULL DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Global stock market data
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS market_data (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            country TEXT NOT NULL,
            symbol TEXT NOT NULL,
            company_name TEXT NOT NULL,
            ticker TEXT NOT NULL,
            exchange TEXT,
            currency TEXT,
            price REAL,
            previous_close REAL,
            price_change REAL,
            change_percent REAL,
            volume INTEGER,
            data_interval TEXT,
            data_timestamp TEXT,
            retrieved_at TEXT,
            source TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Market data indexes
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_market_symbol
        ON market_data(symbol)
    """)

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_market_country
        ON market_data(country)
    """)

    # ----------------------------------------------------------
    # Backward-compatible migrations for databases created before
    # the intelligence/alert upgrade. Existing rows are untouched.
    # ----------------------------------------------------------
    def ensure_column(table, column, ddl):
        existing = {
            row[1]
            for row in cursor.execute(f"PRAGMA table_info({table})")
        }
        if column not in existing:
            cursor.execute(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}")

    # News processing metadata / descriptions
    ensure_column("news", "description", "TEXT")
    ensure_column("news", "processing_status", "TEXT DEFAULT 'processed'")

    # Alert context (read state, trigger reason, sentiment evidence)
    ensure_column("alerts", "trigger_reason", "TEXT")
    ensure_column("alerts", "is_read", "INTEGER DEFAULT 0")
    ensure_column("alerts", "sentiment_label", "TEXT")
    ensure_column("alerts", "confidence", "REAL")
    ensure_column("alerts", "rule_id", "INTEGER")

    # Lookup indexes used by the news/company/alert endpoints
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_news_published
        ON news(published_at)
    """)
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_companies_news
        ON companies(news_id)
    """)
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_companies_symbol
        ON companies(symbol)
    """)
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_alerts_symbol
        ON alerts(symbol)
    """)

    # One alert per (article, company, rule). rule_id NULL covers the
    # original risk-engine alerts that predate configurable rules.
    cursor.execute("""
        CREATE UNIQUE INDEX IF NOT EXISTS idx_alerts_dedup
        ON alerts(news_id, symbol, IFNULL(rule_id, 0))
    """)

    # Seed the default watchlist only when the table is empty.
    watchlist_count = cursor.execute(
        "SELECT COUNT(*) FROM watchlist"
    ).fetchone()[0]

    if watchlist_count == 0:
        cursor.executemany(
            "INSERT OR IGNORE INTO watchlist (symbol, company_name) VALUES (?, ?)",
            DEFAULT_WATCHLIST
        )

    connection.commit()
    connection.close()

    print("ShockWave AI database initialized successfully!")


# ==========================================
# INSERT NEWS
# ==========================================

def insert_news(headline, source=None, url=None, published_at=None,
                description=None, processing_status="pending"):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO news (
            headline, source, url, published_at, description, processing_status
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        headline, source, url, published_at, description, processing_status
    ))

    news_id = cursor.lastrowid

    connection.commit()
    connection.close()

    return news_id


def update_news_status(news_id, status):
    """Record how far an article got through the analysis pipeline."""
    connection = get_connection()

    try:
        connection.execute(
            "UPDATE news SET processing_status = ? WHERE id = ?",
            (status, news_id)
        )
        connection.commit()
    finally:
        connection.close()


# ==========================================
# INSERT DETECTED COMPANY
# ==========================================

def insert_company(news_id, symbol, company_name):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO companies (news_id, symbol, company_name)
        VALUES (?, ?, ?)
    """, (news_id, symbol, company_name))

    connection.commit()
    connection.close()


# ==========================================
# INSERT SENTIMENT
# ==========================================

def insert_sentiment(
    news_id,
    sentiment_label,
    positive_score,
    negative_score,
    neutral_score,
    confidence
):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT OR REPLACE INTO sentiment (
            news_id,
            sentiment_label,
            positive_score,
            negative_score,
            neutral_score,
            confidence
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        news_id,
        sentiment_label,
        positive_score,
        negative_score,
        neutral_score,
        confidence
    ))

    connection.commit()
    connection.close()


# ==========================================
# INSERT RISK
# ==========================================

def insert_risk(
    news_id,
    risk_score,
    risk_level,
    severity,
    relevance,
    recency
):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT OR REPLACE INTO risk (
            news_id,
            risk_score,
            risk_level,
            severity,
            relevance,
            recency
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        news_id,
        risk_score,
        risk_level,
        severity,
        relevance,
        recency
    ))

    connection.commit()
    connection.close()


# ==========================================
# INSERT ALERT
# ==========================================

def insert_alert(news_id, symbol, risk_level, risk_score, message, rule_id=None):

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO alerts (
            news_id,
            symbol,
            risk_level,
            risk_score,
            message,
            rule_id
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        news_id,
        symbol,
        risk_level,
        risk_score,
        message,
        rule_id
    ))

    connection.commit()
    connection.close()


# ==========================================
# FETCH NEWS
# ==========================================

def get_all_news():

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM news
        ORDER BY id DESC
    """)

    results = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return results


# ==========================================
# FETCH ALERTS
# ==========================================

def get_all_alerts():

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM alerts
        ORDER BY id DESC
    """)

    results = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return results


# ==========================================
# INSERT GLOBAL MARKET DATA
# ==========================================

def insert_market_data(stock):

    if stock.get("status") != "success":
        return None

    connection = get_connection()
    cursor = connection.cursor()

    exchange = stock.get("exchange", [])

    if isinstance(exchange, list):
        exchange = ", ".join(exchange)

    cursor.execute("""
        INSERT INTO market_data (
            country,
            symbol,
            company_name,
            ticker,
            exchange,
            currency,
            price,
            previous_close,
            price_change,
            change_percent,
            volume,
            data_interval,
            data_timestamp,
            retrieved_at,
            source
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        stock["country"],
        stock["symbol"],
        stock["company_name"],
        stock["ticker"],
        exchange,
        stock["currency"],
        stock["price"],
        stock["previous_close"],
        stock["change"],
        stock["change_percent"],
        stock["volume"],
        stock["data_interval"],
        stock["data_timestamp"],
        stock["retrieved_at"],
        stock["source"]
    ))

    record_id = cursor.lastrowid

    connection.commit()
    connection.close()

    return record_id


# ==========================================
# FETCH ALL MARKET DATA
# ==========================================

def get_all_market_data():

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT *
        FROM market_data
        ORDER BY id DESC
    """)

    results = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return results


# ==========================================
# FETCH LATEST PRICE FOR EACH COMPANY
# ==========================================

def get_latest_market_data():

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT m.*
        FROM market_data m
        INNER JOIN (
            SELECT ticker, MAX(id) AS latest_id
            FROM market_data
            GROUP BY ticker
        ) latest
        ON m.id = latest.latest_id
        ORDER BY m.country, m.company_name
    """)

    results = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return results


# ==========================================
# WATCHLIST OPERATIONS
# ==========================================

def get_watchlist():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT id, symbol, company_name, created_at
            FROM watchlist
            ORDER BY id
        """).fetchall()

        return [dict(row) for row in rows]
    finally:
        connection.close()


def add_watchlist(symbol, company_name):
    connection = get_connection()

    try:
        cursor = connection.execute("""
            INSERT OR IGNORE INTO watchlist (symbol, company_name)
            VALUES (?, ?)
        """, (symbol, company_name))

        connection.commit()

        row = connection.execute("""
            SELECT id, symbol, company_name, created_at
            FROM watchlist
            WHERE symbol = ?
        """, (symbol,)).fetchone()

        return dict(row) if row else None
    finally:
        connection.close()


def remove_watchlist(symbol):
    connection = get_connection()

    try:
        cursor = connection.execute(
            "DELETE FROM watchlist WHERE symbol = ?", (symbol,)
        )
        connection.commit()
        return cursor.rowcount
    finally:
        connection.close()


# ==========================================
# ALERT RULE OPERATIONS
# ==========================================

def get_alert_rules():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT * FROM alert_rules
            ORDER BY symbol
        """).fetchall()

        return [dict(row) for row in rows]
    finally:
        connection.close()


def save_alert_rule(symbol, negative_threshold, min_confidence, enabled):
    """Insert or update the single rule for a symbol."""
    connection = get_connection()

    try:
        connection.execute("""
            INSERT INTO alert_rules (
                symbol, negative_threshold, min_confidence, enabled, updated_at
            )
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(symbol) DO UPDATE SET
                negative_threshold = excluded.negative_threshold,
                min_confidence = excluded.min_confidence,
                enabled = excluded.enabled,
                updated_at = CURRENT_TIMESTAMP
        """, (
            symbol, negative_threshold, min_confidence, int(bool(enabled))
        ))

        connection.commit()

        row = connection.execute(
            "SELECT * FROM alert_rules WHERE symbol = ?", (symbol,)
        ).fetchone()

        return dict(row) if row else None
    finally:
        connection.close()


def delete_alert_rule(symbol):
    connection = get_connection()

    try:
        cursor = connection.execute(
            "DELETE FROM alert_rules WHERE symbol = ?", (symbol,)
        )
        connection.commit()
        return cursor.rowcount
    finally:
        connection.close()


# ==========================================
# ALERT CONTEXT / READ STATE
# ==========================================

def get_alerts_with_context(limit=100, unread_only=False):
    connection = get_connection()

    try:
        where = "WHERE a.is_read = 0" if unread_only else ""

        rows = connection.execute(f"""
            SELECT
                a.id,
                a.news_id,
                a.symbol,
                a.risk_level,
                a.risk_score,
                a.message,
                a.trigger_reason,
                a.is_read,
                a.sentiment_label,
                a.confidence,
                a.rule_id,
                a.created_at,
                n.headline,
                n.source,
                n.url,
                n.published_at,
                n.processing_status
            FROM alerts a
            LEFT JOIN news n ON n.id = a.news_id
            {where}
            ORDER BY a.id DESC
            LIMIT ?
        """, (int(limit),)).fetchall()

        return [dict(row) for row in rows]
    finally:
        connection.close()


def mark_alert_read(alert_id, is_read=True):
    connection = get_connection()

    try:
        cursor = connection.execute(
            "UPDATE alerts SET is_read = ? WHERE id = ?",
            (1 if is_read else 0, alert_id)
        )
        connection.commit()
        return cursor.rowcount
    finally:
        connection.close()


def mark_all_alerts_read():
    connection = get_connection()

    try:
        cursor = connection.execute(
            "UPDATE alerts SET is_read = 1 WHERE is_read = 0"
        )
        connection.commit()
        return cursor.rowcount
    finally:
        connection.close()


# ==========================================
# TEST DATABASE
# ==========================================

if __name__ == "__main__":

    initialize_database()

    print("\nDatabase test successful!")
    print("Database location:", DATABASE_PATH)
