# Desempenho da candidata

## Web · medições locais

Dez execuções independentes de `tests/perf.spec.ts` no build de produção de `dff4645` em Chromium 156.0.8078.79 headless, Linux x64, 1440 × 900, um worker, cota de duas CPUs. Contêiner compartilhado com outras ferramentas de desenvolvimento. Os [dados crus](web/amostras/) registram milissegundos. As colunas mostram mínimo, mediana, p95 por posto mais próximo e desvio padrão amostral. Com dez amostras, p95 é o maior valor e sofre influência de pausas do executor.

| Medição Web em ms | Mínimo | p50 | p95 | Desvio |
|---|---:|---:|---:|---:|
| Perfil novo até estado vazio | 357,2 | 449,7 | 596,6 | 89,3 |
| Recarga com cache | 90,9 | 116,2 | 186,7 | 26,7 |
| Criar e exibir editor | 78,2 | 87,9 | 183,8 | 31,1 |
| Recarga com 1.000 palavras | 108,7 | 151,8 | 506,4 | 121,9 |
| Recarga com 10.000 palavras | 108,4 | 148,4 | 370,7 | 91,8 |
| p95 de 40 inserções sintéticas em 1.000 palavras | 2,1 | 3,4 | 10,4 | 2,5 |
| p95 de 40 inserções sintéticas em 10.000 palavras | 4,9 | 7,9 | 42,3 | 11,2 |
| Lista com 1.000 itens | 21,2 | 34,1 | 65,7 | 12,6 |
| p95 de 20 alternâncias de favorito | 48,6 | 62,4 | 104,5 | 16,6 |

```bash
pnpm build
mkdir -p release/bench
VELOA_PERF_DIR=release/bench pnpm test:e2e tests/perf.spec.ts --repeat-each 10
```

Os tempos de recarga incluem inicialização do frontend e leituras. Inserção sintética mede execução até leitura de layout. A dispersão alta em recargas pede repetição em equipamento dedicado. A medição não cobre teclado físico até pintura, abertura do processo Windows ou custo de cold boot. O bundle principal ainda excede o aviso de 500 kB do Vite. O editor carrega sob demanda e a validação da importação roda em worker. [tempos.json](web/tempos.json) é uma execução adicional da suíte completa, fora da tabela.

## Windows · N23 BLOCKED

Falta a comparação controlada na mesma máquina Windows 11 x64 com as duas edições release. As metas são aspiracionais. O runner de compilação não representa o computador de uso diário.

| Cenário | Unidade | Meta | Amostras pareadas | Observado e delta |
|---|---|---|---:|---|
| Frio e quente até interação | ms p95 | ≤ 2.000 e ≤ 500 | 0 | pendente |
| Criar pequeno e abrir 10 mil palavras | ms p95 | ≤ 150 e ≤ 250 | 0 | pendente |
| RAM privada Home e editor | MB | ≤ 150 e ≤ 250 | 0 | pendente |
| CPU estabilizada por 60 s | % sistema | < 1 | 0 | pendente |
| Rolagem e edição | Hz | 60 | 0 | pendente |
| Autosave | ms | 500 + commit | 0 | pendente |

1. Preserve os perfis pessoais. Em VM ou conta de ensaio, fixe SO, energia, resolução, DPI, disco, GPU, CPU, memória e versões de Electron e WebView2. Registre SHA, versão da ferramenta, cenário, carga e ordem alternada. Use a mesma base sintética, temas e janela. Desative a depuração remota do teste funcional.
2. Para cada edição, execute ao menos dez vezes por cenário. No teste frio, reinicie a máquina, espere estabilizar e abra uma vez. No quente, encerre a árvore, preserve o cache e reabra. Cronometre da criação do processo até botão acionável com resposta. Separe abrir documento de recarregar a aplicação.
3. Com a janela estável, execute em PowerShell 7 o coletor abaixo para cada cena e edição. Ele registra a árvore por PID e parentesco, CPU normalizada pelo número de processadores lógicos, bytes privados e working set. Processos compartilhados fora da árvore ficam de fora. A soma de working set pode contar páginas compartilhadas mais de uma vez. A amostragem pode perder processos curtos e o custo do próprio coletor afeta a máquina. O script ainda requer validação em Windows.

```powershell
./scripts/medir-arvore.ps1 -RootId (Get-Process veloa-office).Id -Edition native -Scene inicio -Commit (git rev-parse HEAD)
```

4. Use o Windows Performance Recorder e análise de frames para distinguir eventos de entrada, próxima apresentação, quadros perdidos e inserção sintética. Registre p95 em 1 mil e 10 mil palavras, navegação, busca e favoritos em lista com mil arquivos, ida e volta de backup acima de 16 MiB e tempo de commit normal e sob carga. Informe p50, p95, desvio padrão e delta Native menos Electron, preservando os valores originais e dados sintéticos.

O instalador compacto medido na execução Windows 50520242521 tem 3.331.503 bytes, cerca de 3,33 MB decimais ou 26,67 MB abaixo do alvo de 30 MB. A amostra única descreve o tamanho desse build. A variante offline com instalador do runtime mede 299.474.403 bytes.
