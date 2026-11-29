import os

from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3

from sector_analytics import get_sector_analytics
from database import DATABASE_PATH, initialize_database, get_latest_market_data
from market_alert_engine import generate_market_alerts
from analyzer import analyze_news
from market_analytics import get_market_analytics
from system_monitor import get_system_status
from sector_mapping import get_company_sector
from impact_explainer import explain_company_impact

app = Flask(__name__)
PORT = int(os.environ.get("PORT", "5000"))

configured_origins = os.environ.get("SHOCKWAVE_CORS_ORIGINS")
if configured_origins is None:
    CORS_ORIGINS = [
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    ]
else:
    CORS_ORIGINS = [
        origin.strip()
        for origin in configured_origins.split(",")
        if origin.strip()
    ]

CORS(app, resources={r"/api/*": {"origins": CORS_ORIGINS}})

initialize_database()


def get_db():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


# ==========================================
# HEALTH CHECK
# ==========================================

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online",
        "project": "ShockWave AI",
        "model": "Fine-tuned FinBERT",
        "message": "Backend is running successfully"
    })


# ==========================================
# SYSTEM HEALTH MONITOR
# ==========================================

@app.route("/api/system-health", methods=["GET"])
def system_health():
    try:
        status = get_system_status()

        return jsonify({
            "status": "success",
            "system_health": status
        }), 200

    except Exception:
        app.logger.exception("System health retrieval failed")

        return jsonify({
            "status": "error",
            "message": "Unable to retrieve system health."
        }), 500


# ==========================================
# DASHBOARD
# ==========================================

@app.route("/api/dashboard", methods=["GET"])
def dashboard():
    connection = get_db()

    try:
        cursor = connection.cursor()

        cursor.execute("SELECT COUNT(*) FROM news")
        total_news = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM companies")
        total_companies = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM alerts")
        total_alerts = cursor.fetchone()[0]

        cursor.execute("""
            SELECT COUNT(*) FROM risk
            WHERE risk_level IN ('HIGH', 'CRITICAL')
        """)
        high_risk_news = cursor.fetchone()[0]

        return jsonify({
            "total_news": total_news,
            "total_company_mentions": total_companies,
            "total_alerts": total_alerts,
            "high_risk_news": high_risk_news
        })

    finally:
        connection.close()


# ==========================================
# ANALYZE NEWS
# ==========================================

@app.route("/api/analyze", methods=["POST"])
def analyze():
    data = request.get_json(silent=True) or {}
    headline = data.get("headline")

    if not isinstance(headline, str) or not headline.strip():
        return jsonify({
            "error": "Please provide a valid headline."
        }), 400

    try:
        result = analyze_news(
            headline=headline,
            source=data.get("source", "Frontend Input"),
            url=data.get("url"),
            published_at=data.get("published_at"),
            recency=data.get("recency", 80)
        )

        return jsonify(result), 200

    except (ValueError, TypeError) as error:
        return jsonify({"error": str(error)}), 400

    except Exception:
        app.logger.exception("News analysis failed")

        return jsonify({
            "error": "News analysis failed. Check backend logs."
        }), 500


# ==========================================
# GET ALL NEWS
# ==========================================

