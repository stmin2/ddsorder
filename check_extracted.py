import json
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open("dds_items.json", "r", encoding="utf-8") as f:
    items = json.load(f)

print(f"Total items: {len(items)}")

# Count unique categories
categories = {}
for it in items:
    cat = it.get("category", "미분류")
    categories[cat] = categories.get(cat, 0) + 1

print("\n--- Categories ---")
for cat, count in categories.items():
    print(f"  {cat}: {count} items")

print("\n--- Sample items ---")
for it in items[:8]:
    print(f"[{it['no']}] [{it['category']}] ({it['code']}) {it['name']} | 규격:{it['spec']} | 제조사:{it['manufacturer']} | 단위:{it['unit']} | 가격:{it['price']}")
