
# ==========================================
# SHOCKWAVE AI - MAIN ANALYSIS PIPELINE
# ==========================================

import os
import torch

from transformers import AutoTokenizer, AutoModelForSequenceClassification

from companies import detect_companies
from risk_engine import calculate_risk

from database import (
    initialize_database,
    insert_news,
    insert_company,
    insert_sentiment,
    insert_risk,
    insert_alert,
    update_news_status,
    get_alert_rules
)


# ==========================================
# 1. LOAD FINBERT MODEL
# ==========================================

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
configured_model_path = os.environ.get(
    "SHOCKWAVE_MODEL_PATH",
    os.path.join("models", "shockwave-finbert-v2")
)

if not os.path.isabs(configured_model_path):
    configured_model_path = os.path.join(
        BACKEND_DIR,
        configured_model_path
    )

MODEL_PATH = os.path.abspath(configured_model_path)

if not os.path.isdir(MODEL_PATH):
    raise FileNotFoundError(
        f"FinBERT model directory not found: {MODEL_PATH}. "
        "Set SHOCKWAVE_MODEL_PATH to the directory containing the model."
    )

print("Loading fine-tuned ShockWave FinBERT...")

tokenizer = AutoTokenizer.from_pretrained(
    MODEL_PATH,
    local_files_only=True
)
model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_PATH,
    local_files_only=True
)

model.eval()
model.to("cpu")

print("FinBERT loaded successfully!")


# ==========================================
# 2. SENTIMENT ANALYSIS
# ==========================================

def analyze_sentiment(text):

    inputs = tokenizer(
        text,
        return_tensors="pt",
        truncation=True,
        padding=True,
        max_length=256
    )

    with torch.no_grad():
        outputs = model(**inputs)

    probabilities = torch.softmax(outputs.logits, dim=1)[0]

    labels = model.config.id2label

    scores = {
        labels[i].lower(): round(
            probabilities[i].item(), 4
        )
        for i in range(len(probabilities))
    }

    predicted_index = torch.argmax(probabilities).item()

    return {
        "sentiment": labels[predicted_index].lower(),
        "confidence": round(
            probabilities[predicted_index].item(), 4
        ),
        "scores": scores
    }


# ==========================================
# 3. NEWS SEVERITY ESTIMATION
# ==========================================

def calculate_severity(text):

    text = text.lower()

    critical_words = [
        "fraud", "bankruptcy", "scam",
        "major investigation", "default",
        "insolvency", "criminal charges"
    ]

    high_words = [
        "loss", "crisis", "lawsuit",
        "penalty", "investigation",
        "decline", "resignation",
        "layoffs", "downgrade"
    ]

    medium_words = [
        "warning", "concern",
        "fall", "drop", "delay",
        "uncertainty"
    ]

    if any(word in text for word in critical_words):
        return 95

    if any(word in text for word in high_words):
        return 75

    if any(word in text for word in medium_words):
        return 50

    return 25


# ==========================================
# 4. MAIN NEWS ANALYSIS
# ==========================================

