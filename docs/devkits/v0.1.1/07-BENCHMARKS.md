# Qualidade e metas de desempenho (não garantias)
Medir baseline Electron e Native release na mesma máquina/OS/configuração; manter métricas web historicamente separadas. Ideal: Windows 11 do Miguel (Ryzen 5 5600G, GTX 1660 Super, 16 GB), se disponível; caso contrário identificar ambiente real. Não inventar hardware/medidas.

| Indicador | Meta aspiracional |
|---|---:|
| Cold start até UI interativa | p95 <= 2.000 ms |
| Warm start até UI interativa | p95 <= 500 ms |
| Criar/abrir documento pequeno | p95 <= 150 ms |
| Abrir documento 10 mil palavras | p95 <= 250 ms |
| RAM Home, árvore total | <= 150 MB private bytes (observar também working set) |
| RAM edição simples, árvore total | <= 250 MB private bytes |
| CPU idle após estabilização | média < 1% do sistema, por 60 s |
| Rolagem/interação | objetivo 60 Hz; frame times e quedas |
| Debounce autosave | 500 ms nominal + latência commit medida |
| Instalador compacto | <= 30 MB excluindo runtime offline |

Definir procedimento frio/quente (cache, perfil, reboot se adequado); ≥10 execuções independentes por cenário, p50/p95, valores brutos e dispersão. Medir árvore inteira de processos, inclusive Electron/WebView2, distinguir private bytes/working set e compartilhamento para não contar memória duas vezes; se processos de runtime forem compartilhados, declarar atribuição/limitação. Registrar CPU, SO, GPU, RAM, WebView2/Electron, resolução, energia, versões, commit e ferramentas. CPU normalizada pela capacidade do sistema. Medir digitação sintética e latência input→paint separadamente (não chamar insertText de latência real); medir p95 de edição no documento de 1k/10k palavras. Cenário lista 1k arquivos, pesquisa, favorito, navegação, regresso de backup >16 MiB. Gravações com disco sob carga, não sacrificar durabilidade.

Coletar por fase: before/after JSON/CSV, scripts/harness versionados, screenshots quando relevantes. Reportar tabela de métrica, unidade, ambiente, amostra, alvo, observado, delta, status. Metas não atingidas: explicar gargalo e impacto, corrigir quando viável ou deixar pendência com justificativa. Não aprovar só por pontuação artificial.
