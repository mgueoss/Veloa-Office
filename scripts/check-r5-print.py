"""Independent D3 check after tests/d3.spec.ts. Requires Poppler, PyMuPDF and Pillow."""
from pathlib import Path
from subprocess import check_output
from io import BytesIO
import json
import fitz
from PIL import Image, ImageChops, ImageStat

root = Path("test-results")
svg = json.loads((root / "d3-svg.json").read_text())
direct = fitz.open(root / "d3.pdf")


def visible(s):
    return "".join(s.replace("\u200b", "").split())


def chars(page):
    return [(c["c"], *c["origin"]) for b in page.get_text("rawdict")["blocks"]
            for line in b.get("lines", []) for span in line["spans"]
            for c in span["chars"] if visible(c["c"])]


def raster(doc, page):
    data = check_output(["pdftoppm", "-scale-to", "1123", "-singlefile", "-f",
                         str(page), "-png", doc.name])
    return Image.open(BytesIO(data)).convert("RGB")


def boxes(page):
    return [tuple(m["bbox"]) for m in page.get_image_info()]


def rules(page):
    return [(*a, *b) for shape in page.get_drawings() if shape["type"] == "s"
            for kind, a, b in shape["items"] if kind == "l"]


def highlights(page):
    return [tuple(shape["rect"]) for shape in page.get_drawings()
            if shape["fill"] and shape["fill"][0] > .99 and .64 < shape["fill"][2] < .68]


def delta(left, right):
    assert len(left) == len(right), (len(left),len(right))
    return max((abs(a-b) for p,q in zip(left,right) for a,b in zip(p,q,strict=True)),default=0)


def faces(page):
    return {f[3].split("+")[-1] for f in page.get_fonts()}


assert len(svg)==len(direct)==2
assert len(boxes(direct[1]))==2 and len(rules(direct[1]))==27
assert "LiberationSerif-Bold" in faces(direct[1])
assert highlights(direct[1])
assert len(direct[1].get_links()) >= 1
expected = {}
for zoom in (50,100,200):
    printed = fitz.open(root / f"d3-print-{zoom}.pdf")
    assert len(printed)==len(direct)
    for i,(a,b,view) in enumerate(zip(direct,printed,svg),1):
        dims=list(map(float,view["page"].split()))[2:]
        assert delta([dims],[tuple(a.rect)[2:]])<=1 and delta([dims],[tuple(b.rect)[2:]])<=1
        left,right = chars(a),chars(b)
        text = visible(view["text"])
        assert "".join(c[0] for c in left) == "".join(c[0] for c in right) == text
        assert "ProjetoVeloa" in text and f"RelatórioD3{i}/2" in text
        assert faces(a)==faces(b)
        items=view["items"]
        starts=[]
        offset=0
        for item in items:
            if item["type"]=="text" and visible(item["text"]):
                starts.append((abs(left[offset][1]-item["x"]),abs(left[offset][2]-float(item["baseline"]))))
                offset+=len(visible(item["text"]))
        def svg_boxes(kind):
            return [(t["x"],t["y"],t["x"]+t["width"],t["y"]+t["height"]) for t in items if t["type"]==kind]

        svgpics=svg_boxes("image")
        assert delta(svg_boxes("line"),rules(a))<=2
        assert delta(svg_boxes("rect"),highlights(a))<=2
        deviations = [max(max(pair) for pair in starts),
                      delta([c[1:] for c in left],[c[1:] for c in right]),
                      delta(boxes(a),svgpics),delta(boxes(a),boxes(b)),delta(rules(a),rules(b))]
        print(f"Zoom {zoom}% p.{i}: {len(left)} caracteres visíveis, desvios em pt", [round(d,3) for d in deviations])
        assert max(deviations)<=2
        img=raster(printed,i)
        if i in expected:
            assert not ImageChops.difference(img,expected[i]).getbbox()
        else:
            expected[i]=img
            ref=raster(direct,i)
            preview=Image.open(root/f"d3-previa-{i}.png").convert("RGB")
            assert max(abs(w-h) for w,h in zip(preview.size,ref.size))<=2
            print("Prévia / PDF diferença média RGB /255", [round(x,3) for x in ImageStat.Stat(ImageChops.difference(preview,ref)).mean])
            diff=ImageChops.difference(ref,img)
            print("Diferença média RGB /255", [round(x,3) for x in ImageStat.Stat(diff).mean])
            ref.save(root/f"d3-direto-{i}.png")
            img.save(root/f"d3-impresso-{i}.png")
        assert delta(highlights(a),highlights(b))<=2
print("D3 OK: texto, fontes, imagens, grifos, linhas, numeração e raster invariável nos três zooms.")
