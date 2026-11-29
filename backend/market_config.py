
MARKETS = {
    "USA": {
        "exchange": ["NYSE", "NASDAQ"],
        "currency": "USD",
        "timezone": "America/New_York",
        "companies": {
            "AAPL": {"name": "Apple", "ticker": "AAPL"},
            "MSFT": {"name": "Microsoft", "ticker": "MSFT"},
            "NVDA": {"name": "NVIDIA", "ticker": "NVDA"},
            "AMZN": {"name": "Amazon", "ticker": "AMZN"},
            "GOOGL": {"name": "Alphabet", "ticker": "GOOGL"},
            "TSLA": {"name": "Tesla", "ticker": "TSLA"},
            "META": {"name": "Meta Platforms", "ticker": "META"},
           "GOOGL": {"name": "Alphabet (Google)", "ticker": "GOOGL"},
        }
    },

    "JAPAN": {
        "exchange": ["Tokyo Stock Exchange"],
        "currency": "JPY",
        "timezone": "Asia/Tokyo",
        "companies": {
            "TOYOTA": {"name": "Toyota Motor", "ticker": "7203.T"},
            "SONY": {"name": "Sony Group", "ticker": "6758.T"},
            "HONDA": {"name": "Honda Motor", "ticker": "7267.T"}
        }
    },

    "SOUTH_KOREA": {
        "exchange": ["KOSPI", "KOSDAQ"],
        "currency": "KRW",
        "timezone": "Asia/Seoul",
        "companies": {
            "SAMSUNG": {"name": "Samsung Electronics", "ticker": "005930.KS"},
            "HYUNDAI": {"name": "Hyundai Motor", "ticker": "005380.KS"},
            "SK_HYNIX": {"name": "SK Hynix", "ticker": "000660.KS"}
        }
    },

    
"INDIA": {
    "exchange": ["NSE", "BSE"],
    "currency": "INR",
    "timezone": "Asia/Kolkata",
    "companies": {
        "RELIANCE": {
            "name": "Reliance Industries",
            "ticker": "RELIANCE.NS"
        },
        "HDFCBANK": {
            "name": "HDFC Bank",
            "ticker": "HDFCBANK.NS"
        },
        "INFY": {
            "name": "Infosys",
            "ticker": "INFY.NS"
        },
        "TMPV": {
    "name": "Tata Motors Passenger Vehicles",
    "ticker": "TMPV.NS"
},
"TMCV": {
    "name": "Tata Motors Commercial Vehicles",
    "ticker": "TMCV.NS"
},
        "ICICIBANK": {
            "name": "ICICI Bank",
            "ticker": "ICICIBANK.NS"
        },
        "WIPRO": {
            "name": "Wipro",
            "ticker": "WIPRO.NS"
        },
        "SBIN": {
            "name": "State Bank of India",
            "ticker": "SBIN.NS"
        }
    }
}
,

    "AUSTRALIA": {
        "exchange": ["ASX"],
        "currency": "AUD",
        "timezone": "Australia/Sydney",
        "companies": {
            "BHP": {"name": "BHP Group", "ticker": "BHP.AX"},
            "CBA": {"name": "Commonwealth Bank", "ticker": "CBA.AX"},
            "CSL": {"name": "CSL Limited", "ticker": "CSL.AX"}
        }
    }
}


def get_all_companies():
    companies = []

    for country, market in MARKETS.items():
        for symbol, details in market["companies"].items():
            companies.append({
                "country": country,
                "symbol": symbol,
                "name": details["name"],
                "ticker": details["ticker"],
                "exchange": market["exchange"],
                "currency": market["currency"],
                "timezone": market["timezone"]
            })

    return companies


if __name__ == "__main__":
    companies = get_all_companies()

    print("SHOCKWAVE AI - GLOBAL MARKET CONFIGURATION")
    print("-" * 50)
    print("Countries:", len(MARKETS))
    print("Companies:", len(companies))

    for company in companies:
        print(
            company["country"],
            "|",
            company["name"],
            "|",
            company["ticker"]
        )
