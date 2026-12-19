# Desenvolvimento contínuo da VeloaLabs

## Repositório e histórico

O repositório público é `mgueoss/Veloa-Office`. A tag `v0.1.0` preserva o código, a documentação e as evidências da entrega Foundation original. Os três ZIPs dessa entrega também permanecem no workspace. O DevKit original está em [docs/devkits/v0.1.0](devkits/v0.1.0/README.md). Mantenha novos DevKits em diretórios próprios e registre as decisões permanentes no AGENTS.md da raiz.

Trabalhe em uma branch por mudança, abra PR para `main` e confira os quatro jobs de CI. Mantenha a branch principal protegida quando os controles do plano GitHub estiverem disponíveis. O workflow envia os instaladores à aba Artifacts da execução, com retenção de 30 dias. Entre no GitHub para baixar os artefatos.

## Codex Cloud

1. Em Settings → Plugins, confira se a integração GitHub tem acesso ao repositório.
2. Em Settings → Codex Cloud → Environments, crie um ambiente privado VeloaLabs, selecione `mgueoss/Veloa-Office` e Node.js 24. Defina o comando de setup abaixo na raiz do checkout.
3. Permita que o setup acesse npm, crates.io e os servidores oficiais do Rust. Instale compilador C, curl e certificados CA na imagem Linux. O setup usa rustup e, se ausente, instala-o para o usuário. Caso o executor não traga Chromium, autorize também os hosts de download do Playwright. O script usa o Chromium do sistema se disponível e instala o navegador do Playwright no perfil caso contrário. Em uma imagem Linux sem bibliotecas do navegador, o mantenedor pode provisioná-las na configuração da imagem ou executar `pnpm exec playwright install --with-deps chromium` com as permissões do ambiente.
4. Aplique ao chat de setup e depois salve para chats futuros. Em uma tarefa nova, confira a branch e rode `pnpm test`. Nenhum segredo é necessário para os testes web.

```bash
bash scripts/setup-codex.sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm build:native
source "$HOME/.cargo/env"
cd src-tauri
cargo fmt --all -- --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
```

O script usa pnpm fixado no package.json, com instalação via npx quando a versão correspondente não estiver disponível. O runtime Windows é baixado na etapa de empacotamento, usando o executor Windows do GitHub Actions.

## Native 0.1.1

Leia o [DevKit r2](devkits/v0.1.1/PROMPT-MESTRE.md). O contrato em `src/storage.ts` seleciona o ambiente pelo modo de build. O desktop confirma o runtime com isTauri e falha se a IPC estiver indisponível. Os comandos de domínio ficam em `src-tauri/src/windows.rs`. A biblioteca testável em Linux mantém SQLite, o esquema 001 e a validação. A conexão serializa as escritas em tarefas bloqueantes fora da interface. O frontend recebe metadados em lotes de 500 e filtra em memória. O corpo é lido ao abrir cada documento.

No Windows x64, instale Visual Studio Build Tools 2022 com Desktop C++, MSVC e Windows SDK, WebView2 Evergreen, Rust via rustup com host x86_64-pc-windows-msvc, Node 24 e pnpm 11.25.0. Execute a partir da raiz em PowerShell 7.

```powershell
rustup toolchain install 1.94.0-x86_64-pc-windows-msvc --profile minimal --component rustfmt,clippy
pnpm install --frozen-lockfile
./scripts/windows.ps1
```

O script guarda o executável e a cópia compacta antes do segundo empacotamento NSIS com `src-tauri/offline.json`. A pasta `release/` contém os arquivos versionados, tamanhos, manifesto e SHA-256. O build baixa ferramentas e runtime. A distribuição usa os assets de `dist-native/` integrados ao executável e o protocolo interno Tauri, sem servidor de conteúdo ou service worker. A variante compacta usa `skip` e depende de WebView2 já provisionado.

A CI roda nos PRs, nos envios à main e por acionamento manual, com leitura do repositório. Um job Windows empacota o aplicativo e outro baixa o artefato da mesma execução, confere os hashes e o instala em ambiente limpo. O Linux trata avisos do Clippy como erros no núcleo. O runner Windows instala as variantes por usuário em diretório temporário com scripts/test-install.ps1, verifica PE x64 e executa `scripts/smoke-windows.ps1` num perfil vazio. A automação usa a janela e os controles acessíveis do Windows. Após o encerramento forçado, o teste abre uma conexão SQLite de leitura para verificar a revisão gravada antes de reabrir a aplicação. A presença de um artefato em uma execução com falha serve ao diagnóstico e não atesta aprovação. Verifique os quatro jobs e registre o SHA antes de qualquer distribuição.

Veja [migração](releases/v0.1.1/MIGRACAO.md) e [aceite](releases/v0.1.1/RELATORIO.md). O diretório `evidencias/` guarda a Foundation. Copie novas capturas para a versão correspondente e preserve o histórico. Cada atualização requer revisão por PR.

A CLI Tauri 2.13.1 normalmente altera o marcador interno de tipo de pacote ao gerar o NSIS. Os comandos usam `--no-binary-patching` para que o PE instalado e o executável avulso tenham o mesmo SHA-256. Este projeto não usa o atualizador automático por tipo de pacote. A variante offline usa `tauri bundle` e compressão zlib sobre o mesmo executável.
