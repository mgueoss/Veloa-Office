# Medição inicial

Uma execução Playwright de tests/perf.spec.ts em Chromium Linux, 9a36623. Perfil novo 295,5 ms, recarga com cache 102,3 ms, editor pequeno 137,4 ms. Inserção sintética p95 com 10 mil palavras 6,9 ms. Valores brutos em tempos.json. Faltam dez séries pareadas no Windows, memória, CPU, frames e tempos de conversão.

## Continuação

[Uma execução af15ebb](tempos-af15ebb.json) de pnpm test:e2e no Chromium Linux. Abertura fria 496,6 ms, recarga 215,7 ms, editor pequeno 207 ms e inserção sintética p95 com 10 mil palavras 5,5 ms. Houve outra compilação durante parte da suíte. Estas medições não permitem concluir ganho ou regressão de desempenho e não substituem o Windows físico.

## Writer r2

[Uma execução no Chromium Linux](tempos-ce56130.json) em ce56130. Abertura fria 289,1 ms, com cache 112,9 ms, documento de 10 mil palavras 154,9 ms e inserção sintética p95 de 5,3 ms. O ensaio não mede RAM, CPU ou inicialização do WebView2. Faltam séries pareadas em hardware Windows.
