
import time
from datetime import datetime

from market_data_fetcher import fetch_all_stocks

# Fetch stock data every 15 minutes
INTERVAL = 15 * 60


def start_market_monitoring():

    print("\n========================================")
    print("   SHOCKWAVE AI - MARKET MONITOR")
    print("========================================")
    print("Monitoring 24 companies across 5 countries")
    print("Update interval: 15 minutes")
    print("========================================\n")

    while True:

        try:
            print("\nMarket monitoring time:", datetime.now())

            fetch_all_stocks()

            print("\nMarket data update completed successfully.")

        except Exception as error:
            print("\nMarket monitoring error:", error)

        print("\nNext market update in 15 minutes.")

        time.sleep(INTERVAL)


if __name__ == "__main__":
    start_market_monitoring()
