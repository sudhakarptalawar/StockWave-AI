
import time
from datetime import datetime

from news_pipeline import run_news_pipeline


INTERVAL = 15 * 60  # 15 minutes


def start_monitoring():

    print("\n================================")
    print("   SHOCKWAVE AI MONITORING")
    print("================================")

    print("Automatic monitoring started.")
    print("Checking for news every 15 minutes.")

    while True:

        try:
            print("\n--------------------------------")
            print("Monitoring time:", datetime.now())
            print("--------------------------------")

            run_news_pipeline()

        except Exception as error:
            print("\nMonitoring error:", error)

        print("\nNext news check in 15 minutes.")

        time.sleep(INTERVAL)


if __name__ == "__main__":
    start_monitoring()
