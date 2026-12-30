"""Campo proporcional e Plataforma: FRANGO PRÓPRIO / coluna Total."""
from pathlib import Path
from decimal import Decimal
from datetime import date,datetime
import re,unicodedata,hashlib,calendar
from fastapi import APIRouter,Request,HTTPException

def norm(v):return re.sub(r'[^A-Z0-9]+',' ',unicodedata.normalize('NFKD',str(v)).encode('ascii','ignore').decode().upper()).strip()
def number(v):
 s=re.sub(r'^-\s+(?=\d)','-',v.strip().replace('\xa0',''))
 if not re.fullmatch(r'-?\d[\d.]*(?:,\d+)?',s):raise ValueError('Valor numérico inválido: '+v)
 return Decimal(s.replace('.','').replace(',','.'))
def parse(path,year,month):
 from bs4 import BeautifulSoup
 raw=Path(path).read_bytes();soup=BeautifulSoup(raw.decode('utf-8'),'html.parser');text=soup.get_text(' ',strip=True)
 assert 'WSC282R1'in norm(text)and'COPYRIGHT AGROSYS'in norm(text),'Programa ou relatório incompleto'
 assert f'01/{month:02}/{year}'in text and f'{calendar.monthrange(year,month)[1]:02}/{month:02}/{year}'in text,'Período divergente'
 required={'AVES':'aves_produzidas','QUILOS':'quilos_produzidos','PESO MEDIO':'peso_medio_origem','LOGISTICA VIVO':'logistica_352','SERVICO DE APANHA':'apanha_353','MP FRANGO VIVO PROPRIO COM VENDAS':'custo_galpao','TOTAL':'custo_total_mes','CUSTO KG':'custo_por_kg_origem'}
 data={};original={};total_col=None;active=False;found=False
 for tr in soup.find_all('tr'):
  cells=tr.find_all(['td','th'],recursive=False)
  if not cells:continue
  values=[]
  for c in cells:values.extend([c.get_text(' ',strip=True)]+['']*(int(c.get('colspan',1))-1))
  normalized=[norm(v)for v in values]
  if not active and 'TOTAL'in normalized and any('UNI 'in v for v in normalized):total_col=normalized.index('TOTAL')
  first=normalized[0]
  if first=='FRANGO PROPRIO':
   assert not found,'Mais de uma seção Frango Próprio no período';active=True;found=True;continue
  if first.startswith('FRANGO ')and first!='FRANGO PROPRIO':active=False
  if active and first in required:
   assert total_col is not None and total_col<len(values),'Coluna Total não localizada'
   key=required[first];assert key not in data,'Indicador repetido em Frango Próprio'
   data[key]=number(values[total_col]);original[key]=values
 assert set(data)==set(required.values()),'Indicadores de Frango Próprio ausentes'
 assert data['aves_produzidas']>0 and data['quilos_produzidos']>0,'Sem produção válida no mês'
 assert abs(data['custo_galpao']+data['logistica_352']+data['apanha_353']-data['custo_total_mes'])<=Decimal('.02'),'Componentes não conferem com o Total'
 data['peso_medio']=data['quilos_produzidos']/data['aves_produzidas'];data['custo_por_kg']=data['custo_total_mes']/data['quilos_produzidos']
 assert abs(data['peso_medio']-data['peso_medio_origem'])<=Decimal('.00011'),'Peso médio divergente'
 assert abs(data['custo_por_kg']-data['custo_por_kg_origem'])<=Decimal('.00011'),'Custo por kg divergente'
 return {'dados':data,'originais':original,'sha256':hashlib.sha256(raw).hexdigest(),'arquivo':str(Path(path).resolve())}

def payload(conn):
 campo=conn.execute("SELECT * FROM zootecnico.custo_frango_vivo_mensal WHERE empresa_codigo='001'AND unidade_codigo='052' ORDER BY ano,mes").fetchall()
 platform=conn.execute("SELECT * FROM zootecnico.custo_frango_plataforma_mensal WHERE empresa='1'AND secao='FRANGO PROPRIO' ORDER BY mes").fetchall()
 output=[]
 for row in campo:
  r={k:float(v)if isinstance(v,Decimal)else v.isoformat()if isinstance(v,(date,datetime))else v for k,v in row.items()};r['visao']='campo';output.append(r)
 for row in platform:
  r={k:float(v)for k,v in row['dados'].items()};r.update(ano=row['mes'].year,mes=row['mes'].month,visao='plataforma',carregado_em=row['carregado_em'].isoformat());output.append(r)
 return {'ok':True,'dados':output,'fontes':{'campo':'wpf515r1gb3 + rateio 354','plataforma':'wsc282r1 · Gerencial · empresa 1 · FRANGO PRÓPRIO / Total'}}
def create_router(banco):
 router=APIRouter()
 @router.get('/custo-frango-vivo')
 def consultar(request:Request):
  from pcp_paradas import acesso_autorizado
  if not acesso_autorizado(request):raise HTTPException(403,'Abra pelo portal para validar sua sessão.')
  with banco()as conn:return payload(conn)
 return router
