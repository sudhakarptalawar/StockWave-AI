import pandas as pd
from pathlib import Path

DATA_DIR = Path("data/datasets/twitter_financial")

label_mapping = {
    0: "Negative",
    1: "Positive",
    2: "Neutral"
}

for split in ["train", "validation"]:
    file_path = DATA_DIR / f"{split}.csv"

    df = pd.read_csv(file_path)

    print(f"\n{'=' * 40}")
    print(f"{split.upper()} DATASET")
    print(f"{'=' * 40}")

    print("Total samples:", len(df))
    print("\nMissing values:")
    print(df.isnull().sum())

    print("\nLabel distribution:")

    counts = df["label"].value_counts().sort_index()

    for label, count in counts.items():
        name = label_mapping.get(label, "Unknown")
        percentage = count / len(df) * 100
        print(f"{name}: {count} ({percentage:.2f}%)")

    print("\nDuplicate texts:", df["text"].duplicated().sum())

    print("\nSample headlines:")
    for text in df["text"].head(3):
        print("-", text)

print("\nDataset inspection completed!")