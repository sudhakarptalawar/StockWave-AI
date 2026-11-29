
import os
import numpy as np
import pandas as pd
import torch

from transformers import AutoTokenizer, AutoModelForSequenceClassification
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, classification_report
from torch.utils.data import TensorDataset, DataLoader

# ==========================================
# SHOCKWAVE AI - FINANCIAL SENTIMENT TRAINING
# ==========================================

MODEL_NAME = "ProsusAI/finbert"
OUTPUT_DIR = "models/shockwave-finbert"
DATASET_PATH = "data/financial_news.txt"

BATCH_SIZE = 8
EPOCHS = 1
MAX_LENGTH = 128
LEARNING_RATE = 2e-5

torch.set_num_threads(4)

# ==========================================
# 1. LOAD FINANCIAL PHRASEBANK DATASET
# ==========================================

print("\n[1/6] Loading Financial PhraseBank dataset...")

if not os.path.exists(DATASET_PATH):
    raise FileNotFoundError(
        f"Dataset not found: {DATASET_PATH}\n"
        "Download financial_news.txt into the backend/data folder."
    )

data = pd.read_csv(
    DATASET_PATH,
    sep="@",
    header=None,
    names=["sentence", "label"],
    engine="python",
    encoding="latin-1"
)

data["sentence"] = data["sentence"].astype(str).str.strip()
data["label"] = data["label"].astype(str).str.strip().str.lower()

valid_labels = ["negative", "neutral", "positive"]

data = data[data["label"].isin(valid_labels)]
data = data.drop_duplicates(subset=["sentence"])
data = data[data["sentence"] != ""]

# IMPORTANT:
# Match the label IDs to FinBERT's original output order.
# positive = 0, negative = 1, neutral = 2

label_to_id = {
    "positive": 0,
    "negative": 1,
    "neutral": 2
}

texts = data["sentence"].tolist()
labels = data["label"].map(label_to_id).to_numpy()

print("Total samples:", len(data))
print("\nLabel distribution:")
print(data["label"].value_counts())

# ==========================================
# 2. LOAD PRETRAINED FINBERT
# ==========================================

print("\n[2/6] Loading pretrained FinBERT...")

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_NAME
)

# Verify FinBERT label mapping

model_label_mapping = {
    label.lower(): int(index)
    for index, label in model.config.id2label.items()
}

print("FinBERT label mapping:", model_label_mapping)
print("Dataset label mapping:", label_to_id)

if model_label_mapping != label_to_id:
    raise ValueError(
        "FinBERT label mapping does not match the dataset mapping."
    )

print("Label mapping verified successfully!")

# ==========================================
# 3. SPLIT TRAINING AND TESTING DATA
# ==========================================

print("\n[3/6] Splitting dataset...")

train_idx, test_idx = train_test_split(
    np.arange(len(texts)),
    test_size=0.20,
    random_state=42,
    stratify=labels
)

print("Training samples:", len(train_idx))
print("Testing samples:", len(test_idx))

# ==========================================
# 4. TOKENIZATION
# ==========================================

print("\n[4/6] Tokenizing financial news...")

encoded = tokenizer(
    texts,
    padding="max_length",
    truncation=True,
    max_length=MAX_LENGTH,
    return_tensors="pt"
)

input_ids = encoded["input_ids"]
attention_masks = encoded["attention_mask"]

label_tensor = torch.tensor(
    labels,
    dtype=torch.long
)

train_data = TensorDataset(
    input_ids[train_idx],
    attention_masks[train_idx],
    label_tensor[train_idx]
)

test_data = TensorDataset(
    input_ids[test_idx],
    attention_masks[test_idx],
    label_tensor[test_idx]
)

train_loader = DataLoader(
    train_data,
    batch_size=BATCH_SIZE,
    shuffle=True
)

test_loader = DataLoader(
    test_data,
    batch_size=BATCH_SIZE
)

# ==========================================
# 5. FINE-TUNE FINBERT
# ==========================================

print("\n[5/6] Starting ShockWave AI training...")

device = torch.device("cpu")
model.to(device)

optimizer = torch.optim.AdamW(
    model.parameters(),
    lr=LEARNING_RATE
)

for epoch in range(EPOCHS):

    model.train()
    total_loss = 0

    for step, batch in enumerate(train_loader):

        ids, masks, targets = [
            item.to(device) for item in batch
        ]

        optimizer.zero_grad()

        outputs = model(
            input_ids=ids,
            attention_mask=masks,
            labels=targets
        )

        loss = outputs.loss

        loss.backward()
        optimizer.step()

        total_loss += loss.item()

        if (step + 1) % 25 == 0:
            print(
                f"Epoch {epoch + 1}/{EPOCHS} | "
                f"Batch {step + 1}/{len(train_loader)} | "
                f"Loss: {loss.item():.4f}"
            )

    average_loss = total_loss / len(train_loader)

    print(
        f"\nEpoch {epoch + 1} completed. "
        f"Average Loss: {average_loss:.4f}"
    )

# ==========================================
# 6. EVALUATE TRAINED MODEL
# ==========================================

print("\n[6/6] Evaluating ShockWave AI...")

model.eval()

all_predictions = []
all_targets = []

with torch.no_grad():

    for batch in test_loader:

        ids, masks, targets = [
            item.to(device) for item in batch
        ]

        outputs = model(
            input_ids=ids,
            attention_mask=masks
        )

        predictions = torch.argmax(
            outputs.logits,
            dim=1
        )

        all_predictions.extend(
            predictions.cpu().tolist()
        )

        all_targets.extend(
            targets.cpu().tolist()
        )

accuracy = accuracy_score(
    all_targets,
    all_predictions
)

macro_f1 = f1_score(
    all_targets,
    all_predictions,
    average="macro"
)

print("\n==========================================")
print("       SHOCKWAVE AI MODEL RESULTS")
print("==========================================")

print(f"Accuracy: {accuracy * 100:.2f}%")
print(f"Macro F1 Score: {macro_f1:.4f}")

print("\nClassification Report:")

print(
    classification_report(
        all_targets,
        all_predictions,
        labels=[0, 1, 2],
        target_names=["positive", "negative", "neutral"],
        zero_division=0
    )
)

# ==========================================
# SAVE FINE-TUNED MODEL
# ==========================================

os.makedirs(OUTPUT_DIR, exist_ok=True)

model.save_pretrained(OUTPUT_DIR)
tokenizer.save_pretrained(OUTPUT_DIR)

print("\n==========================================")
print(" SHOCKWAVE AI TRAINING COMPLETED!")
print("==========================================")
print("Saved model:", OUTPUT_DIR)
print("==========================================")
