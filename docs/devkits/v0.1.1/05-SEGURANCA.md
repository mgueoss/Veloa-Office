# Segurança e projeto público
A visibilidade pública é uma decisão expressa de Miguel. Não alterar a visibilidade, não escolher licença por conta própria e não publicar dados pessoais, perfil de navegador, DB real, backup real, certificados, segredos, tokens, logs sensíveis ou paths privados.

- Tauri: capabilities mínimas por janela, CSP restritiva; revisar todas as permissões transitivas e comandos próprios. Sem shell/exec arbitrário, acesso genérico a FS, HTTP remoto privilegiado ou URL externa carregada dentro da janela com IPC. Arquivos só dentro do app data ou selecionados explicitamente pelo usuário; validação nativa de origem, caminhos, tipos, IDs, conteúdo, limites. Não aceitar SQL do renderer.
- Impedir navegação hostil e abertura de janelas não autorizadas; links externos apenas se seguros e ação explícita; HTML sanitizado, scripts e links perigosos rejeitados em paste/import/export.
- Não expor runtime por servidor loopback em produção. Single instance ou concorrência testada.
- Evitar print/log de texto de documentos e nomes pessoais, usar fixtures artificiais e higienizar evidências. Não guardar credenciais no repo, artifacts, prompts ou setup.
- Revisar lockfiles e licenças de dependências, auditorias TS/Rust, vulnerabilidades de runtime e ferramentas de build separadas. Se ferramenta indisponível, marcar como não executado; não reportar “seguro” sem evidência.
- Workflows com permissions contents: read por padrão, actions fixadas de maneira verificável conforme política do projeto, sem executar código não confiável com segredos (evitar pull_request_target para build), não adicionar PAT ou certificados.
- PR revisável, sem force-push, sem merge ou GitHub Release automática. Não trocar licença do projeto nem prometer assinatura sem decisão do dono.

Referência técnica oficial: https://v2.tauri.app/security/capabilities/ — conferir documentação e versão instalada antes de configurar.
