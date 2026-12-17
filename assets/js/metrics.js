const BI_METRIC_ORDER=["iep", "ca", "cac", "gmd", "mortalidade", "idade", "peso_medio", "vazio", "morte_transporte", "cac_ref", "aves_abatidas"];
const METRICAS=Object.fromEntries(FormulaRegistry.legacyGroup("desempenho").filter(item=>BI_METRIC_ORDER.includes(item.id)).map(item=>[item.id,item]));
window.METRICAS=METRICAS;window.BI_METRIC_ORDER=BI_METRIC_ORDER;
window.BI_METRIC_NOTES=Object.freeze({
  aves_abatidas:"A quantidade de aves pode diferir do frigorífico por considerar o fechamento dos lotes, as unidades incluídas e o tratamento dos mortos no transporte."
});
