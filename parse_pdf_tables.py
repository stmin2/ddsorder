import fitz  # PyMuPDF
import pdfplumber
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')

print("--- Testing PyMuPDF text extraction ---")
doc = fitz.open("dds.pdf")
print("Total pages:", len(doc))

for page_idx in range(len(doc)):
    page = doc[page_idx]
    text = page.get_text()
    print(f"--- Page {page_idx+1} length: {len(text)} ---")
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    print("Sample lines:", lines[:10])

print("\n--- Testing pdfplumber table extraction ---")
with pdfplumber.open("dds.pdf") as pdf:
    for i, page in enumerate(pdf.pages):
        tables = page.extract_tables()
        print(f"Page {i+1} found {len(tables)} tables")
        if tables:
            for t_idx, table in enumerate(tables):
                print(f" Table {t_idx+1} rows: {len(table)}")
                if len(table) > 0:
                    print("   Header/Row 0:", table[0])
                    if len(table) > 1:
                        print("   Row 1:", table[1])
