# Provas de conceito

O teste em tests/writer.test.ts gera os arquivos em test-results/writer. Rode pnpm test e depois python3 scripts/check-writer.py antes do Playwright, que limpa essa pasta. Requer python-docx 1.2.0 e Poppler no ambiente de verificação.

[DOCX original](texto.docx) · [DOCX editado](editado.docx) · [PDF A4](A4.pdf) · [PDF Carta paisagem](LETTER.pdf)

O documento sintético contém um título, um parágrafo de duas mil palavras e uma tabela de cem linhas com cabeçalho repetido. O PDF A4 teve 9 páginas e o Carta paisagem teve 11. O Poppler confirmou as dimensões, as duas mil palavras, o último valor da tabela e a numeração. A tabela é uma entrada sintética do conversor. O editor de tabelas segue pendente.

