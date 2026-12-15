# Layout base dos projetos

Identidade visual extraída do sistema **SENAI Café dos Professores** (Google AI Studio), para reutilizar nas páginas web dos próximos projetos, inclusive nas servidas pelo ESP32.

Arquivo modelo pronto para copiar e adaptar: [`templates/layout_esp32.html`](../templates/layout_esp32.html)

## Cores

| Uso | Cor |
| --- | --- |
| Azul principal | `#1A4B9F` |
| Azul-marinho (topo e fundos escuros) | `#0E2D63` |
| Azul de linhas e detalhes | `#3D7BE0` |
| Laranja de ação/destaque | `#EF5E31` |
| Laranja escuro (hover) | `#D84E22` |
| Azul bem claro (texto sobre fundo escuro) | `#DCE6F7` |
| Fundo da página | `#F4F7FB` |
| Texto principal | `#0F172A` |
| Bordas e divisórias | `#E2E8F0` |

## Tipografia

- **Títulos:** Chakra Petch, negrito e itálico, com leve aperto entre letras.
- **Texto e interface:** Plus Jakarta Sans.
- **Números, datas e dados técnicos:** JetBrains Mono.

Nas páginas servidas pelo ESP32 em rede AP não há internet, então o modelo usa fontes do próprio celular/computador como substitutas próximas. Se a página for hospedada na internet, as fontes originais podem ser carregadas do Google Fonts.

## Estrutura da página

1. **Barra superior fixa** azul-marinho: nome do projeto à esquerda, links no centro (somem no celular) e botão laranja de ação principal à direita.
2. **Faixa de destaque (hero)** em degradê do azul principal para o azul-marinho, com pontinhos claros de fundo, uma barrinha laranja acima do título, título grande em itálico, texto de apoio em azul claro e botões de ação.
3. **Cartão de resumo/legenda** sobre a faixa de destaque: fundo azul-marinho translúcido, borda clara, itens em caixinhas brancas arredondadas.
4. **Conteúdo** em largura máxima de 1440px, com respiro lateral de 16px no celular e 32px em telas maiores.
5. **Cartões brancos** com borda cinza-azulada, cantos arredondados (12px) e sombra bem leve.
6. **Rodapé** branco, texto pequeno e centralizado.

## Componentes

- **Botão principal:** fundo laranja, texto branco em negrito, cantos de 8px; no hover, laranja escuro.
- **Botão secundário sobre fundo escuro:** transparente ou branco translúcido, borda clara.
- **Botão secundário sobre fundo claro:** branco com borda azul e texto azul.
- **Campos de formulário:** fundo branco, borda cinza, cantos de 8px; ao focar, borda azul principal com anel azul claro.
- **Tabelas:** dentro de cartão branco, cabeçalho cinza bem claro, linhas divididas por bordas finas e rolagem horizontal no celular.
- **Etiquetas de estado:** fundo claro da cor do estado (verde, âmbar, vermelho) com texto escuro da mesma família.

## Regras práticas para ESP32

- Nada de Tailwind, fontes externas ou imagens pesadas: CSS próprio e enxuto dentro da própria página.
- Ícones só quando forem simples (SVG inline pequeno) ou dispensáveis.
- Manter a página leve para carregar rápido pela rede AP e caber com folga na memória do ESP32.
- Testar sempre no celular primeiro: é onde a página do ESP32 vai ser aberta.
