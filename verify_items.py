import json
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open("data_items.json", "r", encoding="utf-8") as f:
    items = json.load(f)

print(f"Total count: {len(items)}")
print("\n--- First 10 items ---")
for it in items[:10]:
    print(f"NO:{it['no']} | Cat:{it['category']} | Code:{it['code']} | Name:{it['name']} | Spec:{it['spec']} | Mfg:{it['manufacturer']} | Unit:{it['unit']} | Price:{it['price']}")

print("\n--- Middle 10 items (around 200) ---")
for it in items[200:210]:
    print(f"NO:{it['no']} | Cat:{it['category']} | Code:{it['code']} | Name:{it['name']} | Spec:{it['spec']} | Mfg:{it['manufacturer']} | Unit:{it['unit']} | Price:{it['price']}")

print("\n--- Last 10 items ---")
for it in items[-10:]:
    print(f"NO:{it['no']} | Cat:{it['category']} | Code:{it['code']} | Name:{it['name']} | Spec:{it['spec']} | Mfg:{it['manufacturer']} | Unit:{it['unit']} | Price:{it['price']}")
