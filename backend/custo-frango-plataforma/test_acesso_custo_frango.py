"""Regressão: custos gerais não podem cair no escopo none do comparativo."""
import sys,unittest
from pathlib import Path
from contextlib import contextmanager
from unittest.mock import patch
from fastapi import FastAPI,HTTPException
from fastapi.testclient import TestClient
sys.path.insert(0,str(Path(__file__).resolve().parent))
import zootecnico_acesso as access
from frango_plataforma import create_router

class Result:
 def fetchall(self):return []
class Connection:
 def execute(self,query,params=None,**kw):return Result()
@contextmanager
def banco():yield access.scoped_connection(Connection())

class CostAccessTests(unittest.TestCase):
 def setUp(self):
  self.app=FastAPI()
  self.app.middleware('http')(access.dispatch)
  self.app.include_router(create_router(banco),prefix='/api/pcp/comparativo')
  self.client=TestClient(self.app)
 def request(self):return self.client.get('/api/pcp/comparativo/custo-frango-vivo',headers={'X-Portal-Authorization':'Bearer test-session'})
 def test_admin_general_scope_reads_costs(self):
  with patch.object(access,'resolve_access',return_value=access.Access(1,'todos')),patch('comercial_acesso.identity',return_value={'id':1,'ativo':True,'isAdmin':True}):
   response=self.request()
  self.assertEqual(response.status_code,200,response.text)
  self.assertEqual(response.json()['dados'],[])
 def test_restricted_technician_cannot_read_general_costs(self):
  with patch.object(access,'resolve_access',return_value=access.Access(2,'proprio')):
   response=self.request()
  self.assertEqual(response.status_code,403)
 def test_missing_session_is_rejected(self):
  with patch.object(access,'resolve_access',side_effect=HTTPException(401,'Sessão obrigatória')):
   response=self.request()
  self.assertEqual(response.status_code,401)
 def test_other_pcp_routes_remain_outside_general_scope(self):
  self.assertEqual(access.route_policy('/api/pcp/comparativo/cirurgico-geral'),'other')
  with self.assertRaises(HTTPException):access.scope_query('SELECT * FROM zootecnico.base_dinamica',access.Access(0,'none'))
if __name__=='__main__':unittest.main()