def analyze_news(
    headline,
    source="Manual Input",
    url=None,
    published_at=None,
    recency=80,
    summary=""
):

    if not isinstance(headline, str) or not headline.strip():
        raise ValueError("A valid news headline is required.")

    summary = summary if isinstance(summary, str) else ""

    # Combine headline and summary
    analysis_text = headline.strip()

    if summary.strip():
        analysis_text += ". " + summary.strip()

    # Initialize database
    initialize_database()

    print("\nAnalyzing financial news...")
    print("Headline:", headline)

    # Step A: Save news headline
    news_id = insert_news(
        headline,
        source,
        url,
        published_at,
        description=summary,
        processing_status="pending"
    )

    # Step B: Detect companies
    companies = detect_companies(analysis_text)

    print("\nDetected companies:", companies)

    for company in companies:
        insert_company(
            news_id,
            company["symbol"],
            company["company_name"]
        )

    # Step C: Analyze sentiment using FinBERT
    try:
        sentiment_result = analyze_sentiment(analysis_text)
    except Exception:
        # Keep the article visible with an explicit failure state instead of
        # silently dropping it or inventing a label.
        update_news_status(news_id, "sentiment_failed")
        raise

    scores = sentiment_result["scores"]

    print("\nSentiment:", sentiment_result["sentiment"])
    print("Confidence:", sentiment_result["confidence"])

    insert_sentiment(
        news_id,
        sentiment_result["sentiment"],
        scores["positive"],
        scores["negative"],
        scores["neutral"],
        sentiment_result["confidence"]
    )

    # Step D: Calculate risk
    severity = calculate_severity(analysis_text)

    # Prototype company relevance score
    relevance = 90 if companies else 0

    risk_result = calculate_risk(
        sentiment_scores=scores,
        severity=severity,
        relevance=relevance,
        recency=recency
    )

    print("\nRisk score:", risk_result["risk_score"])
    print("Risk level:", risk_result["risk_level"])

    insert_risk(
        news_id,
        risk_result["risk_score"],
        risk_result["risk_level"],
        severity,
        relevance,
        recency
    )

    # Step E: Generate alerts
    alerts_created = []

    # Get configurable alert rules from database
    try:
        alert_rules = get_alert_rules()
    except Exception:
        alert_rules = []

    # Filter enabled rules
    enabled_rules = [
        rule for rule in alert_rules
        if rule.get("enabled", 0) == 1
    ]

    # Generate alerts based on risk level
    if risk_result["risk_level"] in ["HIGH", "CRITICAL"]:

        for company in companies:

            message = (
                f"{risk_result['risk_level']} risk detected for "
                f"{company['company_name']}: {headline}"
            )

            insert_alert(
                news_id,
                company["symbol"],
                risk_result["risk_level"],
                risk_result["risk_score"],
                message
            )

            alerts_created.append(message)

    # Generate alerts based on configurable negative-news thresholds

    # Extract negative sentiment probability from the sentiment scores
    negative_probability = sentiment_result["scores"].get("negative", 0) * 100

    for rule in enabled_rules:
        rule_symbol = rule.get("symbol", "").upper()
        rule_threshold = float(rule.get("negative_threshold", 60))
        rule_min_confidence = float(rule.get("min_confidence", 0))

        # Check if this rule applies to any detected company
        for company in companies:
            if company["symbol"].upper() == rule_symbol:

                # Check if negative sentiment exceeds threshold
                if negative_probability >= rule_threshold:

                    # Check confidence minimum
                    if sentiment_result["confidence"] >= rule_min_confidence:

                        message = (
                            f"Configurable alert: Negative sentiment "
                            f"({sentiment_result['scores']['negative']*100:.1f}%) "
                            f"exceeds threshold ({rule_threshold}%) for "
                            f"{company['company_name']}: {headline}"
                        )

                        insert_alert(
                            news_id,
                            company["symbol"],
                            "CONFIGURABLE",
                            round(negative_probability, 2),
                            message,
                            rule_id=rule.get("id")
                        )

                        if message not in alerts_created:
                            alerts_created.append(message)

    # Step F: Return complete result
    result = {
        "news_id": news_id,
        "headline": headline,
        "summary": summary,
        "companies": companies,
        "sentiment": sentiment_result,
        "severity": severity,
        "risk": risk_result,
        "alerts": alerts_created
    }

    print("\nAnalysis completed and saved successfully!")

    return result


# ==========================================
# 5. TEST THE COMPLETE PIPELINE
# ==========================================

if __name__ == "__main__":

    sample_headline = (
        "HDFC Bank faces a major financial fraud "
        "investigation, raising concerns among investors."
    )

    sample_summary = (
        "The investigation has raised concerns about "
        "the bank's financial controls and operations."
    )

    result = analyze_news(
        headline=sample_headline,
        summary=sample_summary
    )

    print("\n======================================")
    print("       SHOCKWAVE AI FINAL REPORT")
    print("======================================")

    print("News ID:", result["news_id"])
    print("Headline:", result["headline"])

    print("\nCompanies:")

    for company in result["companies"]:
        print(
            company["company_name"],
            "-",
            company["symbol"]
        )

    print("\nSentiment:", result["sentiment"]["sentiment"])

    print(
        "Risk:",
        result["risk"]["risk_score"],
        "/ 100"
    )

    print("Risk Level:", result["risk"]["risk_level"])

    print("\nAlerts:")

    for alert in result["alerts"]:
        print(alert)

    print("\n======================================")
