'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context={window:{},setTimeout,clearTimeout,DOMException};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/condenacoes-oficial.js'),'utf8'),context);
const api=context.window.ZooCondenacoesOficial;
const data={ok:true,contrato:'condenacoes-oficial-v1',data_limite:'2026-12-27',percentual:50/300,peso_condenado_kg:50,peso_vivo_kg:300,totais_mensais:{'2026-01':{kg:10,peso_vivo_kg:100,percentual:.1},'2026-02':{kg:40,peso_vivo_kg:200,percentual:.2}}};
(async()=>{
 let calls=0;
 const r=await api.load(async(e,q)=>{calls++;assert.equal(q.resumo,'condenacoes');return data;},2026,[1,2]);
 assert.equal(calls,1);assert.equal(r.percentual,50/300,'Acumulado ponderado pelas bases; sem media de percentuais');
 await assert.rejects(api.load(async()=>({...data,peso_vivo_kg:999}),2026,[1,2]),/inconsistente/);
 await assert.rejects(api.load(async()=>({...data,totais_mensais:{}}),2026,[1,2]),/incompletos/);
 calls=0;await api.load(async()=>{calls++;if(calls<3)throw Object.assign(new Error('Gateway temporario'),{status:502});return data;},2026,[1,2]);assert.equal(calls,3);
 calls=0;await assert.rejects(api.load(async()=>{calls++;throw Object.assign(new Error('Sessao expirada'),{status:401});},2026,[1,2]));assert.equal(calls,1,'Nao repetir falhas de autenticacao');
 calls=0;const controller=new AbortController();const pending=api.load(async()=>{calls++;throw Object.assign(new Error('Gateway'),{status:503});},2026,[1,2],{signal:controller.signal});const rejected=assert.rejects(pending,e=>e.name==='AbortError');controller.abort();await rejected;assert.equal(calls,1);
 console.log('OK: resumo em uma chamada, acumulado ponderado, validacao de componentes, retry transitorio, autenticacao e cancelamento.');
})().catch(e=>{console.error(e);process.exitCode=1;});
