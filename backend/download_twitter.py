
from datasets import load_dataset
from pathlib import Path

print("Downloading Twitter Financial News Sentiment Dataset...")

OUTPUT_DIR = Path("data/datasets/twitter_financial")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

dataset = load_dataset(
    "zeroshot/twitter-financial-news-sentiment"
)

print("\nDownload successful!")

label_mapping = {
    0: "negative",
    1: "positive",
    2: "neutral"
}

for split_name, split_data in dataset.items():

    print(f"\nProcessing {split_name} split")

    print("Samples:", len(split_data))
    print("Columns:", split_data.column_names)

    output_file = OUTPUT_DIR / f"{split_name}.csv"

    split_data.to_csv(str(output_file), index=False)

    print("Saved:", output_file)

    print("Example:", split_data[0])

print("\nLabel mapping:")
print(label_mapping)

print("\nTwitter Financial Dataset download completed!")
