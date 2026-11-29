
from database import get_connection
from market_analytics import get_market_analytics


# ==========================================
# MARKET ALERT CONFIGURATION
# ==========================================

SHARP_DROP_THRESHOLD = -3.0
SHARP_RISE_THRESHOLD = 5.0


# ==========================================
# DETECT MARKET ALERTS
# ==========================================

def detect_market_alert(stock):

    change = float(stock.get("change_percent") or 0)
    risk_level = stock.get("risk_level", "LOW")
    risk_score = float(stock.get("risk_score") or 0)

    alert_type = None
    message = None

    if risk_level == "CRITICAL":

        alert_type = "CRITICAL_MARKET_RISK"
        message = (
            f"Critical market risk detected for "
            f"{stock['company_name']}. Risk score: {risk_score}."
        )

    elif risk_level == "HIGH":

        alert_type = "HIGH_MARKET_RISK"
        message = (
            f"High market risk detected for "
            f"{stock['company_name']}. Risk score: {risk_score}."
        )

    elif change <= SHARP_DROP_THRESHOLD:

        alert_type = "SHARP_PRICE_DROP"
        message = (
            f"{stock['company_name']} recorded a "
            f"{change}% price decline."
        )

    elif change >= SHARP_RISE_THRESHOLD:

        alert_type = "SHARP_PRICE_RISE"
        message = (
            f"{stock['company_name']} recorded a "
            f"{change}% price increase."
        )

    if alert_type is None:
        return None

    return {
        "symbol": stock["symbol"],
        "company_name": stock["company_name"],
        "country": stock["country"],
        "alert_type": alert_type,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "change_percent": change,
        "message": message
    }


# ==========================================
# SAVE MARKET ALERT TO DATABASE
# ==========================================

def save_market_alert(alert):

    connection = get_connection()

    try:

        cursor = connection.cursor()

        # Check duplicate alerts within 24 hours
        cursor.execute("""
            SELECT id
            FROM market_alerts
            WHERE symbol = ?
            AND alert_type = ?
            AND created_at >= datetime('now', '-24 hours')
            LIMIT 1
        """, (
            alert["symbol"],
            alert["alert_type"]
        ))

        existing_alert = cursor.fetchone()

        if existing_alert:
            return False

        # Insert new market alert
        cursor.execute("""
            INSERT INTO market_alerts (
                symbol,
                company_name,
                country,
                alert_type,
                risk_level,
                risk_score,
                change_percent,
                message
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            alert["symbol"],
            alert["company_name"],
            alert["country"],
            alert["alert_type"],
            alert["risk_level"],
            alert["risk_score"],
            alert["change_percent"],
            alert["message"]
        ))

        connection.commit()

        return True

    finally:
        connection.close()


# ==========================================
# GENERATE MARKET ALERTS
# ==========================================

def generate_market_alerts():

    analytics = get_market_analytics()
    stocks = analytics["stocks"]

    generated = 0
    skipped = 0

    print("\nChecking market movements...")

    for stock in stocks:

        alert = detect_market_alert(stock)

        if alert is None:
            continue

        if save_market_alert(alert):

            generated += 1

            print("\nNEW ALERT:", alert["message"])

        else:

            skipped += 1

            print("Duplicate skipped:", alert["symbol"])

    return {
        "status": "success",
        "total_stocks_checked": len(stocks),
        "alerts_generated": generated,
        "duplicate_alerts_skipped": skipped
    }


# ==========================================
# MAIN PROGRAM
# ==========================================

if __name__ == "__main__":

    print("\n================================")
    print("   SHOCKWAVE AI MARKET ALERTS")
    print("================================")

    try:

        result = generate_market_alerts()

        print("\nALERT GENERATION SUMMARY")
        print("--------------------------------")

        print("Stocks checked:", result["total_stocks_checked"])
        print("Alerts generated:", result["alerts_generated"])
        print("Duplicates skipped:", result["duplicate_alerts_skipped"])

        print("\nMarket alert engine completed successfully!")

    except Exception as error:

        print("\nMarket alert engine failed:")
        print(error)
