
# ==========================================
# SHOCKWAVE AI - COMPANY SECTOR MAPPING
# ==========================================

COMPANY_SECTORS = {
    "GOOGL": "Technology & Internet",
    "AMZN": "E-commerce & Cloud",
    "AAPL": "Consumer Technology",
    "BHP": "Materials & Mining",
    "CSL": "Healthcare",
    "CBA": "Banking & Finance",
    "HDFCBANK": "Banking & Finance",
    "HONDA": "Automotive",
    "HYUNDAI": "Automotive",
    "ICICIBANK": "Banking & Finance",
    "INFY": "Information Technology",
    "META": "Technology & Internet",
    "MSFT": "Information Technology",
    "NVDA": "Semiconductors",
    "RELIANCE": "Energy & Conglomerates",
    "SK_HYNIX": "Semiconductors",
    "SAMSUNG": "Electronics",
    "SONY": "Electronics & Entertainment",
    "SBIN": "Banking & Finance",
    "TMCV": "Automotive",
    "TMPV": "Automotive",
    "TSLA": "Automotive",
    "TOYOTA": "Automotive",
    "TATAMOTORS": "Automotive",
    "WIPRO": "Information Technology"
}


def get_company_sector(symbol):
    """Return the mapped sector for a stock symbol."""
    return COMPANY_SECTORS.get(symbol, "Unclassified")
