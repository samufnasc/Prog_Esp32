# Controle Financeiro

Aplicacao web simples para controle financeiro pessoal, criada em 2026-12-21
por Samuel com o Muse.

## Como usar
Abra o arquivo `index.html` no navegador. Nao precisa instalar nada.
No primeiro acesso, crie seu usuario e senha; nos proximos, entre com eles.

## O que ja faz
- Acesso com login e senha (guardados so neste navegador)
- Entradas e saidas com descricao, valor, categoria e data
- Categorias personalizadas
- Saldo, total de entradas, saidas e dividas em aberto
- Dividas com vencimento e marcacao de paga
- Metas com barra de progresso e registro de valores guardados
- Dashboard estilo Power BI: rosca de saidas por categoria, barras de entradas x saidas por mes e linha de saldo acumulado, com filtros de mes, categoria e tipo
- Dados salvos no proprio navegador (localStorage)

## Aviso de seguranca
O login protege o acesso neste navegador, mas os dados ficam no aparelho.
Nao guarde senhas de banco nem dados sensiveis aqui. Para seguranca real
(acesso de varios aparelhos), o proximo passo e um servidor com banco de dados.

## Proximos passos (a definir com Samuel)
- Orcamento mensal por categoria
- Exportar para CSV/planilha
- Versao com servidor e banco de dados