@app.route("/api/news", methods=["GET"])
def get_news():
    connection = get_db()

    try:
        rows = connection.execute("""
            SELECT
                n.id,
                n.headline,
                n.description AS summary,
                n.source,
                n.url,
                n.published_at,
                n.created_at,
                s.sentiment_label,
                s.confidence,
                r.risk_score,
                r.risk_level,

                (
                    SELECT GROUP_CONCAT(DISTINCT c.symbol)
                    FROM companies c
                    WHERE c.news_id = n.id
                ) AS company_symbols,

                (
                    SELECT GROUP_CONCAT(DISTINCT c.company_name)
                    FROM companies c
                    WHERE c.news_id = n.id
                ) AS company_mentions

            FROM news n
            LEFT JOIN sentiment s ON n.id = s.news_id
            LEFT JOIN risk r ON n.id = r.news_id
            ORDER BY n.id DESC
        """).fetchall()

        news_list = []

        for row in rows:
            item = dict(row)

            symbols = (
                item.get("company_symbols") or ""
            ).split(",")

            sectors = []
            categories = []

            for symbol in symbols:
                if not symbol:
                    continue

                sector = get_company_sector(symbol.strip())

                if sector != "Unclassified" and sector not in sectors:
                    sectors.append(sector)

                # Convert detailed sectors into dashboard categories
                if symbol.strip() == "TSLA":
                    category = "EV"

                elif sector in [
                    "Technology & Internet",
                    "Consumer Technology",
                    "Information Technology",
                    "Semiconductors",
                    "Electronics",
                    "Electronics & Entertainment"
                ]:
                    category = "Tech"

                elif sector == "Banking & Finance":
                    category = "Finance"

                elif sector == "Energy & Conglomerates":
                    category = "Energy"

                elif sector == "Healthcare":
                    category = "Pharma"

                elif sector == "E-commerce & Cloud":
                    category = "Commerce"

                else:
                    category = None

                if category and category not in categories:
                    categories.append(category)

            item["sectors"] = sectors
            item["sector_categories"] = categories

            # ==========================================
            # COMPANY IMPACT EXPLANATIONS
            # ==========================================

            symbols_list = [
                s.strip()
                for s in (item.get("company_symbols") or "").split(",")
                if s.strip()
            ]

            company_names_list = [
                name.strip()
                for name in (item.get("company_mentions") or "").split(",")
                if name.strip()
            ]

            impact_explanations = []

            for index, symbol in enumerate(symbols_list):
                company_name = (
                    company_names_list[index]
                    if index < len(company_names_list)
                    else symbol
                )

                company = {
                    "symbol": symbol,
                    "company_name": company_name
                }

                news_text = " ".join(
                    filter(
                        None,
                        [
                            item.get("headline", ""),
                            item.get("summary", "")
                        ]
                    )
                )

                explanation = explain_company_impact(
                    news_text,
                    company
                )

                impact_explanations.append(explanation)

            item["impact_explanations"] = impact_explanations

            news_list.append(item)

        return jsonify(news_list)

    finally:
        connection.close()


# ==========================================
# GET ALL NEWS ALERTS
# ==========================================

@app.route("/api/alerts", methods=["GET"])
def get_alerts():
    connection = get_db()

    try:
        rows = connection.execute("""
            SELECT * FROM alerts
            ORDER BY id DESC
        """).fetchall()

        return jsonify([dict(row) for row in rows])

    finally:
        connection.close()


# ==========================================
# GET WATCHLIST
# ==========================================

@app.route("/api/watchlist", methods=["GET"])
def get_watchlist_api():
    from database import get_watchlist
    try:
        result = get_watchlist()
        return jsonify({"status": "success", "watchlist": result}), 200
    finally:
        pass  # get_watchlist already closes connection

@app.route("/api/watchlist", methods=["POST"])
def add_watchlist_api():
    from database import add_watchlist
    from flask import request
    data = request.get_json(silent=True) or {}
    symbol = data.get("symbol", "").upper()
    company_name = data.get("company_name", symbol)
    if not symbol:
        return jsonify({"status": "error", "message": "Symbol required"}), 400
    try:
        result = add_watchlist(symbol, company_name)
        if result:
            return jsonify({"status": "success", "watchlist_item": result}), 201
        return jsonify({"status": "error", "message": "Symbol already exists"}), 409
    finally:
        pass  # add_watchlist already closes connection

@app.route("/api/watchlist/<symbol>", methods=["DELETE"])
def remove_watchlist_api(symbol):
    from database import remove_watchlist
    try:
        result = remove_watchlist(symbol)
        if result and result > 0:
            return jsonify({"status": "success", "removed": True}), 200
        return jsonify({"status": "error", "message": "Not found"}), 404
    finally:
        pass  # remove_watchlist already closes connection

# ==========================================
# GET DETECTED COMPANIES
# ==========================================

