
import os
import csv
import json
import time
from collections import Counter

import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification


# ==========================================
# CONFIGURATION
# ==========================================

MODEL_PATH = "models/shockwave-finbert-v2"

DATASETS = {
    "PhraseBank": "data/v2/phrasebank_test.csv",
    "Twitter": "data/v2/twitter_test.csv"
}

LABELS = ["positive", "neutral", "negative"]

BATCH_SIZE = 16
MAX_LENGTH = 256

OUTPUT_DIR = "evaluation_results"

os.makedirs(OUTPUT_DIR, exist_ok=True)

device = torch.device("cpu")


# ==========================================
# LOAD MODEL
# ==========================================

print("\n====================================")
print("       SHOCKWAVE AI EVALUATION")
print("====================================")

print("\nLoading fine-tuned FinBERT model...")

tokenizer = AutoTokenizer.from_pretrained(
    MODEL_PATH,
    local_files_only=True
)

model = AutoModelForSequenceClassification.from_pretrained(
    MODEL_PATH,
    local_files_only=True
)

model.to(device)
model.eval()

id2label = {
    int(key): value.lower()
    for key, value in model.config.id2label.items()
}

print("Model loaded successfully!")
print("Device:", device)
print("Label mapping:", id2label)


# ==========================================
# LOAD DATASET
# ==========================================

def load_dataset(file_path):

    records = []

    with open(file_path, "r", encoding="utf-8-sig", newline="") as file:

        reader = csv.DictReader(file)

        for row in reader:

            text = (row.get("text") or "").strip()
            label = (row.get("label") or "").strip().lower()

            if not text or label not in LABELS:
                continue

            records.append({
                "text": text,
                "actual": label
            })

    return records


# ==========================================
# MODEL PREDICTIONS
# ==========================================

def predict_dataset(records):

    predictions = []

    start_time = time.time()

    for start in range(0, len(records), BATCH_SIZE):

        batch = records[start:start + BATCH_SIZE]

        texts = [item["text"] for item in batch]

        inputs = tokenizer(
            texts,
            return_tensors="pt",
            padding=True,
            truncation=True,
            max_length=MAX_LENGTH
        )

        inputs = {
            key: value.to(device)
            for key, value in inputs.items()
        }

        with torch.no_grad():

            outputs = model(**inputs)

            probabilities = torch.softmax(
                outputs.logits,
                dim=1
            )

            predicted_ids = torch.argmax(
                probabilities,
                dim=1
            )

        for i, item in enumerate(batch):

            predicted_label = id2label[
                predicted_ids[i].item()
            ]

            confidence = probabilities[
                i, predicted_ids[i].item()
            ].item()

            predictions.append({
                "text": item["text"],
                "actual": item["actual"],
                "predicted": predicted_label,
                "confidence": round(confidence, 4)
            })

        completed = min(
            start + BATCH_SIZE,
            len(records)
        )

        print(
            f"\rProcessed {completed}/{len(records)}",
            end=""
        )

    elapsed = time.time() - start_time

    print()

    return predictions, elapsed


# ==========================================
# METRIC CALCULATION
# ==========================================

def calculate_metrics(predictions):

    confusion = {
        actual: {
            predicted: 0
            for predicted in LABELS
        }
        for actual in LABELS
    }

    for item in predictions:

        confusion[item["actual"]][
            item["predicted"]
        ] += 1

    total = len(predictions)

    correct = sum(
        confusion[label][label]
        for label in LABELS
    )

    accuracy = correct / total if total else 0

    class_metrics = {}

    for label in LABELS:

        tp = confusion[label][label]

        fp = sum(
            confusion[actual][label]
            for actual in LABELS
            if actual != label
        )

        fn = sum(
            confusion[label][predicted]
            for predicted in LABELS
            if predicted != label
        )

        support = sum(confusion[label].values())

        precision = tp / (tp + fp) if tp + fp else 0
        recall = tp / (tp + fn) if tp + fn else 0

        f1 = (
            2 * precision * recall / (precision + recall)
            if precision + recall else 0
        )

        class_metrics[label] = {
            "precision": precision,
            "recall": recall,
            "f1_score": f1,
            "support": support
        }

    macro_precision = sum(
        class_metrics[label]["precision"]
        for label in LABELS
    ) / len(LABELS)

    macro_recall = sum(
        class_metrics[label]["recall"]
        for label in LABELS
    ) / len(LABELS)

    macro_f1 = sum(
        class_metrics[label]["f1_score"]
        for label in LABELS
    ) / len(LABELS)

    weighted_f1 = sum(
        class_metrics[label]["f1_score"]
        * class_metrics[label]["support"]
        for label in LABELS
    ) / total if total else 0

    return {
        "total_samples": total,
        "correct_predictions": correct,
        "accuracy": accuracy,
        "macro_precision": macro_precision,
        "macro_recall": macro_recall,
        "macro_f1": macro_f1,
        "weighted_f1": weighted_f1,
        "class_metrics": class_metrics,
        "confusion_matrix": confusion
    }


