"""Validate D1 PDFs independently with Poppler. Run after tests/writer.test.ts."""
import re
from pathlib import Path
from subprocess import check_output
from xml.etree import ElementTree

folder = Path("test-results/writer")
mm = 72 / 25.4


def check(paper, orientation, preset):
    path = folder / f"d1-{paper}-{orientation}-{preset}.pdf"
    w, h = (210 * mm, 297 * mm) if paper == "A4" else (612, 792)
    if orientation == "H":
        w, h = h, w
    margins = [30, 20, 20, 30] if preset == "escolar" else [preset] * 4
    top, right, bottom, left = [x * mm for x in margins]
    info = check_output(["pdfinfo", "-f", "1", "-l", "2", path], text=True)
    sizes = re.findall(r"size:\s+([\d.]+) x ([\d.]+) pts", info)
    assert len(sizes) == 2, info
    xml = ElementTree.fromstring(check_output(["pdftotext", "-bbox-layout", path, "-"]))
    pages = xml.findall(".//{*}page")
    assert len(pages) == 2, path
    errors = []
    for i, page in enumerate(pages, 1):
        sw, sh = map(float, sizes[i - 1])
        assert abs(sw - w) <= 1 and abs(sh - h) <= 1, path
        head, foot, body = [], [], []
        for word in page.findall(".//{*}word"):
            x, y, x2, y2 = (float(word.attrib[k]) for k in ("xMin", "yMin", "xMax", "yMax"))
            assert left - 2 <= x < x2 <= w - right + 2, (path, word.text, x, x2)
            assert 0 <= y < y2 <= h, path
            if y2 < top:
                head.append(word.text)
            elif y > h - bottom:
                foot.append(word.text)
            else:
                assert top - 2 <= y and y2 <= h - bottom + 2, path
                body.append(word.text)
                if word.text in ("ESQ", "NOVA"):
                    errors.extend([abs(x - left), abs(y - top)])
                elif word.text == "DIR":
                    errors.append(abs(x2 - (w - right)))
                elif word.text == "FIM":
                    errors.append(abs(y2 - (h - bottom)))
        assert "".join(head) == "W" * 48, (path, head)
        assert "".join(foot) == "M" * 48 + f"{i}/2", (path, foot)
        lines = int((h - top - bottom) / 13.2)
        expected = ["ESQ", "DIR"] + ["Miolo"] * (lines - 3) + ["FIM"]
        assert body == (expected if i == 1 else ["NOVA"]), (path, i, body)
    assert max(errors) <= 2, (path, errors)
    print(f"{path.name}: {sw} x {sh} pt, 2 páginas, desvio máximo {max(errors):.3f} pt")


if __name__ == "__main__":
    for size in ("A4", "LETTER"):
        for direction in ("V", "H"):
            for margin in (15, 25, 50, "escolar"):
                check(size, direction, margin)
    single = check_output(["pdftotext", "-layout", folder / "sem-numero.pdf", "-"], text=True)
    assert single.split() == "Um Dois Três Quatro Corpo Fim do documento".split(), single
    print("Campos completos sem numeração OK")
    image_xml = check_output(["pdftohtml", "-xml", "-stdout", "-zoom", "1", folder / "faixa.pdf"])
    image, = ElementTree.fromstring(image_xml).findall(".//image")
    for key, target in {"top": 25 * mm, "left": 25 * mm, "width": 792 - 50 * mm,
                        "height": (792 - 50 * mm) / 2}.items():
        assert abs(float(image.attrib[key]) - target) <= 2, image.attrib
    print("Imagem 2:1 ajustada ao papel de destino OK")
