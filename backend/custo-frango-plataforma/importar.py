from pathlib import Path
import sys,datetime,json
BASE=Path(__file__).resolve().parent
sys.path.insert(0,str(BASE));from frango_plataforma import parse
sys.path.insert(0,r'\\192.168.1.139\Controladoria\BI_Granja\PortalBI\BI_Suprimentos_novo\etl');from suprimentos_store import connection
from psycopg2.extras import Json
def publish(year,month,path=None,process=None,user=None):
 folder=BASE/'extracoes'/f'{year}{month:02}_total'
 if path is None:
  state=json.loads((folder/'estado.json').read_text(encoding='utf-8'));assert state['status']=='BAIXADO';path=Path(state['arquivo']);process=state['processo'];user=state['usuario']
 r=parse(path,year,month)
 with connection()as c,c.cursor()as q:
  q.execute("INSERT INTO zootecnico.custo_frango_plataforma_mensal(empresa,secao,mes,dados,originais,arquivo,sha256,processo,usuario)VALUES('1','FRANGO PROPRIO',%s,%s,%s,%s,%s,%s,%s)ON CONFLICT(empresa,secao,mes)DO UPDATE SET dados=excluded.dados,originais=excluded.originais,arquivo=excluded.arquivo,sha256=excluded.sha256,processo=excluded.processo,usuario=excluded.usuario,carregado_em=now()WHERE custo_frango_plataforma_mensal.sha256<>excluded.sha256",(datetime.date(year,month,1),Json({k:str(v)for k,v in r['dados'].items()}),Json(r['originais']),r['arquivo'],r['sha256'],str(process),user))
 return r
if __name__=='__main__':
 r=publish(int(sys.argv[1]),int(sys.argv[2]));print('IMPORTADO',r['dados']['custo_por_kg'])
