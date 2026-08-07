import json
import sys

try:
    import pypdf
    reader = pypdf.PdfReader('dds.pdf')
    print(f"Total Pages: {len(reader.pages)}")
    text_data = []
    for i, page in enumerate(reader.pages):
        text = page.extract_text()
        text_data.append({
            "page": i + 1,
            "text": text
        })
    with open("pdf_dump.json", "w", encoding="utf-8") as f:
        json.dump(text_data, f, ensure_ascii=False, indent=2)
    print("Successfully extracted to pdf_dump.json")
except Exception as e:
    print("Error:", e)
