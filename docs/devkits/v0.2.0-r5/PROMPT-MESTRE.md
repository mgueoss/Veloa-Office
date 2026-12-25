# Prompt Mestre — Writer v0.2.0 R5 · Precisão Documental
Continue mgueoss/Veloa-Office. Leia AGENTS.md e o DevKit R5 completo, principalmente a spec e o plano Superpowers. Use superpowers:executing-plans, test-driven-development, systematic-debugging quando necessário, requesting-code-review e verification-before-completion. Execução sequencial, Astra médio; não crie subagentes sem autorização.

Gate S0: R4 validada em 7a4014605fb50e782038fa7ebb3fe95f52b3105a, PR #3 ainda aberto/rascunho na consulta. Confirme estado atual e ancestralidade. Se integrada, basear feature/writer-0.2.0-r5 em main contendo R4. Se ainda aberta, solicite decisão de Miguel sobre integração ou branch empilhada que parta do head R4; nunca partir de main R3 e não efetuar merge sem autorização. Preserve todos os commits/patches e histórico.

Execute S0 e D1 inicialmente; D2 somente com autorização e cota suficiente. D3/D4/V são etapas futuras desta R5; pause ao fim de D2 para autorização. Não iniciar R6.
- D1: geometria física A4/Carta, orientação, margens, header/footer e numeração. Corrija o cálculo de área útil quando houver override de papel/orientação. TDD e verificação independente.
- D2: tabelas de múltiplas páginas, cabeçalhos repetidos, células extensas, texto e mídia inline em largura estreita. Sem perdas, duplicação indevida, cortes ou corrupção.
- D3: equivalência prévia/PDF/impressão, zoom apenas tela, diálogo nativo/cancelamento, TXT/HTML seguro.
- D4: benchmark comparável e correção de gargalos demonstrados. Não reescrever motor.
- V: revisão, regressões, CI e exe/NSIS/hashes, Windows/VM limpa se disponíveis.
Manter Tauri/Rust/SQLite, React/Tiptap, PDFMake 0.3.16, modelo único, offline, identidade visual e segurança. Não alterar permissões, schema ou dependências por conveniência. Testes direcionados em cada etapa; suite completa e empacotamento no gate final. W05/W10/W17/W18 são alvo; W29/W31 só PASS com evidência suficiente. Não invente testes ou alegue impressão física com PDF virtual.
Registre checkpoints com SHA, arquivos, evidências e blockers. Miguel controla cota; pare quando saldo/incerteza exigir. Não repetir análises e builds sem motivo. Não faça commit/push sem autorização aplicável, não altere identidade Git, não force-push, merge, tag, release ou inicie R6.
