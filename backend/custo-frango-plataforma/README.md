# Frango Vivo — Campo e Plataforma

GET /api/pcp/comparativo/custo-frango-vivo, conexão somente leitura e autenticação existentes. Router de frango_plataforma.py incluído pelo create_router de custo_transformacao.py, dentro do comparativo PCP.

Campo permanece na tabela zootecnico.custo_frango_vivo_mensal, fontes wpf515r1gb3 e rateio 354. A nova fonte é wsc282d1/wsc282r1, menu 24015, módulo 20121, Gerencial, empresa 1, sessão unidade 1.

Sempre FRANGO PRÓPRIO, coluna explicitamente denominada Total. Não somar Frango Comprado ou Frango Total. Inclui as unidades do Total da fonte, inclusive unidade 52 (VENDA). Parser valida período, programa, integridade, componentes, peso médio e R$/kg oficiais. Guarda os valores originais e o hash do arquivo.

Tabela zootecnico.custo_frango_plataforma_mensal: empresa, secao, mes, dados JSONB, originais JSONB, arquivo, sha256, processo, usuario e carregado_em. PK(empresa,secao,mes). Leitores são os mesmos da tabela Campo.

Plataforma: Custo Frango (Galpão)=MP Frango Vivo Próprio (Com Vendas); Logística=352; Apanha=353. Total=soma destes três componentes; custo/kg=Total/Quilos. Anual=soma de custos/soma de kg; peso médio=soma de kg/soma de aves. Campo e Plataforma são visões independentes e não se somam.

Execução: C:/BI_Granja/Automacao/Frango_Plataforma_20261230. coletar.py --ano YYYY --mes MM, importar.py YYYY MM. historico.py coleta de novembro/2026 até janeiro/2024 em segundo plano, preservando número de processo, conta e checkpoints, sem repetir relatórios pendentes. Conta 4 nunca usada; somente 1, 2 e 3 com locks compartilhados.

As credenciais permanecem na configuração existente, fora do repositório. API registrada em custo_transformacao.py com router.include_router(frango_plataforma.create_router(banco)). Fonte de novembro/2026 comparada com o relatório 4128227 fornecido: mesmos valores na nova coleta 4129218.

Autorização: zootecnico_acesso.route_policy classifica exatamente /api/pcp/comparativo/custo-frango-vivo como general, igual à antiga consulta Campo. Exige mode=todos validado pela CENTRAL antes de abrir as tabelas consolidadas. Não altera regras de lotes nem concede dados gerais a técnicos restritos.
