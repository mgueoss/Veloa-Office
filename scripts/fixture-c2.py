from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_COLOR_INDEX
from docx.shared import Pt, RGBColor
from io import BytesIO
from PIL import Image

d = Document()
base = d.styles.add_style('BaseC2', WD_STYLE_TYPE.PARAGRAPH)
base.font.name = 'Liberation Serif'
base.font.size = Pt(16)
base.font.color.rgb = RGBColor.from_string('5030AC')
style = d.styles.add_style('TextoC2', WD_STYLE_TYPE.PARAGRAPH)
style.base_style = base
p = d.add_paragraph(style=style)
f = p.paragraph_format
f.left_indent, f.space_before, f.space_after = Pt(18), Pt(6), Pt(12)
f.line_spacing = 1.5
a = p.add_run(' Ação A ')
a.bold = True
a.font.highlight_color = WD_COLOR_INDEX.YELLOW
for fmt, color, text in [('PNG','red',' B '), ('JPEG','blue',' C ')]:
    buf = BytesIO()
    Image.new('RGB', (80,40),color).save(buf,fmt)
    shape = p.add_run().add_picture(buf,width=Pt(60))
    shape._inline.docPr.set('descr','Exemplo & '+fmt)
    p.add_run(text).italic = True
d.add_table(1,1).cell(0,0).text='Tabela'
d.save('tests/c2.docx')
