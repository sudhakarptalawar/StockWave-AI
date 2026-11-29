
# ==========================================
# SHOCKWAVE AI - COMPANY DETECTION SYSTEM
# ==========================================

import re

COMPANIES = {
    # Indian companies
    "RELIANCE": {
        "name": "Reliance Industries",
        "keywords": ["reliance industries", "reliance", "ril"]
    },
    "HDFCBANK": {
        "name": "HDFC Bank",
        "keywords": ["hdfc bank", "hdfc"]
    },
    "INFY": {
        "name": "Infosys",
        "keywords": ["infosys", "infy"]
    },
    "TATAMOTORS": {
        "name": "Tata Motors",
        "keywords": ["tata motors", "tatamotors"]
    },
    "ICICIBANK": {
        "name": "ICICI Bank",
        "keywords": ["icici bank", "icici"]
    },
    "WIPRO": {
        "name": "Wipro",
        "keywords": ["wipro"]
    },
    "SBIN": {
        "name": "State Bank of India",
        "keywords": ["state bank of india", "sbi"]
    },

    # US companies
    "AAPL": {
        "name": "Apple",
        "keywords": ["apple inc", "apple", "aapl"]
    },
    "TSLA": {
        "name": "Tesla",
        "keywords": ["tesla", "tsla"]
    },
    "NVDA": {
        "name": "NVIDIA",
        "keywords": ["nvidia", "nvda"]
    },
    "MSFT": {
        "name": "Microsoft",
        "keywords": ["microsoft", "msft"]
    },
    "GOOGL": {
        "name": "Alphabet",
        "keywords": ["alphabet", "google", "googl"]
    },
    "META": {
        "name": "Meta Platforms",
        "keywords": ["meta platforms", "facebook", "meta", "instagram"]
    }
}


def detect_companies(news_text):
    detected_companies = []

    text = str(news_text or "").lower()

    for symbol, details in COMPANIES.items():
        for keyword in details["keywords"]:
            pattern = r"\b" + re.escape(keyword) + r"\b"

            if re.search(pattern, text):
                detected_companies.append({
                    "symbol": symbol,
                    "company_name": details["name"],
                    "matched_keyword": keyword
                })
                break

    return detected_companies


# ==========================================
# TEST COMPANY DETECTION
# ==========================================

if __name__ == "__main__":

    headlines = [
        "Reliance Industries reports strong quarterly profits.",
        "HDFC Bank shares fall after financial investigation.",
        "Infosys announces new technology partnership.",
        "Tata Motors increases electric vehicle production.",
        "SBI reports growth in quarterly revenue.",
        "Apple announces new financial results.",
        "Tesla shares fall after delivery report.",
        "NVIDIA reports strong AI chip demand.",
        "Microsoft announces cloud business growth.",
        "Google parent Alphabet reports quarterly earnings.",
        "Meta Platforms increases investment in AI.",
        "Indian markets remain stable today."
    ]

    for headline in headlines:
        result = detect_companies(headline)

        print("\nHeadline:", headline)

        if result:
            for company in result:
                print(
                    "Detected:",
                    company["company_name"],
                    "| Symbol:",
                    company["symbol"]
                )
        else:
            print("No listed company detected.")
