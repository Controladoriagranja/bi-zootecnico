"""Custo de campo proporcional: duas fontes oficiais, sem misturar totais de lote."""
from pathlib import Path
from decimal import Decimal
from datetime import date,datetime
import re,unicodedata,hashlib,json,calendar
from bs4 import BeautifulSoup
ZERO=Decimal(0)
def norm(s):return re.sub(r'[^A-Z0-9]+',' ',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().upper()).strip()
def number(s):
 s=s.strip().replace('\xa0','')
 if not s or s in ('-','—'):return None
 if not re.fullmatch(r'-?\d[\d.]*(?:,\d+)?',s):raise ValueError('Valor numerico invalido: '+s)
 return Decimal(s.replace('.','').replace(',','.'))
def cells(tr,expand=False):
 out=[]
 for c in tr.find_all(['td','th'],recursive=False):
  out.append(c.get_text(' ',strip=True))
  if expand:out.extend(['']*(int(c.get('colspan',1))-1))
 return out
def tables(path):
 raw=Path(path).read_bytes();s=BeautifulSoup(raw.decode('utf-8'),'html.parser')
 if 'COPYRIGHT AGROSYS' not in norm(s.get_text(' ',strip=True)):raise ValueError('Relatorio incompleto')
 return s,[[cells(tr) for tr in t.find_all('tr')]for t in s.find_all('table') if not t.find('table')],hashlib.sha256(raw).hexdigest()
def parse_campo(path,year,month):
 s,tabs,digest=tables(path);text=norm(s.get_text(' ',strip=True))
 if 'WPF515R1GB3' not in text:raise ValueError('Programa de custo divergente')
 first=f'01/{month:02}/{year}';last=f'{calendar.monthrange(year,month)[1]:02}/{month:02}/{year}'
 if not any(r[:2]==[first,last]for t in tabs for r in t):raise ValueError('Periodo do custo divergente')
 if not any(r[:4]==['01','Granja Brasilia','52','Producao Avicola']for t in tabs for r in t):raise ValueError('Empresa/unidade divergente')
 matching=[t for t in tabs if t and len(t[0])>50 and norm('Qt. Aves Proporcional')in [norm(x)for x in t[0]]]
 if len(matching)!=1:raise ValueError('Tabela proporcional ausente/ambigua')
 table=matching[0];head=table[0];names=[norm(x)for x in head]
 labels={'aves_produzidas':'Qt. Aves Proporcional','quilos_produzidos':'Pes.Total Proporcional','pintinho':'Custo Pinto Proporcional','racao':'Custo Ração Proporcional','vacina_medicamento':'Vl Vac/Med Proporcional','insumo':'Vl.Insumo Proporcional','acerto_lote':'Vl Liquido Proporcional','custo_campo':'Custo R$ Proporcional','idade_media':'Ida','gpd_medio':'GPD','conversao_media':'Conv'}
 indexes={k:names.index(norm(v))for k,v in labels.items()}
 details=[]
 for seq,row in enumerate(table[1:],1):
  if len(row)!=len(head)or not row[0].isdigit():continue
  rec={k:number(row[i])for k,i in indexes.items()}
  if any(v is None for v in rec.values()):raise ValueError('Base proporcional incompleta')
  rec.update(sequencia=seq,produtor_codigo=row[0],galpao=row[7],lote=row[8],dados_originais=row);details.append(rec)
 if not details:raise ValueError('Mes sem lotes proporcionais confirmados')
 sums={k:sum((r[k]for r in details),ZERO)for k in ['aves_produzidas','quilos_produzidos','pintinho','racao','vacina_medicamento','insumo','acerto_lote','custo_campo']}
 if sums['aves_produzidas']<=0 or sums['quilos_produzidos']<=0:raise ValueError('Divisor sem base')
 components=['pintinho','racao','vacina_medicamento','insumo','acerto_lote']
 for rec in details:
  if abs(sum(rec[k]for k in components)-rec['custo_campo'])>Decimal('.031'):raise ValueError('Componentes do lote divergentes do custo proporcional')
 sums['custo_campo_origem']=sums['custo_campo']
 sums['custo_campo']=sum(sums[k]for k in components)
 # Confere somas contra a linha oficial de totais, expandindo o colspan do rotulo.
 official=[]
 for tr in s.find_all('tr'):
  if cells(tr)[:1]==['Totais/Medias:']:official=cells(tr,True);break
 if len(official)!=len(head):raise ValueError('Totais oficiais ausentes')
 for key in ['aves_produzidas','quilos_produzidos','pintinho','racao','vacina_medicamento','insumo','acerto_lote']:
  if abs(sums[key]-number(official[indexes[key]]))>Decimal('.005')*len(details)+Decimal('.01'):raise ValueError('Soma divergente do total oficial: '+key)
 for key in ['idade_media','gpd_medio','conversao_media']:
  numerator=sum((r[key]*r['aves_produzidas']for r in details),ZERO)
  sums[key]=numerator/sums['aves_produzidas'];sums[key+'_numerador']=numerator
 sums['peso_medio']=sums['quilos_produzidos']/sums['aves_produzidas']
 return sums,details,digest

def parse_rateio(path,year,month):
 s,tabs,digest=tables(path)
 if 'WCS120' not in norm(s.get_text(' ',strip=True)):raise ValueError('Programa multiplanos divergente')
 active=False;head=None;found=[];target=f'{calendar.monthrange(year,month)[1]:02}/{month:02}/{str(year)[-2:]}'
 for t in tabs:
  for r in t:
   joined=norm(' '.join(r))
   if 'RESUMO EMPRESA DESTINO PLANO DESTINO' in joined:active=True;head=None;continue
   if not active:continue
   if r[:1]==['Empresa'] and target in r:head=r;continue
   if head and r[:1]==['1'] and r[2:3]==['52'] and r[4:5]==['354']:
    if len(r)!=len(head):raise ValueError('Colunas de rateio divergentes')
    found.append(number(r[head.index(target)]))
 if len(found)!=1 or found[0]is None:raise ValueError('Plano destino 354 / empresa 1 / unidade 52 nao localizado unicamente')
 return found[0],digest
