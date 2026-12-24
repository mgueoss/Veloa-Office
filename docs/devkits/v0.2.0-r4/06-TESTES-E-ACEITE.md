# Matriz de aceite R4
Baseline R3 local: 17 PASS/15 BLOCKED. Manter matriz W01–W32 original, sem redefinir critérios.
| W | Evidência necessária |
|---|---|
| W04 | Regressão de formatação R3 e persistência TS/Rust |
| W07 | fixture com lista/título/quebra manual, sem perda na exportação |
| W11 | PNG/JPEG refs, dimensões, bytes, reabertura e undo |
| W12/W13 | import/export em fixture/leitor independente, não apenas próprio parser |
| W14 | comparação semântica de round-trip do subconjunto anunciado, inclusive lista, link, formato, mídia e layout suportado |
| W15 | malformado, cancelamento sem mutação, aviso claro de perda |
| W20/W21/W23 | regressões existentes de backup/limite/rollback |
| W22 | smoke de recuperação imagem instalado Windows; confirmar revisão/hash |
| W24 | revisão parcial explícita se IPC/CSP/filesystem/clipboard/ZIP/XML não cobrirem tudo |
| W30 | CI completa no SHA final (quatro jobs, sem afrouxar) |
| W31 | exe + compacto/offline, hashes, smoke instalado e evidência de VM limpa; qualificar PASS runner se VM pendente |
| W32 | relatório completo, lockfiles, docs, PR revisável sem segredos e sem release |
## Fixtures independentes
Crie documentos sintéticos com python-docx existente (e, se necessário, OOXML independente gerado por script Python de teste). F01 lista decimal início 4, marcador, níveis, reinício e continuação; F02 títulos/quebra manual + listas; F03 link HTTPS, mailto, javascript e relação externa de imagem; F04 estilos, destaque, Unicode, entrelinhas, recuos; F05 texto-A-imagem-texto-B-imagem em um parágrafo com alt e dimensões PNG/JPEG; F06 mistura dos elementos e tabela simples; F07 falhas (numId inexistente, ciclo, caminhos maliciosos, CRC inválido, cancelamento, estouro de limites).
Comparação semântica independente: extrair OOXML com leitor/validador separado e verificar texto, ordem, níveis e início, URLs aprovadas, propriedades e mídia SHA-256; não comparar bytes completos do pacote (metadados podem variar). Conferir abertura/edição em LibreOffice e Word quando disponíveis; não declarar teste manual de software indisponível. Usar python-docx e inspeção XML como evidência independente limitada.
## Execução
Durante C1/C2: pnpm exec vitest run tests/docx.test.ts tests/writer.test.ts; testes UI focados em tests/import.spec.ts e tests/format.spec.ts (nomes reais); Rust quando mudar contrato/validação. Reaproveitar fixtures e scripts. Final V: pnpm lint, typecheck, test, build, build:native, test:e2e, python3 scripts/check-writer.py; cargo fmt --check, cargo clippy --locked --offline --all-targets -- -D warnings, cargo test --locked --offline, quando ambiente permitir. Build:native só frontend, não é exe. Não silenciar erros nem contar teste não executado.
