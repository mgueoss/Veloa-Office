# Adendo Writer ao AGENTS.md (não substituir)
- Repositório público mgueoss/Veloa-Office. Miguel aprova releases; trabalhar em branch específica sem merge/force-push/tag/release automática. Preservar licença/visibilidade, histórico, DevKits.
- Native Tauri/Rust/SQLite é principal; React/TS/Tiptap e adapter Web/Dexie permanecem. Writer usa modelo único e versionado, paginação derivada, formatos intercambiáveis; não reintroduzir Electron/servidor. Preservar dados antigos e validar migrações/rollback.
- Cuidar de segurança DOCX ZIP/XML, imagens, clipboard, CSP, IPC, backups; usar arquivos sintéticos. Sem dependências pagas/CDN/telemetria/servidor obrigatório. Não clonar interfaces proprietárias.
- Não prometer fidelidade total do DOCX, layout falso, recuperação sem testes ou PDF inexistente; avisar limites. Priorizar integridade e desempenho medido.
- Usar AGENTS/guia e scripts de CI existentes. Documentar W01–W32, testes reais, SHA/artefatos e bloqueios. Corrigir CI herdada sem silenciar testes. Nenhuma publicação externa sem autorização.
