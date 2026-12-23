# Provas de conceito

O teste em tests/writer.test.ts gera os arquivos em test-results/writer. Rode pnpm test e depois python3 scripts/check-writer.py antes do Playwright, que limpa essa pasta. Requer python-docx 1.2.0 e Poppler no ambiente de verificação.

[DOCX original](texto.docx) · [DOCX editado](editado.docx) · [PDF A4](A4.pdf) · [PDF Carta paisagem](LETTER.pdf)

O documento sintético contém um título, um parágrafo de duas mil palavras e uma tabela de cem linhas com cabeçalho repetido. O PDF A4 teve 9 páginas e o Carta paisagem teve 11. O Poppler confirmou as dimensões, as duas mil palavras, o último valor da tabela e a numeração. A tabela é uma entrada sintética do conversor. O editor de tabelas segue pendente.


## Continuação em af15ebb

- [Prévia](previa.png) e [impressão pelo Chromium](carta.pdf) com Carta em paisagem, margens escolares, 2 mil ocorrências da palavra de teste e 4 páginas. O zoom passou de 100% para 50% antes da impressão. Confira com `pdfinfo carta.pdf` e `pdftotext carta.pdf - | grep -o palavra | wc -l`.
- [Tabela no editor](tabela.png) após inserir linha e coluna, salvar e recarregar. [DOCX independente da captura](tabela.docx) com 2 × 2 células. python-docx 1.2.0 leu Produto, Valor, Livro e R$ 21. Contrato compartilhado em tests/table.json.
- Playwright em tests/import.spec.ts, Vitest em tests/docx.test.ts e tests/unit.test.ts, Rust em src-tauri/tests/storage.rs. A saída direta e a prévia usam a mesma definição pdfmake 0.3.16. O adaptador lê o plano interno do motor, desenha texto SVG com Roboto local e imprime o mesmo SVG. Revalidar ao atualizar pdfmake. A comparação visual completa com PDF direto e impressão no WebView2 ainda é necessária.
- A CI de 7100b60 identificou que o seletor de DOCX e o de backup precisavam de seletores distintos. O teste Windows agora usa Ctrl+O para DOCX e Preferências para backup. O Playwright aguarda o campo de backup pelo ID. As verificações de recusa e restauração continuam obrigatórias.

## Writer r2 · ce56130

[Prévia no Chromium](imagem.png) e [documento editável](imagem.docx). A imagem sintética tem 40 × 20 pixels. O teste em tests/import.spec.ts alterou a largura para 180 px, reabriu, exportou, importou e restaurou o backup. python-docx encontrou uma imagem de 1.714.500 EMU de largura e o mesmo SHA-256 de tests/pixel.json. O teste de tipografia confere 24 pt, cor e prévia após reabertura.

O teste large_asset_backup cria duas imagens RGB sintéticas de 1500 × 1500, exporta mais de 16 MiB e restaura em outra base. assets_roundtrip cobre hash inválido, duplicação de bytes, referência ausente e rascunho. A saída test-results/writer/celula.pdf de pnpm test teve 10 páginas e 2 mil ocorrências de conteúdo segundo pdftotext. A prova usa três colunas de larguras diferentes.

### R3 A · partida c5080ae
- Linux, pnpm lint, pnpm typecheck, pnpm exec vitest run tests/unit.test.ts (9), pnpm build e pnpm exec playwright test tests/import.spec.ts -g "imagem local" (1). PNG, prévia, reimportação, backup e restauração reais no Chromium. Undo/redo e flush com avanço de revisão em Dexie.
- Em src-tauri, cargo clippy --locked --offline --all-targets -- -D warnings e cargo test --locked --offline --test storage com filtros backup (3) e assets_roundtrip (1). backup_utf8_boundary inclui PNG base64 e acentos, aceita 67.108.863 e 67.108.864 bytes, rejeita 67.108.865 na leitura e restauração sobre base v2. large_asset_backup exporta e restaura >16 MiB. assets_roundtrip confere deduplicação, rascunho, revisão 2, conflito, SHA divergente, bytes inválidos com SHA correspondente, referência órfã e rollback por trigger após exclusão, verificando digest da base v1.
- Revisão restrita a assinaturas, dimensões, SHA, seleção de arquivo e token IPC. CSP e permissões intactas. Sem validação completa de W24.
- Windows pendente. No runner descartável com perfil vazio e aplicativo instalado, executar pwsh -NoProfile -STA -File scripts/smoke-windows.ps1 -Executable CAMINHO -ImageRecovery. O cenário opcional usa o PNG sintético, aguarda confirmação, força encerramento, lê SQLite, compara bytes/hash e captura a reabertura. Apenas node --check scripts/check-sqlite.mjs rodou localmente. Mantida a CI padrão.

