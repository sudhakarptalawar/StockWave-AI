
import pandas as pd
from pathlib import Path

folder = Path("data/v2")

train = pd.read_csv(folder / "train.csv")
phrase_test = pd.read_csv(folder / "phrasebank_test.csv")
twitter_test = pd.read_csv(folder / "twitter_test.csv")

def normalize(series):
    return (
        series.astype(str)
        .str.lower()
        .str.replace(r"\s+", " ", regex=True)
        .str.strip()
    )

train_text = set(normalize(train["text"]))
phrase_text = set(normalize(phrase_test["text"]))
twitter_text = set(normalize(twitter_test["text"]))

print("\n========== DATA LEAKAGE AUDIT ==========")

print(
    "Training vs PhraseBank test:",
    len(train_text & phrase_text)
)

print(
    "Training vs Twitter test:",
    len(train_text & twitter_text)
)

print(
    "PhraseBank test vs Twitter test:",
    len(phrase_text & twitter_text)
)

print("\n========== CLASS DISTRIBUTION ==========")

for name, df in [
    ("Training", train),
    ("PhraseBank test", phrase_test),
    ("Twitter test", twitter_test)
]:
    print(f"\n{name}:")
    print(df["label"].value_counts())

print("\nAudit completed!")
