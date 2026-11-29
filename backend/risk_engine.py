
# ==========================================
# SHOCKWAVE AI - RISK SCORING ENGINE
# ==========================================

def calculate_risk(
    sentiment_scores,
    severity,
    relevance,
    recency
):
    """
    Calculate a prototype financial news risk score.

    Inputs:
    sentiment_scores: FinBERT sentiment probabilities
    severity: News severity (0-100)
    relevance: Company relevance (0-100)
    recency: News recency score (0-100)
    """

    # Validate input scores
    for name, value in {
        "severity": severity,
        "relevance": relevance,
        "recency": recency
    }.items():

        if not isinstance(value, (int, float)) or not 0 <= value <= 100:
            raise ValueError(f"{name} must be between 0 and 100.")

    # Extract negative sentiment probability
    negative_probability = sentiment_scores.get("negative")

    if negative_probability is None:
        raise ValueError("Negative sentiment score is missing.")

    if not isinstance(negative_probability, (int, float)):
        raise ValueError("Negative sentiment must be numeric.")

    if not 0 <= negative_probability <= 1:
        raise ValueError("Sentiment probabilities must be between 0 and 1.")

    negative_sentiment = negative_probability * 100

    # Weighted prototype risk calculation
    risk_score = (
        0.40 * negative_sentiment +
        0.30 * severity +
        0.20 * relevance +
        0.10 * recency
    )

    risk_score = round(risk_score, 2)

    # Determine risk category
    if risk_score >= 80:
        risk_level = "CRITICAL"

    elif risk_score >= 60:
        risk_level = "HIGH"

    elif risk_score >= 30:
        risk_level = "MEDIUM"

    else:
        risk_level = "LOW"

    return {
        "risk_score": risk_score,
        "risk_level": risk_level,
        "components": {
            "negative_sentiment": round(negative_sentiment, 2),
            "severity": severity,
            "relevance": relevance,
            "recency": recency
        }
    }


# ==========================================
# TEST RISK SCORING ENGINE
# ==========================================

if __name__ == "__main__":

    sample_sentiment = {
        "positive": 0.02,
        "negative": 0.95,
        "neutral": 0.03
    }

    result = calculate_risk(
        sentiment_scores=sample_sentiment,
        severity=90,
        relevance=95,
        recency=85
    )

    print("\n================================")
    print("       SHOCKWAVE AI")
    print("       RISK ANALYSIS")
    print("================================")

    print("Risk Score:", result["risk_score"], "/ 100")
    print("Risk Level:", result["risk_level"])

    print("\nRisk Components:")

    for name, score in result["components"].items():
        print(f"{name}: {score}")

    print("================================")