### R3 B · partida abd1495
- [Diálogo](format-dialog.png), [prévia](format-preview.png) e [PDF](formato-r3.pdf) com texto sintético. Capturas Chromium em modo offline e PDF direto da fixture tests/format.json, conferido com Poppler. A amostra “Ação editorial” usa Liberation Serif 18 pt, destaque amarelo, entrelinhas 150%, antes/depois 6/12 pt, recuo 24 pt e link HTTPS. O sublinhado e o fundo ficam visíveis na prévia. O PDF possui o destino em anotação e texto selecionável.
- tests/format.spec.ts usa o protocolo de composição do Chromium, cancela e reaplica a seleção, rejeita javascript, desfaz/refaz a alteração como unidade, aguarda gravação, recarrega, verifica estilos, posição e fonte na prévia, edita e remove o link. O primeiro ensaio usava um seletor de rótulo exato que incluía as opções do select. O teste passou após localizar o controle pelo papel combobox e nome acessível Fonte.
- tests/writer.test.ts verifica o modelo e PDF, com leitura dos TTF locais no ambiente Node. scripts/check-writer.py verifica a saída independentemente. src-tauri/tests/storage.rs cobre validação Rust, reabertura e backup com estilos e recusa de atributos inválidos. Sem navegação automática. Links aceitam HTTP e HTTPS com domínio ASCII e mailto simples, sem credenciais, porta ou parâmetros de e-mail.
- Linux, pnpm lint, pnpm typecheck, pnpm test (18), python3 scripts/check-writer.py, pnpm build e pnpm build:native passaram. A4 de 9 páginas e Carta de 11 passaram na regressão de texto e numeração. Em src-tauri, cargo fmt --check, cargo clippy --locked --offline --all-targets -- -D warnings e cargo test --offline --locked (14) passaram. Build Native aqui é o frontend. O teste de composição automatizado não comprova todos os IMEs no WebView2.
- pnpm test:e2e passou nos 23 cenários em 53,7 s. Chromium 156 / Linux, Node 24.22.3. [Medição da regressão](tempos-r3.json) em uma única execução, com inicialização fria em 268,2 ms e inserção p95 de 4,3 ms para 10 mil palavras. Sem extrapolação para Windows ou conclusão comparativa.

### R4 C1 · base 6b6a06a
- Linux x64. pnpm typecheck, pnpm lint, pnpm test (22), pnpm build e pnpm exec playwright test tests/import.spec.ts tests/format.spec.ts (7 em 22,2 s). Cache PWA de 5.602,47 KiB, 25 entradas. Sem medição comparável de velocidade.
- TDD em tests/docx.test.ts. A R3 recusou a fixture independente. A importação passou antes da exportação. A comparação detectou alinhamento esquerdo inserido sem necessidade. A revisão encontrou perda de marcas em tabulações, reproduzida em teste antes da correção. Contagem cumulativa inclui destinos expandidos. Recusa de imagem externa e de nível de saída excessivo. Links inseguros ou sem TargetMode explícito ficam inertes. Níveis desconhecidos e numId ausente preservam texto com aviso.
- python3 scripts/check-writer.py e python3 scripts/check-c1.py passaram. python-docx 1.2.0 abriu, editou e reabriu o arquivo, com numeração 4, marcador interno, 5, título, 6 e reinício em 1. Poppler confirmou duas páginas. Chromium verificou cancelamento, Enter, Tab, Shift+Tab, desfazer e refazer, persistência e prévia offline. O teste separa ações pela confirmação de salvamento para evitar agrupamento do histórico.
- Revisão local pelo implementador. Sem Word, LibreOffice, Windows, CI ou build de instaladores C1. Sem mudança no contrato nativo. Não foram reexecutados os testes Rust nesta etapa. W22 e W24 continuam bloqueados.
