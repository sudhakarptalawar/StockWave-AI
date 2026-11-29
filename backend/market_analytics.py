
from database import get_latest_market_data


# ==========================================
# MARKET TREND DETECTION
# ==========================================

def detect_trend(change_percent):

    if change_percent >= 1.0:
        return "RISING"

    elif change_percent <= -1.0:
        return "FALLING"

    return "STABLE"


# ==========================================
# MARKET RISK SCORING
# ==========================================

def calculate_market_risk(change_percent):

    movement = abs(change_percent)

    # Base risk
    score = 20

    # Large price movement increases monitoring risk
    score += min(movement * 5, 30)

    # Negative movement adds downside risk
    score += min(max(-change_percent, 0) * 6, 50)

    score = round(min(score, 100), 2)

    if score >= 70:
        level = "CRITICAL"

    elif score >= 50:
        level = "HIGH"

    elif score >= 30:
        level = "MODERATE"

    else:
        level = "LOW"

    return score, level


# ==========================================
# ANALYZE INDIVIDUAL STOCKS
# ==========================================

def analyze_stock(stock):

    change_percent = float(stock["change_percent"] or 0)

    trend = detect_trend(change_percent)

    risk_score, risk_level = calculate_market_risk(
        change_percent
    )

    return {
        "symbol": stock["symbol"],
        "company_name": stock["company_name"],
        "country": stock["country"],
        "price": stock["price"],
        "currency": stock["currency"],
        "change_percent": change_percent,
        "trend": trend,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "source": stock["source"],
        "data_timestamp": stock["data_timestamp"]
    }


# ==========================================
# COMPLETE MARKET ANALYTICS
# ==========================================

def get_market_analytics():

    stocks = get_latest_market_data()

    analyzed_stocks = [
        analyze_stock(stock)
        for stock in stocks
    ]

    country_summary = {}

    for stock in analyzed_stocks:

        country = stock["country"]

        if country not in country_summary:
            country_summary[country] = {
                "total_companies": 0,
                "rising": 0,
                "falling": 0,
                "stable": 0,
                "high_risk": 0
            }

        summary = country_summary[country]

        summary["total_companies"] += 1

        if stock["trend"] == "RISING":
            summary["rising"] += 1

        elif stock["trend"] == "FALLING":
            summary["falling"] += 1

        else:
            summary["stable"] += 1

        if stock["risk_level"] in ["HIGH", "CRITICAL"]:
            summary["high_risk"] += 1

    return {
        "status": "success",
        "total_companies": len(analyzed_stocks),
        "stocks": analyzed_stocks,
        "country_summary": country_summary
    }


# ==========================================
# TEST
# ==========================================

if __name__ == "__main__":

    print("\n==========================================")
    print("   SHOCKWAVE AI - MARKET ANALYTICS")
    print("==========================================")

    result = get_market_analytics()

    print("Total companies:", result["total_companies"])

    print("\nSTOCK ANALYSIS")
    print("------------------------------------------")

    for stock in result["stocks"]:

        print(
            stock["company_name"],
            "| Trend:", stock["trend"],
            "| Change:", stock["change_percent"], "%",
            "| Risk:", stock["risk_score"],
            "| Level:", stock["risk_level"]
        )

    print("\nCOUNTRY SUMMARY")
    print("------------------------------------------")

    for country, summary in result["country_summary"].items():

        print(country, "|", summary)

    print("\nAnalytics completed successfully!")
