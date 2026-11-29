
import os
import random
import numpy as np
import pandas as pd
import torch

from pathlib import Path
from torch.utils.data import Dataset, DataLoader
from torch.optim import AdamW

from transformers import AutoTokenizer, AutoModelForSequenceClassification
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    classification_report,
    confusion_matrix
)

# ==========================================
# 1. CONFIGURATION
# ==========================================

MODEL_SOURCE = "models/shockwave-finbert"
OUTPUT_DIR = "models/shockwave-finbert-v2"

TRAIN_FILE = "data/v2/train.csv"
PHRASEBANK_TEST = "data/v2/phrasebank_test.csv"
TWITTER_TEST = "data/v2/twitter_test.csv"

LABELS = ["positive", "negative", "neutral"]

LABEL_TO_ID = {
    "positive": 0,
    "negative": 1,
    "neutral": 2
}

ID_TO_LABEL = {
    0: "positive",
    1: "negative",
    2: "neutral"
}

MAX_LENGTH = 128
BATCH_SIZE = 8
EPOCHS = 1
LEARNING_RATE = 1e-5
SEED = 42

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

# ==========================================
# 2. REPRODUCIBILITY
# ==========================================

random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)

if torch.cuda.is_available():
    torch.cuda.manual_seed_all(SEED)

print("=" * 55)
print("SHOCKWAVE AI - FINBERT V2 TRAINING")
print("=" * 55)

print("Device:", DEVICE)

# ==========================================
# 3. LOAD DATASETS
# ==========================================

print("\nLoading datasets...")

train_df = pd.read_csv(TRAIN_FILE)
phrasebank_test_df = pd.read_csv(PHRASEBANK_TEST)
twitter_test_df = pd.read_csv(TWITTER_TEST)

def clean_dataset(df):
    df = df[["text", "label"]].copy()

    df["text"] = df["text"].astype(str).str.strip()
    df["label"] = df["label"].astype(str).str.strip().str.lower()

    df = df[df["text"] != ""]
    df = df[df["label"].isin(LABELS)]

    df["label_id"] = df["label"].map(LABEL_TO_ID)

    return df.reset_index(drop=True)

train_df = clean_dataset(train_df)
phrasebank_test_df = clean_dataset(phrasebank_test_df)
twitter_test_df = clean_dataset(twitter_test_df)

print("Training samples:", len(train_df))
print("PhraseBank test:", len(phrasebank_test_df))
print("Twitter test:", len(twitter_test_df))

# ==========================================
# 4. CREATE VALIDATION SPLIT
# ==========================================

train_df, val_df = train_test_split(
    train_df,
    test_size=0.10,
    random_state=SEED,
    stratify=train_df["label_id"]
)

train_df = train_df.reset_index(drop=True)
val_df = val_df.reset_index(drop=True)

print("\nTraining after split:", len(train_df))
print("Validation samples:", len(val_df))

# ==========================================
# 5. LOAD TOKENIZER AND MODEL
# ==========================================

print("\nLoading existing fine-tuned FinBERT...")

tokenizer = AutoTokenizer.from_pretrained(MODEL_SOURCE)

model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_SOURCE,
    num_labels=3,
    id2label=ID_TO_LABEL,
    label2id=LABEL_TO_ID
)

model.to(DEVICE)

print("Existing model loaded successfully!")

# ==========================================
# 6. DATASET CLASS
# ==========================================

class FinancialDataset(Dataset):

    def __init__(self, dataframe):
        self.texts = dataframe["text"].tolist()
        self.labels = dataframe["label_id"].tolist()

        self.encodings = tokenizer(
            self.texts,
            truncation=True,
            padding="max_length",
            max_length=MAX_LENGTH,
            return_tensors="pt"
        )

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, index):

        item = {
            key: value[index]
            for key, value in self.encodings.items()
        }

        item["labels"] = torch.tensor(
            self.labels[index],
            dtype=torch.long
        )

        return item

# ==========================================
# 7. CREATE DATA LOADERS
# ==========================================

print("\nPreparing data loaders...")

train_dataset = FinancialDataset(train_df)
val_dataset = FinancialDataset(val_df)

phrasebank_dataset = FinancialDataset(phrasebank_test_df)
twitter_dataset = FinancialDataset(twitter_test_df)

train_loader = DataLoader(
    train_dataset,
    batch_size=BATCH_SIZE,
    shuffle=True
)

val_loader = DataLoader(
    val_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False
)

# ==========================================
# 8. CLASS WEIGHTS
# ==========================================

class_counts = np.bincount(
    train_df["label_id"].values,
    minlength=3
)

class_weights = len(train_df) / (
    3.0 * class_counts
)

# Square-root weighting to avoid overly aggressive
# correction for the minority classes.

class_weights = np.sqrt(class_weights)

