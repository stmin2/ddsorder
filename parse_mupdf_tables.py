import fitz  # PyMuPDF
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')

doc = fitz.open("dds.pdf")
print("Total pages:", len(doc))

items = []

for page_idx in range(1, len(doc)):
    page = doc[page_idx]
    tabs = page.find_tables()
    print(f"Page {page_idx+1} found {len(tabs.tables)} tables")
    for tab in tabs.tables:
        df = tab.extract()  # returns list of lists
        print(f"  Table rows: {len(df)}")
        for r_idx, row in enumerate(df):
            if r_idx < 3:
                print(f"    Row {r_idx}: {row[:8]}")

