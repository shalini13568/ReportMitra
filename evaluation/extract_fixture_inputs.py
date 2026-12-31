"""Independent fixture extraction, using native PyMuPDF and Tesseract CLI.

This is not a test of the browser's PDF.js/Tesseract.js integration. It checks
the same JavaScript grouping and CBC parser against text/word boxes extracted
from real synthetic PDF/image files by independently installed native engines.
"""
import csv
import json
import subprocess
import sys
from pathlib import Path

import fitz
from PIL import Image

base=Path(__file__).resolve().parents[1]
samples=base/"dist"/"samples"
output=[]
pdf=samples/"demo_cbc.pdf"
with fitz.open(pdf) as doc:
    for n,page in enumerate(doc):
        w,h=page.rect.width,page.rect.height
        items=[{"text":item[4],"bbox":list(item[:4]),"confidence":None} for item in page.get_text("words")]
        output.append({"file":pdf.name,"engine":"PyMuPDF text", "width":w,"height":h,"items":items,"page":n})
for name in ["demo_cbc_scan.png","demo_cbc_challenge.png"]:
    path=samples/name
    with Image.open(path) as img: w,h=img.size
    tsv=subprocess.run(["tesseract",str(path),"stdout","--psm","6","tsv"],check=True,capture_output=True,text=True).stdout
    items=[]
    for row in csv.DictReader(tsv.splitlines(),delimiter="\t"):
        if not row.get("text","").strip() or int(row["level"])!=5: continue
        x,y,width,height=(int(row[k]) for k in ("left","top","width","height"))
        items.append({"text":row["text"],"bbox":[x,y,x+width,y+height],"confidence":float(row["conf"])})
    output.append({"file":name,"engine":"Native Tesseract OCR","width":w,"height":h,"items":items,"page":0})
json.dump(output,sys.stdout)
