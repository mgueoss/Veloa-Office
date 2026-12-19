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
- A tag `v0.1.0` registra a Foundation original. Trabalhe em branches específicas e preserve commits, tags e documentos históricos. O repositório autorizado para este projeto é `mgueoss/veloa-office`, com visibilidade privada. Confirme o destino e a visibilidade antes de qualquer envio. Nunca publique em repositório público.
- Execute `bash scripts/setup-codex.sh` no setup do Codex Cloud. Use o lockfile e os comandos documentados para validar alterações. Nunca armazene segredos, perfis de navegador ou arquivos pessoais no Git.
- `src/` é a aplicação web e a fonte do pacote Windows. `desktop/` contém apenas a camada de distribuição Electron. Preserve isolamento do renderer, sandbox, Node desativado e a origem local persistente. Migrações de origem ou de dados exigem plano de recuperação e testes.
- Os workflows usam permissões de leitura e publicam apenas artefatos de execução no repositório privado. Nunca envie pacotes a uma release, distribua binários externamente ou configure assinatura sem autorização.
