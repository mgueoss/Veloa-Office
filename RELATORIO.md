# Veloa Office · Foundation 0.1.0

**Resultado local** — 6 testes Vitest e 15 cenários Playwright passaram. As verificações abaixo cobrem A01–A20 em Chromium. A aprovação da versão cabe a Miguel. Código e evidências estão em arquivos locais, sem publicação.

## Ambiente e reprodução

Linux x86-64, CPU AMD EPYC 9V45 com cota de 2 CPUs, limite de memória de 8 GiB. Node 24.22.3, pnpm 11.25.0, Chromium 156.0.8078.79 headless, uma tarefa Playwright por vez. Aplicação de produção em http://127.0.0.1:4173/office/ com navegação hash. Comandos exatos no README.

- `pnpm install --frozen-lockfile` em pasta limpa com cache pnpm, lint, TypeScript strict, Vitest e Vite concluídos. O diretório dist foi idêntico ao build testado na comparação recursiva. Uma cópia intermediária tinha dois arquivos de registro após uma mudança de extensão. O reteste em pasta vazia confirmou o conjunto de arquivos entregue.
- `pnpm test:e2e` concluiu em 36,2 s. Inclui teste com perfil persistente fechado e reaberto, outro com rede bloqueada via Playwright e um com alteração real do script do service worker.
- Evidências em [instalação e build](evidencias/instalacao-build.txt), [Playwright](evidencias/playwright.txt), [auditoria](evidencias/audit.txt), [licenças](evidencias/licenses.json) e [impressão](evidencias/impressao.pdf). Os casos estão em tests/. O fixture do DevKit é usado só pelos testes.

## Matriz de aceite

| ID | Estado | Evidência observada |
|---|---|---|
| A01 | PASS | Home vazia, sem login ou exceções de página no fluxo principal. Veja inicio.png. |
| A02 | PASS | Documento aberto pelo cartão e pelo menu. Título e corpo editados. |
| A03 | PASS | Ctrl+B/I/U, H1–H3, centralização, listas ordenada e simples, limpar, desfazer e refazer com asserções no DOM. |
| A04 | PASS | Reload manteve título e texto após confirmação. Reiniciar o Chromium com o mesmo perfil manteve negrito e lista. |
| A05 | PASS | Voltar logo após editar e abrir outro documento manteve os conteúdos separados. |
| A06 | PASS | Duas abas editaram o mesmo ID. A segunda ofereceu cópia e o original permaneceu intacto. |
| A07 | PASS | Criação, entrada e movimento em pastas. Testes unitários rejeitaram ciclos e pai do tipo documento. |
| A08 | PASS | Renomeação, duplicação, estrela, pesquisa sem acento e ordenação por nome no navegador. |
| A09 | PASS | Descendentes ocultos, restauração e confirmação destrutiva. Teste unitário verificou retorno à raiz com pai indisponível na lixeira e exclusão em cascata. Pai inexistente é rejeitado em backups. |
| A10 | PASS | TXT preservou texto literal. HTML escapou script. PDF gerado em mídia de impressão e texto conferido com pdftotext, sem controles da aplicação. |
| A11 | PASS | Exportação antes e depois de apagar e restaurar produziu os mesmos nós, conteúdos e preferências. Rollback forçado em teste de integração. |
| A12 | PASS | JSON incompleto recusado na interface. Versão, duplicidade, ciclo, órfãos, atributos, script e link hostil rejeitados nos testes. |
| A13 | PASS | Após controle pelo SW, rede bloqueada, reload, criação, edição e reabertura com conteúdo intacto, inclusive segundo documento. |
| A14 | PASS | Claro, escuro e sistema selecionados. Escuro persistiu após reload. Axe não apontou violações nas duas capturas da Home com arquivo. |
| A15 | PASS | Edição, gravação, reload e largura global em 360, 390, 768, 1280 e 1920 px. |
| A16 | PASS | Abrir, Escape, devolver foco, reabrir, criar e editar por teclado. Corrigida perda de foco detectada no primeiro teste. |
| A17 | PASS | QuotaExceededError induzido no método de escrita do IndexedDB. A saída foi bloqueada, o texto continuou disponível e o TXT foi baixado. |
| A18 | PASS | Sequência local com lockfile, lint, tipos, testes, build e E2E. Workflow incluído. Não houve execução no GitHub. |
| A19 | PASS | Rota profunda de Docs e recarga em /office/ com base relativa, inclusive sem rede. |
| A20 | PASS | Mudança no sw.js produziu instalação em espera enquanto o editor permanecia aberto. Atualização manual pela Home preservou o documento. |

## Medições e decisões de desempenho

Valores em ms de uma execução local. Consulte [antes](evidencias/antes.json), [depois](evidencias/tempos.json) e o método em tests/perf.spec.ts. O ambiente compartilhado e o agendamento do navegador introduzem variação.

