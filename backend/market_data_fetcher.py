
# ==========================================
# SHOCKWAVE AI - GLOBAL MARKET DATA FETCHER
# ==========================================
from database import initialize_database, insert_market_data
import yfinance as yf
from datetime import datetime, timezone

from market_config import get_all_companies
from database import initialize_database, insert_market_data


# ==========================================
# FETCH STOCK DATA
# ==========================================

def fetch_stock_data(company):

    ticker_symbol = company["ticker"]

    try:
        stock = yf.Ticker(ticker_symbol)

        # Fetch intraday stock data
        data = stock.history(
            period="1d",
            interval="5m",
            auto_adjust=False
        )

        interval = "5m"

        # Fallback to daily data if intraday is unavailable
        if data.empty:

            data = stock.history(
                period="5d",
                interval="1d",
                auto_adjust=False
            )

            interval = "1d"

        if data.empty:
            raise ValueError("No market data available")

        latest = data.iloc[-1]

        price = float(latest["Close"])

        # Fetch previous available daily close
        daily_data = stock.history(
            period="5d",
            interval="1d",
            auto_adjust=False
        )

        if len(daily_data) >= 2:
            previous_close = float(
                daily_data["Close"].iloc[-2]
            )

        elif len(daily_data) == 1:
            previous_close = float(
                daily_data["Close"].iloc[-1]
            )

        else:
            previous_close = price

        # Calculate price change
        change = price - previous_close

        change_percent = (
            (change / previous_close) * 100
            if previous_close else 0
        )

        return {
            "country": company["country"],
            "symbol": company["symbol"],
            "company_name": company["name"],
            "ticker": ticker_symbol,
            "exchange": company["exchange"],
            "currency": company["currency"],
            "price": round(price, 4),
            "previous_close": round(previous_close, 4),
            "change": round(change, 4),
            "change_percent": round(change_percent, 2),
            "volume": int(latest["Volume"]),
            "data_interval": interval,
            "data_timestamp": data.index[-1].isoformat(),
            "retrieved_at": datetime.now(timezone.utc).isoformat(),
            "source": "Yahoo Finance",
            "status": "success"
        }

    except Exception as error:

        print(f"Failed: {ticker_symbol} - {error}")

        return {
            "country": company["country"],
            "symbol": company["symbol"],
            "company_name": company["name"],
            "ticker": ticker_symbol,
            "status": "failed",
            "error": str(error)
        }


# ==========================================
# FETCH AND SAVE ALL STOCK DATA
# ==========================================


def fetch_all_stocks():

    initialize_database()

    companies = get_all_companies()
    results = []

    successful = 0
    failed = 0
    saved = 0

    print("\nSHOCKWAVE AI - GLOBAL STOCK MONITOR")
    print("=" * 65)

    for company in companies:

        print(f"Fetching {company['name']} ({company['ticker']})...")

        result = fetch_stock_data(company)
        results.append(result)

        if result["status"] == "success":

            successful += 1

            print(
                f"Price: {result['price']} {result['currency']} | "
                f"Change: {result['change_percent']}% | "
                f"Interval: {result['data_interval']}"
            )

            try:
                record_id = insert_market_data(result)

                if record_id is not None:
                    saved += 1
                    print(f"Saved to database: Record {record_id}")

            except Exception as error:
                print(f"Database error: {error}")

        else:
            failed += 1

    print("\n" + "=" * 65)
    print("GLOBAL STOCK FETCH SUMMARY")
    print("=" * 65)
    print("Total companies:", len(results))
    print("Successful:", successful)
    print("Failed:", failed)
    print("Saved to database:", saved)

    return results



# ==========================================
# MAIN
# ==========================================

if __name__ == "__main__":

    fetch_all_stocks()
