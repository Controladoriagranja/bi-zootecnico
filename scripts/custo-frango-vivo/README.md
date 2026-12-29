# Custo Frango Vivo — Campo (Insumos e Acerto)

Integração local: C:/BI_Granja/Automacao/Custo_Frango_Vivo_20261229.

Duas fontes independentes: campo wpf515d1gb3 (empresa1/unidade52, conta3) e multiplanos wcs120d/CS_PAM_GASTOS (empresa1/unidade1, conta2). Reservas globais do Agrosys preservadas; conta4 nunca utilizada. Cada fonte retoma seu processo confirmado. Desde janeiro2024, apenas meses anteriores ao mês atual. A carga da API ocorre a cada5min, após validação de ambas as fontes.

Banco: zootecnico.custo_frango_vivo_mensal, custo_frango_vivo_lotes e custo_frango_vivo_cargas. Auditoria original por hash e processo; dados privados não ficam neste repositório. Apenas o resumo conferido é consumido na interface.

Somas proporcionais por lote. Peso=kg/aves. Idade/GPD/conversão ponderados por aves proporcionais; acumulado soma numeradores e denominadores. Total=soma dos cinco componentes de campo + rateio354 destino1/52, mês correspondente. Conferência de arredondamento tolera apenas o limite de centavos por número de lotes; divergências materiais mantêm o mês pendente.

Não usa zero para fonte ausente. Rateio de origem, 352 e353 não participam do total. O Excel é referência de fórmula/layout, não substitui a coleta oficial.
