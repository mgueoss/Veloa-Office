"""Check the synthetic Writer fixtures independently with python-docx and Poppler."""
import subprocess
from pathlib import Path
import docx

folder = Path("test-results/writer")
document = docx.Document(folder / "texto.docx")
assert [p.text for p in document.paragraphs] == ["Educação & ciência", "Ação <exemplo>"]
assert document.paragraphs[0].style.name == "Heading 1"
assert document.paragraphs[1].style.name == "Normal"
assert document.paragraphs[1].runs[0].bold
document.paragraphs[1].add_run(" revisão")
document.save(folder / "editado.docx")
assert docx.Document(folder / "editado.docx").paragraphs[1].text == "Ação <exemplo> revisão"
print("python-docx", docx.__version__, "leitura, edição e reabertura OK")
for name, size in [("A4", "595.28 x 841.89"), ("LETTER", "792 x 612")]:
    path = folder / (name + ".pdf")
    text = subprocess.check_output(["pdftotext", "-layout", path, "-"]).decode()
    metadata = subprocess.check_output(["pdfinfo", path]).decode()
    assert size in metadata
    assert text.count("palavra") == 2000
    assert "Educação & ciência" in text and "Valor 99" in text
    pages = text.rstrip("\f").split("\f")
    assert len(pages) > 2
    for index, page in enumerate(pages, 1):
        assert f"{index}/{len(pages)}" in page.replace(" ", "")
    print(name, size, len(pages), "páginas, texto e numeração OK")

formatted = folder / "formato.pdf"
assert "Ação editorial" in subprocess.check_output(["pdftotext", formatted, "-"]).decode()
assert "LiberationSerif" in subprocess.check_output(["pdffonts", formatted]).decode()
assert "https://example.org/guia" in subprocess.check_output(["pdfinfo", "-url", formatted]).decode()
print("Formatação, link e texto selecionável OK")