class_weights = torch.tensor(
    class_weights,
    dtype=torch.float32
).to(DEVICE)

print("\nClass weights:")

for label_id, weight in enumerate(class_weights):
    print(ID_TO_LABEL[label_id], ":", round(weight.item(), 4))

# ==========================================
# 9. OPTIMIZER AND LOSS
# ==========================================

optimizer = AdamW(
    model.parameters(),
    lr=LEARNING_RATE
)

loss_function = torch.nn.CrossEntropyLoss(
    weight=class_weights
)

# ==========================================
# 10. EVALUATION FUNCTION
# ==========================================

def evaluate(loader, dataset_name):

    model.eval()

    predictions = []
    actual_labels = []

    with torch.no_grad():

        for batch in loader:

            batch = {
                key: value.to(DEVICE)
                for key, value in batch.items()
            }

            labels = batch.pop("labels")

            outputs = model(**batch)

            predicted = torch.argmax(
                outputs.logits,
                dim=1
            )

            predictions.extend(predicted.cpu().numpy())
            actual_labels.extend(labels.cpu().numpy())

    accuracy = accuracy_score(
        actual_labels,
        predictions
    )

    macro_f1 = f1_score(
        actual_labels,
        predictions,
        average="macro",
        zero_division=0
    )

    print("\n" + "=" * 55)
    print(dataset_name)
    print("=" * 55)

    print("Accuracy:", round(accuracy, 4))
    print("Macro F1:", round(macro_f1, 4))

    print("\nClassification Report:")

    print(
        classification_report(
            actual_labels,
            predictions,
            labels=[0, 1, 2],
            target_names=LABELS,
            zero_division=0
        )
    )

    print("Confusion Matrix:")

    print(
        confusion_matrix(
            actual_labels,
            predictions,
            labels=[0, 1, 2]
        )
    )

    return macro_f1

# ==========================================
# 11. TRAINING
# ==========================================

best_val_f1 = -1.0

os.makedirs(OUTPUT_DIR, exist_ok=True)

print("\nStarting V2 training...")
print("Epochs:", EPOCHS)
print("Batch size:", BATCH_SIZE)

for epoch in range(EPOCHS):

    model.train()

    total_loss = 0.0

    print(f"\nEpoch {epoch + 1}/{EPOCHS}")

    for step, batch in enumerate(train_loader):

        batch = {
            key: value.to(DEVICE)
            for key, value in batch.items()
        }

        labels = batch.pop("labels")

        optimizer.zero_grad()

        outputs = model(**batch)

        loss = loss_function(
            outputs.logits,
            labels
        )

        loss.backward()

        torch.nn.utils.clip_grad_norm_(
            model.parameters(),
            max_norm=1.0
        )

        optimizer.step()

        total_loss += loss.item()

        if (step + 1) % 100 == 0:
            print(
                f"Batch {step + 1}/{len(train_loader)} "
                f"| Loss: {loss.item():.4f}"
            )

    average_loss = total_loss / len(train_loader)

    print("\nAverage training loss:", round(average_loss, 4))

    val_f1 = evaluate(
        val_loader,
        "VALIDATION RESULTS"
    )

    if val_f1 > best_val_f1:

        best_val_f1 = val_f1

        model.save_pretrained(OUTPUT_DIR)
        tokenizer.save_pretrained(OUTPUT_DIR)

        print("\nBest V2 model checkpoint saved!")

# ==========================================
# 12. LOAD BEST CHECKPOINT
# ==========================================

print("\nLoading best V2 checkpoint...")

tokenizer = AutoTokenizer.from_pretrained(OUTPUT_DIR)

model = AutoModelForSequenceClassification.from_pretrained(
    OUTPUT_DIR
)

model.to(DEVICE)

# ==========================================
# 13. FINAL TEST EVALUATION
# ==========================================

print("\nFINAL V2 TEST RESULTS")

phrasebank_loader = DataLoader(
    phrasebank_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False
)

twitter_loader = DataLoader(
    twitter_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False
)

phrasebank_f1 = evaluate(
    phrasebank_loader,
    "FINANCIAL PHRASEBANK TEST"
)

twitter_f1 = evaluate(
    twitter_loader,
    "TWITTER FINANCIAL NEWS TEST"
)

# ==========================================
# 14. FINAL SUMMARY
# ==========================================

print("\n" + "=" * 55)
print("SHOCKWAVE AI V2 TRAINING COMPLETED")
print("=" * 55)

print("Best validation Macro F1:", round(best_val_f1, 4))
print("PhraseBank Test Macro F1:", round(phrasebank_f1, 4))
print("Twitter Test Macro F1:", round(twitter_f1, 4))

print("\nModel saved at:", OUTPUT_DIR)
print("Original V1 model remains unchanged.")
