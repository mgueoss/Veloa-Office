# 06 — Roadmap, fases e entrega

## Execução v0.1.0
1. Bootstrap: conferir ambiente, permissões, repositório; escolher versões compatíveis; criar workspace, scripts, lint/typecheck/test/build.
2. Design System e shell: tokens, componentes, rotas, responsividade, tema, estados vazios.
3. Persistência: Dexie, migração inicial, contratos, transações, arquivos/pastas, busca/favoritos/lixeira.
4. Docs: integração Tiptap, toolbar, título, contador, autosave, revisões, exportar/imprimir.
5. Recovery + PWA: backup consistente, importação validada, erros, offline de produção e atualização controlada.
6. Qualidade: matriz de testes, bugs, acessibilidade, revisão visual, análise de tamanho de bundle e desempenho, screenshots, documentação.
7. Entrega: versão 0.1.0, alterações reais, pacote ZIP (sem node_modules/dist se entregar fonte; inclua build separadamente se disponível), relatório de evidências e instruções. Testar instalação limpa.

Não encerrar ao finalizar Bootstrap. Primeiro objetivo é MVP funcional completo, não apenas setup. Se ambiente bloquear obtenção de dependências, deixar fonte e instruções verificáveis, reportar bloqueio e não afirmar que build/testes passaram.

## GitHub
Repositório sugerido: veloa-office, sob VeloaLabs ou conta autorizada por Miguel.
- Se git disponível, trabalhar em feature/foundation-v0.1.0 (ou branch conforme regras do repo), nunca sobrescrever main.
- Commits pequenos e descritivos, sem segredos, node_modules, dumps ou dados de teste pessoais.
- README PT-BR e resumo em inglês; descrição de produto, screenshots reais, stack, limitações, como executar, testes, contribuição.
- CI em push/PR (install frozen, lint, typecheck, test, build, E2E se ambiente suportar).
- Proposta de licença Apache-2.0, condicionada à confirmação do proprietário e auditoria de dependências; sem presumir propriedade de marca/registro.
- Publicação, criação de organização, envio remoto e tag v0.1.0 apenas com autorização e após aprovação de qualidade.

## Roadmap posterior
- 0.2 Writer: recursos avançados de documentos, paginação, imagens, tabelas; DOCX básico mediante testes.
- 0.3 Grid: Sheets com motor Univer/SheetJS (validar termos e limitações).
- 0.4 Canvas: Slides com Konva/PptxGenJS, layout e exportação.
- 0.5 Workspace: Notes e PDF.
- 0.6 Bridge: compatibilidade e interoperabilidade gradual.
- 0.7 Native: Tauri/Rust, armazenamento desktop, integração nativa.
- 0.8 Connect: API Java/Spring Boot + PostgreSQL para sincronização opcional.
- 0.9 Together: colaboração e conflitos.
- 1.0 Horizon: estabilidade, acessibilidade e maturidade.

## Entregáveis do executor
1. Fonte completo e build verificável (se build disponível).
2. README com requisitos e comandos exatos.
3. CHANGELOG v0.1.0.
4. Relatório de implementação: funcionalidades reais, decisões, trade-offs, itens pendentes.
5. Resultado de testes (com comandos, saídas resumidas e cenário offline).
6. Screenshots reais do app: Home e Docs em claro/escuro e ao menos uma tela mobile.
7. Relatório de performance/segurança com evidências e métricas medidas ou não medidas.
8. Instruções para teste local e feedback de Miguel. Não publicar automaticamente.
