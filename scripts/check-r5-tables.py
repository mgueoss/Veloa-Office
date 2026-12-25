"""D2 independent checks. Run after Vitest with Poppler and PyMuPDF available."""
from pathlib import Path
from subprocess import check_output
import re
import fitz

path = Path("test-results/writer/d2.pdf")
doc = fitz.open(path)
info = check_output(["pdfinfo", path], text=True)
assert re.search(rf"Pages:\s+{len(doc)}\b", info)
pages = check_output(["pdftotext", "-layout", path, "-"], text=True).rstrip("\f").split("\f")
assert len(pages) == len(doc) > 5
text = "\n".join(pages)
for prefix in "RVS":
    assert re.findall(prefix + r"\d+", text) == [f"{prefix}{i:03}" for i in range(1,100)]
assert re.findall(r"P\d+", text) == [f"P{i:04}" for i in range(2000)]
assert text.count("Inventário") == text.count("Resumo") == 1
assert pages[0].strip().startswith("Inventário")
assert pages[-1].split() == ["Resumo", "7.", "Entrada", "8.", "Saída"]
assert "S099" in pages[-2]
images = check_output(["pdfimages", "-list", path], text=True).splitlines()[2:]
assert len(images) == 2 and [line.split()[8] for line in images] == ["image", "jpeg"]
picture_pages = []
for i, page in enumerate(doc):
    if i == len(doc)-1:
        break
    words = page.get_text("words")
    for title in ("Código", "Descrição", "Estado"):
        assert [w[4] for w in words].count(title) == 1, (i, title)
    lines = [item for drawing in page.get_drawings() for item in drawing["items"] if item[0]=="l"]
    xs = sorted({round(a.x, 2) for _,a,b in lines if a.x==b.x})
    ys = sorted({round(a.y, 2) for _,a,b in lines if a.y==b.y})
    assert len(xs)==4 and len(ys)>=3, (i,xs,ys)
    assert xs[0]>=70 and xs[-1]<=525 and ys[0]>=70 and ys[-1]<=772, (i,xs,ys)
    for x,y,x2,y2,s,*_ in words:
        if s=="Inventário":
            assert y2 < ys[0]
            continue
        col = 0 if s in ("A","B","C","Código") or s.startswith("R") else 2 if s=="Estado" or s.startswith("S") else 1
        assert xs[col]<x<x2<xs[col+1], (i,s,x,x2)
        assert ys[0]<y<y2<ys[-1] and not any(y<rule<y2 for rule in ys), (i,s,y,y2,ys)
        if s not in ("Código","Descrição","Estado"):
            assert y > ys[1], (i,s)
    pics = [fitz.Rect(m["bbox"]) for m in page.get_image_info()]
    if pics:
        picture_pages.append(i+1)
        assert len(pics) == 2
        for rect in pics:
            assert xs[0]+10 < rect.x0 < rect.x1 < xs[1]-4
            assert abs(rect.width/rect.height-2)<.001
            assert not any(rect.y0<rule<rect.y1 for rule in ys)
            for word in words:
                assert not rect.intersects(fitz.Rect(word[:4])), (i,rect,word)
        a,b,c = [next(w for w in words if w[4]==label) for label in "ABC"]
        assert a[3]<pics[0].y0<pics[0].y1<b[1]<b[3]<pics[1].y0<pics[1].y1<c[1]
    print(f"p. {i+1}: {len(words)} palavras, {len(pics)} imagens, limites {xs} / {ys[0]}–{ys[-1]} pt")
assert len(picture_pages)==1
print("OK: 100 linhas incluindo cabeçalho, 2000 tokens, PNG/JPEG 2:1, título, quebra e lista.")

first = check_output(["pdftotext", "-layout", path.with_name("d2-primeira.pdf"), "-"], text=True)
assert re.findall(r"P\d+", first) == [f"P{i:04}" for i in range(2000)]
assert first.count("R048") == first.count("S048") == 1
for part in first.rstrip("\f").split("\f"):
    assert part.count("Código") == 1 and re.search(r"P\d{4}", part)
print("Primeira linha extensa: 2000 tokens em ordem, cabeçalho repetido, sem página órfã.")
