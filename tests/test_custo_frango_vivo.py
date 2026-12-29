import importlib.util,tempfile,unittest
from pathlib import Path
from decimal import Decimal
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('modelo',ROOT/'scripts/custo-frango-vivo/modelo.py');model=importlib.util.module_from_spec(spec);spec.loader.exec_module(model)
class Model(unittest.TestCase):
 def test_numero_financeiro(self):self.assertEqual(model.number('1.234,56'),Decimal('1234.56'));self.assertIsNone(model.number(''))
 def rateio(self):
  section=lambda name,value:f'<table><tr><td>RESUMO (Empresa {name}/Plano {name})</td></tr></table><table><tr><td>Empresa</td><td>Nome Empresa</td><td>Unidade</td><td>Nome Unidade</td><td>Plano</td><td>Nome Plano</td><td>31/10/26</td><td>30/11/26</td></tr><tr><td>1</td><td>Empresa</td><td>52</td><td>Unidade</td><td>354</td><td>Plano</td><td>10,00</td><td>{value}</td></tr></table>'
  return '<html>wcs120r Copyright Agrosys'+section('Origem','999,00')+section('Destino','300,00')+'</html>'
 def test_rateio_somente_destino_mes_correto(self):
  with tempfile.TemporaryDirectory()as d:
   p=Path(d)/'x.html';p.write_text(self.rateio(),encoding='utf-8');value,_=model.parse_rateio(p,2026,11);self.assertEqual(value,Decimal('300'));value,_=model.parse_rateio(p,2026,10);self.assertEqual(value,Decimal('10'))
 def test_rateio_outro_plano_rejeitado(self):
  with tempfile.TemporaryDirectory()as d:
   p=Path(d)/'x.html';p.write_text(self.rateio().replace('<td>354</td>','<td>353</td>'),encoding='utf-8')
   with self.assertRaises(ValueError):model.parse_rateio(p,2026,11)
 def test_rateio_periodo_ausente_rejeitado(self):
  with tempfile.TemporaryDirectory()as d:
   p=Path(d)/'x.html';p.write_text(self.rateio(),encoding='utf-8')
   with self.assertRaises(ValueError):model.parse_rateio(p,2025,11)
if __name__=='__main__':unittest.main()
