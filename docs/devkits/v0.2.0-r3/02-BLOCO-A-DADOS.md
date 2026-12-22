# Bloco A — única execução autorizada pelo prompt inicial
Objetivo: robustez de imagens e restauração sem perder conteúdo; fechar apenas critérios cuja evidência seja adequada.
- Inventariar rapidamente testes de assets/backup/revisões e as validações existentes. Reaproveitar testes e fixtures sintéticos.
- Testar backups v1/v2/v3, SHA-256/deduplicação, bytes íntegros, referências órfãs e rejeição atômica de SHA incorreto, imagem inválida, conteúdo acima do limite; verificar base atual intacta após falha.
- Limite de 64 MiB é do JSON UTF-8 completo (não do tamanho bruto dos anexos); testar imediatamente abaixo/no limite/acima, incluindo overhead base64. Não aumentar limite nem relaxar validações. Exportador e importador devem concordar. Fazer testes de fronteira sem alocar cópias desnecessárias.
- Rascunho, undo/redo, revisão e autosave: simular fechamento/reabertura com imagem; confirmar revisão gravada, sem alegar persistência de dados que ficaram em estado 'Salvando…'. Se possível, automatizar inserção PNG/JPEG local e encerramento forçado no app instalado Windows, em perfil isolado. Se infraestrutura impedir, documentar e deixar W22 BLOCKED.
- Revisar apenas caminhos tocados: validação de MIME/assinatura/dimensões conforme políticas existentes, limites, IPC, filesystem e CSP. Não introduzir permissões amplas. Não fechar W24 enquanto demais superfícies não forem verificadas.
- Sem GC automático, mudança do esquema por conveniência, redesign ou novos recursos de edição.
Aceite: testes de fronteira reproduzíveis, restauração round-trip e falhas atômicas; teste desktop real ou pendência explícita. Atualizar MIGRACAO.md/RELATORIO.md/EVIDENCIAS.md só com resultados desta sessão; registrar comandos, SHA e lacunas.
