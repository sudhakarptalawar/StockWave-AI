
import time
from datetime import datetime

from news_pipeline import run_news_pipeline
from market_data_fetcher import fetch_all_stocks
from market_alert_engine import generate_market_alerts
from system_monitor import update_job_status

INTERVAL = 15 * 60


def extract_metric(result, possible_keys):
    """Read a metric only when the pipeline actually returns it."""
    if not isinstance(result, dict):
        return None

    for key in possible_keys:
        if key in result:
            return result[key]

    return None


def run_monitoring_cycle():
    print("\n========================================")
    print("       SHOCKWAVE AI MONITORING")
    print("========================================")
    print("Monitoring time:", datetime.now())
    print("========================================")

    # 1. News monitoring
    print("\n[1/3] Running News Analysis...")

    try:
        news_result = run_news_pipeline()

        metrics = {}
        analyzed = extract_metric(
            news_result,
            ["analyzed", "articles_analyzed", "news_articles_analyzed"]
        )

        if analyzed is not None:
            metrics["news_articles_analyzed"] = analyzed

        update_job_status("news", True, metrics)
        print("News analysis completed successfully.")

    except Exception as error:
        update_job_status("news", False, error=error)
        print("News analysis error:", error)

    # 2. Market data monitoring
    print("\n[2/3] Updating Global Market Data...")

    try:
        market_result = fetch_all_stocks()

        metrics = {}
        fetched = extract_metric(
            market_result,
            ["fetched", "stocks_fetched", "successful", "success_count"]
        )

        if fetched is not None:
            metrics["stocks_fetched"] = fetched

        update_job_status("market", True, metrics)
        print("Market data update completed successfully.")

    except Exception as error:
        update_job_status("market", False, error=error)
        print("Market data update error:", error)

    # 3. Market alert generation
    print("\n[3/3] Generating Market Alerts...")

    try:
        alert_result = generate_market_alerts()

        metrics = {}
        generated = extract_metric(
            alert_result,
            ["alerts_generated", "generated", "new_alerts"]
        )

        if generated is not None:
            metrics["market_alerts_generated"] = generated

        update_job_status("market_alerts", True, metrics)

        print("Market alert generation completed.")
        print("Result:", alert_result)

    except Exception as error:
        update_job_status("market_alerts", False, error=error)
        print("Market alert generation error:", error)

    print("\n========================================")
    print("MONITORING CYCLE COMPLETED")
    print("========================================")


def start_monitoring():
    print("\n========================================")
    print("       SHOCKWAVE AI")
    print("       UNIFIED MONITORING SYSTEM")
    print("========================================")
    print("News Monitoring: Active")
    print("Market Monitoring: Active")
    print("Market Alerts: Active")
    print("System Health Tracking: Active")
    print("Monitoring Interval: 15 Minutes")
    print("\nPress CTRL+C to stop monitoring.")

    try:
        while True:
            run_monitoring_cycle()
            print("\nNext monitoring cycle in 15 minutes.")
            time.sleep(INTERVAL)

    except KeyboardInterrupt:
        print("\nMonitoring stopped by user.")
        print("SHOCKWAVE AI monitoring system stopped.")


if __name__ == "__main__":
    start_monitoring()
