"""Regressao: quadro de condenacoes visivel durante o primeiro resumo parcial."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
source=(root/'assets/js/dashboard.js').read_text(encoding='utf-8')
render=source[source.index('function renderDashboard() {'):source.index('async function carregarDashboard(')]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
 page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<div id="ultimaAtualizacao"></div><div id="loadingDashboard"></div><div id="indicadores"></div>')
 page.evaluate('''() => {
 window.dashboardData={anos:[2025,2026],carga_completa:false,atualizado_em:'teste',indicadores:{aves:{}}};
 window.DASHBOARD_METRIC_ORDER=['aves'];window.exibirAtualizacaoDados=()=>{};
 window.visibleYears=()=>[2025,2026];window.visibleMonths=()=>[{numero:1,nome:'janeiro'},{numero:2,nome:'fevereiro'}];
 window.metricCard=()=>{const el=document.createElement('article');el.className='metric-card-birds';return el;};
 window.apiGet=()=>{};window.calls=[];window.resolvers={};
 window.ZooCondenacoesOficial={load(get,year){calls.push(year);return new Promise(resolve=>resolvers[year]=resolve);}};
 }''')
 page.add_script_tag(content=(root/'assets/js/condenacoes-card.js').read_text(encoding='utf-8'))
 page.add_script_tag(content=render)
 page.evaluate('renderDashboard()')
 assert page.locator('.zoo-cond-card').is_visible()
 assert page.locator('.zoo-cond-card h2').inner_text()=='% Cond (Tot+Par Quilos)'
 assert page.locator('.zoo-cond-table tbody').inner_text().count('Carregando…')==6
 assert page.evaluate("document.querySelector('#indicadores').firstElementChild.classList.contains('zoo-cond-card')")
 page.evaluate('renderDashboard();dashboardData.carga_completa=true;renderDashboard()')
 assert page.evaluate('calls')==[2025,2026], 'Re-renderizar nao deve duplicar consultas oficiais'
 page.evaluate("resolvers[2025]({ok:true,percentual:.012,totais_mensais:{'2025-01':{percentual:.01},'2025-02':{percentual:.014}}})")
 page.wait_for_function("document.querySelector('.zoo-cond-table').textContent.includes('1,00%')")
 assert page.locator('.zoo-cond-table tbody').inner_text().count('Carregando…')==3
 page.evaluate("resolvers[2026]({ok:true,percentual:.02,totais_mensais:{'2026-01':{percentual:.02},'2026-02':{percentual:null}}})")
 page.wait_for_function("!document.querySelector('.zoo-cond-table').textContent.includes('Carregando')")
 assert page.locator('.zoo-cond-state').is_hidden()
 assert '—' in page.locator('.zoo-cond-table tbody').inner_text()
 assert not errors,errors
 browser.close()
print('OK: quadro visivel no primeiro resumo parcial, ordem preservada, carregamento por ano, sem consultas duplicadas ou zeros ficticios.')
