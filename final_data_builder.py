import fitz  # PyMuPDF
import json
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

# 초성 추출 함수
CHOSUNG_LIST = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']

def get_chosung(text):
    result = []
    for char in text:
        if '가' <= char <= '힣':
            code = ord(char) - ord('가')
            chosung_index = code // 588
            result.append(CHOSUNG_LIST[chosung_index])
        else:
            result.append(char)
    return "".join(result)

doc = fitz.open("dds.pdf")
items = []

current_category = "소모품"

for page_idx in range(1, len(doc)):
    page = doc[page_idx]
    tabs = page.find_tables()
    
    for tab in tabs.tables:
        df = tab.extract()
        if not df:
            continue
            
        for row in df:
            row_clean = [re.sub(r'\s+', ' ', str(cell).strip()) if cell is not None and str(cell).strip() != 'None' else '' for cell in row]
            joined = " ".join(row_clean)
            
            if not joined or "품목코드" in joined or "배송월" in joined or "금액소계" in joined or "오 스 템" in joined or "매수인" in joined or "의약품은 개별배송" in joined or "지점장" in joined or "덴올몰" in joined:
                continue
                
            non_empty = [c for c in row_clean if c != '']
            if not non_empty:
                continue

            # Check if there is NO (digit)
            no_val = ""
            for tok in non_empty:
                if tok.isdigit() and len(tok) <= 4:
                    no_val = tok
                    break
            
            if not no_val:
                continue

            # Token array starting from NO
            no_idx = non_empty.index(no_val)
            tokens = non_empty[no_idx:]
            
            # Find item code position
            code_val = ""
            code_idx = -1
            
            for i in range(1, min(4, len(tokens))):
                tok = tokens[i]
                if re.match(r'^[A-Za-z0-9\-\.\_\/]{3,}$', tok) and not tok.isdigit():
                    code_val = tok
                    code_idx = i
                    break
            
            if code_idx != -1:
                if code_idx > 1:
                    cat_candidate = " ".join(tokens[1:code_idx])
                    if cat_candidate and not cat_candidate.isdigit() and len(cat_candidate) < 25:
                        current_category = cat_candidate
                cat_val = current_category
                name_val = tokens[code_idx+1] if code_idx+1 < len(tokens) else ""
                spec_val = tokens[code_idx+2] if code_idx+2 < len(tokens) else ""
                mfg_val = tokens[code_idx+3] if code_idx+3 < len(tokens) else ""
                unit_val = tokens[code_idx+4] if code_idx+4 < len(tokens) else ""
                price_val = tokens[code_idx+5] if code_idx+5 < len(tokens) else ""
            else:
                cat_val = tokens[1] if len(tokens) > 1 else current_category
                if cat_val and not cat_val.isdigit() and len(cat_val) < 25 and not cat_val.startswith("₩"):
                    current_category = cat_val
                code_val = tokens[2] if len(tokens) > 2 else ""
                name_val = tokens[3] if len(tokens) > 3 else ""
                spec_val = tokens[4] if len(tokens) > 4 else ""
                mfg_val = tokens[5] if len(tokens) > 5 else ""
                unit_val = tokens[6] if len(tokens) > 6 else ""
                price_val = tokens[7] if len(tokens) > 7 else ""

            # Check for currency
            price_found = ""
            for tok in reversed(tokens):
                if '₩' in tok or '￦' in tok or ('원' in tok and any(c.isdigit() for c in tok)):
                    price_found = tok
                    break
            if price_found:
                price_val = price_found

            price_clean = re.sub(r'[^\d,]', '', price_val)
            if price_clean:
                price_formatted = f"₩ {int(price_clean.replace(',', '')):,}"
                price_num = int(price_clean.replace(',', ''))
            else:
                price_formatted = "문의/가격변동"
                price_num = 0

            # Fix category if numeric or code-like
            if re.match(r'^[0-9]+$', cat_val) or re.match(r'^[A-Z0-9\-]+$', cat_val):
                cat_val = current_category if current_category else "소모품"

            # Create search strings
            full_search = f"{no_val} {cat_val} {code_val} {name_val} {spec_val} {mfg_val} {unit_val}".lower()
            chosung_search = get_chosung(full_search)

            items.append({
                "id": int(no_val),
                "no": int(no_val),
                "category": cat_val,
                "code": code_val,
                "name": name_val,
                "spec": spec_val,
                "manufacturer": mfg_val,
                "unit": unit_val,
                "price": price_formatted,
                "price_num": price_num,
                "page": page_idx + 1,
                "chosung": chosung_search,
                "search_text": full_search
            })

items.sort(key=lambda x: x["no"])
print(f"Final total processed items: {len(items)}")

with open("dds_items.json", "w", encoding="utf-8") as f:
    json.dump(items, f, ensure_ascii=False, indent=2)

with open("dds_items.js", "w", encoding="utf-8") as f:
    f.write("window.DDS_ITEMS = " + json.dumps(items, ensure_ascii=False, indent=2) + ";\n")

print("Saved final dds_items.json and dds_items.js!")
