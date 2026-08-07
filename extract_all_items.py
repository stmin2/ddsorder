import pdfplumber
import json
import re

items = []

with pdfplumber.open("dds.pdf") as pdf:
    for page_idx, page in enumerate(pdf.pages):
        tables = page.extract_tables()
        for table in tables:
            if not table:
                continue
            for row_idx, row in enumerate(table):
                # Clean row elements
                clean_row = [str(cell).strip().replace('\n', ' ') if cell is not None else '' for cell in row]
                
                # Check if it's header row or empty row
                if not clean_row or all(c == '' for c in clean_row):
                    continue
                if clean_row[0] in ['연번', '순번', 'NO', 'No', 'No.'] or '품명' in clean_row:
                    continue
                
                # We expect columns like: [연번, 분류, 품명, 규격/규종, 단위, 용도, 코드, 공급사]
                # Sometimes column count might vary slightly, let's map safely
                item = {
                    "id": clean_row[0] if len(clean_row) > 0 else "",
                    "category": clean_row[1] if len(clean_row) > 1 else "",
                    "name": clean_row[2] if len(clean_row) > 2 else "",
                    "spec": clean_row[3] if len(clean_row) > 3 else "",
                    "unit": clean_row[4] if len(clean_row) > 4 else "",
                    "usage": clean_row[5] if len(clean_row) > 5 else "",
                    "code": clean_row[6] if len(clean_row) > 6 else "",
                    "supplier": clean_row[7] if len(clean_row) > 7 else ""
                }
                
                # Only append if name or category exists
                if item["name"] or item["category"] or item["code"]:
                    items.append(item)

print(f"Total extracted items: {len(items)}")

# Save to data.json
with open("items.json", "w", encoding="utf-8") as f:
    json.dump(items, f, ensure_ascii=False, indent=2)

# Also save as JS file for direct inclusion without CORS issues on GitHub Pages
with open("items.js", "w", encoding="utf-8") as f:
    f.write("window.DDS_ITEMS = " + json.dumps(items, ensure_ascii=False, indent=2) + ";\n")

print("Saved items.json and items.js successfully.")
