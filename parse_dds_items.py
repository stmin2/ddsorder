import pdfplumber
import json
import re

items = []

with pdfplumber.open("dds.pdf") as pdf:
    for page_idx in range(1, len(pdf.pages)):
        page = pdf.pages[page_idx]
        tables = page.extract_tables()
        for table in tables:
            if not table:
                continue
            for row in table:
                # clean row
                clean_row = [re.sub(r'\s+', ' ', str(cell).strip()) if cell is not None else '' for cell in row]
                
                # Check if this row is valid item row
                # A valid row starts with a numeric NO (e.g. 1, 2, 3...) in clean_row[0] or clean_row[1]
                # Filter out header lines
                row_str = " ".join(clean_row)
                if "품목코드" in row_str or "배송월" in row_str or "금액소계" in row_str or "오 스 템" in row_str or "매수인" in row_str:
                    continue
                
                # Find non-empty cells
                non_empty = [c for c in clean_row if c != '']
                if len(non_empty) < 3:
                    continue
                
                # Let's inspect the layout of clean_row
                # Typically clean_row has 20-25 elements due to monthly order columns (7월~6월)
                # First non-empty elements are NO, category, code, name, capacity, manufacturer, unit, price...
                # Let's extract values sequentially from non_empty array:
                # Example non_empty: ['1', '엔도', 'D-120', '크라운렉트', '1pkg', '덴탈이마트', 'pkg', '10,000', ...]
                
                no = clean_row[0]
                category = clean_row[1]
                code = clean_row[2]
                
                # If no is not digit, check if non_empty[0] is digit
                if not no.isdigit() and non_empty[0].isdigit():
                    no = non_empty[0]
                
                if not no.isdigit():
                    continue

                # Now let's carefully extract fields based on non_empty array
                # Expected non_empty sequence:
                # 0: NO
                # 1: 품목군 (Category)
                # 2: 품목코드 (Item Code)
                # 3: 품목명 (Item Name)
                # 4: 용량 (Capacity/Spec)
                # 5: 제조사 (Manufacturer)
                # 6: 주문단위 (Unit)
                # 7: 판매가 (Price)
                
                # Sometimes 품목명 might have multiple words or index offset
                # Let's write a flexible mapping:
                item_no = non_empty[0] if len(non_empty) > 0 else ""
                item_cat = non_empty[1] if len(non_empty) > 1 else ""
                item_code = non_empty[2] if len(non_empty) > 2 else ""
                item_name = non_empty[3] if len(non_empty) > 3 else ""
                item_spec = non_empty[4] if len(non_empty) > 4 else ""
                item_mfg = non_empty[5] if len(non_empty) > 5 else ""
                item_unit = non_empty[6] if len(non_empty) > 6 else ""
                item_price = non_empty[7] if len(non_empty) > 7 else ""

                # If item_price is month name (like '7월'), then spec/mfg/unit/price might be shifted
                # Let's adjust if price looks like month
                price_idx = 7
                if len(non_empty) > price_idx and ("월" in non_empty[price_idx] or non_empty[price_idx] in ["7월","8월","9월","10월","11월","12월","1월","2월","3월","4월","5월","6월"]):
                    # Price was omitted or shifted
                    item_price = ""

                items.append({
                    "no": item_no,
                    "category": item_cat,
                    "code": item_code,
                    "name": item_name,
                    "spec": item_spec,
                    "manufacturer": item_mfg,
                    "unit": item_unit,
                    "price": item_price,
                    "page": page_idx + 1
                })

print(f"Extracted total {len(items)} items.")

# Save to data_items.json
with open("data_items.json", "w", encoding="utf-8") as f:
    json.dump(items, f, ensure_ascii=False, indent=2)

print("Saved to data_items.json")
