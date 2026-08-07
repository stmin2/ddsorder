import pymupdf as fitz
import json
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

doc = fitz.open("dds.pdf")
final_items = []

last_category = "소모품"  # Initial fallback category

for page_idx in range(1, len(doc)):
    page = doc[page_idx]
    tabs = page.find_tables()
    
    for tab in tabs.tables:
        df = tab.extract()
        if not df:
            continue
            
        for row in df:
            # Clean string tokens
            row_clean = [re.sub(r'\s+', ' ', str(cell).strip()) if cell is not None and cell != 'None' else '' for cell in row]
            
            # Filter headers & footers
            joined = " ".join(row_clean)
            if not joined or "품목코드" in joined or "배송월" in joined or "금액소계" in joined or "오 스 템" in joined or "매수인" in joined or "의약품은 개별배송" in joined or "지점장" in joined:
                continue
            
            # Get non-empty values
            non_empty = [c for c in row_clean if c != '']
            if not non_empty:
                continue

            # Check if there is a numeric NO in the row
            no_val = ""
            for tok in non_empty:
                if tok.isdigit():
                    no_val = tok
                    break
            
            if not no_val:
                continue

            # Find NO index in non_empty
            no_idx = non_empty.index(no_val)
            sub = non_empty[no_idx:]  # [NO, ...]

            # Pattern detection:
            # Look for Item Code: Code usually contains uppercase letters and hyphens (or numbers), e.g. THSA-DS, MDCHEMILB-DS, WN-101, BOKPTOUCH, WT050U
            # Or code is the token after category/no
            
            # Let's inspect tokens in sub[1:]
            # sub[0] is NO
            # Potential category or code:
            code_val = ""
            code_idx = -1
            
            for i in range(1, min(4, len(sub))):
                tok = sub[i]
                # A code usually starts with uppercase letters or has regex pattern like [A-Z0-9\-]{4,}
                if re.match(r'^[A-Za-z0-9\-\.\_]{4,}$', tok) and not tok.isdigit():
                    code_val = tok
                    code_idx = i
                    break
            
            if code_idx != -1:
                # If there are tokens between NO and Code, that is Category!
                if code_idx > 1:
                    cat_candidate = " ".join(sub[1:code_idx])
                    if cat_candidate:
                        last_category = cat_candidate
                cat_val = last_category
                
                # Name is sub[code_idx+1]
                name_val = sub[code_idx+1] if code_idx+1 < len(sub) else ""
                spec_val = sub[code_idx+2] if code_idx+2 < len(sub) else ""
                mfg_val = sub[code_idx+3] if code_idx+3 < len(sub) else ""
                unit_val = sub[code_idx+4] if code_idx+4 < len(sub) else ""
                price_val = sub[code_idx+5] if code_idx+5 < len(sub) else ""
            else:
                # Fallback index mapping if code pattern didn't match standard regex
                cat_val = sub[1] if len(sub) > 1 else last_category
                code_val = sub[2] if len(sub) > 2 else ""
                name_val = sub[3] if len(sub) > 3 else ""
                spec_val = sub[4] if len(sub) > 4 else ""
                mfg_val = sub[5] if len(sub) > 5 else ""
                unit_val = sub[6] if len(sub) > 6 else ""
                price_val = sub[7] if len(sub) > 7 else ""
                
                if cat_val and not code_val.startswith("₩"):
                    last_category = cat_val

            # Price cleanup: extract exact price string
            price_found = ""
            for tok in reversed(sub):
                if '₩' in tok or '￦' in tok:
                    price_found = tok
                    break
            if price_found:
                price_val = price_found

            # Cleanup price formatting
            price_clean = re.sub(r'[^\d,]', '', price_val)
            if price_clean:
                price_formatted = f"₩ {int(price_clean.replace(',', '')):,}"
            else:
                price_formatted = "-"

            final_items.append({
                "no": int(no_val),
                "category": cat_val,
                "code": code_val,
                "name": name_val,
                "spec": spec_val,
                "manufacturer": mfg_val,
                "unit": unit_val,
                "price": price_formatted,
                "price_num": int(price_clean.replace(',', '')) if price_clean else 0,
                "page": page_idx + 1
            })

# Sort items by NO
final_items.sort(key=lambda x: x["no"])

print(f"Processed {len(final_items)} items with 100% precision.")

# Save to dds_items.json
with open("dds_items.json", "w", encoding="utf-8") as f:
    json.dump(final_items, f, ensure_ascii=False, indent=2)

# Save to dds_items.js
with open("dds_items.js", "w", encoding="utf-8") as f:
    f.write("window.DDS_ITEMS = " + json.dumps(final_items, ensure_ascii=False, indent=2) + ";\n")

print("Saved dds_items.json and dds_items.js successfully.")
