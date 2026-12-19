# Evidências da candidata

## Web · imagens e arquivos reais

Capturas Playwright com conteúdo de teste. O PDF foi gerado pelo Chromium. Os arquivos da Foundation em `evidencias/` permanecem separados.

| Tela | Claro | Escuro |
|---|---|---|
| Início | [Arquivos](web/home-claro.png) | [Arquivos](web/home-escuro.png) |
| Editor | [Documento](web/docs-claro.png) | [Documento](web/docs-escuro.png) |

[Primeiro acesso](web/inicio.png) · [Início estreito](web/mobile-inicio.png) · [Editor estreito](web/mobile-docs.png) · [PDF](web/impressao.pdf) · [Amostras](web/amostras/)

Os arquivos [Web](../../../tests/web-v1.json) e [Electron](../../../tests/electron-v1.json) foram exportados com dados sintéticos de perfis descartáveis. O shell Electron foi executado no Linux com origem 127.0.0.1:43927 e um diretório de dados isolado. O teste [foundation_exports_survive_migration_and_rollback](../../../src-tauri/tests/storage.rs) compara cada objeto de dados depois de reabrir a conexão. Os backups volumosos são gerados em teste e não são versionados.

## CI e artefatos

Veja o [PR #1](https://github.com/mgueoss/Veloa-Office/pull/1). Abra [as execuções da branch](https://github.com/mgueoss/Veloa-Office/actions/workflows/ci.yml?query=branch%3Afeature%2Fnative-0.1.1). O primeiro [job Windows](https://github.com/mgueoss/Veloa-Office/actions/runs/50516934587/job/155873435606) falhou por versão de Rust. Os [jobs seguintes](https://github.com/mgueoss/Veloa-Office/actions/runs/50517140000) ainda usavam o SQLite anterior à correção. Os dois instaladores dessa execução instalaram PE x64, mas o conector de teste expirou sem identificar a página do WebView2. Descarte esses binários para uso final.

Use o SHA da aba Checks do PR para selecionar o artefato `veloa-office-windows-x64-<SHA>`. É preciso entrar no GitHub, abrir a execução e baixar o ZIP em Artifacts. A retenção configurada é de 30 dias. O pacote de uma execução bem-sucedida contém o executável x64, os instaladores compacto e offline, `manifest.json` com data, ferramentas, tamanhos e commit e `SHA256SUMS.txt`. O job de teste envia capturas do WebView2 no artefato separado `telas-windows-<SHA>`. A CI não assina os binários nem cria release. Confira o resultado do job antes do uso.

## Dependências e segurança

- [pnpm audit](pnpm-audit.json) sem alertas de vulnerabilidade nos 651 pacotes informados. ESLint atualizado para 10.17.0. [Inventário](licencas.tsv) gerado com `pnpm licenses list --prod --json` e `cargo metadata --locked --format-version 1 --filter-platform x86_64-pc-windows-msvc`. Inclui 70 entradas JS e 250 Rust, inclusive dependências Rust de build. Revise os textos de atribuição antes de distribuir.
- A análise inicial do Cargo.lock identificou RUSTSEC-2026-0459 em libsqlite3-sys 0.35.0. A correção usa rusqlite 0.44.0 e libsqlite3-sys 0.41.0. A biblioteca time substituiu chrono. [cargo audit 0.23.0](cargo-audit.txt), base RustSec c5d0516f4, encontrou zero vulnerabilidades e três avisos de manutenção no lockfile completo. zbus_names, zvariant e zvariant_derive não constam na árvore Windows x64 filtrada. Acompanhe essas dependências transitivas.
- Apenas a janela principal tem permissões para ouvir e remover eventos e destruir a janela durante o fechamento controlado. A navegação fica restrita à origem interna Tauri e novas janelas são recusadas. A CSP permite IPC interno e estilos locais, sem CDN. O backend aceita operações tipadas, sem SQL, shell ou caminho genérico vindo da interface. O usuário escolhe os arquivos por diálogo. O conteúdo solto é validado. Acesso ao banco e cópias automáticas usam o diretório da aplicação.
- O workflow usa SHAs de actions fixados, `contents: read`, sem segredo de assinatura e sem `pull_request_target`. A automação da janela usa Windows UI Automation num perfil vazio. A conexão CDP ficou indisponível no runner e foi retirada da CI.

## Verificação dos instaladores

A [execução 50519525999](https://github.com/mgueoss/Veloa-Office/actions/runs/50519525999) verificou o SHA-256 de cada instalador e do PE x64 extraído. O app abriu a janela e criou o SQLite. O teste de conexão ao depurador falhou. Os tamanhos observados nessa execução foram 11.531.264 bytes para o PE, 3.334.409 para o compacto e 299.474.404 para o offline. Os hashes específicos de cada commit estão no manifesto associado. O runner tinha acesso à rede.

## Windows · artefatos verificados no PR #1

[CI 50520242521](https://github.com/mgueoss/Veloa-Office/actions/runs/50520242521) · [Executável e instaladores](https://github.com/mgueoss/Veloa-Office/actions/runs/50520242521/artifacts/17322816535) · [Capturas originais](https://github.com/mgueoss/Veloa-Office/actions/runs/50520242521/artifacts/17322708042)

SHA de integração 505ceea751d544d2a7a2dfb34e0f0e12684e2fe9, branch 90f84ba, 19/12/2026 17h58 UTC, Rust MSVC 1.94.0, Tauri CLI 2.13.1. Sem assinatura Authenticode. Tamanhos e SHA-256 lidos do manifesto da execução e conferidos pelo job de instalação. Os hashes identificam somente essa compilação.

| Arquivo | Bytes | SHA-256 |
|---|---:|---|
| Veloa-Office-0.1.1-x64.exe | 11.531.264 | `798c74be9b4525ff4f1e0254d079d2f4717eeb58074521476f6da7160f5e8892` |
| Veloa-Office-0.1.1-x64-compacto.exe | 3.331.503 | `f45d53c7d1af4bb191e3fc6b1d7b4785842c29ac07ce5d4f1929b47cfc5a0116` |
| Veloa-Office-0.1.1-x64-offline.exe | 299.474.403 | `a7ba002d6a8ee31b1679eff44e57c5a5e73d34fb299ef53d941f3fed11dcfde5` |

O ZIP de capturas baixado teve SHA-256 `21a1141dea239d5ca3c0e39023d41547897e82b7228edf17b0256db33a1d2bcb`, igual ao hash do upload. As quatro imagens foram extraídas sem edição.

| Janela | Claro | Escuro |
|---|---|---|
| Início | [Primeiro acesso](windows/inicio.png) | [Recentes](windows/inicio-escuro.png) |
| Editor | [Após Ctrl+S](windows/editor.png) | [Após encerrar e reabrir](windows/editor-escuro.png) |
