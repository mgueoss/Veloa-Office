# Histórico de alterações

## 0.2.0 · Writer em desenvolvimento

- R4 C2 preserva tipografia, espaçamento e recuo no DOCX e permite editar PNG e JPEG entre trechos de texto. As imagens de bloco anteriores continuam legíveis.

- R4 C1 importa e exporta listas decimais e marcadores com até nove níveis, início personalizado, continuidade e reinício. Hyperlinks permitidos são preservados sem navegação automática.
- Writer r2 inclui imagens locais por hash, backup v3 com mídia, seleção de tamanho e cor, tabelas proporcionais e suporte a mais pacotes DOCX.
- Importação DOCX em uma cópia, tabelas editáveis, tachado, quebra antes do parágrafo e prévia de impressão paginada com cabeçalho, rodapé e zoom.
- SQLite e Dexie v2, cópia SQLite antes da migração e leitura de backups anteriores. Ctrl+O abre DOCX. A restauração fica em Preferências.
- Corrigida a sequência de teclado para importar backups no teste Windows.
- Primeira exportação DOCX e geração de PDF selecionável com fonte local e paginação.
- Provas de conversão com Poppler e python-docx.

## 0.1.1 · Native · candidata

- O desktop passou a usar Tauri 2, WebView2 e SQLite com transações, revisões e rascunhos recuperáveis. A Web mantém Dexie, IndexedDB e PWA.
- A migração importa backups v1 com confirmação. No desktop, a restauração cria uma cópia de segurança e verifica a base reaberta. O limite do arquivo passou a 64 MiB.
- O editor ganhou atalhos de desktop, foco inicial sem temporizador e diálogos nativos para os arquivos. A janela usa controles do sistema.
- A CI testa Web e SQLite, empacota as duas variantes NSIS e exercita o aplicativo instalado em Windows x64. As limitações de validação estão no [relatório](docs/releases/v0.1.1/RELATORIO.md).
- O histórico em `2b4f2ab` preserva a edição Electron e sua origem de migração.

## 0.1.0 · Foundation

Primeira implementação para revisão da VeloaLabs.

- Home responsiva, temas claro, escuro e do sistema, navegação por teclado e estados vazios.
- Arquivos locais com pastas hierárquicas, busca por nome, filtros, ordenação, recentes, favoritos e lixeira.
- Docs com superfície contínua, estilos de parágrafo e títulos, listas, alinhamento, atalhos, histórico da sessão e contadores.
- Salvamento automático transacional, detecção de conflitos e recuperação por cópia ou exportação.
- Exportação TXT e HTML, impressão, backup integral JSON v1 e restauração validada.
- Cache offline de produção e atualização sob comando do usuário.
- Testes unitários e de navegador, CI configurada e evidências locais.

Durante a verificação, corrigimos o foco ao fechar diálogos, desativamos a compilação dinâmica do Zod para manter a política de segurança e ajustamos a dependência de glob do Workbox. O módulo do editor e os dados agora carregam em paralelo.
