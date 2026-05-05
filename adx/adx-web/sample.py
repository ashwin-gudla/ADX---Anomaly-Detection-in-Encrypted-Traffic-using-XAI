# make_sample_json.py
import pandas as pd
import json

# path to your cleaned dataset (use the cleaned no-leak file)
csv_path = "data/Darknet_clean_noleak.csv"

df = pd.read_csv(csv_path)
# drop Label columns if present
drop_cols = [c for c in ("Label","Label.1") if c in df.columns]
sample = df.drop(columns=drop_cols, errors="ignore").iloc[0]

# convert to native python types and produce a clean JSON object
obj = {}
for k, v in sample.items():
    # convert numpy types to python native
    if pd.isna(v):
        obj[k] = None
    else:
        val = v.item() if hasattr(v, "item") else v
        obj[k] = val

out_path = "sample_input.json"
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(obj, f, indent=2, ensure_ascii=False)

print(f"Wrote {out_path} — paste the contents of this file into the dashboard textarea.")
print("\nPreview:")
print(json.dumps(obj, indent=2, ensure_ascii=False))
