
import pandas as pd
from pathlib import Path
from sklearn.model_selection import train_test_split

print("\nSHOCKWAVE AI - V2 DATA PREPARATION")

# ----------------------------------
# File paths
# ----------------------------------

PHRASEBANK_PATH = Path("data/financial_news.txt")
TWITTER_TRAIN_PATH = Path("data/datasets/twitter_financial/train.csv")
TWITTER_VALID_PATH = Path("data/datasets/twitter_financial/validation.csv")

OUTPUT_DIR = Path("data/v2")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# ----------------------------------
# Label mapping
# ----------------------------------

twitter_labels = {
    0: "negative",
    1: "positive",
    2: "neutral"
}

# ----------------------------------
# Load Financial PhraseBank
# ----------------------------------

print("\nLoading Financial PhraseBank...")

phrasebank = pd.read_csv(
    PHRASEBANK_PATH,
    sep="@",
    header=None,
    names=["text", "label"],
    engine="python",
    encoding="latin-1"
)

phrasebank["text"] = phrasebank["text"].astype(str).str.strip()
phrasebank["label"] = phrasebank["label"].astype(str).str.strip().str.lower()

phrasebank = phrasebank[
    phrasebank["label"].isin(["negative", "neutral", "positive"])
]

phrasebank["source"] = "phrasebank"

# ----------------------------------
# Load Twitter training data
# ----------------------------------

print("Loading Twitter training data...")

twitter_train = pd.read_csv(TWITTER_TRAIN_PATH)

twitter_train["label"] = twitter_train["label"].map(twitter_labels)
twitter_train["text"] = twitter_train["text"].astype(str).str.strip()
twitter_train["source"] = "twitter"

twitter_train = twitter_train.dropna(subset=["label"])

# ----------------------------------
# Load Twitter validation data
# ----------------------------------

print("Loading Twitter validation data...")

twitter_valid = pd.read_csv(TWITTER_VALID_PATH)

twitter_valid["label"] = twitter_valid["label"].map(twitter_labels)
twitter_valid["text"] = twitter_valid["text"].astype(str).str.strip()
twitter_valid["source"] = "twitter"

twitter_valid = twitter_valid.dropna(subset=["label"])

# ----------------------------------
# Clean datasets
# ----------------------------------

def clean_data(df):
    df = df.copy()
    df = df[df["text"].str.len() > 0]
    df["normalized_text"] = (
        df["text"].str.lower().str.replace(r"\s+", " ", regex=True).str.strip()
    )
    df = df.drop_duplicates(subset=["normalized_text"])
    return df

phrasebank = clean_data(phrasebank)
twitter_train = clean_data(twitter_train)
twitter_valid = clean_data(twitter_valid)

# ----------------------------------
# Keep Twitter validation isolated
# ----------------------------------

validation_texts = set(twitter_valid["normalized_text"])

twitter_train = twitter_train[
    ~twitter_train["normalized_text"].isin(validation_texts)
]

phrasebank = phrasebank[
    ~phrasebank["normalized_text"].isin(validation_texts)
]

# ----------------------------------
# Create PhraseBank held-out test set
# ----------------------------------

phrase_train, phrase_test = train_test_split(
    phrasebank,
    test_size=0.20,
    random_state=42,
    stratify=phrasebank["label"]
)

# ----------------------------------
# Combine training sources
# ----------------------------------

train_df = pd.concat(
    [phrase_train, twitter_train],
    ignore_index=True
)

train_df = clean_data(train_df)

# ----------------------------------
# Save prepared datasets
# ----------------------------------

columns = ["text", "label", "source"]

train_df[columns].to_csv(
    OUTPUT_DIR / "train.csv", index=False
)

phrase_test[columns].to_csv(
    OUTPUT_DIR / "phrasebank_test.csv", index=False
)

twitter_valid[columns].to_csv(
    OUTPUT_DIR / "twitter_test.csv", index=False
)

# ----------------------------------
# Print dataset information
# ----------------------------------

print("\n========== PREPARATION RESULTS ==========")

for name, df in [
    ("Combined training", train_df),
    ("PhraseBank test", phrase_test),
    ("Twitter test", twitter_valid)
]:
    print(f"\n{name}: {len(df)} samples")
    print(df["label"].value_counts())

print("\nSaved files:")
print(OUTPUT_DIR / "train.csv")
print(OUTPUT_DIR / "phrasebank_test.csv")
print(OUTPUT_DIR / "twitter_test.csv")

print("\nV2 data preparation completed!")
