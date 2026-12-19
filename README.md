# Veloa Office 0.1.0 · Foundation

Editor de documentos e central de arquivos da VeloaLabs. A aplicação funciona no navegador sem conta. Cada perfil mantém sua própria base. Candidata à revisão de Miguel.

**English** — A local-first, Brazilian Portuguese document editor and file manager. After the first successful cache, it works offline. Back up your browser data before switching profiles or origins.

![Início](evidencias/inicio.png)
![Editor](evidencias/docs-claro.png)

## Abrir o build pronto

Extraia o ZIP do build e abra um terminal na pasta que contém a subpasta `dist`. Com Python 3.9 ou superior, execute

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

No Windows, use `py` no lugar de `python3`. Acesse **http://127.0.0.1:4173/** no Chromium ou Chrome. Para encerrar o servidor, use Ctrl+C. Abrir o HTML por duplo clique impede o carregamento dos módulos e do service worker.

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

## Roteiro para Miguel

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

Veja AGENTS.md, CHANGELOG.md e RELATORIO.md. Preserve as relações no IndexedDB, inclua testes para cada correção e valide os dois temas. A licença do projeto e a marca aguardam decisão do proprietário. Apache-2.0 é uma proposta. Licenças de terceiros em THIRD-PARTY-NOTICES.txt e public/Inter-LICENSE.txt. Não há autorização implícita para publicação.

## Infraestrutura de desenvolvimento e Windows

O guia de desenvolvimento cobre GitHub Actions, empacotamento Windows x64 e a configuração reutilizável do Codex Cloud. [Abrir guia](docs/DESENVOLVIMENTO.md)
