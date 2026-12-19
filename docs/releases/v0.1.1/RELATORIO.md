# Native 0.1.1 · matriz de revisão

**Candidata em validação.** A aceitação e qualquer release dependem de Miguel. Os estados aqui registram a execução identificada. Para commits posteriores, confira os quatro jobs do SHA na aba Checks do PR e o manifesto do artefato correspondente.

## Base, código e método

- Auditoria em 19/12/2026. A única branch remota encontrada foi main em [2b4f2ab](https://github.com/mgueoss/Veloa-Office/commit/2b4f2ab582ae252b796472bc828fe771ffd8b605), sem PR Native. A tag v0.1.0 aponta para 3c36285. O checkpoint local 4df0f54 diferia da main apenas no README. O setup da base, lint, typecheck, Vitest (6), build e Playwright (15 em 38,7 s) passaram antes da implementação. [CI histórica](https://github.com/mgueoss/Veloa-Office/actions/runs/50513503644).
- Branch `feature/native-0.1.1` a partir de 2b4f2ab. Frontend testado em dff4645, núcleo Rust corrigido em fb445d6. Ambiente Linux x86-64, Node 24.22.3, pnpm 11.25.0, Chromium 156.0.8078.79 headless e Rust 1.94.0. Comandos do [guia](../../DESENVOLVIMENTO.md). A primeira CI detectou que Rust 1.93 não atendia ao plugin de janela 2.5.1. O setup e a CI foram corrigidos.
- Web local com lint, TypeScript, Vitest 6/6, builds Vite Web e Native e Playwright 16/16. O cenário de foco e persistência offline passou também em cinco repetições depois da correção. Um teste de reimportação detectou o nome temporário sem extensão do download Web. O seletor Web agora valida o conteúdo e o Native também exige extensão JSON.
- SQLite local com fmt, Clippy sem avisos e 8/8 integrações em 9,14 s após a atualização do SQLite. Os testes com disco cheio, bloqueios, corrupção e migração com falha usam bancos descartáveis. A execução em Linux não inicializa a janela Windows.

## Windows x64 e CI

Os quatro jobs da [execução 50520242521](https://github.com/mgueoss/Veloa-Office/actions/runs/50520242521) passaram. A branch estava em 90f84ba e o GitHub testou a integração 505ceea751d544d2a7a2dfb34e0f0e12684e2fe9 do PR #1. O build, os dois instaladores e a automação do aplicativo foram executados em Windows Server 2025. A revisão 3 preservou título e texto após encerramento forçado. As capturas de Início e editor nos dois temas foram obtidas da janela instalada e conferidas visualmente. Veja os hashes em [Evidências](EVIDENCIAS.md). A matriz registra esse ponto de controle. Mudanças de teste e documentação posteriores têm seus próprios Checks.

## Equivalência Web

A01–A05 e A19 cobrem Home, criação, formatação, recarga, navegação e rota profunda. A06–A09 cobrem concorrência, relações, operações e lixeira. A10–A13 cobrem arquivos, impressão, restauração, validação hostil e rede bloqueada. A14–A17 cobrem temas, larguras de 360 a 1920, teclado e falha de escrita. A18 corresponde ao build verificável e A20 à troca segura de service worker. Ver [cenários](../../../tests/main.spec.ts), [unidades](../../../tests/unit.test.ts), [atualização](../../../tests/update.spec.ts), [backup grande](../../../tests/migration.spec.ts) e [detalhes históricos](../../../RELATORIO.md). O teste de impressão Web gera um PDF pelo Chromium.

## Evidências por requisito

| ID | Estado | Evidência e limite |
|---|---|---|
| N01 | PASS | Histórico, tag e commits acima. [Diff acumulado](https://github.com/mgueoss/Veloa-Office/compare/main...feature/native-0.1.1). |
| N02 | PASS | Equivalência A01–A20 acima, suíte completa no Chromium. |
| N03 | PASS | [Janela instalada](https://github.com/mgueoss/Veloa-Office/actions/runs/50520242521/job/155884461696), criação, edição e reabertura em Windows Server x64. |
| N04 | BLOCKED | Os dois NSIS instalaram o mesmo PE x64 verificado por SHA-256. Falta VM limpa e desconectada sem WebView2. |
| N05 | BLOCKED | Revisão de build e teste de porta no script. Pendente inspeção externa de processos em VM sem ferramentas de desenvolvimento. |
| N06 | BLOCKED | Pendente VM Windows 11 desconectada e instalação sem runtime prévio. |
| N07 | PASS | A07–A09 e testes SQLite de ciclos, favoritos, duplicação, lixeira de pasta, restauração e exclusão em cascata. Pesquisa no frontend compartilhado. |
| N08 | BLOCKED | A03 e testes de teclado Web passaram. Falta exercitar todos os atalhos, histórico e contadores no WebView2. |
| N09 | BLOCKED | Reabertura do programa instalado e revisão no SQLite verificadas. Pendente reinicialização do Windows. |
| N10 | PASS | Backup exportado pelo Chromium na Foundation com dados sintéticos. Comparação integral após migração e reabertura no teste Rust. |
| N11 | PASS | Electron 45.8.2 Linux em perfil isolado, shell 2b4f2ab e build Foundation. Exportado pelo botão real em 127.0.0.1:43927. Texto preservado ao reabrir a origem e comparação integral após importação SQLite. |
| N12 | PASS | 17 MiB em Rust com reexportação, rollback e reimportação. Playwright verificou mais de 18 MiB em UTF-8 no Web. |
| N13 | PASS | Trigger interrompe importação e conflito na criação de tabela desfaz migração 001. O banco anterior é conferido. |
| N14 | BLOCKED | Rascunho reaberto em Rust. Ctrl+S, revisão 3, interrupção forçada e reabertura verificados no Windows. Falta medir a janela de perda com encerramento durante a digitação no Windows. |
| N15 | PASS | SQLite com max_page_count, query_only e conexão bloqueada. Revisão confirmada preservada. A17 Web induz erro de quota. |
| N16 | PASS | Conflitos de revisão testados. O segundo processo terminou com código zero e a primeira janela permaneceu ativa durante a edição. |
| N17 | BLOCKED | Web exportou TXT, HTML e PDF. Diálogos e impressão física ou PDF via WebView2 pendentes. |
| N18 | BLOCKED | Revisão Web e Windows dos dois temas e comandos de teclado. Faltam DPI de 100, 125, 150 e 200%, Snap, foco e remoção de monitor no Windows. |
| N19 | BLOCKED | A13 passou sem rede no Chromium. Assets locais em dist-native sem SW. Falta bloqueio externo de rede no Windows. |
| N20 | PASS | Revisão de CSP, navegação e ACL, rejeição de campos extras, atributos hostis, ciclos, IDs inválidos e links. Não equivale a auditoria externa. |
| N21 | PASS | Inventário e auditorias em [Evidências](EVIDENCIAS.md). Sem mudança da licença do projeto. |
| N22 | BLOCKED | Faltam coexistência com Electron e ciclo completo de atualização, desinstalação e reinstalação em VM. |
| N23 | BLOCKED | [Protocolo e medições Web](BENCHMARKS.md). Faltam as amostras pareadas no Windows. |
| N24 | PASS | [Quatro jobs verdes em 505ceea](https://github.com/mgueoss/Veloa-Office/actions/runs/50520242521), incluindo o aplicativo instalado. |
| N25 | PASS | [Pacotes, hashes e capturas](EVIDENCIAS.md), documentação, changelog e código-fonte no PR. |
| N26 | PASS | [PR #1 em rascunho](https://github.com/mgueoss/Veloa-Office/pull/1), diff revisado sem credenciais, dados de uso pessoal, merge, release ou tag. Revisão do proprietário pendente. |

## Validação adicional em Windows 11

Use VM limpa e dados sintéticos. Teste o compacto com WebView2 e o offline sem ele com rede desligada antes da instalação. Confira atalhos, janela, impressão e diálogos de abrir/salvar, inclusive cancelamento. Crie documentos, mate o processo durante a digitação e depois de confirmar a gravação, compare as revisões ao reabrir, reinicie o sistema, atualize e reinstale. Não selecione remoção de dados do usuário. Compare a exportação após cada ciclo e verifique se a origem Electron segue acessível. Registre sistema, runtime, SHA, arquivos, capturas sem dados pessoais e resultado por cenário.
