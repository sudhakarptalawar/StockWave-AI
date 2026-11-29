
import json
import os
import sqlite3
from datetime import datetime

STATUS_FILE = os.path.join("data", "system_status.json")
DATABASE_FILE = os.path.join("data", "shockwave.db")


def load_system_status():
    os.makedirs("data", exist_ok=True)

    if os.path.exists(STATUS_FILE):
        try:
            with open(STATUS_FILE, "r", encoding="utf-8") as file:
                return json.load(file)
        except (json.JSONDecodeError, OSError):
            pass

    return {
        "overall_status": "UNKNOWN",
        "last_news_update": None,
        "last_market_update": None,
        "news_articles_analyzed": 0,
        "stocks_fetched": 0,
        "market_alerts_generated": 0,
        "failed_jobs": 0,
        "errors": []
    }


def save_system_status(status):
    os.makedirs("data", exist_ok=True)

    with open(STATUS_FILE, "w", encoding="utf-8") as file:
        json.dump(status, file, indent=4)


def update_job_status(job_name, success, metrics=None, error=None):
    status = load_system_status()
    metrics = metrics or {}
    now = datetime.now().isoformat(timespec="seconds")

    if success:
        if job_name == "news":
            status["last_news_update"] = now

        elif job_name == "market":
            status["last_market_update"] = now

    else:
        status["failed_jobs"] += 1
        status["errors"].append({
            "job": job_name,
            "time": now,
            "message": str(error or "Unknown error")
        })
        status["errors"] = status["errors"][-20:]

    if status["failed_jobs"] == 0:
        status["overall_status"] = "HEALTHY"
    elif status["failed_jobs"] < 3:
        status["overall_status"] = "WARNING"
    else:
        status["overall_status"] = "CRITICAL"

    save_system_status(status)
    return status


def get_database_metrics():
    if not os.path.exists(DATABASE_FILE):
        raise FileNotFoundError("ShockWave AI database not found.")

    connection = sqlite3.connect(DATABASE_FILE)

    try:
        news_count = connection.execute(
            "SELECT COUNT(*) FROM news"
        ).fetchone()[0]

        sentiment_count = connection.execute(
            "SELECT COUNT(*) FROM sentiment"
        ).fetchone()[0]

        market_count = connection.execute(
            "SELECT COUNT(*) FROM market_data"
        ).fetchone()[0]

        alert_count = connection.execute(
            "SELECT COUNT(*) FROM market_alerts"
        ).fetchone()[0]

        return {
            "news_articles": news_count,
            "sentiment_records": sentiment_count,
            "market_data_records": market_count,
            "market_alerts": alert_count
        }

    finally:
        connection.close()


def get_system_status():
    status = load_system_status()
    metrics = get_database_metrics()

    status.update({
        "news_articles_analyzed": metrics["sentiment_records"],
        "stocks_fetched": metrics["market_data_records"],
        "market_alerts_generated": metrics["market_alerts"],
        "total_news_articles": metrics["news_articles"]
    })

    return status