| Cenário | Medição |
|---|---:|
| Home com perfil novo até estado vazio visível | 306,8 |
| Home após recarga com cache | 94,4 |
| Criar documento pequeno até a presença do editor no DOM | 56,6 |
| Recarregar documento com 1.000 palavras | 95,8 |
| Recarregar documento com 10.000 palavras | 102,2 |
| Inserção sintética p95 com 1.000 / 10.000 palavras | 1,8 / 8,7 |
| Abrir lista com 1.000 arquivos, primeiros 60 renderizados | 20,4 |
| Alternar favorito nessa lista, p95 de 20 ações | 51,7 |

O primeiro documento levou 368,7 ms na rodada anterior. O carregamento sob demanda agora busca o módulo e o conteúdo simultaneamente e dispensa a espera da fronteira Suspense. O contador atualiza após pausa de 180 ms. A lista oferece blocos de 60 itens. A busca ainda percorre os metadados em memória.

O ensaio de inserção usa 40 chamadas de insertText no navegador com leitura de layout. Mede processamento síncrono aproximado, não o intervalo entre tecla física e pintura. Latência real de teclado, conjunto completo de ações p95, INP, LCP, FPS, CPU e memória consumida não foram medidos. Sem garantia de taxa de quadros.

JS inicial de 172,54 kB gzip, abaixo do alvo de 300 kB. Docs e schema somam 149,65 kB gzip sob demanda. O precache inclui 12 recursos, 1.521,71 KiB, inclusive o worker de validação. Vite avisou sobre o bloco inicial de 542,29 kB antes da compressão e descartou anotações de otimização do Zod. ESLint 9 está em fim de suporte e deve ser atualizado.

## Arquitetura e proteção dos dados

Uma aplicação Vite com React 19, TypeScript strict, React Router, Tailwind 4, tokens CSS, Lucide e Inter local. Usamos componentes próprios e dialog nativo. Catálogo PT-BR inicial para navegação em src/ui.tsx. Outras mensagens ainda precisam ser extraídas antes de oferecer outro idioma. A estrutura plana em src/ mantém as responsabilidades em módulos. O registro carrega apenas Docs. Sem servidor de dados, telemetria, motores futuros ou SDK pago.

Dexie mantém o esquema inicial v1 com nodes, contents, settings e meta. Não existiam bases anteriores para migrar. O conteúdo canônico é JSON Tiptap. As gravações esperam 500 ms de pausa e passam por fila serial com transações. Antes de persistir, a aplicação verifica estrutura, revisão, nome original e identificação da última restauração. Conflitos permitem recarregar ou salvar uma cópia na raiz. Uma aba aberta pode exibir a última confirmação local até a próxima tentativa de gravação. Encerramento abrupto pode perder alterações ainda não confirmadas.

O cache estático Workbox é separado do IndexedDB. A indicação offline depende de registro ativo e controle da página. A atualização é oferecida fora de Docs. Remoção de dados pelo navegador ou pelo usuário também pode remover o cache. Persistência é solicitada explicitamente em Configurações e pode ser negada.

Importação integral validada em Web Worker com Zod, relações e schema ProseMirror. Limites de 16 MiB, 20.000 itens, 20.000 conteúdos, 64 ancestrais, 255 unidades UTF-16 no nome, 100.000 nós de texto e estrutura por documento e profundidade de 48 níveis no conteúdo. A exportação integral pode superar os limites de importação e exibe aviso nesse caso. Preserve os originais e exporte também documentos importantes individualmente. Não há criptografia, recuperação remota ou histórico persistente.

Colagem HTML e exportação passam por DOMPurify. Links e HTML arbitrário não fazem parte do schema. CSP de produção restringe scripts à origem e permite estilos inline necessários ao editor. O Zod opera sem compilação dinâmica. Quatro avisos moderados iniciais em glob/minimatch da cadeia Workbox foram tratados com override de glob 14.0.6 e novo build. A auditoria final não encontrou vulnerabilidades conhecidas. Isso não equivale a uma auditoria de segurança independente. Dependências de produção declaram MIT, Apache-2.0, ISC, OFL-1.1 ou licença dupla MPL-2.0/Apache-2.0. Registro de marca e licença própria permanecem pendentes.

## Revisão visual e limites

Capturas reais do Chromium a 1440×900 em [Home clara](evidencias/home-claro.png), [Home escura](evidencias/home-escuro.png), [Docs claro](evidencias/docs-claro.png) e [Docs escuro](evidencias/docs-escuro.png). Também [Home 360×800](evidencias/mobile-inicio.png) e [Docs 390×800](evidencias/mobile-docs.png). Os textos de exemplo foram criados pelos testes. A primeira abertura é vazia.

Não houve validação em Safari, Firefox, dispositivos físicos, leitores de tela, zoom de 200%, diálogo nativo de impressão ou auditoria WCAG completa. A edição é contínua. PDF depende do navegador. DOCX, paginação real, sincronização, planilhas e apresentações estão fora desta versão.
