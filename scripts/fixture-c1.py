"""Generate the independent numbering and hyperlink fixture."""
from docx import Document
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls
from docx.opc.constants import RELATIONSHIP_TYPE as RT

doc = Document()
nums = doc.part.numbering_part.element
nums.insert(0, parse_xml(f'''<w:abstractNum {nsdecls("w")} w:abstractNumId="50">
<w:lvl w:ilvl="0"><w:start w:val="4"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl>
<w:lvl w:ilvl="1"><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/></w:lvl>
</w:abstractNum>'''))
for num, override in [(50,''),(51,'<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride>')]:
    nums.append(parse_xml(f'<w:num {nsdecls("w")} w:numId="{num}"><w:abstractNumId w:val="50"/>{override}</w:num>'))


def item(text, level=0, num=50):
    p = doc.add_paragraph(text)
    n = p._p.get_or_add_pPr().get_or_add_numPr()
    n.get_or_add_ilvl().val = level
    n.get_or_add_numId().val = num


item("Quatro")
item("Detalhe", 1)
item("Cinco")
doc.add_heading("Seção", level=1).paragraph_format.page_break_before = True
item("Seis")
item("Reinício", num=51)
p = doc.add_paragraph("Links ")
for url, label in [("https://example.org/a?x=1&y=2","Site"), ("mailto:a@example.org","Contato"), ("javascript:alert(1)","Inerte")]:
    rid = doc.part.relate_to(url, RT.HYPERLINK, is_external=True)
    p._p.append(parse_xml(f'<w:hyperlink {nsdecls("w","r")} r:id="{rid}"><w:r><w:rPr><w:b/></w:rPr><w:t>{label}</w:t></w:r></w:hyperlink>'))
doc.save("tests/c1.docx")
