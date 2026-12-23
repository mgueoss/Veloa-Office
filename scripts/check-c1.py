"""Independent checks on the exported C1 fixture."""
from pathlib import Path
from subprocess import check_output
from docx import Document
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT

folder = Path("test-results/writer")
doc = Document(folder / "c1.docx")
numbers = doc.part.numbering_part.element
sequence = []
counts = {}
for p in doc.paragraphs:
    props = p._p.pPr
    if props.numPr is None:
        continue
    num = props.numPr.numId.val
    depth = props.numPr.ilvl.val
    abstract = numbers.xpath(f'w:num[@w:numId="{num}"]/w:abstractNumId/@w:val')[0]
    lvl = numbers.xpath(f'w:abstractNum[@w:abstractNumId="{abstract}"]/w:lvl[@w:ilvl="{depth}"]')[0]
    fmt = lvl.find(qn("w:numFmt")).get(qn("w:val"))
    counts.setdefault(num, int(lvl.find(qn("w:start")).get(qn("w:val"))))
    sequence.append((p.text, depth, counts[num] if fmt == "decimal" else fmt))
    counts[num] += 1
assert sequence == [("Quatro",0,4),("Detalhe",1,"bullet"),("Cinco",0,5),("Seis",0,6),("Reinício",0,1)]
heading = doc.paragraphs[3]
assert heading.style.name == "Heading 1" and heading.paragraph_format.page_break_before
assert [x.url for x in doc.paragraphs[-1].hyperlinks] == ["https://example.org/a?x=1&y=2","mailto:a@example.org"]
assert doc.paragraphs[-1].text.endswith("Inerte")
assert all(r.reltype == RT.HYPERLINK and r.target_ref.startswith(("https:", "mailto:")) for r in doc.part.rels.values() if r.is_external)
doc.paragraphs[0].add_run(" editado")
doc.save(folder / "edit-c1.docx")
assert Document(folder / "edit-c1.docx").paragraphs[0].text == "Quatro editado"
pages = check_output(["pdftotext","-layout",folder / "c1.pdf","-"]).decode().split("\f")
assert all(s in pages[0] for s in ["4. Quatro","Detalhe","5. Cinco"])
assert all(s in pages[1] for s in ["Seção","6. Seis","1. Reinício","Inerte"])
print("C1 OK",sequence)
