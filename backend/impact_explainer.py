# ==========================================
# SHOCKWAVE AI - COMPANY IMPACT EXPLAINER
# ==========================================

from sector_mapping import get_company_sector


# ==========================================
# NEWS EVENT IDENTIFICATION
# ==========================================

EVENT_RULES = [
    {
        "event": "Debt Financing or Loan Transaction",
        "keywords": [
            "loan", "loans", "debt financing",
            "credit facility", "borrow", "borrowing",
            "lender", "lenders", "financing",
            "debt sale", "bond sale", "loan sale"
        ],
        "impact": (
            "The reported financing or loan transaction may affect "
            "the company's access to capital, financing costs and "
            "financial obligations. The actual impact depends on "
            "the transaction terms and the company's role."
        ),
        "areas": "Capital access, financing costs and financial obligations"
    },
    {
        "event": "Investment or Capital Expansion",
        "keywords": [
            "investment", "invests", "invested",
            "capital expenditure", "expansion investment",
            "infrastructure investment"
        ],
        "impact": (
            "The investment may support business expansion or "
            "increase future operating capacity, while also "
            "requiring additional capital."
        ),
        "areas": "Capital expenditure, business expansion and operating capacity"
    },
    {
        "event": "Acquisition or Merger",
        "keywords": [
            "acquisition", "acquires", "acquired",
            "merger", "merges with", "takeover",
            "buyout"
        ],
        "impact": (
            "The transaction may change the company's scale, "
            "market position, assets or financial obligations. "
            "Integration and regulatory risks may also arise."
        ),
        "areas": "Ownership, market position, assets and integration"
    },
    {
        "event": "Revenue or Business Contract",
        "keywords": [
            "new contract", "contract win", "contract awarded",
            "customer agreement", "supply agreement",
            "multi-year deal", "business deal"
        ],
        "impact": (
            "The reported agreement may create revenue opportunities "
            "or strengthen customer relationships. Its financial "
            "significance depends on the contract terms."
        ),
        "areas": "Revenue opportunities, customers and business operations"
    },
    {
        "event": "Fraud or Investigation",
        "keywords": [
            "fraud", "scam", "investigation",
            "accounting irregularities", "misconduct"
        ],
        "impact": (
            "The event may increase regulatory scrutiny, "
            "damage business reputation and create uncertainty "
            "for investors."
        ),
        "areas": "Regulatory compliance, reputation and investor confidence"
    },
    {
        "event": "Legal Action or Penalty",
        "keywords": [
            "lawsuit", "court case", "penalty",
            "fine", "legal action", "regulatory action"
        ],
        "impact": (
            "Legal proceedings or penalties may increase costs, "
            "create operational uncertainty and affect business reputation."
        ),
        "areas": "Legal costs, compliance and business operations"
    },
    {
        "event": "Production or Supply Chain Disruption",
        "keywords": [
            "production delay", "production delays",
            "supply chain disruption", "supply shortage",
            "manufacturing delay", "factory shutdown"
        ],
        "impact": (
            "Production or supply-chain disruption may affect "
            "output, deliveries and operating costs."
        ),
        "areas": "Production, inventory and deliveries"
    },
    {
        "event": "Layoffs or Workforce Changes",
        "keywords": [
            "layoffs", "job cuts", "workforce reduction",
            "staff cuts", "employee reduction"
        ],
        "impact": (
            "Workforce changes may affect operating costs, "
            "employee capacity and business execution."
        ),
        "areas": "Workforce, operating costs and execution"
    },
    {
        "event": "Financial Loss or Declining Performance",
        "keywords": [
            "financial loss", "quarterly loss",
            "profit decline", "revenue decline",
            "earnings decline", "weak earnings"
        ],
        "impact": (
            "Weaker financial performance may put pressure on "
            "profitability, financial outlook and investor confidence."
        ),
        "areas": "Revenue, profitability and financial outlook"
    },
    {
        "event": "Growth or Strong Financial Performance",
        "keywords": [
            "profit growth", "revenue growth",
            "record profits", "strong earnings",
            "quarterly profit", "earnings beat"
        ],
        "impact": (
            "Stronger financial performance may support business "
            "confidence and improve expectations about future performance."
        ),
        "areas": "Revenue, profitability and business confidence"
    },
    {
        "event": "Technology or Business Partnership",
        "keywords": [
            "partnership", "collaboration",
            "strategic alliance", "joint venture"
        ],
        "impact": (
            "The partnership may create new business opportunities, "
            "expand capabilities or improve market reach."
        ),
        "areas": "Business expansion, technology and market reach"
    },
    {
        "event": "Product or Technology Launch",
        "keywords": [
            "product launch", "new product",
            "launches", "new technology",
            "new platform"
        ],
        "impact": (
            "The launch may influence product demand, "
            "competitive positioning and future business opportunities."
        ),
        "areas": "Products, innovation and competition"
    },
    {
        "event": "Demand or Sales Growth",
        "keywords": [
            "strong demand", "demand increases",
            "sales growth", "orders increase",
            "rising demand"
        ],
        "impact": (
            "Higher demand may support sales, production activity "
            "and revenue opportunities."
        ),
        "areas": "Customer demand, sales and production"
    },
    {
        "event": "Stock Price Decline",
        "keywords": [
            "shares fall", "stock falls",
            "share price drops", "stock decline"
        ],
        "impact": (
            "The reported share-price decline is a market signal "
            "that may reflect changing investor expectations. "
            "The article alone does not establish its cause."
        ),
        "areas": "Market sentiment and investor expectations"
    }
]