@app.route("/api/companies", methods=["GET"])
def get_companies():
    connection = get_db()

    try:
        rows = connection.execute("""
            SELECT
                symbol,
                company_name,
                COUNT(*) AS news_mentions
            FROM companies
            GROUP BY symbol, company_name
            ORDER BY news_mentions DESC
        """).fetchall()

        return jsonify([dict(row) for row in rows])

    finally:
        connection.close()


# ==========================================
# GET GLOBAL STOCK MARKET DATA
# ==========================================

@app.route("/api/market-data", methods=["GET"])
def get_market_data():
    try:
        stocks = get_latest_market_data()

        return jsonify({
            "status": "success",
            "count": len(stocks),
            "data": stocks
        }), 200

    except Exception:
        app.logger.exception("Market data retrieval failed")

        return jsonify({
            "status": "error",
            "message": "Unable to retrieve market data."
        }), 500


# ==========================================
# GLOBAL MARKET ANALYTICS
# ==========================================

@app.route("/api/market-analytics", methods=["GET"])
def market_analytics():
    try:
        result = get_market_analytics()
        return jsonify(result), 200

    except Exception:
        app.logger.exception("Market analytics failed")

        return jsonify({
            "status": "error",
            "message": "Unable to generate market analytics."
        }), 500


# ==========================================
# GET ALERT RULES
# ==========================================

@app.route("/api/alert-rules", methods=["GET"])
def get_alert_rules_api():
    from database import get_alert_rules
    try:
        result = get_alert_rules()
        return jsonify({"status": "success", "rules": result}), 200
    finally:
        pass  # get_alert_rules already closes connection

@app.route("/api/alert-rules", methods=["POST"])
def save_alert_rule_api():
    from database import save_alert_rule
    from flask import request
    data = request.get_json(silent=True) or {}
    symbol = data.get("symbol", "").upper()
    negative_threshold = float(data.get("negative_threshold", 60))
    min_confidence = float(data.get("min_confidence", 0))
    enabled = bool(data.get("enabled", True))
    if not symbol:
        return jsonify({"status": "error", "message": "Symbol required"}), 400
    try:
        result = save_alert_rule(symbol, negative_threshold, min_confidence, enabled)
        return jsonify({"status": "success", "rule": result}), 201
    finally:
        pass  # save_alert_rule already closes connection

# ==========================================
# GET MARKET ALERTS
# ==========================================

@app.route("/api/market_alerts", methods=["GET"])
def get_market_alerts():
    connection = get_db()

    try:
        rows = connection.execute("""
            SELECT *
            FROM market_alerts
            ORDER BY id DESC
        """).fetchall()

        return jsonify({
            "status": "success",
            "count": len(rows),
            "alerts": [dict(row) for row in rows]
        }), 200

    finally:
        connection.close()


# ==========================================
# GENERATE MARKET ALERTS
# ==========================================

@app.route("/api/market-alerts/generate", methods=["POST"])
def generate_market_alerts_api():
    try:
        result = generate_market_alerts()
        return jsonify(result), 200

    except Exception:
        app.logger.exception("Market alert generation failed")

        return jsonify({
            "status": "error",
            "message": "Unable to generate market alerts."
        }), 500


# ==========================================
# SECTOR RISK ANALYTICS
# ==========================================

@app.route("/api/sector-risk", methods=["GET"])
def sector_risk():
    try:
        result = get_sector_analytics()
        return jsonify(result), 200

    except Exception:
        app.logger.exception("Sector risk analytics failed")

        return jsonify({
            "status": "error",
            "message": "Unable to generate sector risk analytics."
        }), 500


# ==========================================
# START SERVER
# KEEP THIS BLOCK AT THE VERY BOTTOM
# ==========================================

if __name__ == "__main__":

    print("\n================================")
    print("       SHOCKWAVE AI API")
    print("================================")
    print("Starting Flask server...")
    print(f"URL: http://127.0.0.1:{PORT}")
    print("System Health API: /api/system-health")
    print("Sector Risk API: /api/sector-risk")
    print("================================")

    app.run(
        host="0.0.0.0",
        port=PORT,
        debug=False
    )