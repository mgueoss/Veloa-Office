"""Inspect Writer's actual browser export independently using python-docx."""
from hashlib import sha256
from pathlib import Path
from docx import Document
from docx.oxml.ns import qn
from docx.shared import Pt
from docx.enum.text import WD_COLOR_INDEX

folder = Path("test-results")
source = Document("tests/c2.docx")
result = Document(folder / "c2-out.docx")


def sequence(doc):
    parts = []
    for run in doc.paragraphs[0].runs:
        for child in run._r:
            if child.tag == qn("w:t"):
                parts.append(child.text)
            if child.tag == qn("w:drawing"):
                inline = child.find(qn("wp:inline"))
                rid = inline.find(".//" + qn("a:blip")).get(qn("r:embed"))
                part = doc.part.related_parts[rid]
                extent = inline.find(qn("wp:extent"))
                parts.append((part.content_type, sha256(part.blob).hexdigest(),
                              inline.find(qn("wp:docPr")).get("descr"),
                              extent.get("cx"), extent.get("cy")))
    return parts


expected = sequence(source)
assert len(expected) == 5 and expected[1][0] == "image/png" and expected[3][0] == "image/jpeg"
assert sequence(result) == expected
p = result.paragraphs[0]
f = p.paragraph_format
assert (f.left_indent, f.space_before, f.space_after, f.line_spacing) == (Pt(18), Pt(6), Pt(12), 1.5)
font = p.runs[0].font
assert font.name == "Liberation Serif" and font.size == Pt(16)
assert str(font.color.rgb) == "5030AC" and font.highlight_color == WD_COLOR_INDEX.YELLOW
assert font.bold and p.runs[-1].italic
assert result.tables[0].cell(0,0).text == "Tabela"
result.add_paragraph("Revisão")
result.save(folder / "c2-edited.docx")
assert sequence(Document(folder / "c2-edited.docx")) == expected
print("C2 OK", expected)
