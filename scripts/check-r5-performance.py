"""Check the exported large DOCX and its relationship targets independently."""
from docx import Document
from docx.oxml.ns import qn
from hashlib import sha256


def inspect(path):
    doc = Document(path)
    text = [p.text for p in doc.paragraphs if p.text.strip()]
    cells = [[cell.text for row in t.rows for cell in row.cells] for t in doc.tables]
    images = []
    for inline in doc.inline_shapes:
        ref = inline._inline.find(".//" + qn("a:blip")).get(qn("r:embed"))
        media = doc.part.related_parts[ref]
        images.append((media.content_type, sha256(media.blob).hexdigest(),
                       inline.width, inline.height))
    assert len(cells) == 11 and all(len(t) == 54 for t in cells)
    assert len(images) == 100 and len(set(images)) == 2
    assert [s for s in text if s.startswith("Capítulo")] == [
        f"Capítulo {i:02}" for i in range(1, 51)]
    return text, cells, images


source = inspect("tests/d4.docx")
output = inspect("test-results/d4-out.docx")
assert source == output
print("D4 DOCX OK. Texto, 50 capítulos, 594 células e 100 imagens na ordem, SHA-256 e dimensões originais.")
print(output[2][:2])
