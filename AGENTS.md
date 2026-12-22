# AGENTS.md — Veloa Office

## Objetivo
Entregar incrementalmente uma suíte real de produtividade. A versão 0.1.0 se limita a Home, arquivos, Docs e preferências. Não imite exatamente interfaces proprietárias; implemente uma identidade Veloa original.

## Regras obrigatórias
- Leia toda a especificação antes de implementar. Migre incrementalmente se houver código preexistente.
- Escreva código de produção legível, modular e tipado; use TypeScript strict; evite any, dependências desnecessárias e abstrações sem necessidade.
- O armazenamento persistente é a fonte de verdade; estado visual é efêmero.
- Não use CDN, telemetria obrigatória, cadastro, servidor remoto ou API paga para funções essenciais.
- Nenhum recurso falso: botões ativos precisam executar uma ação real. Recursos futuros não são botões enganosos; mostre-os discretamente, se necessário.
- Trate estados vazios, erros, carregamento e recuperação. Nunca apresente status "salvo" sem confirmação da operação em armazenamento.
- Assegure navegação por teclado, foco visível, labels e contraste; respeite prefers-reduced-motion. Evite animações que bloqueiem tarefas.
- Não renderize HTML importado sem sanitização. Não execute scripts ou links perigosos provenientes de arquivos, inclusive backups.
- Não faça commits ou push em branch remota sem autorização. Nunca sobrescreva código existente ou force-push. Não exponha segredos ou dados pessoais.
- Use bibliotecas gratuitas e de licença compatível; inspecione versões e documentação oficiais. Fixe versões no lockfile. Se houver conflito de especificação com viabilidade técnica, documente decisão e preserve a experiência funcional.
- Execute lint, typecheck, testes unitários, testes de UI, build e verificação offline, quando o ambiente permitir. Reporte o que não foi executado e por quê.
- Não prometa 60/120 FPS ou latência sem medições; registre ambiente, cenário e valores observados.
- Documente mudanças, comandos reproduzíveis e limitações com honestidade.

## Contexto permanente e continuidade

- Leia o DevKit preservado em `docs/devkits/v0.1.0/` e o [guia de desenvolvimento](docs/DESENVOLVIMENTO.md) antes de mudar arquitetura, dados, distribuição ou CI. Preserve DevKits anteriores e adicione novas versões em pastas próprias.
- A tag `v0.1.0` registra a Foundation original. Trabalhe em branches específicas e preserve commits, tags e documentos históricos. O repositório autorizado para este projeto é `mgueoss/Veloa-Office`, público por decisão do proprietário. Confirme o destino e o conteúdo antes de enviar alterações.
- Execute `bash scripts/setup-codex.sh` no setup do Codex Cloud. Use o lockfile e os comandos documentados para validar alterações. Nunca armazene segredos, perfis de navegador ou arquivos pessoais no Git.
- Os workflows usam permissões de leitura e publicam apenas artefatos de execução nesse repositório. Nunca envie pacotes a uma release, distribua binários externamente ou configure assinatura sem autorização.

## Native 0.1.1 · revisão 2
- Produto Veloa Office, proprietário Miguel. Repositório público autorizado: mgueoss/Veloa-Office. Preservar histórico, tags e DevKits.
- Antes de modificar, ler AGENTS existente, docs/DESENVOLVIMENTO.md e docs/devkits da versão. Registrar commit de partida.
- Padrão da v0.1.1: desktop Tauri 2/Rust/SQLite; web React/TS/Dexie secundário; Electron serve de caminho legado de migração. Não apresentar Electron como Native concluída.
- Branch por atualização; entregar PR revisável quando autorizado, sem merge/main, force-push, tag ou GitHub Release automática. Não alterar visibilidade nem licença sem aprovação.
- Não enviar conteúdo pessoal, backups reais, tokens, certificados, perfis ou logs sensíveis. Fixtures artificiais.
- Funções nativas estritamente tipadas, IPC restrita, armazenamento persistente como fonte de verdade. Nenhum recurso falso; salvar somente após commit. Priorizar dados, desempenho, facilidade e acessibilidade.
- Configurar Codex Cloud e CI de forma reproduzível, lockfiles fixos. Separar testes web/Linux de Windows Native; não inventar resultados nem binários.
- Registrar matriz de aceite, benchmarks reais, diferenças de ambiente e limitações. Miguel aprova critérios e release.

## Writer 0.2.0
- Repositório público mgueoss/Veloa-Office. Miguel aprova releases; trabalhar em branch específica sem merge/force-push/tag/release automática. Preservar licença/visibilidade, histórico, DevKits.
- Native Tauri/Rust/SQLite é principal; React/TS/Tiptap e adapter Web/Dexie permanecem. Writer usa modelo único e versionado, paginação derivada, formatos intercambiáveis; não reintroduzir Electron/servidor. Preservar dados antigos e validar migrações/rollback.
- Cuidar de segurança DOCX ZIP/XML, imagens, clipboard, CSP, IPC, backups; usar arquivos sintéticos. Sem dependências pagas/CDN/telemetria/servidor obrigatório. Não clonar interfaces proprietárias.
- Não prometer fidelidade total do DOCX, layout falso, recuperação sem testes ou PDF inexistente; avisar limites. Priorizar integridade e desempenho medido.
- Usar AGENTS/guia e scripts de CI existentes. Documentar W01–W32, testes reais, SHA/artefatos e bloqueios. Corrigir CI herdada sem silenciar testes. Nenhuma publicação externa sem autorização.

## Identidade Git

- Use Miguel Cardoso Assmann <miguelcassmann2@gmail.com> como autor e committer nos próximos commits.
