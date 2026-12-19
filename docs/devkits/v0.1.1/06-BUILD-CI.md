# Codex Cloud, Windows e GitHub Actions

## Desenvolvimento
Use o checkout GitHub já configurado em mgueoss/Veloa-Office, branch feature/native-0.1.1, baseline atual documentada. Leia AGENTS.md, docs/DESENVOLVIMENTO.md e DevKits históricos. Copie este kit para docs/devkits/v0.1.1; caso já exista, preserve versão anterior em histórico/arquivo próprio e identifique revisão 2. Atualize o guia e AGENTS.md integrando o adendo. Rode scripts/setup-codex.sh atual; ampliar apenas necessidades Rust/Linux de modo reproduzível e sem segredos. Respeitar Node/pnpm lockfile (baseline Node 24/pnpm 11.25.0). Setup deve funcionar com configurações suportadas; internet pode ser necessária em build, não em runtime.

## CI mínima
Preservar job web: install frozen, lint, typecheck, Vitest, Vite, Playwright. Adicionar/ajustar Windows runner x64 para Rust stable MSVC fixado, SDK/C++ build tools, Node/pnpm e dependências Tauri. Cargo fmt --check, clippy (política documentada), cargo test --locked, build release; separar testes headless do teste real do produto. Usar cache por OS, toolchain e lockfile; não cachear perfis/DB reais. Conferir status e logs da CI após o PR autorizado; “workflow configurado” não é “passou”.

## Artefatos
- Executável release Windows x64 e instalador NSIS x64. Executável cru só chamar portátil se validado fora da instalação, com WebView2 presente e assets realmente integrados.
- Variante compacta: pré-requisito WebView2 presente, política de instalação documentada. Não chamar bootstrapper dependente de download de offline universal.
- Variante offline: Tauri webviewInstallMode offlineInstaller para incluir o instalador offline do runtime quando necessário. Usar config/override separado e verificável; medir tamanho real (pode ser bem maior). Validar segundo documentação da versão fixada.
- Nomes de arquivo versionados e distintos, manifesto SHA-256, commit SHA, toolchain, data, tamanho e status de assinatura. Não renomear ZIP ou código para fingir .exe. Verificar formato PE x64, abrir o instalador e o app instalado, testar instalação silenciosa/GUI quando possível.
- Upload de artefatos para workflow, retenção documentada; não incluir dados reais e não publicar release automática. Gerar instruções de download dos artifacts quando existirem. GitHub Releases após autorização de Miguel.
- Testar Windows 11 x64 real/VM limpa: sem Node/Python/browser externo/servidor, rede bloqueada e caso sem runtime previamente instalado para variante offline; preservar DB após fechar/reabrir/reinício, atualização e reinstalação. Windows 10 é alvo secundário não garantido.
- Testar colisão e coexistência com Electron anterior e recuperação de backup v1. Não desinstalar legado antes de confirmar migração.
- Binários sem certificado: marcar sem assinatura Authenticode, explicar SmartScreen, não orientar desativação de proteções. Assinatura só após decisão.

Codex Linux pode executar os testes compatíveis e preparar o job Windows; não afirmar que compilou/testou Windows se não executou. Registrar FAIL/BLOCKED e ações necessárias. Runner CI não substitui teste de VM offline nem máquina física para desempenho. Se workflow falhar, corrigir com logs antes de declarar concluído.

Referências oficiais:
https://v2.tauri.app/start/prerequisites/
https://v2.tauri.app/distribute/windows-installer/
