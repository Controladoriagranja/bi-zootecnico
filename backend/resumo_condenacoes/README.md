# Resumo oficial de condenações

Instalado na API compartilhada em 28/12/2026.

A rota existente `/api/pcp/comparativo/cirurgico-geral` aceita `resumo=condenacoes` e retorna o contrato `condenacoes-oficial-v1`. Reutiliza os numeradores e denominadores do indicador 11 de `calcular_cirurgico`, incluindo D−1 e o agrupamento de domingo. Consulta pesos e condenações na mesma transação de leitura; não modifica dados ou permissões. A chamada normal da rota mantém o contrato anterior.

O patch corresponde ao módulo persistente `C:/BI_Granja/Banco/postgresql_granja/modulos_persistentes/pcp_comparativo.py`. Foi validado no servidor com os quatro anos de 2023 a 2026, com cerca de 1,3 KB por resposta. Para 2025 e 2026, os 12 meses e o acumulado foram comparados com a consolidação anterior. Há backup local `pcp_comparativo.antes_resumo_cond_20261228.bak`.

O frontend valida as somas e os percentuais retornados, recupera falhas transitórias e mantém compatibilidade com a resposta antiga durante publicação.
