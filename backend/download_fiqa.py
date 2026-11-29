
from datasets import load_dataset
from pathlib import Path

print("Downloading FiQA Financial Sentiment Dataset...")

OUTPUT_DIR = Path("data/datasets/fiqa")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

dataset = load_dataset("TheFinAI/fiqa-sentiment-classification")

print("\nDataset downloaded successfully!")

for split_name, split_data in dataset.items():
    output_file = OUTPUT_DIR / f"{split_name}.csv"

    split_data.to_csv(str(output_file), index=False)

    print(f"\n{split_name.upper()} split")
    print("Samples:", len(split_data))
    print("Columns:", split_data.column_names)
    print("Saved:", output_file)

    if len(split_data) > 0:
        print("Example:", split_data[0])

print("\nFiQA download completed!")
