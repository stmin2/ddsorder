import pdfplumber
import json
import re

items = []

with pdfplumber.open("dds.pdf") as pdf:
    # Pages 2 to 9 contain item tables
    for page_idx in range(1, len(pdf.pages)):
        page = pdf.pages[page_idx]
        tables = page.extract_tables()
        for table in tables:
            if not table:
                continue
            for row in table:
                # Remove None and trailing/leading space, collapse multiple spaces
                clean_row = [re.sub(r'\s+', ' ', str(cell).strip()) if cell is not None else '' for cell in row]
                
                # Filter out empty or header rows
                joined = " ".join(clean_row)
                if not joined or "품목코드" in joined or "배송월" in joined or "금액소계" in joined or "오 스 템" in joined:
                    continue
                
                # Filter out rows that don't have a valid NO (number) or item code
                # Usually row[0] is NO, row[1] is 품목군, row[2] is 품목코드, row[3] is 품목명...
                # Let's inspect non-empty cells
                non_empty = [c for c in clean_row if c != '']
                if len(non_empty) < 3:
                    continue
                
                # Check if first non-empty cell is number or item code
                no_val = clean_row[0]
                category_val = clean_row[1]
                code_val = clean_row[2]
                name_val = clean_row[3]
                
                # Sometimes merged cells shift indices, so let's find capacity, manufacturer, price etc.
                # Let's collect standard fields:
                # Standard order: NO | 품목군 | 품목코드 | 품목명 | 용량 | 제조사 | 주문단위 | 판매가
                
                # If clean_row length is large:
                capacity_val = ""
                mfg_val = ""
                unit_val = ""
                price_val = ""

                # Let's print some sample rows first to debug mapping accurately
                items.append({
                    "raw": clean_row,
                    "page": page_idx + 1
                })

print(f"Total raw candidate rows: {len(items)}")
with open("raw_extracted.json", "w", encoding="utf-8") as f:
    json.dump(items[:15], f, ensure_ascii=False, indent=2)
