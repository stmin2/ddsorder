import pymupdf as fitz
import json
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

doc = fitz.open("dds.pdf")
all_items = []

for page_idx in range(1, len(doc)):
    page = doc[page_idx]
    tabs = page.find_tables()
    
    for tab_idx, tab in enumerate(tabs.tables):
        df = tab.extract()
        if not df:
            continue
            
        for row in df:
            # Clean cells
            clean_row = [re.sub(r'\s+', ' ', str(cell).strip()) if cell is not None and cell != 'None' else '' for cell in row]
            
            # Skip empty or header rows
            joined = " ".join(clean_row)
            if not joined or "품목코드" in joined or "배송월" in joined or "금액소계" in joined or "오 스 템" in joined or "매수인" in joined or "의약품은 개별배송" in joined:
                continue
            
            # Find elements in clean_row
            # Look for NO (integer)
            # Find indices where values exist
            non_empty_indices = [i for i, v in enumerate(clean_row) if v != '']
            if not non_empty_indices:
                continue
                
            # Check if there is a number representing NO
            no_val = ""
            for idx in non_empty_indices:
                val = clean_row[idx]
                if val.isdigit():
                    no_val = val
                    break
            
            if not no_val:
                continue

            # Let's inspect non-empty values after or around NO
            # Typical row order: NO, Category, Item Code, Item Name, Spec/Volume, Manufacturer, Unit, Price
            # Let's collect non-empty items from the row
            tokens = [clean_row[i] for i in non_empty_indices]
            
            # Find the position of no_val in tokens
            try:
                no_pos = tokens.index(no_val)
            except ValueError:
                no_pos = 0
            
            item_no = tokens[no_pos] if no_pos < len(tokens) else ""
            item_cat = tokens[no_pos+1] if no_pos+1 < len(tokens) else ""
            item_code = tokens[no_pos+2] if no_pos+2 < len(tokens) else ""
            item_name = tokens[no_pos+3] if no_pos+3 < len(tokens) else ""
            item_spec = tokens[no_pos+4] if no_pos+4 < len(tokens) else ""
            item_mfg = tokens[no_pos+5] if no_pos+5 < len(tokens) else ""
            item_unit = tokens[no_pos+6] if no_pos+6 < len(tokens) else ""
            item_price = tokens[no_pos+7] if no_pos+7 < len(tokens) else ""

            # Check if item_price is actually a price string (contains ₩ or digits)
            # Sometimes if manufacturer or unit is missing, price shifts left
            # Let's check for currency symbol ₩ or ￦
            price_found = ""
            for tok in reversed(tokens[no_pos+1:]):
                if '₩' in tok or '￦' in tok or ('원' in tok and any(c.isdigit() for c in tok)):
                    price_found = tok
                    break
            
            # If price was found, ensure it is assigned correctly
            if price_found:
                item_price = price_found

            all_items.append({
                "no": item_no,
                "category": item_cat,
                "code": item_code,
                "name": item_name,
                "spec": item_spec,
                "manufacturer": item_mfg,
                "unit": item_unit,
                "price": item_price,
                "page": page_idx + 1,
                "raw_tokens": tokens
            })

print(f"Extracted total {len(all_items)} candidate items.")

# Print first 5 and last 5
for it in all_items[:5]:
    print("ITEM:", it['no'], it['category'], it['code'], it['name'], it['spec'], it['manufacturer'], it['unit'], it['price'])

with open("dds_perfect_dump.json", "w", encoding="utf-8") as f:
    json.dump(all_items, f, ensure_ascii=False, indent=2)

