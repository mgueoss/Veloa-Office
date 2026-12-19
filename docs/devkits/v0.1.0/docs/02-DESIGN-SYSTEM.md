# 02 — Veloa Design System

## Identidade
Sofisticação sem excessos. Interface de desktop de produtividade com foco no conteúdo, não um dashboard de marketing. Original, consistente, compacta, confortável; sem emular exatamente outro produto.

### Tokens propostos (ajustar com testes de contraste)
| Token | Claro | Escuro |
| --- | --- | --- |
| background | #F8F9FC | #101114 |
| surface | #FFFFFF | #191B21 |
| surface-muted | #F0F2F7 | #232631 |
| text | #171924 | #F2F4FA |
| text-muted | #51586B | #ADB4C5 |
| border | #DCE0E9 | #343844 |
| primary | #4F46E5 | #A5A4FF |
| focus | #6366F1 | #A5A4FF |
| destructive | #B91C1C | #FCA5A5 |

Marca: índigo/violeta; Docs: azul, Sheets: verde, Slides: laranja (somente futura identificação). Use tokens CSS semânticos; teste contraste, incluindo texto sobre botões. Ícones Lucide com rótulos acessíveis. Fonte Inter Variable local com fallback system-ui e licença incluída; se indisponível, fallback sem CDN. Espaçamento em múltiplos de 4px. Bordas 6–12px. Sombras discretas e poucos níveis de elevação.

## Layout desktop
- Shell: header compacto (~56px), navegação lateral (~224–248px), conteúdo flexível. Não use banner gigante, gradientes chamativos ou headings redundantes.
- Home: título da seção + ações, pesquisa acessível, bloco compacto para criar documentos, lista de arquivos como elemento principal.
- Docs: topbar com voltar, nome, status de gravação e exportar/imprimir; toolbar por grupos; área de texto central em uma superfície com largura confortável; barra de status discreta. Evite aparência de páginas paginadas se ainda for contínuo.
- Lixeira e favoritos compartilham a tabela e identidade dos arquivos.
- Em diálogo destrutivo, texto claro: o que será removido e se é recuperável. Confirmation apenas quando houver risco real.
- Menu contextual e ações acessíveis sem mouse; nunca depender apenas de ícone/hover.

## Responsividade
- Larguras-alvo: 360, 390, 768, 1280, 1920 CSS px.
- Em celular, sidebar vira drawer, toolbar se adapta/rola horizontalmente e comandos menos usados ficam em overflow. Não permita rolagem horizontal global; nomes longos truncados com acesso ao valor completo.
- Ações primárias tocáveis (~44px quando possível). Trate teclado virtual, safe area e zoom 200%.
- Não esconder conteúdo essencial no mobile. O uso em desktop é prioritário nesta versão, mas celular deve conseguir editar e salvar.

## Movimento e desempenho
- CSS transform/opacity, 100–180ms, ease-out. Motion apenas se transições complexas justificarem o bundle.
- Sem animação durante digitação; sem delays obrigatórios, parallax, blur pesado, sombras animadas ou loops decorativos.
- prefers-reduced-motion: reduzir/desabilitar movimento.
- Carregar Docs sob demanda. Evitar renderizações globais a cada tecla; atualizar apenas toolbar relevante e contadores de forma eficiente.
- Se lista muito extensa, considere virtualização após perfilamento.

## Acessibilidade e qualidade
Meta WCAG 2.2 AA, sem declarar conformidade completa sem auditoria. Foco nítido, contraste, navegação tabulável, aria-label em ícones, diálogos com foco/escape, landmarks, labels e mensagens em aria-live quando apropriado (evitar anúncios a cada tecla). Testes de teclado e axe se disponível.
