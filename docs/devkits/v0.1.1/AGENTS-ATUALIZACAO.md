# Adendo proposto ao AGENTS.md da raiz (integrar, não substituir)
- Produto Veloa Office, proprietário Miguel. Repositório público autorizado: mgueoss/Veloa-Office. Preservar histórico, tags e DevKits.
- Antes de modificar, ler AGENTS existente, docs/DESENVOLVIMENTO.md e docs/devkits da versão. Registrar commit de partida.
- Padrão da v0.1.1: desktop Tauri 2/Rust/SQLite; web React/TS/Dexie secundário; Electron serve de caminho legado de migração. Não apresentar Electron como Native concluída.
- Branch por atualização; entregar PR revisável quando autorizado, sem merge/main, force-push, tag ou GitHub Release automática. Não alterar visibilidade nem licença sem aprovação.
- Não enviar conteúdo pessoal, backups reais, tokens, certificados, perfis ou logs sensíveis. Fixtures artificiais.
- Funções nativas estritamente tipadas, IPC restrita, armazenamento persistente como fonte de verdade. Nenhum recurso falso; salvar somente após commit. Priorizar dados, desempenho, facilidade e acessibilidade.
- Configurar Codex Cloud e CI de forma reproduzível, lockfiles fixos. Separar testes web/Linux de Windows Native; não inventar resultados nem binários. 
- Registrar matriz de aceite, benchmarks reais, diferenças de ambiente e limitações. Miguel aprova critérios e release.
