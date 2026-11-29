
import re
from difflib import SequenceMatcher

from news_fetcher import fetch_company_news
from analyzer import analyze_news
from database import get_all_news
from companies import detect_companies


def normalize_headline(headline):
    """Normalize headlines before comparing them."""
    headline = headline.lower()
    headline = re.sub(r"https?://\S+", "", headline)
    headline = re.sub(r"[^a-z0-9\s]", " ", headline)
    headline = re.sub(r"\s+", " ", headline).strip()

    # Remove common publisher names at the end
    headline = re.sub(
        r"\s*-\s*(reuters|livemint|ndtv|business today|"
        r"economic times|financial express|tradingview)$",
        "",
        headline
    )

    return headline


def is_similar_headline(new_headline, existing_headlines, threshold=0.88):

    normalized_new = normalize_headline(new_headline)

    for existing in existing_headlines:

        normalized_existing = normalize_headline(existing)

        similarity = SequenceMatcher(
            None,
            normalized_new,
            normalized_existing
        ).ratio()

        if similarity >= threshold:
            return True

    return False


def run_news_pipeline():

    print("\n================================")
    print("   SHOCKWAVE AI NEWS PIPELINE")
    print("================================")

    articles = fetch_company_news()
    existing_news = get_all_news()

    existing_urls = {
        item["url"]
        for item in existing_news
        if item["url"]
    }

    existing_headlines = [
        item["headline"]
        for item in existing_news
        if item["headline"]
    ]

    processed = 0
    skipped_duplicates = 0
    skipped_irrelevant = 0
    failed = 0

    for article in articles:

        headline = article.get("title", "").strip()
        url = article.get("url")

        if not headline:
            skipped_irrelevant += 1
            continue

        # Step 1: Check company relevance
        companies = detect_companies(headline)

        if not companies:
            skipped_irrelevant += 1
            print("\nSkipped unrelated news:", headline)
            continue

        # Step 2: Check URL duplicates
        if url and url in existing_urls:
            skipped_duplicates += 1
            print("\nSkipped duplicate URL:", headline)
            continue

        # Step 3: Check similar headlines
        if is_similar_headline(headline, existing_headlines):
            skipped_duplicates += 1
            print("\nSkipped similar headline:", headline)
            continue

        # Step 4: Analyze relevant news
        try:

            result = analyze_news(
                headline=headline,
                source=article.get("source", "Google News RSS"),
                url=url,
                published_at=article.get("published")
            )

            if url:
                existing_urls.add(url)

            # Add newly processed headline to duplicate-check list
            existing_headlines.append(headline)

            processed += 1

            print("\nSuccessfully analyzed:", headline)

            print("Companies:", [
                company["company_name"]
                for company in result["companies"]
            ])

            print("Sentiment:", result["sentiment"]["sentiment"])
            print("Risk:", result["risk"]["risk_level"])

        except Exception as error:

            failed += 1
            print("\nAnalysis failed:", headline)
            print("Reason:", error)

    print("\n================================")
    print("SHOCKWAVE AI PIPELINE SUMMARY")
    print("================================")

    print("Total fetched:", len(articles))
    print("Successfully analyzed:", processed)
    print("Duplicates skipped:", skipped_duplicates)
    print("Irrelevant news skipped:", skipped_irrelevant)
    print("Failed:", failed)


if __name__ == "__main__":
    run_news_pipeline()