# ==========================================
# SECTOR-SPECIFIC CONTEXT
# ==========================================

SECTOR_CONTEXT = {
    "Banking & Finance": "banking operations, lending and financial services",
    "Information Technology": "IT services, software and technology contracts",
    "Technology & Internet": "digital products, platforms and technology services",
    "Consumer Technology": "consumer products, devices and product demand",
    "Semiconductors": "chip production, semiconductor supply and technology demand",
    "Automotive": "vehicle production, deliveries and automotive demand",
    "Energy & Conglomerates": "energy operations, supply and commodity exposure",
    "Healthcare": "healthcare products, services and regulatory requirements",
    "E-commerce & Cloud": "online commerce, cloud services and digital operations",
    "Materials & Mining": "raw materials, mining operations and commodity supply",
    "Electronics": "electronics products, manufacturing and consumer demand",
    "Electronics & Entertainment": "electronics products, media and entertainment services"
}


# ==========================================
# GENERATE COMPANY IMPACT EXPLANATION
# ==========================================

def explain_company_impact(headline, company):

    text = str(headline or "").lower()

    symbol = company.get("symbol", "")
    company_name = company.get("company_name", symbol)

    sector = get_company_sector(symbol)

    # Identify the event described in the news
    matched_event = None

    for rule in EVENT_RULES:
        if any(keyword in text for keyword in rule["keywords"]):
            matched_event = rule
            break

    sector_activity = SECTOR_CONTEXT.get(
        sector,
        "business operations and market activity"
    )

    # Generic explanation when no event rule matches
    if matched_event:
        event_name = matched_event["event"]
        potential_impact = matched_event["impact"]
        affected_areas = matched_event["areas"]
    else:
        event_name = "General Business News"
        potential_impact = (
            "This news may be relevant to the company's business "
            "and sector. Further information is required to determine "
            "a specific potential impact."
        )
        affected_areas = sector_activity

    return {
        "company_name": company_name,
        "symbol": symbol,
        "sector": sector,
        "matched_keyword": company.get("matched_keyword"),
        "match_method": "Exact keyword match",
        "event_type": event_name,
        "why_relevant": (
            f"The article mentions {company_name} through a matched "
            f"company keyword. The company operates in the "
            f"{sector} sector."
        ),
        "sector_activity": sector_activity,
        "potential_impact": potential_impact,
        "potentially_affected_areas": affected_areas,
        "impact_type": "Rule-based estimate",
        "disclaimer": (
            "This is an AI-assisted interpretation of the news, "
            "not a confirmed business outcome or a prediction "
            "of stock-price movement."
        )
    }