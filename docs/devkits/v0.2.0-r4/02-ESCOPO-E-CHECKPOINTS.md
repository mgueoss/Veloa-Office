# Escopo R4
| Bloco | Entregável | Gate |
|---|---|---|
| S0 | Continuidade R3 e recuperação Windows | SHA de R3 comprovado; regressão crítica ausente |
| C1 | Listas e hyperlinks DOCX | Fixtures independentes, ida/volta, segurança e editor |
| C2 | Tipografia, parágrafos e mídia inline | Ida/volta semântica, ordem, bytes, fallback informado |
| V | Validação final e empacotamento Windows | Testes completos uma vez, hashes, evidências |
C1 e C2 são sessões interrompíveis: terminar C1, registrar checkpoint e só iniciar C2 se Miguel confirmar continuação ou já tiver autorizado ambos e mantiver orçamento suficiente. Se não houver visibilidade de cota, pausar ao fim de C1. Sem novas dependências se código existente bastar.
Prioridades: dados > segurança > fidelidade semântica > velocidade > estética.
Manter: Tauri 2/Rust/SQLite, React/TS/Tiptap, Dexie/IndexedDB, worker DOCX, pdfmake, NSIS. Modelo único de documento; preview/PDF derivados, sem árvore persistida paralela. TS/Rust devem aceitar/rejeitar os mesmos atributos. Manter schema v3 de armazenamento e versão do documento existentes se possível; se mudança semântica exigir versão, apresentar justificativa e plano reversível antes de mudar. Preservar leitura/backup de dados anteriores.
Fora de escopo: múltiplas seções complexas, macros, objetos OLE, caixas flutuantes, controle de alterações, comentários, campos arbitrários, células mescladas, edição paginada direta, reforma da Home, colaboração, Grid/Slides, GC de anexos, conversão pixel a pixel com Word, fidelidade física de impressão (R5), busca/modelos (R6).
