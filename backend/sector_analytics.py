
# ==========================================
# SHOCKWAVE AI - SECTOR RISK ANALYTICS
# ==========================================

from database import get_latest_market_data
from market_analytics import analyze_stock
from sector_mapping import get_company_sector


# ==========================================
# DETERMINE SECTOR RISK LEVEL
# ==========================================

def get_risk_level(score):

    if score >= 70:
        return "CRITICAL"

    elif score >= 50:
        return "HIGH"

    elif score >= 30:
        return "MODERATE"

    return "LOW"


# ==========================================
# GENERATE SECTOR ANALYTICS
# ==========================================

def get_sector_analytics():

    stocks = get_latest_market_data()

    sector_data = {}

    for stock in stocks:

        symbol = stock["symbol"]
        sector = get_company_sector(symbol)

        analyzed = analyze_stock(stock)

        if sector not in sector_data:
            sector_data[sector] = {
                "companies": [],
                "total_change": 0,
                "total_risk": 0,
                "rising": 0,
                "falling": 0,
                "stable": 0
            }

        data = sector_data[sector]

        data["companies"].append({
            "symbol": symbol,
            "company_name": stock["company_name"],
            "change_percent": analyzed["change_percent"],
            "risk_score": analyzed["risk_score"],
            "risk_level": analyzed["risk_level"],
            "trend": analyzed["trend"]
        })

        data["total_change"] += analyzed["change_percent"]
        data["total_risk"] += analyzed["risk_score"]

        if analyzed["trend"] == "RISING":
            data["rising"] += 1

        elif analyzed["trend"] == "FALLING":
            data["falling"] += 1

        else:
            data["stable"] += 1

    # ======================================
    # CALCULATE FINAL SECTOR SCORES
    # ======================================

    results = []

    for sector, data in sector_data.items():

        total = len(data["companies"])

        if total == 0:
            continue

        average_risk = round(
            data["total_risk"] / total, 2
        )

        average_change = round(
            data["total_change"] / total, 2
        )

        results.append({
            "sector": sector,
            "company_count": total,
            "average_risk_score": average_risk,
            "risk_level": get_risk_level(average_risk),
            "average_change_percent": average_change,
            "rising": data["rising"],
            "falling": data["falling"],
            "stable": data["stable"],
            "companies": data["companies"]
        })

    results.sort(
        key=lambda item: item["average_risk_score"],
        reverse=True
    )

    return {
        "status": "success",
        "total_sectors": len(results),
        "total_companies": sum(
            item["company_count"] for item in results
        ),
        "sectors": results
    }


# ==========================================
# TEST SECTOR ANALYTICS
# ==========================================

if __name__ == "__main__":

    result = get_sector_analytics()

    print("\n===================================")
    print(" SHOCKWAVE AI - SECTOR RISK REPORT")
    print("===================================")

    print("Total sectors:", result["total_sectors"])
    print("Total companies:", result["total_companies"])

    for sector in result["sectors"]:

        print("\nSector:", sector["sector"])
        print("Companies:", sector["company_count"])
        print("Average Risk:", sector["average_risk_score"])
        print("Risk Level:", sector["risk_level"])
        print("Average Change:", sector["average_change_percent"], "%")
        print("Rising:", sector["rising"])
        print("Falling:", sector["falling"])
        print("Stable:", sector["stable"])
