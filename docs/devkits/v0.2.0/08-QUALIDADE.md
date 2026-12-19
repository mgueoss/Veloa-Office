# Desempenho e qualidade
Priorize leveza e integridade. Não sacrificar synchronous FULL nem rascunhos. Carregar parser/export DOCX sob demanda; usar worker para import/export pesado e geração de plano quando viável; medir DOM/layout no main thread sem bloquear digitação. Evitar serializar imagens por tecla, não recalcular página a cada cursor, não renderizar todas as páginas desnecessariamente. Cancelar trabalhos obsoletos. Descompactar com limites, limpar buffers/URLs/observers. Medir em release, sem devtools.
## Metas aspiracionais (Windows 11 x64 e PC Ryzen 5 5600G/16GB se disponível)
| Métrica | Alvo |
|---|---|
| Inicialização fria/quente p95 | ≤2 s / ≤500 ms |
| Abrir 1k/10k palavras p95 | ≤200/500 ms (editor interativo, medir prévia separadamente) |
| Edição sintética 10k palavras p95 | ≤16 ms processamento; medir input→paint separadamente |
| Prévia de 10 páginas p95 | ≤1 s |
| Export PDF 10 páginas / DOCX 10 páginas | ≤5 s cada, sem congelar UI |
| RAM árvore Home / Writer simples | ≤150/300 MB private bytes |
| CPU idle 60 s | <1% média do sistema |
| Rolagem | alvo 60 Hz, reportar frame times |
| Instalador compacto | ≤30 MB, runtime separado |
Metas não são garantia; medir igual baseline Native e Writer mesma máquina, 10 repetições p50/p95, ambiente, commit, fixture, raw JSON/CSV. Se máquina Windows indisponível, medir Web e identificar bloqueio. Não comparar p95 vs mediana ou Web vs desktop como aceleração direta. Cenários: 1k, 10k, 50k palavras (stress), 1/10/50 páginas, 1k arquivos, 10 imagens sintéticas, tabela longa; import/export, edição, paginação, rolagem, rascunho, backup. Registrar tempo até edição e até layout pronto separadamente. Benchmarks de RAM/processos incluem WebView2; distinguir private bytes e working set.
## Testes
Vitest/Playwright/Cargo, pares TS/Rust validação e integração. Fixture de Native real sintética, upgrades, old backup, round-trip Writer, layout PDF (parser + render), DOCX (leitor independente), pesquisa/undo e cursor, imagem, tabela, teclado, zoom/DPI, tema, acessibilidade, falha IO, offline. Repetir CI e verificar 4 jobs; consertar SendKeys se possível preservando asserções. Não mascarar falhas. Relatório de aceite/benchmarks e screenshots reais em docs/releases/v0.2.0.
