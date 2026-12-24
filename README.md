# Veloa Office 0.2.0 · Writer em desenvolvimento

O [checkpoint do Writer](docs/releases/v0.2.0/RELATORIO.md) inclui importação e exportação [DOCX](docs/releases/v0.2.0/COMPATIBILIDADE-DOCX.md), listas aninhadas, links seguros, formatação e imagens inline na R4, tabelas, edição contínua, prévia paginada e PDF direto no Windows. Leia o [guia de migração](docs/releases/v0.2.0/MIGRACAO.md) antes de abrir uma base anterior.

## Base Native 0.1.1

Editor e central de arquivos da VeloaLabs em português. O desktop usa Tauri 2, WebView2 e SQLite. A edição Web continua com IndexedDB e cache offline. Nenhuma conta é necessária. Cada instalação ou perfil tem sua própria base local.

**Candidata para revisão.** Veja a [matriz de testes](docs/releases/v0.1.1/RELATORIO.md), as [capturas e evidências](docs/releases/v0.1.1/EVIDENCIAS.md) e os [benchmarks](docs/releases/v0.1.1/BENCHMARKS.md).

## Windows x64

1. Em [Actions](https://github.com/mgueoss/Veloa-Office/actions/workflows/ci.yml), selecione uma execução bem-sucedida do commit desejado. Entre no GitHub para baixar o artefato Windows, extraia o ZIP e confira o SHA-256 do arquivo com `Get-FileHash .\nome-do-arquivo.exe` e `SHA256SUMS.txt`.
2. Use o instalador **compacto** se o WebView2 Evergreen já estiver instalado. O instalador **offline** inclui o instalador do runtime. O executável avulso também requer o WebView2. Os binários de teste não têm assinatura Authenticode. O SmartScreen pode alertar sobre editor desconhecido. Mantenha as proteções do Windows.
3. Para transferir dados, **mantenha a versão anterior e exporte seu backup primeiro**. Siga o [guia de migração e retorno](docs/releases/v0.2.0/MIGRACAO.md). A restauração substitui toda a base local.
4. No editor, Ctrl+S solicita gravação imediata, Ctrl+K abre a pesquisa, Ctrl+N cria outro documento, Ctrl+O abre um DOCX e Ctrl+P abre a prévia para impressão. Para restaurar o JSON, use Preferências → Importar backup. Para compilar localmente, consulte o [guia de desenvolvimento](docs/DESENVOLVIMENTO.md).

## Web

![Início da edição Web](docs/releases/v0.1.1/web/home-claro.png)
![Editor da edição Web](docs/releases/v0.1.1/web/docs-escuro.png)

## Executar a partir do fonte

Use Node.js 24 e pnpm 11.25.0. Se necessário, instale o gerenciador com `npm install -g pnpm@11.25.0`. Na pasta de package.json, execute

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Acesse a URL indicada pelo Vite. Para validar o modo offline, encerre o servidor de desenvolvimento, execute os comandos abaixo e abra http://127.0.0.1:4173/.

```sh
pnpm build
pnpm preview --host 127.0.0.1 --strictPort
```

**Use sempre o mesmo endereço, porta e perfil para reencontrar os dados.** A porta do modo de desenvolvimento é diferente da de produção. Todos os caminhos de uma mesma origem compartilham IndexedDB. Em hospedagem estática, sirva dist em HTTPS com barra final na URL e mantenha os arquivos juntos. As rotas usam hash, por exemplo `/#/home`. Nenhuma publicação é necessária.

## Roteiro Web

1. Abra a Home. Clique em Novo documento, nomeie o texto e teste Ctrl/Cmd+B, I e U, títulos e listas. No celular, toque nas reticências para mais opções.
2. Aguarde “Salvo neste dispositivo”. Feche e reabra o navegador. Confira o texto em Recentes. Conteúdo ainda em “Salvando…” pode se perder se o processo for encerrado à força.
3. Aguarde “Disponível offline” na Home de produção. Desconecte a rede e recarregue. Crie um segundo documento e repita o teste. Se uma nova versão estiver aguardando, termine a edição e use “Atualizar agora” na Home.
4. Crie uma pasta. Use as ações do arquivo para mover ou duplicar. Teste pesquisa com Ctrl/Cmd+K e restaure um item da lixeira. Excluir uma pasta definitivamente remove também os descendentes.
5. Em Configurações, solicite persistência se o navegador oferecer essa opção. Ele pode negar. Exporte um backup regularmente. Limpar os dados do site, usar um perfil temporário ou perder o dispositivo pode apagar seus documentos.
6. Para restaurar, feche outras abas do editor, escolha Importar backup, confira data e quantidade, exporte a base atual e confirme a substituição integral. O JSON não é criptografado. Não há mesclagem. Limites e riscos estão no relatório.
7. Para imprimir, use o ícone de impressora. A opção de PDF depende do navegador. Para reportar falhas, anote sistema, navegador, largura, passos, resultado observado e esperado. Use exemplos sem dados pessoais.

## Verificações

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
pnpm audit
```

No Linux sem bibliotecas do navegador, use `pnpm exec playwright install --with-deps chromium`. O Playwright usa /usr/bin/chromium se existir. Deixe a porta 4173 livre. A suíte serve o build em /office/, cria perfis temporários e grava evidências. O teste de atualização altera temporariamente o comentário de dist/sw.js e restaura o original. Rode em cópia local de teste. Se interromper a execução, reconstrua o build.

## Contribuir

Veja AGENTS.md, CHANGELOG.md e o relatório da versão em docs/releases/. Preserve as relações no SQLite e no IndexedDB, inclua testes para cada correção e valide os dois temas. A licença do projeto e a marca aguardam decisão do proprietário. Apache-2.0 é uma proposta. Consulte THIRD-PARTY-NOTICES.txt, public/Inter-LICENSE.txt e o [inventário de dependências](docs/releases/v0.1.1/licencas.tsv). Não há autorização implícita para publicação.

## Infraestrutura de desenvolvimento e Windows

O guia de desenvolvimento cobre GitHub Actions, empacotamento Windows x64 e a configuração reutilizável do Codex Cloud. [Abrir guia](docs/DESENVOLVIMENTO.md)