# ==========================================
# SAVE PREDICTIONS
# ==========================================

def save_predictions(name, predictions):

    file_path = os.path.join(
        OUTPUT_DIR,
        name.lower() + "_predictions.csv"
    )

    with open(
        file_path,
        "w",
        encoding="utf-8",
        newline=""
    ) as file:

        writer = csv.DictWriter(
            file,
            fieldnames=[
                "text",
                "actual",
                "predicted",
                "confidence"
            ]
        )

        writer.writeheader()
        writer.writerows(predictions)

    return file_path


# ==========================================
# RUN EVALUATION
# ==========================================

all_results = {}

for dataset_name, file_path in DATASETS.items():

    print("\n------------------------------------")
    print("Evaluating:", dataset_name)
    print("------------------------------------")

    if not os.path.exists(file_path):

        print("Dataset not found:", file_path)
        continue

    records = load_dataset(file_path)

    if not records:

        print("No valid labelled records found.")
        continue

    print("Samples:", len(records))
    print("Actual label distribution:",
          dict(Counter(item["actual"] for item in records)))

    predictions, elapsed = predict_dataset(records)

    metrics = calculate_metrics(predictions)

    metrics["evaluation_seconds"] = round(elapsed, 2)

    all_results[dataset_name] = metrics

    save_path = save_predictions(
        dataset_name,
        predictions
    )

    print("\nRESULTS:", dataset_name)

    print(
        "Accuracy:",
        round(metrics["accuracy"] * 100, 2), "%"
    )

    print(
        "Macro Precision:",
        round(metrics["macro_precision"] * 100, 2), "%"
    )

    print(
        "Macro Recall:",
        round(metrics["macro_recall"] * 100, 2), "%"
    )

    print(
        "Macro F1:",
        round(metrics["macro_f1"] * 100, 2), "%"
    )

    print(
        "Weighted F1:",
        round(metrics["weighted_f1"] * 100, 2), "%"
    )

    print("\nCLASS-WISE RESULTS")

    for label in LABELS:

        result = metrics["class_metrics"][label]

        print(
            f"{label:10} "
            f"Precision: {result['precision']:.4f} "
            f"Recall: {result['recall']:.4f} "
            f"F1: {result['f1_score']:.4f} "
            f"Support: {result['support']}"
        )

    print("\nCONFUSION MATRIX")
    print("Rows = Actual | Columns = Predicted")
    print("             ", " ".join(f"{label:>10}" for label in LABELS))

    for actual in LABELS:

        values = [
            metrics["confusion_matrix"][actual][predicted]
            for predicted in LABELS
        ]

        print(f"{actual:12}", " ".join(f"{value:10}" for value in values))

    print("\nPredictions saved:", save_path)


# ==========================================
# SAVE FINAL REPORT
# ==========================================

report_path = os.path.join(
    OUTPUT_DIR,
    "evaluation_report.json"
)

with open(
    report_path,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        all_results,
        file,
        indent=4
    )

print("\n====================================")
print("       EVALUATION COMPLETED")
print("====================================")

print("Results folder:", OUTPUT_DIR)
print("Report:", report_path)
