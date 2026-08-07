import json

with open('pdf_dump.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

for p in data:
    page_num = p["page"]
    lines = [line.strip() for line in p["text"].split("\n") if line.strip()]
    print(f"=== Page {page_num} (Total lines: {len(lines)}) ===")
    for line in lines[:20]:
        print("  ", line)
    print("...")
