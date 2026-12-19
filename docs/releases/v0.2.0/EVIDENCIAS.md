# Provas de conceito

O teste em tests/writer.test.ts gera os arquivos em test-results/writer. Rode pnpm test e depois python3 scripts/check-writer.py antes do Playwright, que limpa essa pasta. Requer python-docx 1.2.0 e Poppler no ambiente de verificação.

[DOCX original](texto.docx) · [DOCX editado](editado.docx) · [PDF A4](A4.pdf) · [PDF Carta paisagem](LETTER.pdf)

O documento sintético contém um título, um parágrafo de duas mil palavras e uma tabela de cem linhas com cabeçalho repetido. O PDF A4 teve 9 páginas e o Carta paisagem teve 11. O Poppler confirmou as dimensões, as duas mil palavras, o último valor da tabela e a numeração. A tabela é uma entrada sintética do conversor. O editor de tabelas segue pendente.


## Continuação em af15ebb

- [Prévia](previa.png) e [impressão pelo Chromium](carta.pdf) com Carta em paisagem, margens escolares, 2 mil ocorrências da palavra de teste e 4 páginas. O zoom passou de 100% para 50% antes da impressão. Confira com `pdfinfo carta.pdf` e `pdftotext carta.pdf - | grep -o palavra | wc -l`.
- [Tabela no editor](tabela.png) após inserir linha e coluna, salvar e recarregar. [DOCX independente da captura](tabela.docx) com 2 × 2 células. python-docx 1.2.0 leu Produto, Valor, Livro e R$ 21. Contrato compartilhado em tests/table.json.
- Playwright em tests/import.spec.ts, Vitest em tests/docx.test.ts e tests/unit.test.ts, Rust em src-tauri/tests/storage.rs. A saída direta e a prévia usam a mesma definição pdfmake 0.3.16. O adaptador lê o plano interno do motor, desenha texto SVG com Roboto local e imprime o mesmo SVG. Revalidar ao atualizar pdfmake. A comparação visual completa com PDF direto e impressão no WebView2 ainda é necessária.
- A CI de 7100b60 identificou que o seletor de DOCX e o de backup precisavam de seletores distintos. O teste Windows agora usa Ctrl+O para DOCX e Preferências para backup. O Playwright aguarda o campo de backup pelo ID. As verificações de recusa e restauração continuam obrigatórias.
